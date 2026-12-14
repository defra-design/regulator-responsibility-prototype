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

var allSubmissions = require('../../lib/data/current-shape').submissions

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

// A deduped list of searchable producers (by orgId) drawn from the raw
// submissions data — enough to resolve a search to the single producer view.
function loadOrgs () {
  var byId = {}
  allSubmissions.forEach(function (s) {
    if (!s.orgId || byId[s.orgId]) return
    byId[s.orgId] = { orgName: s.orgName, orgId: String(s.orgId), refNumber: s.refNumber || '' }
  })
  return Object.keys(byId).map(function (id) { return byId[id] })
}

// Read ?org-search= and return the term plus matching orgs (name / ID /
// reference substring), rendered inline beneath the search box.
function buildSearch (req) {
  var searchTerm = String(req.query['org-search'] || '').trim()
  var searchResults = []
  if (searchTerm) {
    var q = searchTerm.toLowerCase()
    searchResults = loadOrgs().filter(function (o) {
      return String(o.orgName || '').toLowerCase().indexOf(q) !== -1 ||
             String(o.orgId || '').toLowerCase().indexOf(q) !== -1 ||
             String(o.refNumber || '').toLowerCase().indexOf(q) !== -1
    }).sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })
  }
  return { searchTerm: searchTerm, searchResults: searchResults }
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
    res.render(version + '/caseworking/homepage/combined', Object.assign({
      version: version,
      pagePath: '/' + version + '/caseworking/homepage/combined',
      items: items,
      totalCount: items.length
    }, buildSearch(req)))
  })

  // Option 2 — a tab per process, opening the first tab that holds work.
  router.get('/caseworking/homepage/by-process', function (req, res) {
    applyCaseworker(req)
    var all = gatherItems(req)

    var groups = [
      { key: 'enrolment', label: 'Approved people', dateHeader: 'Application date', showOrgId: false, showReference: false, showSubType: true, subTypeHeader: 'Type', items: [] },
      { key: 'registration', label: 'Registration', dateHeader: 'Date submitted', showOrgId: true, showReference: true, showSubType: false, items: [] },
      // Packaging data has no reference number — mirrors the v1
      // packaging-data-submissions listing: org (+ type), org ID, date
      // submitted, submission period, status.
      { key: 'packaging', label: 'Packaging data', dateHeader: 'Date submitted', showOrgId: true, showReference: false, showSubType: false, showTypeSubLabel: true, showPeriod: true, items: [] },
      // CoC mirrors the basic-user certificates listing: adds Recycling
      // obligations + Percentage met columns.
      { key: 'coc', label: 'Certificates of compliance', dateHeader: 'Date submitted', showOrgId: true, showReference: false, showSubType: false, showObligation: true, items: [] }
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

    res.render(version + '/caseworking/homepage/by-process', Object.assign({
      version: version,
      pagePath: '/' + version + '/caseworking/homepage/by-process',
      groups: groups,
      activeGroup: activeGroup,
      totalCount: all.length
    }, buildSearch(req)))
  })

  // Option 3 — grouped by producer. Every assigned submission for a producer
  // sits together under one heading, so the user can jump straight to the
  // single producer page or to any individual submission.
  router.get('/caseworking/homepage/by-producer', function (req, res) {
    applyCaseworker(req)
    var all = gatherItems(req)

    // Group items by producer name. The mock data reuses one org name across
    // several orgIds, so grouping by orgId would split a single producer into
    // multiple cards; the name is the stable producer identity. The first
    // item's orgId is the representative deep-link to the producer page.
    var byKey = {}
    var order = []
    all.forEach(function (it) {
      var key = (it.orgName || '').trim().toLowerCase()
      if (!byKey[key]) {
        byKey[key] = {
          orgName: it.orgName,
          orgId: it.orgId || '',
          producerHref: it.orgId ? ('/' + version + '/caseworking/producer-view/version-1?orgId=' + encodeURIComponent(it.orgId)) : null,
          items: []
        }
        order.push(key)
      }
      byKey[key].items.push(it)
    })

    // Each producer's submissions oldest-first; producers sorted A–Z by name.
    var producers = order.map(function (k) { return byKey[k] })
    producers.forEach(function (p) {
      p.items.sort(byDateAsc)
      p.count = p.items.length
    })
    producers.sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

    res.render(version + '/caseworking/homepage/by-producer', Object.assign({
      version: version,
      pagePath: '/' + version + '/caseworking/homepage/by-producer',
      producers: producers,
      producerCount: producers.length,
      totalCount: all.length
    }, buildSearch(req)))
  })
}

module.exports = { registerBasicUserHomepageRoutes }
