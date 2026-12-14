// ============================================
// V4: OPENING A CLOSED REGISTRATION TO CANCEL IT
// ============================================
// Brief 2026-12-09-reopen-closed-case. Completed offers only what can be
// taken (P1), a held decided case stays in Completed (P2), a held case that
// can no longer be cancelled says so and can be let go (P3, S1), and the
// history keeps the decision a cancellation follows (P4, S25).

const layer = require('../../app/lib/v4/allocation-layer')
const { registerCdpMigrationRoutes } = require('../../app/routes/v4/cdp-migration')

// A section with the two options: B is Granted and can be taken, C is
// Refused and cannot.
function setup () {
  const rows = [
    { ref: 'A', orgId: '1', status: 'Pending', name: 'A' },
    { ref: 'B', orgId: '2', status: 'Granted', name: 'B', actionedBy: 'Someone' },
    { ref: 'C', orgId: '3', status: 'Refused', name: 'C', actionedBy: 'Someone' }
  ]
  const alloc = layer.createAllocation({
    key: 'test',
    urlBase: '/v4/test',
    listPage: 'index',
    idField: 'ref',
    rowLabelField: 'name',
    statusField: 'status',
    poolStatus: 'Pending',
    activeStatuses: ['Pending', 'Queried'],
    workloadColumns: [],
    familyKeyOf: function (row) { return row.orgId },
    seed: function () {},
    allRows: function () { return rows },
    rowsFor: function () { return rows },
    nameFor: function (id) { return id === 'me' ? 'Me' : null },
    takeable: function (req, row) { return row.status === 'Granted' },
    decidedStayInCompleted: true
  })
  const routes = {}
  alloc.register({ get: (p, fn) => { routes['GET ' + p] = fn }, post: (p, fn) => { routes['POST ' + p] = fn }, use: () => {} }, '/v4/test')
  const req = { query: {}, session: { data: { currentUser: { id: 'me', name: 'Me' }, 'a21-persona': 'admin-user' } } }
  req.session.data['a21-test-allocations'] = { A: '', B: '', C: '' }
  const post = (path, ids) => {
    req.body = { 'selected-orgs': ids, tab: 'completed' }
    routes['POST /v4/test' + path](req, { redirect: () => {} })
  }
  const completed = () => alloc.listLocals(req, alloc.stamp(req, rows)).completedTab.data
  return { rows, alloc, req, post, completed, bag: () => req.session.data['a21-test-allocations'] }
}

test('Completed offers a checkbox only on a decided case that can be taken and nobody holds', () => {
  const { completed } = setup()
  expect(completed().map(r => [r.ref, r.noSelect])).toEqual([['B', false], ['C', true]])
})

test('a typed assign for a case that cannot be taken changes nothing', () => {
  const { post, bag } = setup()
  post('/assign-to-me', ['C'])
  expect(bag().C).toBe('')
  post('/assign-to-me', ['B'])
  expect(bag().B).toBe('me')
})

test('a held decided case stays in Completed, names its holder, has no checkbox, and its back link goes there', () => {
  const { alloc, req, rows, completed, bag } = setup()
  bag().B = 'me'
  const locals = alloc.listLocals(req, alloc.stamp(req, rows))
  expect(locals.mineTab.count + locals.teamTab.count).toBe(0)
  const b = completed().find(r => r.ref === 'B')
  expect(b.allocatedToName).toBe('Me')
  expect(b.noSelect).toBe(true)
  expect(alloc.tabFor(req, rows[1])).toBe('completed')
})

test('its holder can still unassign it from the list, even once it cannot be taken', () => {
  const { post, bag, rows } = setup()
  bag().B = 'me'
  rows[1].status = 'Refused'
  post('/unassign', ['B'])
  expect(bag().B).toBe('')
})

// Registration's own routes, with a mock router.
function registrationRoutes () {
  const routes = {}
  const router = new Proxy({}, {
    get: (_, method) => (p, ...fns) => { if (typeof p === 'string') routes[method.toUpperCase() + ' ' + p] = fns[fns.length - 1] }
  })
  registerCdpMigrationRoutes(router)
  const req = { query: {}, body: {}, session: { data: { currentUser: layer.PERSONAS['admin-user'], 'a21-persona': 'admin-user' } } }
  const call = (key, query, body) => {
    req.query = query || {}
    req.body = body || {}
    let out = {}
    routes[key](req, { redirect: u => { out.redirect = u }, render: (v, locals) => { out = { view: v, locals } } }, () => {})
    return out
  }
  return { req, call }
}

test('a cancelled registration\'s history keeps the grant it follows (S25)', () => {
  const { call } = registrationRoutes()
  const ref = 'R25EP0599503257'
  call('GET /registration/assign-case-to-me', { ref })
  call('POST /registration/cancel-registration', {}, { ref, 'cancel-reason': 'Test reason' })
  const { locals } = call('GET /registration/registration-details', { ref })
  const events = locals.activity.filter(i => i.kind === 'system' && /granted|cancelled|submitted/.test(i.event)).map(i => i.event)
  expect(events).toEqual(['cancelled', 'granted', 'submitted'])
  expect(locals.activity.find(i => i.event === 'granted').by).toBe('Thomas Ng')
  expect(locals.activity.find(i => i.event === 'cancelled').reason).toBe('Test reason')
})

test('a held granted registration whose re-submission has opened says so, and can be unassigned (S1)', () => {
  const { req, call } = registrationRoutes()
  const ref = 'R25EP1011121314'
  expect(call('GET /registration/registration-details', { ref }).locals.heldNoAction).toBe(false)
  req.session.data['a21-registration-allocations'][ref] = layer.PERSONAS['admin-user'].id
  const { locals } = call('GET /registration/registration-details', { ref })
  expect(locals.cancellable).toBe(false)
  expect(locals.heldNoAction).toBe(true)
  expect(locals.unassignUrl).toContain('/unassign-case')
  call('GET /registration/unassign-case', { ref })
  expect(req.session.data['a21-registration-allocations'][ref]).toBe('')
})
