// ============================================================
// Basic-user homepage
//
// A single landing page for a basic-role user (EA caseworker, cs-cw-01) that
// aggregates all outstanding work assigned to them across every process —
// approved/delegated people, registration, packaging data and certificates of
// compliance — plus a producer search that jumps to the single producer view.
//
// Two design options are served side by side for comparison:
//   Option 1  /caseworking/homepage/combined     — one consistent table
//   Option 2  /caseworking/homepage/by-process    — a tab per process
//
// The assigned items come straight from each process's own allocation module
// (via its exported getCaseworkerActiveItems), so counts match what the user
// sees on each caseworker listing page and the same session allocation state
// is reused.
// ============================================================

var version = 'v3'

// Each module exports getCaseworkerActiveItems under its own object; alias on
// require so the four can be composed here.
var { getCaseworkerActiveItems: getRegItems } = require('./manage-registration-allocation')
var { getCaseworkerActiveItems: getPkgItems } = require('./manage-packaging-data-allocation')
var { getCaseworkerActiveItems: getEnrolItems } = require('./manage-enrolment-allocation')
var { getCaseworkerActiveItems: getCocItems } = require('./allocation')

// The basic-user persona — matches the caseworker persona used by every
// allocation module so the assigned items resolve to the same pile.
var CASEWORKER = {
  id: 'cs-cw-01',
  name: 'Sarah Sheridan',
  role: 'caseworker',
  team: 'compliance-schemes',
  teamLabel: 'Environment Agency',
  roleLabel: 'Caseworker'
}

// Oldest-first (most overdue work at the top); undated items sort last.
function byDateAsc (a, b) {
  var ai = a.dateIso || '9999-99-99'
  var bi = b.dateIso || '9999-99-99'
  if (ai !== bi) return ai.localeCompare(bi)
  return (a.orgName || '').localeCompare(b.orgName || '')
}

function gatherItems (req) {
  var id = CASEWORKER.id
  return []
    .concat(getEnrolItems(req, id, version))
    .concat(getRegItems(req, id, version))
    .concat(getPkgItems(req, id, version))
    .concat(getCocItems(req, id, version))
}

function registerBasicUserHomepageRoutes (router) {
  // The homepage is a basic-user view, so sign the user in as the caseworker
  // persona on entry (matches each listing page's applyPersonaForJourney).
  function applyCaseworker (req) {
    req.session.data['currentUser'] = CASEWORKER
  }

  // Option 1 — one combined table.
  router.get('/caseworking/homepage/combined', function (req, res) {
    applyCaseworker(req)
    var items = gatherItems(req).sort(byDateAsc)
    res.render(version + '/caseworking/homepage/combined', {
      version: version,
      items: items,
      totalCount: items.length
    })
  })

  // Option 2 — a tab per process, opening the first tab that holds work.
  router.get('/caseworking/homepage/by-process', function (req, res) {
    applyCaseworker(req)
    var all = gatherItems(req)

    var groups = [
      { key: 'enrolment', label: 'Approved and delegated people', dateHeader: 'Application date', showOrgId: false, showReference: false, showSubType: true, subTypeHeader: 'Type', items: [] },
      { key: 'registration', label: 'Registration', dateHeader: 'Date submitted', showOrgId: true, showReference: true, showSubType: false, items: [] },
      { key: 'packaging', label: 'Packaging data', dateHeader: 'Date submitted', showOrgId: true, showReference: true, showSubType: false, items: [] },
      { key: 'coc', label: 'Certificates of compliance', dateHeader: 'Date submitted', showOrgId: true, showReference: false, showSubType: false, items: [] }
    ]

    var byKey = {}
    groups.forEach(function (g) { byKey[g.key] = g })
    all.forEach(function (it) { if (byKey[it.processKey]) byKey[it.processKey].items.push(it) })
    groups.forEach(function (g) {
      g.items.sort(byDateAsc)
      g.count = g.items.length
    })

    // Default-open the first tab that has assigned submissions.
    var firstWithItems = groups.filter(function (g) { return g.count > 0 })[0]
    var activeGroup = firstWithItems ? firstWithItems.key : groups[0].key

    res.render(version + '/caseworking/homepage/by-process', {
      version: version,
      groups: groups,
      activeGroup: activeGroup,
      totalCount: all.length
    })
  })
}

module.exports = { registerBasicUserHomepageRoutes }
