// ============================================
// ALLOCATION LIST VIEW
// ============================================
//
// One place that turns a workflow's *declared* list shape into the concrete
// per-request structure the shared tabs component renders.
//
// Every v3 allocation journey — certificates of compliance and each
// cdp-migration workflow — draws its list table from
// `app/views/v3/shared/allocation/submissions-tabs.njk`. That component takes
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
      downloadable: !!spec.downloadable
    })
  })

  return tabs
}

module.exports = { columnsForTab, buildTabs, resolveSortValue }
