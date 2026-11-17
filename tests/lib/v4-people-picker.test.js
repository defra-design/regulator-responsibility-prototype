// ============================================
// V4 PEOPLE PICKER TEST SUITE
// ============================================
// Brief 2026-11-17-v4-people-picker: one roster of 90 basic users (S11, S12,
// S14, S17) and the pickers' order, "(you)" first then A-Z (S7, S8).

const layer = require('../../app/lib/v4/allocation-layer')

const roster = layer.basicUsers()

test('the roster has 90 basic users with unique names and ids, all in England', () => {
  expect(roster).toHaveLength(90)
  expect(new Set(roster.map(m => m.name)).size).toBe(90)
  expect(new Set(roster.map(m => m.id)).size).toBe(90)
  expect(roster.every(m => m.region === 'England')).toBe(true)
})

test('the basic user persona is first, so the seed still gives her work', () => {
  expect(roster[0]).toMatchObject({ id: layer.PERSONAS['basic-user'].id, name: layer.PERSONAS['basic-user'].name })
})

test('people who already hold or decided work keep their ids', () => {
  const ids = roster.map(m => m.id)
  ;['cs-cw-02', 'cs-cw-10', 'cocs-cw-01', 'cocs-cw-04'].forEach(id => expect(ids).toContain(id))
})

test('pickers list the admin user first, then everyone A to Z, without reordering the roster', () => {
  const before = roster.map(m => m.id)
  const you = { id: 'cs-tl-01', name: 'Rachel Adams (you)' }
  const order = layer.pickerOrder(roster, you)
  expect(order[0]).toBe(you)
  const names = order.slice(1).map(m => m.name)
  expect(names).toEqual(names.slice().sort((a, b) => a.localeCompare(b)))
  expect(roster.map(m => m.id)).toEqual(before)
})
