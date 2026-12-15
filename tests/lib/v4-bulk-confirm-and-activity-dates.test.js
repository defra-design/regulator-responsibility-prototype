// ============================================
// V4: BULK ASSIGN CONFIRM AND ACTIVITY DATES
// ============================================
// CSA-S-039: a review left open still goes ahead when the list was opened in
// another tab; cases taken meanwhile send it back with an error.
// CSA-S-076: a decision is dated after events the decision store does not hold.

const layer = require('../../app/lib/v4/allocation-layer')
const certificateState = require('../../app/lib/state/certificates')

function setup () {
  const rows = ['A', 'B'].map(ref => ({ ref, status: 'Pending', name: ref }))
  const alloc = layer.createAllocation({
    key: 'test',
    urlBase: '/v4/test',
    listPage: 'index',
    idField: 'ref',
    rowLabelField: 'name',
    statusField: 'status',
    poolStatus: 'Pending',
    activeStatuses: ['Pending'],
    workloadColumns: [],
    seed: function () {},
    allRows: () => rows,
    rowsFor: () => rows,
    teamFor: () => [{ id: 'jc', name: 'James Cooper' }]
  })
  const handlers = {}
  const router = { use () {}, get (p, h) { handlers['GET ' + p] = h }, post (p, h) { handlers['POST ' + p] = h } }
  alloc.register(router, '/test')
  const req = { session: { data: { currentUser: { id: 'me', name: 'Me' }, 'a21-test-allocations': { A: '', B: '' } } }, query: {}, body: {} }
  const call = (method, path, body) => {
    let to = null
    let locals = null
    req.body = body || {}
    handlers[method + ' ' + path](req, { redirect: u => { to = u }, render: (v, l) => { locals = l } })
    return { to, locals }
  }
  return { req, call, alloc, bag: () => req.session.data['a21-test-allocations'] }
}

function planFromReview (call) {
  call('POST', '/test/assign-to-basic-user', { 'selected-orgs': ['A', 'B'], tab: 'unassigned' })
  call('POST', '/test/distribute-settings', { 'count-jc': '2', _selection: 'A,B', '_selection-tab': 'unassigned' })
  return call('GET', '/test/distribute-review').locals.plan
}

test('Confirm still assigns after the list cleared the plan in another tab', () => {
  const { req, call, alloc, bag } = setup()
  const plan = planFromReview(call)
  alloc.clearBulk(req) // the list, opened in another tab
  call('POST', '/test/distribute-review', { _plan: plan })
  expect(bag()).toMatchObject({ A: 'jc', B: 'jc' })
  // Confirm again from the stale page: nothing more happens.
  const again = call('POST', '/test/distribute-review', { _plan: plan })
  expect(again.to).toMatch(/\/v4\/test\/index/)
})

test('a case taken before Confirm sends the review back with an error', () => {
  const { req, call, alloc, bag } = setup()
  const plan = planFromReview(call)
  alloc.clearBulk(req)
  bag().A = 'someone'
  const back = call('POST', '/test/distribute-review', { _plan: plan })
  expect(back.to).toBe('/v4/test/distribute-review')
  expect(bag().B).toBe('')
  expect(call('GET', '/test/distribute-review').locals).toMatchObject({ confirmError: true, shortfall: 1 })
  // Shown once.
  expect(call('GET', '/test/distribute-review').locals.confirmError).toBe(false)
})

test('a decision is dated no earlier than the notBefore it is given', () => {
  const req = { session: { data: { currentUser: { name: 'Me' } } } }
  const later = certificateState.clock(req, 'store', '100032').getTime() + 3 * 60000
  certificateState.accept(req, 'store', '100032', later)
  const entry = req.session.data.store['100032'].historyEntries[0]
  expect(new Date(req.session.data.store['100032'].actionDate).getTime()).toBe(later)
  // The history keeps the day only, so compare days, not a fixed date.
  expect(new Date(entry.date).getTime()).toBeGreaterThanOrEqual(new Date(new Date(later).toDateString()).getTime())
})
