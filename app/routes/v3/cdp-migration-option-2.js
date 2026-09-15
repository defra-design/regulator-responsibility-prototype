// ============================================
// CDP MIGRATION — OPTION 2: CSoC TEMPLATE, NO ALLOCATION
// ============================================
//
// Option 2 moves each section onto the certificates and statements of
// compliance page template, without allocation. Its first page is the
// certificates list itself, copied from certificates-of-compliance/main/.
//
// The list reads the same data as main, through main's own helper, so the two
// cannot count differently. Only the links change: every row that would open a
// main/ page opens the option-2 page of the same name instead, so a walkthrough
// never drops out of the option.
//
// Load order: main's helper is filled in when registerMainCocRoutes runs, so
// this file must register after it in app/routes/v3/index.js (it does). The
// helper is only called at request time, by which point both have registered.
//
// Session: the list reads main's `mvp-coc-*` keys — accepting a certificate in
// main shows here. Option 2 has no actions of its own yet. When they are ported
// in, give them their own session prefix so the option stays isolated.
//
// Exports: registerCdpMigrationOption2Routes
// ============================================

var mainCoc = require('./main-coc')

var version = 'v3'
var BASE = '/cdp-migration/option-2'
var VIEW = version + BASE

var MAIN_PAGES = '/certificates-of-compliance/main/'
var OPTION_PAGES = BASE + '/certificates-of-compliance/'

function repointRows (rows) {
  return (rows || []).map(function (row) {
    if (!row.viewUrl) return row
    return Object.assign({}, row, { viewUrl: row.viewUrl.replace(MAIN_PAGES, OPTION_PAGES) })
  })
}

function registerCdpMigrationOption2Routes (router) {
  router.get(BASE + '/certificates-of-compliance/certificates', function (req, res) {
    var data = mainCoc.helpers.getSimplifiedTabsData(req)

    ;['pendingTab', 'acceptedTab', 'cancelledTab', 'notSubmittedTab'].forEach(function (key) {
      data[key] = Object.assign({}, data[key], { data: repointRows(data[key].data) })
    })
    data.searchResults = repointRows(data.searchResults)

    res.render(VIEW + '/certificates-of-compliance/certificates', data)
  })
}

module.exports = { registerCdpMigrationOption2Routes }
