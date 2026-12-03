// v4 approved people, one row per application with a Companies House check
// (brief 2026-12-03-approved-people-companies-house-verification).
const { loadRequests, apHeldBack, REJECTION_REASONS, REPLACED_AP_IDS } = require('../../app/routes/v4/cdp-migration')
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

test('only verified new approved people are auto-approved, and no person is named as the decider', () => {
  const auto = rows.filter(r => r.autoApproved)
  expect(auto.map(r => r.id).sort()).toEqual(Object.keys(checks).filter(id => checks[id].check === 'verified').sort())
  auto.forEach(r => {
    expect(r.applicationStatus).toBe('Accepted')
    expect(r.requestType).toBe('New')
    expect(r.actionedBy).toBeNull()
    expect(r.actionedByNotApplicable).toBe(true)
    expect(r.displayStatus).toBe('Auto approved')
  })
})

test('changes and delegated people always need review; exactly one entered by hand', () => {
  rows.filter(r => !checks[r.id]).forEach(r => expect(r.check.key).toBe('review'))
  rows.filter(r => r.person.type === 'Delegated person').forEach(r => expect(r.requestType).toBe('Change'))
  expect(Object.values(checks).filter(c => c.check === 'entered-by-hand')).toHaveLength(1)
})

test('the pending list keeps the newest 30 rows', () => {
  expect(rows.filter(r => r.applicationStatus === 'Pending')).toHaveLength(30)
})

test('reject offers the EA tracker\'s 8 fixed reasons', () => {
  expect(REJECTION_REASONS).toHaveLength(8)
})

test('the organisation page reads every application, so the cap never splits an organisation', () => {
  const all = loadRequests(null, true)
  const dp = all.find(r => r.id === 'del-8052')
  expect(rows.find(r => r.id === 'del-8052')).toBeUndefined()
  expect(apHeldBack(dp, all)).toBe(true)
})

test('a person removed after being accepted shows Removed in the status column', () => {
  const req = { session: { data: { 'a21org-removed-person-ids': ['app-9218'] } } }
  const after = loadRequests(req, true)
  const removed = after.find(r => r.id === 'app-9218')
  expect(removed.displayStatus).toBe('Removed')
  expect(removed.displayStatusClass).toBe('govuk-tag--grey')
  expect(removed.applicationStatus).toBe('Accepted')
  expect(after.find(r => r.id === 'app-9273').displayStatus).toBe('Auto approved')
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
