// ============================================
// V4: VIEW ANY CASE, ACTION ONLY YOUR OWN
// ============================================
// Brief 2026-12-02-action-only-assigned-cases. Only the person a case is
// assigned to can action it; a final decision leaves that case held by no
// one, and nothing else; the producer's holder is remembered for a later
// re-submission (S29, S31, S32).

const layer = require('../../app/lib/v4/allocation-layer')

// A producer (orgId 1) with an original and a re-submission, and another
// producer (orgId 2) with one submission. Statuses live on the rows, so a
// test changes a row's status to stand for a decision.
function setup () {
  const rows = [
    { ref: 'A', orgId: '1', status: 'Pending', name: 'A' },
    { ref: 'A-R1', orgId: '1', status: 'Pending', name: 'A' },
    { ref: 'B', orgId: '2', status: 'Granted', name: 'B' }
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
    // No seed: each test sets who holds what.
    seed: function () {},
    allRows: function () { return rows },
    rowsFor: function () { return rows }
  })
  const req = { session: { data: { currentUser: { id: 'me', name: 'Me' } } } }
  return { rows, alloc, req, bag: () => req.session.data['a21-test-allocations'] }
}

test('only the person a case is assigned to can action it', () => {
  const { alloc, req } = setup()
  req.session.data['a21-test-allocations'] = { A: 'me', 'A-R1': 'me', B: '' }
  expect(alloc.holds(req, 'A')).toBe(true)
  expect(alloc.detailLocals(req, 'A').canDecide).toBe(true)
  req.session.data['a21-test-allocations'].A = 'someone'
  expect(alloc.holds(req, 'A')).toBe(false)
  expect(alloc.detailLocals(req, 'A')).toMatchObject({ canDecide: false })
  expect(alloc.detailLocals(req, 'B')).toMatchObject({ canDecide: false, allocatedToName: null })
})

test('a refused decision is reported once, on that case only', () => {
  const { alloc, req } = setup()
  req.session.data['a21-test-allocations'] = { A: 'someone' }
  alloc.refuse(req, 'A')
  expect(alloc.detailLocals(req, 'A-R1').decisionRefused).toBe(false)
  expect(alloc.detailLocals(req, 'A').decisionRefused).toBe(true)
  expect(alloc.detailLocals(req, 'A').decisionRefused).toBe(false)
})

test('a final decision leaves only that submission held by no one', () => {
  const { rows, alloc, req, bag } = setup()
  req.session.data['a21-test-allocations'] = { A: 'me', 'A-R1': 'me', B: '' }
  rows[0].status = 'Granted'
  alloc.release(req, 'A')
  expect(bag().A).toBe('')
  expect(bag()['A-R1']).toBe('me')
})

test('a re-submission goes back to the producer\'s last holder once everything else is decided', () => {
  const { rows, alloc, req, bag } = setup()
  req.session.data['a21-test-allocations'] = { A: 'me', 'A-R1': 'me', B: '' }
  rows[0].status = 'Granted'
  alloc.release(req, 'A')
  rows[1].status = 'Accepted'
  alloc.release(req, 'A-R1')
  // A new re-submission arrives, with no allocation entry yet.
  rows.push({ ref: 'A-R2', orgId: '1', status: 'Pending', name: 'A' })
  expect(alloc.stamp(req, [rows[3]])[0].allocatedTo).toBe('me')
  expect(bag().A).toBe('')
})

test('assigning a decided case to cancel it moves nothing else of the producer', () => {
  const { rows, alloc, req, bag } = setup()
  rows[0].status = 'Granted'
  req.session.data['a21-test-allocations'] = { A: '', 'A-R1': 'someone', B: '' }
  expect(alloc.assignOne(req, 'A', 'me')).toBe(true)
  expect(bag().A).toBe('me')
  expect(bag()['A-R1']).toBe('someone')
})

test('assigning active work still moves the producer\'s active work, not its decided cases', () => {
  const { rows, alloc, req, bag } = setup()
  rows[0].status = 'Granted'
  req.session.data['a21-test-allocations'] = { A: '', 'A-R1': '', B: '' }
  expect(alloc.assignOne(req, 'A-R1', 'me')).toBe(true)
  expect(bag()['A-R1']).toBe('me')
  expect(bag().A).toBe('')
})

// A decided case someone holds leaves Completed for the holder's tab, and the
// details page's back link follows it (user, 11 Dec 2026).
test('a decided case is in one tab at a time: with its holder, or in Completed', () => {
  const { rows, alloc, req } = setup()
  rows[2].actionedBy = 'Me'
  const row = rows[2]
  req.query = {}
  const tabs = ['unassignedTab', 'mineTab', 'teamTab', 'completedTab']
  const where = (persona, holder) => {
    req.session.data['a21-persona'] = persona
    req.session.data['a21-test-allocations'] = { A: '', 'A-R1': '', B: holder }
    const locals = alloc.listLocals(req, alloc.stamp(req, [row]))
    return [tabs.filter(t => locals[t].count).join(), alloc.tabFor(req, row)]
  }
  expect(where('admin-user', '')).toEqual(['completedTab', 'completed'])
  expect(where('admin-user', 'me')).toEqual(['mineTab', 'mine'])
  expect(where('admin-user', 'someone')).toEqual(['teamTab', 'team'])
  expect(where('basic-user', 'me')).toEqual(['mineTab', 'to-action'])
  expect(where('basic-user', '')).toEqual(['completedTab', 'completed'])
})

// Brief 2026-12-09-assign-to-me-on-details-pages: the details page's Assign
// to me and Unassign links. Only the admin user, only an open case; a
// refused click changes nothing and shows no banner (S1, S2, S10, S11, S18).
test('details-page Assign to me and Unassign change only an open case, for the admin user', () => {
  const { rows, alloc, req, bag } = setup()
  const routes = {}
  const router = { get: (path, fn) => { routes[path] = fn } }
  alloc.registerDetailRoutes(router, '/test', r => {
    const row = rows.find(x => x.ref === r.query.ref)
    return row ? { id: row.ref, row, back: '/back' } : null
  }, '/list')
  const hit = (path, ref, persona) => {
    req.query = { ref }
    req.session.data['a21-persona'] = persona || 'admin-user'
    let to
    routes['/test' + path](req, { redirect: u => { to = u } })
    return to
  }
  req.session.data['a21-test-allocations'] = { A: '', 'A-R1': '', B: '' }

  expect(hit('/assign-case-to-me', 'X')).toBe('/list')
  expect(hit('/assign-case-to-me', 'A', 'basic-user')).toBe('/back')
  expect(bag().A).toBe('')
  expect(hit('/assign-case-to-me', 'B')).toBe('/back')
  expect(bag().B).toBe('')

  hit('/assign-case-to-me', 'A')
  expect(bag().A).toBe('me')
  expect(alloc.detailLocals(req, 'A').assignSuccess).toBe(true)
  expect(alloc.detailLocals(req, 'A').assignSuccess).toBe(false)

  bag().A = 'someone'
  hit('/assign-case-to-me', 'A')
  expect(bag().A).toBe('someone')
  expect(alloc.detailLocals(req, 'A').assignSuccess).toBe(false)

  hit('/unassign-case', 'A')
  expect(bag().A).toBe('')
  expect(alloc.detailLocals(req, 'A').unassignSuccess).toBe(true)
  hit('/unassign-case', 'A')
  expect(alloc.detailLocals(req, 'A').unassignSuccess).toBe(false)
})

// Brief 2026-12-11-record-assign-and-unassign: a section that moves a
// producer's cases together records one row per case that moved, naming who
// holds it at the end; a decided case gets no holder and no row; reading the
// allocations records nothing (S3, S5, S6, S11).
describe('recording assign and unassign', () => {
  function recording () {
    const s = setup()
    const events = []
    const pd = [
      { ref: 'P', orgId: '1', status: 'Pending', name: 'A' },
      { ref: 'P-done', orgId: '1', status: 'Accepted', name: 'A' }
    ]
    const make = (key, rows, extra) => layer.createAllocation(Object.assign({
      key,
      urlBase: '/v4/' + key,
      listPage: 'index',
      idField: 'ref',
      rowLabelField: 'name',
      statusField: 'status',
      poolStatus: 'Pending',
      activeStatuses: ['Pending', 'Queried'],
      workloadColumns: [],
      familyKeyOf: row => row.orgId,
      seed: () => {},
      allRows: () => rows,
      rowsFor: () => rows,
      onAllocate: (req, id, by, to) => events.push([key, id, to || 'unassigned', by])
    }, extra))
    let alloc
    // As the routes do: packaging takes its producers from registration.
    const pdAlloc = make('pd', pd, { familyOwners: req => alloc.ownersByFamily(req) })
    alloc = make('test', s.rows, { afterSave: (req, owners) => pdAlloc.assignFamilies(req, owners) })
    return Object.assign(s, { alloc, events, pdBag: () => s.req.session.data['a21-pd-allocations'] })
  }

  test('assign records each open case that moved, here and in the other process, and not a decided one', () => {
    const { alloc, req, events, pdBag } = recording()
    req.session.data['a21-test-allocations'] = { A: '', 'A-R1': '', B: '' }
    req.session.data['a21-pd-allocations'] = { P: '', 'P-done': '' }
    expect(alloc.assignOne(req, 'A', 'me')).toBe(true)
    expect(events).toEqual([
      ['test', 'A', 'Me', 'Me'],
      ['test', 'A-R1', 'Me', 'Me'],
      ['pd', 'P', 'Me', 'Me']
    ])
    expect(pdBag()['P-done']).toBe('')
  })

  test('a case with no stored entry still records, and a decided one stays held by no one', () => {
    const { alloc, req, events, pdBag } = recording()
    req.session.data['a21-test-allocations'] = { A: '', 'A-R1': '', B: '' }
    req.session.data['a21-pd-allocations'] = {}
    expect(alloc.assignOne(req, 'A', 'me')).toBe(true)
    expect(events).toContainEqual(['pd', 'P', 'Me', 'Me'])
    expect(events.filter(e => e[1] === 'P-done')).toEqual([])
    expect(pdBag()['P-done'] || '').toBe('')
    expect(pdBag().P).toBe('me')
  })

  test('unassign records each case that was held', () => {
    const { alloc, req, events } = recording()
    req.session.data['a21-test-allocations'] = { A: 'me', 'A-R1': 'me', B: '' }
    req.session.data['a21-pd-allocations'] = { P: 'me', 'P-done': '' }
    expect(alloc.unassignOne(req, 'A')).toBe(true)
    expect(events).toEqual([
      ['test', 'A', 'unassigned', 'Me'],
      ['test', 'A-R1', 'unassigned', 'Me'],
      ['pd', 'P', 'unassigned', 'Me']
    ])
  })

  test('a re-submission taking its producer\'s holder on a read records nothing', () => {
    const { alloc, req, rows, events } = recording()
    req.session.data['a21-test-allocations'] = { A: 'me', B: '' }
    alloc.stamp(req, rows)
    expect(req.session.data['a21-test-allocations']['A-R1']).toBe('me')
    expect(events).toEqual([])
  })
})
