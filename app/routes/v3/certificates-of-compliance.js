// ============================================
// CERTIFICATES OF COMPLIANCE ROUTES
// ============================================
// The early exploration list variants and action pages that used to be served
// here are archived as static HTML in views/v3/archive/ (see routes/v3/index.js).
// What is left is the one live page this module still serves: the main
// task-filters variant, which builds its list from the shared context below.
// ============================================

const certificatesData = require('../../lib/data/current-shape').certificates
var teamConfig = require('../../data/team-config.json')
const { getObligationStatus, isAutoAcceptCandidate, getMaterialBreakdown, getObligationPercent } = require('../../lib/coc-utils')
const { buildPagination } = require('../../lib/registration-filtering')
const {
  getCocFilterValues,
  filterCocCertificates,
  hasActiveCocFilters
} = require('../../lib/coc-filtering')

const version = 'v3'

// ============================================
// HELPER: Get all certificates with enriched data
// ============================================

/**
 * Build a single combined list of all organisations with their
 * certificate, obligation, and review data merged.
 *
 * @param {object} allCerts - Certificates keyed by orgId from certificates.json
 * @param {object} sessionOverrides - Session status overrides
 * @param {boolean} scenarioActive - Whether late submissions scenario is active
 * @returns {Array} Enriched certificate array
 */
function getAllCertificates (allCerts, sessionOverrides, scenarioActive) {
  var overrides = sessionOverrides || {}
  var certs = Object.values(allCerts)

  // Scenario mode: convert up to 2 "Not submitted" certs to "Late"
  if (scenarioActive) {
    var notSubmitted = certs.filter(c => c.submissionStatus === 'Not submitted')
    var lateConverts = []
    for (var i = 0; i < Math.min(2, notSubmitted.length); i++) {
      lateConverts.push(Object.assign({}, notSubmitted[i], {
        submissionStatus: 'Late',
        submissionDate: '3 February 2026'
      }))
    }
    certs = certs.map(function (c) {
      var replaced = lateConverts.find(function (ns) { return ns.orgId === c.orgId })
      return replaced || c
    })
  }

  // Apply session overrides (actioned certificates)
  certs = certs.map(function (c) {
    var override = overrides[c.orgId]
    if (override) {
      return Object.assign({}, c, {
        reviewStatus: override.reviewStatus,
        reviewedBy: override.reviewedBy || c.reviewedBy,
        reviewDate: override.actionDate || c.reviewDate
      })
    }
    return c
  })

  // Enrich each certificate
  return certs.map(cert => {
    var rawObligationStatus = getObligationStatus(cert.materials)
    // Submitted/Late certs: partial collapses to not-met (either met or not met)
    // Not submitted certs: partial is valid (shows in-progress PRN acquisition)
    var obligationStatus
    if (cert.submissionStatus === 'Not submitted') {
      obligationStatus = rawObligationStatus
    } else {
      obligationStatus = rawObligationStatus === 'partial' ? 'not-met' : rawObligationStatus
    }
    var autoAccept = isAutoAcceptCandidate(cert)
    var breakdown = getMaterialBreakdown(cert.materials)
    var metCount = breakdown.filter(m => m.status === 'met').length
    var totalCount = breakdown.length
    var materialsSummary = totalCount > 0 ? metCount + ' of ' + totalCount + ' met' : ''

    var obligationPercent = getObligationPercent(breakdown, obligationStatus)

    return Object.assign({}, cert, {
      obligationStatus: obligationStatus,
      isAutoAccept: autoAccept,
      materialsSummary: materialsSummary,
      obligationPercent: obligationPercent
    })
  })
}

// ============================================
// HELPER: Get all regulators from team config
// ============================================

function getAllRegulators () {
  var regulators = []
  var seen = {}
  for (var teamKey in teamConfig.teams) {
    var team = teamConfig.teams[teamKey]
    for (var roleKey in team.members) {
      var members = team.members[roleKey]
      for (var i = 0; i < members.length; i++) {
        if (!seen[members[i].id]) {
          regulators.push({ name: members[i].name, id: members[i].id })
          seen[members[i].id] = true
        }
      }
    }
  }
  return regulators
}

function registerCocRoutes (router) {
  const baseRedirect = '/' + version + '/certificates-of-compliance/main/certificates--task-filters'
  const itemsPerPage = 50

  // ============================================
  // SHARED: Build list page render context
  // Used by the main list page and all design variants —
  // all variants receive identical data, only presentation differs.
  // ============================================
  function buildListPageContext (req, targetBasePath) {
    // Scenario mode toggle
    if (req.query.scenario === 'late-submissions') {
      req.session.data['coc-scenario-late'] = true
    }
    if (req.query.scenario === 'clear') {
      delete req.session.data['coc-scenario-late']
    }
    var scenarioActive = req.session.data['coc-scenario-late'] || false

    const allCerts = certificatesData.certificates || {}
    var sessionOverrides = req.session.data['coc-status-overrides'] || {}
    var regulators = getAllRegulators()
    var regMap = {}
    regulators.forEach(function (r) { regMap[r.id] = r.name })

    // Build combined data
    var allData = getAllCertificates(allCerts, sessionOverrides, scenarioActive)

    // Seed allocations on first visit
    if (req.session.data['v3-coc-allocations'] === undefined) {
      var allocations = {}
      var submittedCerts = allData.filter(c => c.submissionStatus !== 'Not submitted' && c.reviewStatus === 'Pending')
      var seedCount = Math.min(6, submittedCerts.length)
      for (var si = 0; si < seedCount; si++) {
        allocations[submittedCerts[si].orgId] = regulators[si % 3].id
      }
      req.session.data['v3-coc-allocations'] = allocations
    }

    // Enrich with allocation data
    var currentAllocations = req.session.data['v3-coc-allocations'] || {}
    allData = allData.map(function (cert) {
      var regId = currentAllocations[cert.orgId]
      return Object.assign({}, cert, {
        assignedTo: regId ? (regMap[regId] || null) : null,
        assignedToId: regId || null
      })
    })

    // Apply filters
    const filterValues = getCocFilterValues(req.session.data || {})
    var tabData = filterCocCertificates(allData, filterValues)
    var hasFilters = hasActiveCocFilters(filterValues)
    var totalItems = tabData.length
    var totalUnfiltered = allData.length

    // Summary counts (before filtering)
    var notSubmittedCount = allData.filter(c => c.submissionStatus === 'Not submitted').length
    var pendingCount = allData.filter(c => c.reviewStatus === 'Pending' && c.submissionStatus !== 'Not submitted').length
    var completedCount = allData.filter(c => c.reviewStatus === 'Accepted' || c.reviewStatus === 'Cancelled').length

    // Check for assignment success banner
    var justAssigned = req.session.data['coc-just-assigned']
    if (justAssigned) {
      delete req.session.data['coc-just-assigned']
    }

    // Pagination
    var resolvedBase = targetBasePath || baseRedirect
    const totalPages = Math.ceil(totalItems / itemsPerPage) || 1
    const currentPage = Math.max(1, Math.min(parseInt(req.query.page) || 1, totalPages))
    const startIndex = (currentPage - 1) * itemsPerPage
    const paginatedData = tabData.slice(startIndex, startIndex + itemsPerPage)
    const pagination = buildPagination(currentPage, totalPages, resolvedBase)

    return {
      version: version,
      tabData: paginatedData,
      hasFilters: hasFilters,
      pagination: pagination,
      currentPage: currentPage,
      totalPages: totalPages,
      totalItems: totalItems,
      totalUnfiltered: totalUnfiltered,
      notSubmittedCount: notSubmittedCount,
      pendingCount: pendingCount,
      completedCount: completedCount,
      scenarioActive: scenarioActive,
      regulators: regulators,
      justAssigned: justAssigned
    }
  }

  // ============================================
  // GET: main task-filters variant
  // URL: /v3/certificates-of-compliance/main/certificates--task-filters
  // Builds its list from the shared context above so it is viewable from the
  // main variants modal without duplicating buildListPageContext.
  // ============================================
  var mvpTaskFiltersPath = '/certificates-of-compliance/main/certificates--task-filters'
  var mvpTaskFiltersTemplate = version + '/certificates-of-compliance/main/certificates--task-filters'

  router.get(mvpTaskFiltersPath, function (req, res) {
    try {
      var segment = req.session.data['coc-task-segment'] || 'all'

      delete req.session.data['coc-submission-status']
      delete req.session.data['coc-review-status']

      if (segment === 'awaiting-review') {
        req.session.data['coc-review-status'] = 'Pending'
        req.session.data['coc-submission-status'] = ['Submitted', 'Late']
      } else if (segment === 'not-yet-submitted') {
        req.session.data['coc-submission-status'] = 'Not submitted'
      } else if (segment === 'submitted-late') {
        req.session.data['coc-submission-status'] = 'Late'
      } else if (segment === 'completed') {
        req.session.data['coc-review-status'] = ['Accepted', 'Cancelled']
      }

      var context = buildListPageContext(req, '/' + version + mvpTaskFiltersPath)
      context.activeSegment = segment
      res.render(mvpTaskFiltersTemplate, context)
    } catch (error) {
      console.error('Error in main certificates--task-filters route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  router.post(mvpTaskFiltersPath, function (req, res) {
    res.redirect('/' + version + mvpTaskFiltersPath)
  })

}

module.exports = {
  registerCocRoutes
}
