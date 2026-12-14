// The all users CSoC pages follow the case management model: nothing decided
// sits in a work tab, even when someone holds it (R02, S6). The exploration's
// admin user keeps its own rule (briefs/2026-11-26-case-management-model.md).
const csoc = require('../../app/routes/v4/certificates-of-compliance')
const raw = require('../../app/lib/data/current-shape').raw.certificates

const accepted = Object.keys(raw.certificates).find(id => {
  const c = raw.certificates[id].case
  return c && c.stateId === 'ACCEPTED' && c.nation === 'ENGLAND'
})

function countsWithAcceptedHeld (admin) {
  const instance = csoc.createCsocAllocation({
    routeRoot: '/certificates-of-compliance',
    viewRoot: '/certificates-of-compliance',
    admin,
    keyPrefix: 'test-',
    statusOverridesKey: 'test-overrides'
  })
  const req = { session: { data: { currentUser: { id: 'cs-tl-01', name: 'Test user' } } }, query: {} }
  const before = instance.adminHolderCounts(req)
  req.session.data['test-allocations'][accepted] = 'cs-tl-01'
  return { before, after: instance.adminHolderCounts(req) }
}

test('all users: a held Accepted certificate stays out of the work tabs', () => {
  const { before, after } = countsWithAcceptedHeld('all-users')
  expect(after).toEqual(before)
})

test('the exploration admin user still shows it as assigned work', () => {
  const { before, after } = countsWithAcceptedHeld('admin-user')
  expect(after.assigned).toBe(before.assigned + 1)
})
