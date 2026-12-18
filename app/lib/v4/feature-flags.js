// The home page feature flag grid: a feature on or off per v4 workflow
// (briefs/2026-12-15-feature-flag-grid.md). Each cell is one session key,
// ff-<row>-<workflow>, 'on' or 'off'; missing means off. The rows and the
// workflows each is built on are in app/data/v4-feature-flags.json.

var FLAGS = require('../../data/v4-feature-flags.json')
var PAGE_WIDTH_KEY = 'a21-page-width'
var AREA_KEY = 'a21-area'

function key (row, wf) { return 'ff-' + row + '-' + wf }

function available (row, wf) {
  return FLAGS.rows.some(function (r) { return r.id === row && r.workflows.indexOf(wf) !== -1 })
}

function isOn (data, row, wf) {
  return available(row, wf) && (data || {})[key(row, wf)] === 'on'
}

function eachCell (fn) {
  FLAGS.rows.forEach(function (r) { r.workflows.forEach(function (wf) { fn(r, wf, key(r.id, wf)) }) })
}

// The chosen area is shared by registration and packaging data: forgotten
// only when the area filter is off on both (S33).
function forgetAreaIfOff (data) {
  if (!isOn(data, 'area-filter', 'registration') && !isOn(data, 'area-filter', 'packaging-data')) delete data[AREA_KEY]
}

// Old URL switches first, each setting every workflow its row reaches
// (S21–S25, S31a), then any grid key in the same URL, which wins (S26). A grid
// value other than 'on' is off (S28). Only the query is read, so an old key
// the kit left in the session changes nothing later.
function applyQuery (data, query) {
  var changed = false
  FLAGS.rows.forEach(function (r) {
    var v = query[r.from.key]
    var to = v === r.from.on ? 'on' : (r.from.off && v === r.from.off ? 'off' : null)
    if (to) { r.workflows.forEach(function (wf) { data[key(r.id, wf)] = to }); changed = true }
  })
  eachCell(function (r, wf, k) {
    if (query[k] !== undefined) { data[k] = [].concat(query[k]).indexOf('on') !== -1 ? 'on' : 'off'; changed = true }
  })
  if (changed) forgetAreaIfOff(data)
}

// The grid's form: every cell is written, ticked or not, as unticked boxes
// do not post.
function save (data, body) {
  eachCell(function (r, wf, k) { data[k] = [].concat(body[k] || []).indexOf('on') !== -1 ? 'on' : 'off' })
  data[PAGE_WIDTH_KEY] = [].concat(body[PAGE_WIDTH_KEY] || []).indexOf('wide') !== -1 ? 'wide' : 'standard'
  forgetAreaIfOff(data)
}

// An iteration link: every cell of one workflow's column on or off, the other
// columns untouched (briefs/2026-12-18-iteration-links.md). False when there
// is no such iteration.
function applyIteration (data, workflow, id) {
  var iteration = FLAGS.iterations.filter(function (i) { return i.workflow === workflow && i.id === id })[0]
  if (!iteration) return false
  eachCell(function (r, wf, k) { if (wf === workflow) data[k] = iteration.on.indexOf(r.id) !== -1 ? 'on' : 'off' })
  return true
}

// What the home page grid draws: each row's cells in workflow order, null
// where the feature is not built.
function grid (data) {
  return {
    workflows: FLAGS.workflows,
    rows: FLAGS.rows.map(function (r) {
      return {
        group: r.group,
        label: r.label,
        hint: r.hint,
        cells: FLAGS.workflows.map(function (w) {
          return r.workflows.indexOf(w.id) === -1 ? null : { name: key(r.id, w.id), workflow: w.label, checked: isOn(data, r.id, w.id) }
        })
      }
    }),
    pageWidthWide: data[PAGE_WIDTH_KEY] === 'wide'
  }
}

// Every request: old switches and grid keys in the URL, then the grid for
// the home page.
function middleware (req, res, next) {
  if (!req.session || !req.session.data) return next()
  applyQuery(req.session.data, req.query || {})
  res.locals.featureFlagGrid = grid(req.session.data)
  // Templates ask ffOn('history', 'registration'), read when the page renders.
  res.locals.ffOn = function (row, wf) { return isOn(req.session.data, row, wf) }
  next()
}

module.exports = { key: key, isOn: isOn, available: available, applyQuery: applyQuery, save: save, applyIteration: applyIteration, grid: grid, middleware: middleware, FLAGS: FLAGS }
