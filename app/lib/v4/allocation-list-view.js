// ============================================
// ALLOCATION LIST VIEW
// ============================================
//
// v4's own copy, forked from app/lib/allocation-list-view.js on 16 Oct 2026 so v4 can change
// allocation without touching v3. "v3" below means where this came from; the
// templates it names are v4's copies in app/views/v4/includes/allocation/.
//
// One place that turns a workflow's *declared* list shape into the concrete
// per-request structure the shared tabs component renders.
//
// Every v3 allocation journey — certificates of compliance and each
// caseworking workflow — draws its list table from
// `app/views/v3/includes/allocation/submissions-tabs.njk`. That component takes
// no workflow knowledge of its own: it iterates a `columns` array and a `tabs`
// array built here. Adding a workflow is a config entry, not a new template,
// so the table markup cannot drift between workflows.
//
// A column spec (see app/lib/allocation-workflows.js for the real ones):
//
//   {
//     key:        'date',            // matches a tab's sortColumn
//     kind:       'date',            // how the cell renders — see the tabs component
//     label:      'Date submitted',  // header text
//     ariaSort:   true,              // render aria-sort on the header
//     tabs:       ['mine'],          // render only on these tabs (optional)
//     omitTabs:   ['not-submitted'], // never render on these tabs (optional)
//     noSortTabs: ['not-submitted'], // render, but not sortable, on these tabs (optional)
//     sortValue:  { ... }            // how to derive data-sort-value — see below
//   }
//
// A sortValue spec resolves in this order:
//   always      first truthy of these row fields, whatever the tab sorts on
//   whenActive  first truthy of these, but only when this column IS the tab's
//               sort column
//   fallback    { field, filter, or } — the value when nothing above matched
//   binary      { field, equals } — '1' when row[field] === equals, else '0'
// Omit sortValue entirely and the cell carries no data-sort-value attribute.
//
// Exports: columnsForTab, buildTabs
// ============================================

var serverListLib = require('./server-list')

// Filters a sort value can carry. Kept to the two the tables actually use —
// anything else belongs in the route that built the row.
var SORT_FILTERS = {
  lower: function (v) { return String(v).toLowerCase() },
  isoDate: function (v) {
    var d = new Date(v)
    if (isNaN(d.getTime())) return ''
    return d.getFullYear() + '-' +
      String(d.getMonth() + 1).padStart(2, '0') + '-' +
      String(d.getDate()).padStart(2, '0')
  }
}

// Which columns a given tab shows. A column with `tabs` appears only on those
// tabs; a column with `omitTabs` appears everywhere except those.
function columnsForTab (columns, tabId) {
  return (columns || []).filter(function (col) {
    if (col.tabs && col.tabs.indexOf(tabId) === -1) return false
    if (col.omitTabs && col.omitTabs.indexOf(tabId) !== -1) return false
    return true
  })
}

function firstTruthy (row, fields) {
  if (!fields) return null
  for (var i = 0; i < fields.length; i++) {
    if (row[fields[i]]) return row[fields[i]]
  }
  return null
}

// Resolve one cell's data-sort-value. Returns null when the column declares no
// sort value, which the template reads as "render no attribute at all".
function resolveSortValue (row, col, isActiveSort) {
  var spec = col.sortValue
  if (!spec) return null

  if (spec.binary) {
    return row[spec.binary.field] === spec.binary.equals ? '1' : '0'
  }

  var picked = firstTruthy(row, spec.always)
  if (picked === null && isActiveSort) {
    picked = firstTruthy(row, spec.whenActive)
  }
  if (picked !== null) return String(picked)

  var fb = spec.fallback
  if (!fb) return ''
  var value = fb.field ? row[fb.field] : fb.value
  if (!value) return fb.or !== undefined ? fb.or : ''
  if (fb.filter && SORT_FILTERS[fb.filter]) return SORT_FILTERS[fb.filter](value)
  return String(value)
}

// Stamp every row in a tab with the sort values its visible columns need.
// Rows are copied rather than mutated: the same record can appear in more than
// one tab (a pending case assigned to you sits in both "Pending" and "Assigned
// to me") and each tab sorts on a different column.
function stampRows (rows, columns, sortColumn) {
  return (rows || []).map(function (row) {
    var values = {}
    columns.forEach(function (col) {
      var value = resolveSortValue(row, col, col.key === sortColumn)
      if (value !== null) values[col.key] = value
    })
    return Object.assign({}, row, { sortValues: values })
  })
}

// Build the per-request tab array the shared component renders.
//
//   tabSpecs  the workflow's declared tabs — wf.tabs for an admin list,
//             wf.ownWorkTabs for a basic user's "Your tasks" view
//   columns   the column set for this request (the certificates list swaps its
//             middle columns by producer type)
//   data      the route's locals: each tab's declared dataKey/countKey resolve
//             against this (e.g. `pendingTab`, `pendingCount`)
//   opts      { labels } to override a tab's summary/caption/empty copy
//
// A declared tab whose data is absent is dropped, which is how the "Assigned to
// me" tab disappears on journeys that do not have one.
function buildTabs (tabSpecs, columns, data, opts) {
  var options = opts || {}
  var tabs = []

  ;(tabSpecs || []).forEach(function (spec) {
    var tabData = data[spec.dataKey]
    if (!tabData) return

    var cols = columnsForTab(columns, spec.id)
    var count = spec.countKey && data[spec.countKey] !== undefined
      ? data[spec.countKey]
      : tabData.count

    tabs.push({
      id: spec.id,
      label: spec.label,
      count: count,
      rows: stampRows(tabData.data, cols, spec.sortColumn),
      columns: cols,
      sortColumn: spec.sortColumn,
      sortDir: spec.sortDir || 'ascending',
      // Copy that changes per journey (the basic user's "Your tasks" wording)
      // is passed through by the route rather than hard-coded here.
      summaryText: (options.labels && options.labels[spec.id + 'Summary']) || spec.summaryText,
      captionText: (options.labels && options.labels[spec.id + 'Caption']) || spec.captionText,
      emptyText: (options.labels && options.labels[spec.id + 'Empty']) || spec.emptyText,
      // An optional line under the count, saying what the tab holds.
      descriptionText: (options.labels && options.labels[spec.id + 'Description']) || null,
      // What the tab's buttons act on, for screen readers, where the caption
      // does not read as that on its own.
      buttonObject: spec.buttonObject || null,
      downloadable: !!spec.downloadable,
      // No selection or allocation actions on this tab, whatever the page allows.
      readOnly: !!spec.readOnly,
      // Rows nobody holds have nothing to unassign.
      noUnassign: !!spec.noUnassign,
      // Rows somebody holds can only be unassigned.
      unassignOnly: !!spec.unassignOnly,
      // Optional: more than one table in the panel, each a { id, heading,
      // data } of its own, sorted as the tab is. columnsFrom shows the columns
      // another tab would (e.g. 'mine', which has no Assigned to).
      sections: tabData.sections ? tabData.sections.map(function (sec) {
        var secCols = columnsForTab(columns, sec.columnsFrom || spec.id)
        return Object.assign({}, sec, {
          count: sec.data.length,
          rows: stampRows(sec.data, secCols, spec.sortColumn),
          columns: secCols,
          sortColumn: spec.sortColumn,
          sortDir: spec.sortDir || 'ascending',
          captionText: sec.heading
        })
      }) : null
    })
  })

  return tabs
}

// Everything a list page needs beyond the rows themselves. Routes call this
// rather than assembling the locals by hand, so a component that starts reading
// a new value gets it on every workflow at once.
//
//   wf     the workflow config
//   data   the route's locals so far (tab data, workload rows, counts)
//   opts   { columns, tabSpecs, subNavValue, base, journeyBase, labels,
//            extraTable }
function buildListLocals (wf, data, opts) {
  var o = opts || {}
  var columns = o.columns || wf.columns
  var subNavValue = o.subNavValue

  var locals = {
    wf: wf,
    listTabs: buildTabs(o.tabSpecs || wf.tabs, columns, data, { labels: o.labels }),
    searchColumns: o.searchColumns || wf.searchColumns,
    listHeading: wf.listHeading,
    listCaption: wf.listCaption,
    headlineHeading: wf.headlineHeading,
    subNavValue: subNavValue,
    distributeHref: wf.distributeHref ? wf.distributeHref(o.base, subNavValue) : null,
    assignCountBase: o.base ? o.base + '/admin-user/assign-count' : null,
    extraTable: null
  }

  // The second, read-only table under the "Assigned to me" tab renders through
  // the same cells, so its rows need sort values too — with no active sort
  // column, because that table is never re-sorted.
  if (o.extraTable) {
    locals.extraTable = Object.assign({}, o.extraTable, {
      rows: stampRows(o.extraTable.rows, columnsForTab(columns, 'mine'), 'none')
    })
  }

  // Column totals for the Team workload table, keyed by the panel's own column
  // keys — a column added to the workflow config gets its total for free. They
  // are pre-computed because a per-loop {% set %} total does not survive a
  // Nunjucks for-loop.
  if (data.caseworkerAllocations) {
    locals.workloadTotals = {}
    ;(wf.workloadColumns || []).forEach(function (col) {
      locals.workloadTotals[col.key] = data.caseworkerAllocations.reduce(function (sum, cw) {
        return sum + (cw[col.key] || 0)
      }, 0) + ((data.myAllocation && data.myAllocation[col.key]) || 0)
    })
  }

  return locals
}

// The defra-internal-frontend package's sorting and pagination (brief
// 2026-11-23, step 3): the active tab sorted by the column the reader chose,
// from the same sort values the browser's sortable table used, and cut to one
// page. A tab of several tables (tab.sections) sorts each one and pages none.
// Sets tab.sort and tab.pagination for the template, and returns the
// pagination: the package's pagination template reads it as a page-level
// `pagination`, which a {% set %} inside a macro cannot provide.
//
//   tabs       listTabs, from buildListLocals
//   activeTab  the tab on screen
//   query      req.query
//   baseUrl    the list's URL with its tab, containing a "?"
//   nameField  the row field ties are broken by, A to Z
function sortAndPageTab (tabs, activeTab, query, baseUrl, nameField) {
  var tab = (tabs || []).filter(function (t) { return t.id === activeTab })[0]
  if (!tab) return
  var nameOf = function (row) { return row[nameField || 'orgName'] }
  var defaultSort = { column: tab.sortColumn, direction: tab.sortDir === 'descending' ? 'desc' : 'asc' }

  if (tab.sections) {
    tab.sections.forEach(function (sec) {
      var columns = sortableColumns(sec.columns, tab.id)
      sec.rows = serverListLib.sortBy(sec.rows, query.sort, columns, nameOf)
      sec.sort = Object.assign({}, serverListLib.parseSort(query.sort, columns) || defaultSort, { baseUrl: baseUrl })
    })
    return
  }

  var list = serverListLib.serverList(tab.rows, query, {
    columns: sortableColumns(tab.columns, tab.id),
    nameOf: nameOf,
    defaultSort: defaultSort,
    baseUrl: baseUrl
  })
  tab.rows = list.rows
  tab.sort = list.sort
  tab.pagination = list.pagination
  return list.pagination
}

// { key: row => sort value } for each column a reader can sort on this tab.
function sortableColumns (columns, tabId) {
  var out = {}
  ;(columns || []).forEach(function (col) {
    if (!col.ariaSort || (col.noSortTabs && col.noSortTabs.indexOf(tabId) !== -1)) return
    out[col.key] = function (row) { return resolveSortValue(row, col, true) }
  })
  return out
}

module.exports = { columnsForTab, buildTabs, stampRows, resolveSortValue, buildListLocals, sortAndPageTab }
