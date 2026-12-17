// Auto-accept is iteration 2, behind the home page flag a21-auto-accept, off by
// default (brief 2026-12-16-approved-people-auto-accept-flag). Asserts on event
// keys, not wording: several events are still [Body].
const { loadRequests, apHistoryFor } = require('../../app/routes/v4/cdp-migration')
const decisions = require('../../app/lib/state/decisions')
const checks = require('../../app/data/v4-companies-house-checks.json').new

const heldIds = Object.keys(checks).filter(id => checks[id].pendingWhenAutoAcceptOff)
const session = (data) => ({ session: { data: Object.assign({ currentUser: { id: 'u1', name: 'Test Person' } }, data) } })
const on = (data) => session(Object.assign({ 'ff-auto-accept-approved-persons': 'on' }, data))
const newRows = req => loadRequests(req, false, 'new')
const byId = (rows, id) => rows.find(r => r.id === id)
// A person's decision this session, as the accept page stores it.
const accepted = id => ({ [decisions.STORES.application]: { [id]: { status: 'Accepted', actionedBy: 'Test Person', stamp: '16 December 2026 at 10:00', historyEntries: [{ action: 'Accepted', by: 'Test Person', date: '16 December 2026', time: '10:00' }] } } })

test('20 verified applications are marked, including 900143', () => {
  expect(heldIds).toHaveLength(20)
  heldIds.forEach(id => expect(checks[id].check).toBe('verified'))
  expect(heldIds).toContain('app-9218')
})

test('flag off: nothing is auto accepted; the 20 are Pending, dated in the last 28 days', () => {
  const rows = newRows(session({}))
  expect(rows.filter(r => r.autoApproved)).toEqual([])
  expect(rows.filter(r => r.displayStatus === 'Auto accepted')).toEqual([])
  const now = Date.now()
  heldIds.forEach(id => {
    const r = byId(rows, id)
    expect([id, r.applicationStatus]).toEqual([id, 'Pending'])
    expect(now - new Date(r.applicationDate).getTime()).toBeLessThan(29 * 864e5)
  })
})

test('flag off: every other verified application was accepted by a named caseworker (S7)', () => {
  const rows = loadRequests(session({}), true)
  const others = rows.filter(r => r.check.key === 'verified' && heldIds.indexOf(r.id) === -1)
  expect(others.length).toBeGreaterThan(70)
  others.forEach(r => {
    expect(r.applicationStatus).toBe('Accepted')
    expect(r.actionedBy).toBeTruthy()
    expect(r.person.actionedBy).toBe(r.actionedBy)
    expect(r.actionedByNotApplicable).toBe(false)
  })
})

test('flag on: as before, every verified application is auto accepted, nobody named', () => {
  const rows = newRows(on({}))
  heldIds.forEach(id => {
    const r = byId(rows, id)
    expect([id, r.autoApproved, r.displayStatus, r.actionedBy]).toEqual([id, true, 'Auto accepted', null])
  })
})

test('a person\'s decision wins: accepted with the flag off, then the flag on (S1, S2, S3)', () => {
  const off = byId(newRows(session(accepted('app-9218'))), 'app-9218')
  expect([off.applicationStatus, off.autoApproved, off.displayStatus, off.actionedBy]).toEqual(['Accepted', false, 'Accepted', 'Test Person'])
  const flagged = byId(newRows(on(accepted('app-9218'))), 'app-9218')
  expect([flagged.applicationStatus, flagged.autoApproved, flagged.displayStatus, flagged.actionedBy]).toEqual(['Accepted', false, 'Accepted', 'Test Person'])
})

test('the list holds only new approved people (S28)', () => {
  newRows(session({})).forEach(r => {
    expect(r.requestType).toBe('New')
    expect(r.person.type).toBe('Approved person')
  })
})

test('history: the Companies House event, then the producer notified on the decision row (S23, S27, S29)', () => {
  const events = req => apHistoryFor(req, '900143').filter(i => i.kind === 'system')
  const off = events(session({}))
  expect(off.map(i => i.event)).toContain('companiesHouseVerified')
  expect(off.map(i => i.event)).not.toContain('autoApproved')
  expect(off.map(i => i.event)).not.toContain('accepted')

  const decided = events(session(accepted('app-9218')))
  const acc = decided.find(i => i.event === 'accepted')
  expect(acc.notified).toBe(true)
  expect(decided.map(i => i.event)).not.toContain('autoApproved')

  const flagged = events(on({}))
  expect(flagged.find(i => i.event === 'autoApproved').notified).toBe(true)
  expect(flagged.map(i => i.event)).not.toContain('accepted')
})

test('flag off: a seeded accepted verified application has a named accepted event, notified', () => {
  const r = loadRequests(session({}), true).find(x => x.check.key === 'verified' && heldIds.indexOf(x.id) === -1 && !x.person.removal)
  const acc = apHistoryFor(session({}), r.submissionId).find(i => i.event === 'accepted' && i.detail === r.person.name)
  expect(acc.by).toBe(r.actionedBy)
  expect(acc.notified).toBe(true)
})
