// Server-side sorting and paging for a v4 list tab.
const { serverList, sortBy, parseSort } = require('../../app/lib/v4/server-list')

const columns = { organisation: r => r.organisation.toLowerCase(), dateSubmitted: r => r.at }
const opts = { columns, nameOf: r => r.organisation, defaultSort: { column: 'dateSubmitted', direction: 'asc' }, baseUrl: '/list?tab=team' }
const rows = n => Array.from({ length: n }, (_, i) => ({ organisation: 'Org ' + String(i).padStart(2, '0'), at: '2026-01-' + String((i % 9) + 1).padStart(2, '0') }))
const names = list => list.rows.map(r => r.organisation)

test('with no sort the rows keep the order the route gave them', () => {
  const list = serverList(rows(3).reverse(), {}, opts)
  expect(names(list)).toEqual(['Org 02', 'Org 01', 'Org 00'])
  expect(list.sort).toEqual({ column: 'dateSubmitted', direction: 'asc', baseUrl: '/list?tab=team' })
})

test('a column sorts both ways', () => {
  expect(names(serverList(rows(3), { sort: 'organisation[desc]' }, opts))).toEqual(['Org 02', 'Org 01', 'Org 00'])
  expect(names(serverList(rows(3).reverse(), { sort: 'organisation[asc]' }, opts))).toEqual(['Org 00', 'Org 01', 'Org 02'])
})

test('ties go A to Z by name in both directions', () => {
  const tied = [{ organisation: 'Zenith', at: '2026-01-01' }, { organisation: 'Acme', at: '2026-01-01' }, { organisation: 'Bramble', at: '2026-02-01' }]
  expect(names(serverList(tied, { sort: 'dateSubmitted[asc]' }, opts))).toEqual(['Acme', 'Zenith', 'Bramble'])
  expect(names(serverList(tied, { sort: 'dateSubmitted[desc]' }, opts))).toEqual(['Bramble', 'Acme', 'Zenith'])
})

test('a column this list does not have is ignored', () => {
  expect(parseSort('password[asc]', columns)).toBeNull()
  expect(parseSort('organisation[sideways]', columns)).toBeNull()
  expect(parseSort('constructor[asc]', columns)).toBeNull()
  expect(names(serverList(rows(2), { sort: 'password[asc]' }, opts))).toEqual(['Org 00', 'Org 01'])
})

test('20 rows a page, and the page links keep the tab and the sort', () => {
  const list = serverList(rows(45), { sort: 'organisation[asc]', page: '3' }, opts)
  expect(names(list)).toEqual(['Org 40', 'Org 41', 'Org 42', 'Org 43', 'Org 44'])
  expect(list.pagination).toEqual({ currentPage: 3, totalPages: 3, baseUrl: '/list?tab=team&sort=organisation[asc]' })
})

test('a page past the end, or not a number, opens a real page', () => {
  expect(serverList(rows(45), { page: '99' }, opts).pagination.currentPage).toBe(3)
  expect(serverList(rows(45), { page: 'abc' }, opts).pagination.currentPage).toBe(1)
  expect(serverList(rows(45), { page: '-2' }, opts).pagination.currentPage).toBe(1)
})

test('an empty tab has one page and no rows', () => {
  const list = serverList([], {}, opts)
  expect(list.rows).toEqual([])
  expect(list.pagination.totalPages).toBe(1)
})

test('a report follows the sort on screen, and keeps its own order without one', () => {
  const all = rows(3)
  expect(sortBy(all, 'organisation[desc]', columns, r => r.organisation).map(r => r.organisation)).toEqual(['Org 02', 'Org 01', 'Org 00'])
  expect(sortBy(all, 'nonsense[asc]', columns, r => r.organisation)).toBe(all)
})
