// v4 approved people, one row per application with a Companies House check
// (brief 2026-12-03-approved-people-companies-house-verification).
const { loadRequests, searchApplications, apHeldBack, REJECTION_REASONS, REPLACED_AP_IDS, COMPANIES_HOUSE_TYPES } = require('../../app/routes/v4/cdp-migration')
const checks = require('../../app/data/v4-companies-house-checks.json').new

const rows = loadRequests(null)

test('one row per application: an approved person and a delegated person are two rows', () => {
  rows.forEach(r => expect(r.people).toHaveLength(1))
  const org = rows.filter(r => r.submissionId === '000086' && r.applicationStatus === 'Pending')
  expect(org.map(r => r.person.type).sort()).toEqual(['Approved person', 'Delegated person'])
})

test('a delegated person waits while the organisation\'s approved person is pending, across rows', () => {
  const dp = rows.find(r => r.submissionId === '000086' && r.person.type === 'Delegated person' && r.applicationStatus === 'Pending')
  const ap = rows.find(r => r.submissionId === '000086' && r.person.type === 'Approved person')
  expect(apHeldBack(dp, rows)).toBe(true)
  expect(apHeldBack(ap, rows)).toBe(false)
})

// Auto-accept is iteration 2, behind a flag (brief 2026-12-16-approved-people-auto-accept-flag).
const flagOn = () => ({ session: { data: { 'ff-auto-accept-approved-persons': 'on' } } })

test('with the auto-accept flag on, only verified new approved people are auto-approved, and no person is named as the decider', () => {
  const auto = loadRequests(flagOn()).filter(r => r.autoApproved)
  expect(auto.map(r => r.id).sort()).toEqual(Object.keys(checks).filter(id => checks[id].check === 'verified').sort())
  auto.forEach(r => {
    expect(r.applicationStatus).toBe('Accepted')
    expect(r.requestType).toBe('New')
    expect(r.actionedBy).toBeNull()
    expect(r.actionedByNotApplicable).toBe(true)
    // Removed later, from the data, it says Removed (user, 3 Dec 2026).
    expect(r.displayStatus).toBe(r.person.removal ? 'Removed' : 'Auto accepted')
  })
  expect(auto.filter(r => r.person.removal).length).toBeGreaterThan(0)
})

test('changes and delegated people always need review; exactly one entered by hand', () => {
  rows.filter(r => !checks[r.id]).forEach(r => expect(r.check.key).toBe('review'))
  rows.filter(r => r.person.type === 'Delegated person').forEach(r => expect(r.requestType).toBe('Change'))
  expect(Object.values(checks).filter(c => c.check === 'entered-by-hand')).toHaveLength(1)
})

test('the pending list keeps the newest 55 rows', () => {
  expect(rows.filter(r => r.applicationStatus === 'Pending')).toHaveLength(55)
})

test('search finds new applications by part of the name or ID, in any case, and nothing for no term', () => {
  const list = loadRequests(null, false, 'new')
  const row = list[0]
  expect(searchApplications(list, row.organisation.slice(1, 5).toUpperCase())).toContain(row)
  expect(searchApplications(list, row.submissionId.slice(1))).toContain(row)
  expect(searchApplications(list, 'zzzz')).toEqual([])
  expect(searchApplications(list, '')).toEqual([])
})

test('reject offers 7 of the EA tracker\'s fixed reasons, not the Delegate one', () => {
  expect(REJECTION_REASONS).toHaveLength(7)
})

test('the organisation page reads every application, so the cap never splits an organisation', () => {
  const all = loadRequests(null, true)
  const dp = all.find(r => r.id === 'del-8052')
  expect(rows.find(r => r.id === 'del-8052')).toBeUndefined()
  expect(apHeldBack(dp, all)).toBe(true)
})

test('a person removed after being accepted shows Removed in the status column', () => {
  const req = { session: { data: { 'a21org-removed-person-ids': ['app-9218'], 'ff-auto-accept-approved-persons': 'on' } } }
  const after = loadRequests(req, true)
  const removed = after.find(r => r.id === 'app-9218')
  expect(removed.displayStatus).toBe('Removed')
  expect(removed.displayStatusClass).toBe('govuk-tag--grey')
  expect(removed.applicationStatus).toBe('Accepted')
  expect(after.find(r => r.id === 'app-9273').displayStatus).toBe('Auto accepted')
})

test('an organisation has one approved person: a pending one replaces the accepted one', () => {
  const all = loadRequests(null, true)
  const perOrg = {}
  all.filter(r => r.person.type === 'Approved person').forEach(r => { perOrg[r.submissionId] = (perOrg[r.submissionId] || 0) + 1 })
  Object.values(perOrg).forEach(n => expect(n).toBe(1))
  expect(REPLACED_AP_IDS['app-001']).toBe(true)
  expect(all.find(r => r.id === 'app-001')).toBeUndefined()
  expect(all.find(r => r.id === 'app-8153').applicationStatus).toBe('Pending')
})

// The rows agree with the central data (user, 3 Dec 2026: "we aren't fudging anything").
describe('approved people agree with the central data', () => {
  const subs = require('../../app/lib/data/current-shape').submissions
  const orgs = require('../../app/lib/data/current-shape').organisations.organisations
  const { enrolments } = require('../../app/lib/data/applications')
  const all = loadRequests(null, true)
  const isoOf = d => { const x = new Date(d); return isNaN(x) ? null : x.toISOString().slice(0, 10) }
  // The 20 held back with the auto-accept flag off are at organisations with
  // submissions, dated in the last 28 days: an inconsistency the user accepted
  // (brief 2026-12-16-approved-people-auto-accept-flag, option 1).
  const heldBack = r => !!(checks[r.id] && checks[r.id].pendingWhenAutoAcceptOff)

  test('a new application is the organisation\'s first approved person, made before any submission', () => {
    all.filter(r => r.check.isNew && !heldBack(r)).forEach(r => {
      const records = subs.filter(s => s.orgId === r.submissionId).concat(enrolments.filter(e => e.orgId === r.submissionId))
      const others = new Set(records.flatMap(s => s.persons || []).filter(p => p.type === 'Approved person' && p.id !== r.id).map(p => p.id))
      expect([r.submissionId, others.size]).toEqual([r.submissionId, 0])
      const earlier = subs.filter(s => s.orgId === r.submissionId && isoOf(s.date) && isoOf(s.date) < r.applicationDateIso)
      expect([r.submissionId, earlier.length]).toEqual([r.submissionId, 0])
    })
  })

  test('a pending new application belongs to an organisation with no submissions', () => {
    all.filter(r => r.check.isNew && r.applicationStatus === 'Pending' && !heldBack(r))
      .forEach(r => expect([r.submissionId, subs.some(s => s.orgId === r.submissionId)]).toEqual([r.submissionId, false]))
  })

  test('the Companies House check agrees with the organisation\'s type and number', () => {
    all.filter(r => r.check.isNew).forEach(r => {
      const org = orgs[r.submissionId]
      if (r.check.key === 'not-on-companies-house') {
        expect([r.submissionId, COMPANIES_HOUSE_TYPES.includes(r.record.organisationType), !!org.companyNumber]).toEqual([r.submissionId, false, false])
      } else {
        expect([r.submissionId, r.record.organisationType, !!org.companyNumber]).toEqual([r.submissionId, 'UK limited company', true])
      }
    })
  })
})

test('rejections and removals in the data carry who, when and a fixed reason', () => {
  const all = loadRequests(null, true)
  // A decision keeps its reason as it was worded at the time, so past decisions in
  // the data can carry wording the reject page no longer offers (user, 16 Dec 2026).
  const rejected = all.filter(r => r.applicationStatus === 'Rejected')
  expect(rejected.some(r => r.requestType === 'New')).toBe(true)
  expect(rejected.some(r => r.requestType === 'Change' && r.person.type === 'Approved person')).toBe(true)
  rejected.forEach(r => {
    expect(r.actionedBy).toBeTruthy()
    expect(r.person.actionReason).toBeTruthy()
  })
  all.filter(r => r.person.removal).forEach(r => {
    expect(r.displayStatus).toBe('Removed')
    expect(r.person.removal.reason).toBeTruthy()
  })
})

// Application history (briefs/2026-12-18-iteration-links.md)
describe('application history', () => {
  const { applicationRowsFor, activePeople, peopleFor } = require('../../app/routes/v4/cdp-migration')
  const req = (data = {}) => ({ session: { data: { 'ff-historical-submissions-approved-persons': 'on', ...data } } })
  const off = () => ({ session: { data: {} } })
  const MORGAN = '900188'
  const HARTLEY = '900190'
  const statuses = (r, org) => applicationRowsFor(r, org).map(x => [x.person.name, x.displayStatus])
  const onTab = (r, org) => peopleFor(org, r).approved.map(p => p.name)

  test('with the flag off, the example organisations have one application, as before (S28)', () => {
    expect(statuses(off(), MORGAN)).toEqual([['Owen Rees', 'Rejected']])
    expect(statuses(off(), HARTLEY)).toEqual([['Joanna Hartley', 'Accepted']])
    expect(onTab(off(), HARTLEY)).toEqual(['Joanna Hartley'])
    expect(loadRequests(off(), true).some(r => ['app-9512', 'app-9513'].includes(r.id))).toBe(false)
  })

  test('rejected then a new one: both on the history, newest first; only the new one on the tab; the rejected one still in the lists (S24)', () => {
    expect(statuses(req(), MORGAN)).toEqual([['Gwen Morgan', 'Pending'], ['Owen Rees', 'Rejected']])
    const owen = applicationRowsFor(req(), MORGAN)[1]
    expect([owen.actionedBy, owen.decidedOn, !!owen.person.actionReason]).toEqual(['James Cooper', '29 October 2026 at 11:52', true])
    expect(onTab(req(), MORGAN)).toEqual(['Gwen Morgan'])
    const list = loadRequests(req(), false, 'new').filter(r => r.submissionId === MORGAN).map(r => r.applicationStatus).sort()
    expect(list).toEqual(['Pending', 'Rejected'])
  })

  test('accepted, removed, then a new one: Removed, and nobody active until the new one is accepted (S23)', () => {
    expect(statuses(req(), HARTLEY)).toEqual([['Peter Shaw', 'Pending'], ['Joanna Hartley', 'Removed']])
    expect(activePeople(applicationRowsFor(req(), HARTLEY), req(), HARTLEY)).toEqual([])
    const accepted = req({ 'application-status-overrides': { 'app-9513': { status: 'Accepted', actionedBy: 'Sarah Sheridan', stamp: 'today' } } })
    expect(activePeople(applicationRowsFor(accepted, HARTLEY), accepted, HARTLEY).map(r => r.person.name)).toEqual(['Peter Shaw'])
  })

  test('an approved person removed from the data leaves no active people; the approved person comes before delegated people (S22)', () => {
    expect(activePeople(applicationRowsFor(req(), '900101'), req(), '900101')).toEqual([])
    const withBoth = [...new Set(loadRequests(req(), true).map(r => r.submissionId))]
      .map(org => activePeople(applicationRowsFor(req(), org), req(), org).map(r => r.person.type))
      .filter(types => types.includes('Approved person') && types.includes('Delegated person'))
    expect(withBoth.length).toBeGreaterThan(0)
    withBoth.forEach(types => expect(types[0]).toBe('Approved person'))
  })

  test('a pending delegated person stays on the history once the approved person was rejected, and out of the lists (S22)', () => {
    expect(applicationRowsFor(req(), '000133').some(r => r.id === 'del-8248')).toBe(true)
    expect(loadRequests(req(), true).some(r => r.id === 'del-8248')).toBe(false)
  })

  test('auto accepted names nobody (S25)', () => {
    const row = applicationRowsFor(req({ 'ff-auto-accept-approved-persons': 'on' }), loadRequests(null).find(r => r.id === 'app-9273').submissionId)
      .find(r => r.id === 'app-9273')
    expect([row.displayStatus, row.actionedBy, row.decidedOn]).toEqual(['Auto accepted', null, row.applicationDate])
  })
})
