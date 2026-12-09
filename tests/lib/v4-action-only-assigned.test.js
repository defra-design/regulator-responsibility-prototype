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
