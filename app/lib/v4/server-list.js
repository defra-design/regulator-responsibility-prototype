/**
 * Server-side sorting and paging for a v4 list tab.
 *
 * The defra-internal-frontend package's sorting column header and pagination
 * are links that reload the page, so the route does what the browser used to:
 * it reads `sort=column[direction]` and `page=N` from the query, sorts the
 * active tab's rows and hands the template one page of them.
 *
 * Used by the v4 approved people, registration, packaging data and
 * certificates lists (brief
 * briefs/2026-11-23-use-defra-internal-frontend-components.md, step 3).
 */
const PAGE_SIZE = 20

// "organisation[desc]" -> { column: 'organisation', direction: 'desc' }, or
// null when the column is not one of this list's.
function parseSort (value, columns) {
  const match = /^([a-zA-Z0-9-]+)\[(asc|desc)\]$/.exec(String(value || ''))
  // Own keys only: "constructor" is on every object and is not a column.
  return match && Object.prototype.hasOwnProperty.call(columns, match[1]) ? { column: match[1], direction: match[2] } : null
}

const NUMBER = /^-?\d+(\.\d+)?$/

function compare (a, b) {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  // "85" before "100", as the browser's sortable table compared numbers.
  if (NUMBER.test(a) && NUMBER.test(b)) return Number(a) - Number(b)
  return String(a === undefined || a === null ? '' : a).localeCompare(String(b === undefined || b === null ? '' : b))
}

// Ties go A to Z by name whichever way the column is sorted, as the lists did
// before (tests/routes/v4-sort.test.js).
function sortRows (rows, sort, columns, nameOf) {
  const valueOf = columns[sort.column]
  const way = sort.direction === 'desc' ? -1 : 1
  return rows.slice().sort(function (a, b) {
    return way * compare(valueOf(a), valueOf(b)) || compare(nameOf(a), nameOf(b))
  })
}

/**
 * @param {object[]} rows      the active tab's rows, already in their default order
 * @param {object} query       req.query
 * @param {object} opts
 *   columns      { key: row => value } for every sortable column
 *   nameOf       row => the name ties are broken by
 *   defaultSort  { column, direction } the rows arrive in, so its header shows the arrow
 *   baseUrl      the list's URL with its tab, containing a "?": the package adds "&sort=" and "&page="
 * @returns {{ rows, sort, pagination }}
 */
function serverList (rows, query, opts) {
  const asked = parseSort(query.sort, opts.columns)
  const sorted = asked ? sortRows(rows, asked, opts.columns, opts.nameOf) : rows
  const sort = asked || opts.defaultSort
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE))
  // A page past the end, or not a number, opens the nearest real page.
  const currentPage = Math.min(Math.max(parseInt(query.page, 10) || 1, 1), totalPages)
  const sortQuery = asked ? '&sort=' + asked.column + '[' + asked.direction + ']' : ''
  return {
    rows: sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    sort: { column: sort.column, direction: sort.direction, baseUrl: opts.baseUrl },
    pagination: { currentPage: currentPage, totalPages: totalPages, baseUrl: opts.baseUrl + sortQuery }
  }
}

// The rows sorted by `sort=column[direction]`, or as they came when it names
// no column: a list's report follows the sort on screen.
function sortBy (rows, value, columns, nameOf) {
  const asked = parseSort(value, columns)
  return asked ? sortRows(rows, asked, columns, nameOf) : rows
}

module.exports = { serverList, sortBy, parseSort, PAGE_SIZE }
