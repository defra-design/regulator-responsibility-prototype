// ============================================
// CDP MIGRATION — OPTION 1: LIFT AND SHIFT
// ============================================
//
// Option 1 keeps the v0 page designs. Its registration list was ten hard-coded
// rows; it now shows the registration submissions the option 3 registration
// journey shows — the raw app/data/submissions.json, one row per registration
// submission — in the v0 table's columns.
//
// Read only: option 1 has no actions, so it has no session keys.
//
// Exports: registerCdpMigrationOption1Routes
// ============================================

var allSubmissions = require('../../data/submissions.json')

var version = 'v3'
var BASE = '/cdp-migration/option-1'
var VIEW = version + BASE

function submittedTime (sub) {
  return new Date((sub.date || '') + ' ' + (sub.time || '')).getTime() || 0
}

function registerCdpMigrationOption1Routes (router) {
  router.get(BASE + '/registration/manage-registration', function (req, res) {
    // Newest submission first, matching the Submitted column.
    var submissions = allSubmissions.slice().sort(function (a, b) {
      return submittedTime(b) - submittedTime(a)
    })

    res.render(VIEW + '/registration/manage-registration', {
      submissions: submissions
    })
  })
}

module.exports = { registerCdpMigrationOption1Routes }
