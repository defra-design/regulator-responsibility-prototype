// ============================================
// CERTIFICATES OF COMPLIANCE ROUTES
// ============================================
// Handles the CoC list page with a single combined table
// showing all organisations, their submission status,
// obligation status, and review status.
// ============================================

const { getVersion } = require('../../utils/route-utils')
const certificatesData = require('../../data/certificates.json')
const prnData = require('../../data/prn-obligations.json')
const slaConfig = require('../../data/sla-config.json')
var teamConfig = require('../../data/team-config.json')
const { getObligationStatus, isAutoApproveCandidate, getMaterialBreakdown, needsAttention } = require('../../lib/coc-utils')
const { getOrgObligations, getObligationSummary } = require('../../lib/prn-obligations')
const { buildPagination } = require('../../lib/registration-filtering')
const { getCompanyProfile, getCompanyOfficers } = require('../../lib/companies-house')
const { validatePerson, buildCompanyStatus } = require('../../lib/person-validator')
const submissionsData = require('../../data/submissions.json')
const {
  getCocFilterValues,
  filterCocCertificates,
  hasActiveCocFilters,
  clearCocFilters
} = require('../../lib/coc-filtering')

const version = 'v3'

/**
 * Format today's date as "D Month YYYY" (e.g., "17 March 2026").
 */
function todayFormatted () {
  return new Date().toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })
}

/**
 * Build seed activity log data for first visit.
 * Returns an object keyed by orgId with arrays of log entries.
 */
function buildSeedActivityLog () {
  return {
    '554433': [
      { date: '10 November 2026', user: 'Sarah Sheridan', type: 'Note', noteType: 'Conversation', note: 'Called to discuss H2 packaging data submission timeline. Producer confirmed they expect to submit by end of January.' },
      { date: '5 January 2027', user: 'Sarah Sheridan', type: 'Email', emailTemplate: 'Reminder', subject: 'Reminder: Certificate of compliance deadline', note: 'Sent reminder about 31 January deadline for 2026 compliance year certificate.' },
      { date: '18 January 2027', user: 'James Walker', type: 'Note', noteType: 'Decision made', note: 'Reviewed packaging data submission. H1 and H2 data accepted. Ready for certificate review once submitted.' }
    ],
    '667788': [
      { date: '2 December 2026', user: 'Priya Patel', type: 'Note', noteType: 'Conversation', note: 'Spoke with compliance manager. They are gathering PRN evidence for aluminium shortfall.' },
      { date: '10 January 2027', user: 'Priya Patel', type: 'Email', emailTemplate: 'Query', subject: 'Query regarding your certificate of compliance', note: 'Requested clarification on steel PRN acquisition timeline.' },
      { date: '25 January 2027', user: 'Priya Patel', type: 'Note', noteType: 'Query raised', note: 'Aluminium obligation still showing shortfall of 12 tonnes. Awaiting producer response to query.' }
    ],
    '112233': [
      { date: '15 November 2026', user: 'James Walker', type: 'Email', emailTemplate: 'Guidance', subject: 'Your recycling obligation requirements under EPR', note: 'Sent guidance on PRN acquisition requirements for 2026 compliance year.' },
      { date: '12 January 2027', user: 'James Walker', type: 'Note', noteType: 'Conversation', note: 'Producer called asking about glass PRN requirements. Explained per-material targets.' },
      { date: '1 March 2027', user: 'Sarah Sheridan', type: 'Note', noteType: 'Reminder sent', note: 'Left voicemail reminding about overdue certificate submission.' }
    ],
    '998877': [
      { date: '8 December 2026', user: 'Sarah Sheridan', type: 'Note', noteType: 'Conversation', note: 'Discussed compliance scheme member reporting requirements. Producer confirmed they will submit through their scheme.' },
      { date: '22 January 2027', user: 'James Walker', type: 'Note', noteType: 'Decision made', note: 'Certificate submitted with all obligations met. Flagged for expedited review.' }
    ],
    '445566': [
      { date: '3 January 2027', user: 'Priya Patel', type: 'Email', emailTemplate: 'Warning', subject: 'Warning: Non-compliance with recycling obligations', note: 'Sent warning regarding significant plastic obligation shortfall.' },
      { date: '15 January 2027', user: 'Priya Patel', type: 'Note', noteType: 'Conversation', note: 'Producer acknowledged warning. Claim they have acquired additional PRNs not yet reflected in system.' },
      { date: '28 February 2027', user: 'Priya Patel', type: 'Note', noteType: 'Query raised', note: 'Requested evidence of additional PRN acquisitions claimed by producer.' }
    ],
    '424344': [
      { date: '12 January 2027', user: 'James Walker', type: 'Email', emailTemplate: 'Query', subject: 'Query regarding plastic obligation shortfall', note: 'Queried plastic PRN shortfall of 45 tonnes. Requested evidence of pending acquisitions.' },
      { date: '20 January 2027', user: 'James Walker', type: 'Queried', note: 'Plastic obligation not met. Producer has not responded to query about PRN shortfall.', queriedMaterials: ['plastic'], queriedMaterialLabels: 'Plastic' }
    ],
    '600004': [
      { date: '8 January 2027', user: 'Sarah Sheridan', type: 'Note', noteType: 'Conversation', note: 'Called to discuss glass and paper obligation shortfalls. Producer expects additional PRNs by end of month.' },
      { date: '25 January 2027', user: 'Sarah Sheridan', type: 'Queried', note: 'Glass and paper obligations not met. Certificate queried pending evidence of PRN acquisitions.', queriedMaterials: ['glass', 'paper'], queriedMaterialLabels: 'Glass, Paper / Card' }
    ],
    '727374': [
      { date: '15 January 2027', user: 'Priya Patel', type: 'Email', emailTemplate: 'Query', subject: 'Query regarding aluminium obligation shortfall', note: 'Queried aluminium PRN shortfall. Requested update on acquisition plans.' },
      { date: '2 February 2027', user: 'Priya Patel', type: 'Queried', note: 'Aluminium obligation not met. Producer provided partial evidence but shortfall remains.', queriedMaterials: ['aluminium'], queriedMaterialLabels: 'Aluminium' }
    ]
  }
}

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
    var autoApprove = isAutoApproveCandidate(cert)
    var breakdown = getMaterialBreakdown(cert.materials)
    var metCount = breakdown.filter(m => m.status === 'met').length
    var totalCount = breakdown.length
    var materialsSummary = totalCount > 0 ? metCount + ' of ' + totalCount + ' met' : ''

    // Calculate total obligation percentage across all materials
    var totalObligation = 0
    var totalAcquired = 0
    breakdown.forEach(function (m) {
      totalObligation += m.obligationTonnes || 0
      totalAcquired += Math.min(m.acquiredTonnes || 0, m.obligationTonnes || 0)
    })
    var obligationPercent = totalObligation > 0 ? Math.round((totalAcquired / totalObligation) * 100) : 0

    return Object.assign({}, cert, {
      obligationStatus: obligationStatus,
      isAutoApprove: autoApprove,
      materialsSummary: materialsSummary,
      obligationPercent: obligationPercent
    })
  })
}

// ============================================
// HELPER: Format CH officer name
// ============================================

function formatOfficerName (chName) {
  if (!chName) return ''
  var parts = chName.split(',')
  if (parts.length < 2) return chName
  var surname = parts[0].trim()
  var forename = parts[1].trim()
  surname = surname.charAt(0).toUpperCase() + surname.slice(1).toLowerCase()
  return forename + ' ' + surname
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

/**
 * Get email template subject and body for a given template type.
 * Templates are pre-populated starting points — regulator can edit all content.
 */
function getEmailTemplateContent (template, cert, currentUser) {
  var userName = (currentUser && currentUser.name) || 'Regulator'
  var complianceYear = cert.complianceYear || 2026
  var templates = {
    'guidance': {
      subject: 'Your recycling obligation requirements under EPR',
      body: 'Dear ' + cert.orgName + ',\n\nThis email is to provide guidance on your recycling obligation requirements under the Producer Responsibility Obligations (Packaging and Packaging Waste) Regulations 2024.\n\n[Add specific guidance details]\n\nIf you have any questions, please reply to this email.\n\nRegards,\n' + userName
    },
    'reminder': {
      subject: 'Reminder: Certificate of compliance deadline',
      body: 'Dear ' + cert.orgName + ',\n\nThis is a reminder that your certificate of compliance for the ' + complianceYear + ' compliance year is due by 31 January ' + (complianceYear + 1) + '.\n\nPlease submit your certificate as soon as possible to avoid enforcement action.\n\nIf you have already submitted, please disregard this message.\n\nRegards,\n' + userName
    },
    'query': {
      subject: 'Query regarding your certificate of compliance',
      body: 'Dear ' + cert.orgName + ',\n\nFollowing our review of your certificate of compliance for the ' + complianceYear + ' compliance year, we require further information.\n\n[Specify the information required]\n\nPlease respond within 10 working days.\n\nRegards,\n' + userName
    },
    'warning': {
      subject: 'Warning: Non-compliance with recycling obligations',
      body: 'Dear ' + cert.orgName + ',\n\nWe are writing to inform you that your organisation has not met its recycling obligations for the ' + complianceYear + ' compliance year.\n\n[Specify the shortfall and required action]\n\nFailure to comply may result in enforcement action under the Producer Responsibility Obligations (Packaging and Packaging Waste) Regulations 2024.\n\nRegards,\n' + userName
    }
  }
  return templates[template] || templates['guidance']
}

// ============================================
// ROUTE REGISTRATION
// ============================================

function registerCocRoutes (router) {
  const basePath = '/certificates-of-compliance/certificates-of-compliance'
  const clearPath = '/certificates-of-compliance/certificates-of-compliance-clear'
  const templatePath = version + '/certificates-of-compliance/certificates-of-compliance'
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
    var completedCount = allData.filter(c => c.reviewStatus === 'Approved' || c.reviewStatus === 'Queried' || c.reviewStatus === 'Cancelled').length

    // Check for assignment success banner
    var justAssigned = req.session.data['coc-just-assigned']
    if (justAssigned) {
      delete req.session.data['coc-just-assigned']
    }

    // Pagination
    var resolvedBase = targetBasePath || basePath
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
  // GET: Main list page
  // ============================================
  router.get(basePath, function (req, res) {
    try {
      var context = buildListPageContext(req, basePath)
      res.render(templatePath, context)
    } catch (error) {
      console.error('Error in certificates-of-compliance route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  // ============================================
  // POST: Filter form submission
  // ============================================
  router.post(basePath, function (req, res) {
    res.redirect(basePath)
  })

  // ============================================
  // GET: Design variant — MoJ filter pattern
  // URL: /v3/certificates-of-compliance/certificates-of-compliance--moj-filters
  // ============================================
  var mojFiltersPath = '/certificates-of-compliance/certificates-of-compliance--moj-filters'
  var mojFiltersTemplate = version + '/certificates-of-compliance/certificates-of-compliance--moj-filters'

  router.get(mojFiltersPath, function (req, res) {
    try {
      var context = buildListPageContext(req, mojFiltersPath)
      res.render(mojFiltersTemplate, context)
    } catch (error) {
      console.error('Error in certificates-of-compliance--moj-filters route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  router.post(mojFiltersPath, function (req, res) {
    res.redirect(mojFiltersPath)
  })

  // ============================================
  // GET: Design variant — Top filter bar
  // URL: /v3/certificates-of-compliance/certificates-of-compliance--top-filters
  // ============================================
  var topFiltersPath = '/certificates-of-compliance/certificates-of-compliance--top-filters'
  var topFiltersTemplate = version + '/certificates-of-compliance/certificates-of-compliance--top-filters'

  router.get(topFiltersPath, function (req, res) {
    try {
      var context = buildListPageContext(req, topFiltersPath)
      res.render(topFiltersTemplate, context)
    } catch (error) {
      console.error('Error in certificates-of-compliance--top-filters route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  router.post(topFiltersPath, function (req, res) {
    res.redirect(topFiltersPath)
  })

  // ============================================
  // GET: Design variant — Tab-based navigation
  // URL: /v3/certificates-of-compliance/certificates-of-compliance--tabs
  // Server-driven tabs: filters data based on ?coc-tab= param
  // ============================================
  var tabsPath = '/certificates-of-compliance/certificates-of-compliance--tabs'
  var tabsTemplate = version + '/certificates-of-compliance/certificates-of-compliance--tabs'

  router.get(tabsPath, function (req, res) {
    try {
      // Read tab from query string directly — Prototype Kit stores query
      // params in session, so req.session.data['coc-tab'] persists across
      // requests. We need the fresh value from the current URL.
      var url = require('url')
      var parsedUrl = url.parse(req.url, true)
      var activeTab = parsedUrl.query['coc-tab'] || 'review'

      // Clear from session to prevent stale tab state
      delete req.session.data['coc-tab']

      // Scenario mode toggle
      if (req.query.scenario === 'late-submissions') {
        req.session.data['coc-scenario-late'] = true
      }
      if (req.query.scenario === 'clear') {
        delete req.session.data['coc-scenario-late']
      }
      var scenarioActive = req.session.data['coc-scenario-late'] || false

      var allCerts = certificatesData.certificates || {}
      var sessionOverrides = req.session.data['coc-status-overrides'] || {}
      var regulators = getAllRegulators()
      var regMap = {}
      regulators.forEach(function (r) { regMap[r.id] = r.name })

      // Build full combined data (no pagination, no filters)
      var allData = getAllCertificates(allCerts, sessionOverrides, scenarioActive)

      // Seed activity log if not yet initialised (before allocations so queried check works)
      if (req.session.data['coc-activity-log'] === undefined) {
        req.session.data['coc-activity-log'] = buildSeedActivityLog()
      }

      // Seed allocations on first visit
      if (req.session.data['v3-coc-allocations'] === undefined) {
        var allocations = {}
        var submittedCerts = allData.filter(c => c.submissionStatus !== 'Not submitted' && c.reviewStatus === 'Pending')
        var seedCount = Math.min(6, submittedCerts.length)
        for (var si = 0; si < seedCount; si++) {
          allocations[submittedCerts[si].orgId] = regulators[si % 3].id
        }

        // Ensure previously queried orgs are always assigned
        var seedLog = req.session.data['coc-activity-log'] || {}
        Object.keys(seedLog).forEach(function (orgId) {
          var wasQueried = seedLog[orgId].some(function (e) { return e.type === 'Queried' })
          if (wasQueried && !allocations[orgId]) {
            allocations[orgId] = regulators[Object.keys(allocations).length % 3].id
          }
        })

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

      // Enrich with previously-queried flag from activity log
      var activityLog = req.session.data['coc-activity-log'] || {}
      allData = allData.map(function (cert) {
        var log = activityLog[cert.orgId] || []
        var wasQueried = log.some(function (entry) { return entry.type === 'Queried' })
        return Object.assign({}, cert, { previouslyQueried: wasQueried })
      })

      // Search filter (applied before tab filter so counts reflect search)
      var searchTerm = (parsedUrl.query['coc-search'] || '').trim()
      delete req.session.data['coc-search']

      var searchedData = allData
      if (searchTerm) {
        var term = searchTerm.toLowerCase()
        searchedData = allData.filter(function (c) {
          return c.orgName.toLowerCase().includes(term) ||
            c.orgId.toLowerCase().includes(term)
        })
      }

      // Counts from searched dataset (update when search narrows results)
      var reviewCount = searchedData.filter(function (c) {
        return c.submissionStatus !== 'Not submitted' && c.submissionStatus !== 'Late' && c.reviewStatus === 'Pending'
      }).length
      var inProgressCount = searchedData.filter(function (c) {
        return c.submissionStatus === 'Not submitted' || c.submissionStatus === 'Late'
      }).length
      var completedCount = searchedData.filter(function (c) {
        return c.reviewStatus === 'Approved' || c.reviewStatus === 'Queried' || c.reviewStatus === 'Cancelled'
      }).length

      // Filter data for the active tab
      var filteredData
      if (activeTab === 'in-progress') {
        filteredData = searchedData.filter(function (c) {
          return c.submissionStatus === 'Not submitted' || c.submissionStatus === 'Late'
        })

        // Sort by lowest obligation percentage first (most urgent)
        filteredData.sort(function (a, b) {
          return (a.obligationPercent || 0) - (b.obligationPercent || 0)
        })
      } else if (activeTab === 'completed') {
        filteredData = searchedData.filter(function (c) {
          return c.reviewStatus === 'Approved' || c.reviewStatus === 'Queried' || c.reviewStatus === 'Cancelled'
        })
      } else {
        filteredData = searchedData.filter(function (c) {
          return c.submissionStatus !== 'Not submitted' && c.submissionStatus !== 'Late' && c.reviewStatus === 'Pending'
        })

        // Sort: unassigned first, then by submission date (earliest first)
        filteredData.sort(function (a, b) {
          var aAssigned = a.assignedTo ? 1 : 0
          var bAssigned = b.assignedTo ? 1 : 0
          if (aAssigned !== bAssigned) return aAssigned - bAssigned

          // Parse date strings for chronological sort
          var aDate = a.submissionDate ? new Date(a.submissionDate) : new Date(0)
          var bDate = b.submissionDate ? new Date(b.submissionDate) : new Date(0)
          return aDate - bDate
        })
      }

      // Check for assignment success banner
      var justAssigned = req.session.data['coc-just-assigned']
      if (justAssigned) {
        delete req.session.data['coc-just-assigned']
      }

      res.render(tabsTemplate, {
        version: version,
        activeTab: activeTab,
        tabData: filteredData,
        totalItems: filteredData.length,
        reviewCount: reviewCount,
        inProgressCount: inProgressCount,
        completedCount: completedCount,
        scenarioActive: scenarioActive,
        regulators: regulators,
        justAssigned: justAssigned,
        searchTerm: searchTerm
      })
    } catch (error) {
      console.error('Error in certificates-of-compliance--tabs route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  // ============================================
  // POST: Assign certificates to regulator
  // ============================================
  router.post('/certificates-of-compliance/assign-certificates', function (req, res) {
    var selectedOrgIds = req.body['selected-certificates']
    if (!selectedOrgIds) selectedOrgIds = []
    if (typeof selectedOrgIds === 'string') selectedOrgIds = [selectedOrgIds]

    if (selectedOrgIds.length === 0) {
      return res.redirect(basePath)
    }

    // Assign to current user
    var currentUser = req.session.data['currentUser']
    var assignToId = (currentUser && currentUser.id) || 'current-user'
    var assignToName = (currentUser && currentUser.name) || 'you'

    if (!req.session.data['v3-coc-allocations']) {
      req.session.data['v3-coc-allocations'] = {}
    }
    selectedOrgIds.forEach(function (orgId) {
      req.session.data['v3-coc-allocations'][orgId] = assignToId
    })

    req.session.data['coc-just-assigned'] = {
      count: selectedOrgIds.length,
      regulatorName: assignToName
    }

    // Clear form data from session
    delete req.session.data['selected-certificates']
    delete req.session.data['coc-assign-tab']

    // Redirect back to the correct page and tab
    var fromTab = req.body['coc-assign-tab']
    if (fromTab) {
      res.redirect(tabsPath + '?coc-tab=' + fromTab)
    } else {
      res.redirect(basePath)
    }
  })

  // ============================================
  // GET: Clear filters
  // ============================================
  router.get(clearPath, function (req, res) {
    clearCocFilters(req.session.data)
    res.redirect(basePath)
  })

  // ============================================
  // GET: Certificate detail page
  // ============================================
  var detailPath = '/certificates-of-compliance/certificate-details'
  var detailTemplatePath = version + '/certificates-of-compliance/certificate-details'

  router.get(detailPath, async function (req, res) {
    try {
      var orgId = req.query.orgId
      var activeSection = req.query.section || 'materials'
      var allCerts = certificatesData.certificates || {}
      var cert = allCerts[orgId]

      if (!cert) {
        return res.redirect(basePath)
      }

      // Seed activity log on first visit
      if (req.session.data['coc-activity-log'] === undefined) {
        req.session.data['coc-activity-log'] = buildSeedActivityLog()
      }

      // Apply session status override if actioned this session
      var sessionOverrides = req.session.data['coc-status-overrides'] || {}
      var actionData = sessionOverrides[orgId] || null
      if (actionData) {
        cert = Object.assign({}, cert, {
          reviewStatus: actionData.reviewStatus,
          reviewedBy: actionData.reviewedBy || cert.reviewedBy,
          reviewDate: actionData.actionDate || cert.reviewDate
        })
      }

      // Allocation lookup for assignee
      var detailAllocations = req.session.data['v3-coc-allocations'] || {}
      var detailRegulators = getAllRegulators()
      var detailRegMap = {}
      detailRegulators.forEach(function (r) { detailRegMap[r.id] = r.name })
      var assignedToName = detailAllocations[orgId] ? (detailRegMap[detailAllocations[orgId]] || null) : null

      // Material breakdown and obligation status
      var breakdown = getMaterialBreakdown(cert.materials)
      var obligationStatus = getObligationStatus(cert.materials)

      // CH validation for signer
      var validationResult = null
      var formattedOfficers = []
      var personResult = null

      if (cert.signer && cert.companyNumber) {
        try {
          var cacheKey = 'v3-coc-validation-results'
          if (!req.session.data[cacheKey]) {
            req.session.data[cacheKey] = {}
          }

          var cached = req.session.data[cacheKey][orgId]

          if (cached) {
            validationResult = cached.validationResult
            formattedOfficers = cached.formattedOfficers
            personResult = cached.personResult
          } else {
            var profileResult = await getCompanyProfile(cert.companyNumber)
            var officersResult = await getCompanyOfficers(cert.companyNumber)

            validationResult = {
              companyStatus: buildCompanyStatus(profileResult, cert.orgName)
            }

            var signerAsPerson = {
              id: 'signer-' + cert.orgId,
              name: cert.signer.name,
              type: 'Approved person',
              role: cert.signer.role
            }

            var officers = (officersResult.success && officersResult.data)
              ? officersResult.data.officers
              : []

            personResult = validatePerson(signerAsPerson, officers)

            formattedOfficers = []
            for (var i = 0; i < officers.length; i++) {
              formattedOfficers.push({
                formattedName: formatOfficerName(officers[i].name),
                role: officers[i].role,
                appointedOn: officers[i].appointedOn
              })
            }

            if (personResult.matchedOfficer) {
              personResult.formattedMatchedName = formatOfficerName(personResult.matchedOfficer.name)
            }

            req.session.data[cacheKey][orgId] = {
              validationResult: validationResult,
              formattedOfficers: formattedOfficers,
              personResult: personResult
            }
          }
        } catch (chError) {
          console.error('CH validation error for cert', orgId, ':', chError.message)
          validationResult = null
          formattedOfficers = []
          personResult = null
        }
      }

      // Signer vs registration approved person comparison
      var signerDiffers = false
      var submissions = submissionsData
      var registration = submissions.find(function (s) { return s.orgId === cert.orgId })

      if (registration && registration.persons && cert.signer) {
        var approvedPerson = registration.persons.find(function (p) {
          return p.type === 'Approved person'
        })
        if (approvedPerson && approvedPerson.name !== cert.signer.name) {
          signerDiffers = true
        }
      }

      // Session flag checks for banners
      var showApprovalBanner = req.session.data['coc-just-approved'] === orgId
      var showQueryBanner = req.session.data['coc-just-queried'] === orgId
      var showCancelBanner = req.session.data['coc-just-cancelled'] === orgId
      var showContactBanner = req.session.data['coc-just-contacted'] === orgId

      var showNoteBanner = req.session.data['coc-just-noted'] === orgId
      if (showNoteBanner) delete req.session.data['coc-just-noted']

      var showEmailBanner = req.session.data['coc-just-emailed'] === orgId
      if (showEmailBanner) delete req.session.data['coc-just-emailed']

      if (showContactBanner) delete req.session.data['coc-just-contacted']
      if (showApprovalBanner) delete req.session.data['coc-just-approved']
      if (showQueryBanner) delete req.session.data['coc-just-queried']
      if (showCancelBanner) delete req.session.data['coc-just-cancelled']

      res.render(detailTemplatePath, {
        version: version,
        cert: cert,
        breakdown: breakdown,
        obligationStatus: obligationStatus,
        personResult: personResult,
        validationResult: validationResult,
        formattedOfficers: formattedOfficers,
        signerDiffers: signerDiffers,
        showCompanyWarning: false,
        showApprovalBanner: showApprovalBanner,
        showQueryBanner: showQueryBanner,
        showCancelBanner: showCancelBanner,
        showContactBanner: showContactBanner,
        showNoteBanner: showNoteBanner,
        showEmailBanner: showEmailBanner,
        actionData: actionData,
        activityLog: (req.session.data['coc-activity-log'] || {})[orgId] || [],
        scenarioActive: req.session.data['coc-scenario-late'] || false,
        assignedToName: assignedToName,
        activeSection: activeSection
      })
    } catch (error) {
      console.error('Error in certificate-details route:', error)
      console.error(error.stack)
      res.status(500).send('An error occurred. Please try again.')
    }
  })

  // ============================================
  // GET: Approve certificate confirm page
  // ============================================
  var approvePath = '/certificates-of-compliance/approve-certificate'
  router.get(approvePath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(basePath)
    }
    res.render(version + '/certificates-of-compliance/approve-certificate', {
      version: version,
      cert: cert,
      orgId: orgId
    })
  })

  // ============================================
  // POST: Approve certificate
  // ============================================
  router.post(approvePath, function (req, res) {
    var orgId = req.body.orgId
    var allCerts = certificatesData.certificates || {}
    if (!orgId || !allCerts[orgId]) return res.redirect(basePath)

    req.session.data['coc-just-approved'] = orgId
    if (!req.session.data['coc-status-overrides']) {
      req.session.data['coc-status-overrides'] = {}
    }
    var currentUser = req.session.data['currentUser']
    req.session.data['coc-status-overrides'][orgId] = {
      reviewStatus: 'Approved',
      actionDate: todayFormatted(),
      reviewedBy: (currentUser && currentUser.name) || 'Current user'
    }

    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: todayFormatted(),
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Approved',
      note: 'Certificate approved.'
    })
    req.session.data['coc-activity-log'] = log

    res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId)
  })

  // ============================================
  // GET: Query certificate form page
  // ============================================
  var queryPath = '/certificates-of-compliance/query-certificate'
  router.get(queryPath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(basePath)
    }
    var breakdown = getMaterialBreakdown(cert.materials)
    res.render(version + '/certificates-of-compliance/query-certificate', {
      version: version,
      cert: cert,
      orgId: orgId,
      breakdown: breakdown
    })
  })

  // ============================================
  // POST: Query certificate
  // ============================================
  router.post(queryPath, function (req, res) {
    var orgId = req.body.orgId
    if (!orgId || !(certificatesData.certificates || {})[orgId]) return res.redirect(basePath)

    var queriedMaterials = req.body['queried-materials'] || []
    if (typeof queriedMaterials === 'string') queriedMaterials = [queriedMaterials]
    var reason = req.body['query-reason'] || ''

    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    var breakdown = cert ? getMaterialBreakdown(cert.materials) : []
    var queriedMaterialLabels = breakdown
      .filter(function (m) { return queriedMaterials.indexOf(m.materialKey) !== -1 })
      .map(function (m) { return m.materialLabel })
      .join(', ')

    req.session.data['coc-just-queried'] = orgId
    if (!req.session.data['coc-status-overrides']) {
      req.session.data['coc-status-overrides'] = {}
    }
    var currentUser = req.session.data['currentUser']
    req.session.data['coc-status-overrides'][orgId] = {
      reviewStatus: 'Queried',
      actionDate: todayFormatted(),
      reviewedBy: (currentUser && currentUser.name) || 'Current user',
      reason: reason,
      queriedMaterials: queriedMaterials,
      queriedMaterialLabels: queriedMaterialLabels
    }

    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: todayFormatted(),
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Queried',
      note: reason,
      queriedMaterials: queriedMaterials,
      queriedMaterialLabels: queriedMaterialLabels
    })
    req.session.data['coc-activity-log'] = log

    res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId)
  })

  // ============================================
  // GET: Cancel certificate form page
  // ============================================
  var cancelPath = '/certificates-of-compliance/cancel-certificate'
  router.get(cancelPath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(basePath)
    }
    res.render(version + '/certificates-of-compliance/cancel-certificate', {
      version: version,
      cert: cert,
      orgId: orgId
    })
  })

  // ============================================
  // POST: Cancel certificate
  // ============================================
  router.post(cancelPath, function (req, res) {
    var orgId = req.body.orgId
    if (!orgId || !(certificatesData.certificates || {})[orgId]) return res.redirect(basePath)

    var reason = req.body['cancel-reason'] || ''
    var cancelNote = req.body['cancel-note'] || ''
    var resubmission = req.body['resubmission'] === 'yes'

    // Map reason codes to labels
    var reasonLabels = {
      'data-error': 'Packaging data has been resubmitted',
      'incorrect-signer': 'Signed by incorrect approved person',
      'obligation-change': 'Obligation has changed since submission',
      'duplicate': 'Duplicate submission',
      'other': 'Other'
    }
    var reasonLabel = reasonLabels[reason] || reason

    req.session.data['coc-just-cancelled'] = orgId
    if (!req.session.data['coc-status-overrides']) {
      req.session.data['coc-status-overrides'] = {}
    }
    var currentUser = req.session.data['currentUser']
    req.session.data['coc-status-overrides'][orgId] = {
      reviewStatus: 'Cancelled',
      actionDate: todayFormatted(),
      reviewedBy: (currentUser && currentUser.name) || 'Current user',
      reason: reasonLabel,
      cancelNote: cancelNote,
      resubmissionRequested: resubmission
    }

    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    log[orgId].push({
      date: todayFormatted(),
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Cancelled',
      note: 'Reason: ' + reasonLabel + (cancelNote ? '. Note to organisation: ' + cancelNote : ''),
      resubmissionRequested: resubmission
    })
    req.session.data['coc-activity-log'] = log

    // Clear form data from session
    delete req.session.data['cancel-reason']
    delete req.session.data['cancel-note']
    delete req.session.data['resubmission']

    res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId)
  })

  // ============================================
  // GET: Add note form
  // ============================================
  var addNotePath = '/certificates-of-compliance/add-note'
  router.get(addNotePath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(basePath)
    }
    res.render(version + '/certificates-of-compliance/add-note', {
      version: version,
      cert: cert,
      orgId: orgId
    })
  })

  // ============================================
  // POST: Add note
  // ============================================
  router.post(addNotePath, function (req, res) {
    var orgId = req.body.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!orgId || !cert) return res.redirect(basePath)

    var noteType = req.body['note-type']
    var noteBody = req.body['note-body']

    // Validate required fields
    var errors = {}
    if (!noteType) errors['note-type'] = 'Select a note type'
    if (!noteBody || noteBody.trim() === '') errors['note-body'] = 'Enter a note'

    if (Object.keys(errors).length > 0) {
      return res.render(version + '/certificates-of-compliance/add-note', {
        version: version,
        cert: cert,
        orgId: orgId,
        errors: errors
      })
    }

    // Append to activity log
    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: todayFormatted(),
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Note',
      noteType: noteType,
      note: noteBody
    })
    req.session.data['coc-activity-log'] = log

    // Set banner flag
    req.session.data['coc-just-noted'] = orgId

    // Clear form data from session
    delete req.session.data['note-type']
    delete req.session.data['note-body']

    // Redirect to detail page Activity section
    res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId + '&section=activity')
  })

  // ============================================
  // GET: Email organisation — Step 1 (template selection)
  // ============================================
  var emailPath = '/certificates-of-compliance/email-organisation'
  router.get(emailPath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(basePath)
    }
    res.render(version + '/certificates-of-compliance/email-organisation', {
      version: version,
      cert: cert,
      orgId: orgId
    })
  })

  // ============================================
  // POST: Email organisation — Step 1 (validate template, pre-populate, redirect to edit)
  // ============================================
  router.post(emailPath, function (req, res) {
    var orgId = req.body.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!orgId || !cert) return res.redirect(basePath)

    var template = req.body['email-template']

    // Validate template selection
    if (!template) {
      return res.render(version + '/certificates-of-compliance/email-organisation', {
        version: version,
        cert: cert,
        orgId: orgId,
        errors: { 'email-template': 'Select an email template' }
      })
    }

    var currentUser = req.session.data['currentUser']
    var content = getEmailTemplateContent(template, cert, currentUser)

    req.session.data['coc-email-template'] = template
    req.session.data['coc-email-subject'] = content.subject
    req.session.data['coc-email-body'] = content.body
    req.session.data['coc-email-orgId'] = orgId

    res.redirect('/v3/certificates-of-compliance/email-edit?orgId=' + orgId)
  })

  // ============================================
  // GET: Email edit — Step 2
  // ============================================
  var emailEditPath = '/certificates-of-compliance/email-edit'
  router.get(emailEditPath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(basePath)
    }

    var templateLabels = {
      'guidance': 'Guidance',
      'reminder': 'Reminder',
      'query': 'Query',
      'warning': 'Warning'
    }

    // Pass material breakdown for query template
    var breakdown = []
    var isQueryTemplate = req.session.data['coc-email-template'] === 'query'
    if (isQueryTemplate) {
      breakdown = getMaterialBreakdown(cert.materials)
    }

    res.render(version + '/certificates-of-compliance/email-edit', {
      version: version,
      cert: cert,
      orgId: orgId,
      emailTemplate: req.session.data['coc-email-template'],
      emailTemplateLabel: templateLabels[req.session.data['coc-email-template']] || req.session.data['coc-email-template'],
      emailSubject: req.session.data['coc-email-subject'] || '',
      emailBody: req.session.data['coc-email-body'] || '',
      isQueryTemplate: isQueryTemplate,
      breakdown: breakdown
    })
  })

  // ============================================
  // POST: Email edit — Step 2 (validate, store edits, redirect to check)
  // ============================================
  router.post(emailEditPath, function (req, res) {
    var orgId = req.body.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!orgId || !cert) return res.redirect(basePath)

    var subject = req.body['coc-email-subject']
    var body = req.body['coc-email-body']

    // Validate
    var errors = {}
    if (!subject || subject.trim() === '') errors['coc-email-subject'] = 'Enter a subject'
    if (!body || body.trim() === '') errors['coc-email-body'] = 'Enter an email message'

    if (Object.keys(errors).length > 0) {
      var templateLabels = {
        'guidance': 'Guidance',
        'reminder': 'Reminder',
        'query': 'Query',
        'warning': 'Warning'
      }
      var isQueryTemplate = req.session.data['coc-email-template'] === 'query'
      var breakdown = isQueryTemplate ? getMaterialBreakdown(cert.materials) : []
      return res.render(version + '/certificates-of-compliance/email-edit', {
        version: version,
        cert: cert,
        orgId: orgId,
        emailTemplate: req.session.data['coc-email-template'],
        emailTemplateLabel: templateLabels[req.session.data['coc-email-template']] || req.session.data['coc-email-template'],
        emailSubject: subject || '',
        emailBody: body || '',
        isQueryTemplate: isQueryTemplate,
        breakdown: breakdown,
        errors: errors
      })
    }

    req.session.data['coc-email-subject'] = subject
    req.session.data['coc-email-body'] = body

    // Store query-specific fields
    if (req.session.data['coc-email-template'] === 'query') {
      var queriedMaterials = req.body['queried-materials'] || []
      if (typeof queriedMaterials === 'string') queriedMaterials = [queriedMaterials]
      req.session.data['coc-email-queried-materials'] = queriedMaterials
      req.session.data['coc-email-mark-queried'] = req.body['mark-as-queried']
    }

    res.redirect('/v3/certificates-of-compliance/email-check?orgId=' + orgId)
  })

  // ============================================
  // GET: Email check — Step 3 (check your email summary)
  // ============================================
  var emailCheckPath = '/certificates-of-compliance/email-check'
  router.get(emailCheckPath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(basePath)
    }

    var templateLabels = {
      'guidance': 'Guidance',
      'reminder': 'Reminder',
      'query': 'Query',
      'warning': 'Warning'
    }

    res.render(version + '/certificates-of-compliance/email-check', {
      version: version,
      cert: cert,
      orgId: orgId,
      emailTemplate: req.session.data['coc-email-template'],
      emailTemplateLabel: templateLabels[req.session.data['coc-email-template']] || req.session.data['coc-email-template'],
      emailSubject: req.session.data['coc-email-subject'] || '',
      emailBody: req.session.data['coc-email-body'] || '',
      emailRecipient: cert.orgName
    })
  })

  // ============================================
  // POST: Email send — Step 3 confirm (record in activity log, redirect with banner)
  // ============================================
  router.post(emailCheckPath, function (req, res) {
    var orgId = req.body.orgId
    if (!orgId || !(certificatesData.certificates || {})[orgId]) return res.redirect(basePath)

    var template = req.session.data['coc-email-template']
    var subject = req.session.data['coc-email-subject']
    var body = req.session.data['coc-email-body']

    var templateLabels = {
      'guidance': 'Guidance',
      'reminder': 'Reminder',
      'query': 'Query',
      'warning': 'Warning'
    }

    // Record in activity log
    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: todayFormatted(),
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Email',
      emailTemplate: templateLabels[template] || template,
      subject: subject,
      note: body
    })

    // If query template and "mark as queried" selected, change status
    if (template === 'query' && req.session.data['coc-email-mark-queried'] === 'yes') {
      if (!req.session.data['coc-status-overrides']) {
        req.session.data['coc-status-overrides'] = {}
      }

      var queriedMaterials = req.session.data['coc-email-queried-materials'] || []
      var allCertsForLabels = certificatesData.certificates || {}
      var certForLabels = allCertsForLabels[orgId]
      var breakdown = certForLabels ? getMaterialBreakdown(certForLabels.materials) : []
      var queriedMaterialLabels = breakdown
        .filter(function (m) { return queriedMaterials.indexOf(m.materialKey) !== -1 })
        .map(function (m) { return m.materialLabel })
        .join(', ')

      req.session.data['coc-status-overrides'][orgId] = {
        reviewStatus: 'Queried',
        actionDate: todayFormatted(),
        reviewedBy: (currentUser && currentUser.name) || 'Current user',
        reason: subject,
        queriedMaterials: queriedMaterials,
        queriedMaterialLabels: queriedMaterialLabels
      }

      log[orgId].push({
        date: todayFormatted(),
        user: (currentUser && currentUser.name) || 'Current user',
        type: 'Queried',
        note: 'Submission marked as queried. Materials: ' + (queriedMaterialLabels || 'none specified'),
        queriedMaterials: queriedMaterials,
        queriedMaterialLabels: queriedMaterialLabels
      })

      req.session.data['coc-just-queried'] = orgId
    } else {
      req.session.data['coc-just-emailed'] = orgId
    }

    req.session.data['coc-activity-log'] = log

    // Clear email flow session data
    delete req.session.data['coc-email-template']
    delete req.session.data['coc-email-subject']
    delete req.session.data['coc-email-body']
    delete req.session.data['coc-email-orgId']
    delete req.session.data['coc-email-queried-materials']
    delete req.session.data['coc-email-mark-queried']

    // Redirect to detail page Activity section
    res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId + '&section=activity')
  })

  // ============================================
  // DEPRECATED: Contact producer routes — replaced by email-organisation flow in Phase 21
  // contact-producer.njk template retained for reference
  // ============================================
  var contactPath = '/certificates-of-compliance/contact-producer'
  // router.get(contactPath, function (req, res) {
  //   var orgId = req.query.orgId
  //   var allCerts = certificatesData.certificates || {}
  //   var cert = allCerts[orgId]
  //   if (!cert) {
  //     return res.redirect(basePath)
  //   }
  //   res.render(version + '/certificates-of-compliance/contact-producer', {
  //     version: version,
  //     cert: cert,
  //     orgId: orgId
  //   })
  // })

  // router.post(contactPath, function (req, res) {
  //   var orgId = req.body.orgId
  //   if (!orgId || !(certificatesData.certificates || {})[orgId]) return res.redirect(basePath)
  //
  //   var method = req.body['contact-method']
  //   var notes = req.body['contact-notes']
  //
  //   // Validate required fields
  //   var errors = {}
  //   if (!method) errors['contact-method'] = 'Select how you contacted the producer'
  //   if (!notes || notes.trim() === '') errors['contact-notes'] = 'Enter details of the contact'
  //
  //   if (Object.keys(errors).length > 0) {
  //     var allCerts = certificatesData.certificates || {}
  //     var cert = allCerts[orgId]
  //     return res.render(version + '/certificates-of-compliance/contact-producer', {
  //       version: version,
  //       cert: cert || {},
  //       orgId: orgId,
  //       errors: errors
  //     })
  //   }
  //
  //   var log = req.session.data['coc-activity-log'] || {}
  //   if (!log[orgId]) log[orgId] = []
  //   var currentUser = req.session.data['currentUser']
  //   log[orgId].push({
  //     date: todayFormatted(),
  //     user: (currentUser && currentUser.name) || 'Current user',
  //     type: 'Contact',
  //     method: method,
  //     note: notes
  //   })
  //   req.session.data['coc-activity-log'] = log
  //
  //   req.session.data['coc-just-contacted'] = orgId
  //
  //   delete req.session.data['contact-method']
  //   delete req.session.data['contact-notes']
  //
  //   res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId)
  // })
}

module.exports = {
  registerCocRoutes
}
