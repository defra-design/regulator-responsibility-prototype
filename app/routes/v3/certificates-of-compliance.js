// ============================================
// CERTIFICATES OF COMPLIANCE ROUTES
// ============================================
// Handles the CoC list page with three tabs:
// - Certificates to review (submitted + pending)
// - Obligation tracking (all orgs from prn-obligations)
// - Completed reviews (approved/queried/cancelled)
//
// Each tab has its own filter set, data source, and enrichment.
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
  getCocReviewFilterValues,
  filterCocReviewCertificates,
  hasActiveCocReviewFilters,
  clearCocReviewFilters,
  getCocTrackingFilterValues,
  filterCocTrackingOrgs,
  hasActiveCocTrackingFilters,
  clearCocTrackingFilters,
  getCocCompletedFilterValues,
  filterCocCompletedCertificates,
  hasActiveCocCompletedFilters,
  clearCocCompletedFilters
} = require('../../lib/coc-filtering')

const version = 'v3'

// ============================================
// HELPER: Get review certificates
// ============================================

/**
 * Filter and enrich certificates for the review tab.
 * Shows only submitted (not "Not submitted") certificates with Pending review status.
 * Enriches each with obligation status, auto-approve flag, and materials summary.
 * Auto-approve candidates sorted first.
 *
 * @param {object} allCerts - Certificates keyed by orgId from certificates.json
 * @returns {Array} Enriched certificate array, auto-approve first
 */
function getReviewCertificates (allCerts, sessionOverrides, scenarioActive) {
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

  // Only submitted/late certs that are still pending review
  // Exclude certs that have been actioned in session
  const review = certs.filter(cert => {
    var override = overrides[cert.orgId]
    if (override && override.reviewStatus !== 'Pending') return false
    return cert.submissionStatus !== 'Not submitted' &&
      cert.reviewStatus === 'Pending'
  })

  // Enrich each certificate
  const enriched = review.map(cert => {
    const obligationStatus = getObligationStatus(cert.materials)
    const autoApprove = isAutoApproveCandidate(cert)
    const breakdown = getMaterialBreakdown(cert.materials)
    const metCount = breakdown.filter(m => m.status === 'met').length
    const totalCount = breakdown.length
    const materialsSummary = totalCount > 0 ? metCount + ' of ' + totalCount + ' met' : 'No materials'

    return Object.assign({}, cert, {
      obligationStatus: obligationStatus,
      isAutoApprove: autoApprove,
      materialsSummary: materialsSummary
    })
  })

  // Sort: auto-approve first, late last
  enriched.sort((a, b) => {
    // Tier 1: auto-approve first
    if (a.isAutoApprove && !b.isAutoApprove) return -1
    if (!a.isAutoApprove && b.isAutoApprove) return 1
    // Tier 2: late submissions last
    var aLate = a.submissionStatus === 'Late' ? 1 : 0
    var bLate = b.submissionStatus === 'Late' ? 1 : 0
    if (aLate !== bLate) return aLate - bLate
    return 0
  })

  return enriched
}

// ============================================
// HELPER: Get completed certificates
// ============================================

/**
 * Filter and enrich certificates for the completed tab.
 * Shows certificates with Approved, Queried, or Cancelled review status.
 *
 * @param {object} allCerts - Certificates keyed by orgId from certificates.json
 * @returns {Array} Enriched certificate array with reviewOutcome
 */
function getCompletedCertificates (allCerts, sessionOverrides) {
  var overrides = sessionOverrides || {}
  const certs = Object.values(allCerts)

  const completed = certs.filter(cert =>
    cert.reviewStatus === 'Approved' ||
    cert.reviewStatus === 'Queried' ||
    cert.reviewStatus === 'Cancelled'
  )

  // Add session-overridden certs (actioned this session)
  for (var oid in overrides) {
    if (overrides[oid].reviewStatus !== 'Pending') {
      var baseCert = allCerts[oid]
      if (baseCert && !completed.some(c => c.orgId === oid)) {
        completed.push(Object.assign({}, baseCert, { reviewStatus: overrides[oid].reviewStatus }))
      }
    }
  }

  return completed.map(cert => {
    const obligationStatus = getObligationStatus(cert.materials)
    const breakdown = getMaterialBreakdown(cert.materials)
    const metCount = breakdown.filter(m => m.status === 'met').length
    const totalCount = breakdown.length
    const materialsSummary = totalCount > 0 ? metCount + ' of ' + totalCount + ' met' : 'No materials'

    return Object.assign({}, cert, {
      obligationStatus: obligationStatus,
      isAutoApprove: isAutoApproveCandidate(cert),
      materialsSummary: materialsSummary,
      reviewOutcome: cert.reviewStatus
    })
  })
}

// ============================================
// HELPER: Get all org obligations for tracking
// ============================================

/**
 * Build obligation tracking list including ALL orgs (green included).
 * Unlike getOrgObligationsList which excludes green, this includes every
 * org so regulators can see the full portfolio.
 *
 * @param {Date} referenceDate - Current/reference date for RAG calculation
 * @returns {Array} Array of org objects with worstStatus, aggregatedPercent
 */
function getAllOrgObligationsForTracking (referenceDate) {
  const obligations = prnData.obligations || {}
  const result = []

  for (const orgId of Object.keys(obligations)) {
    const orgResult = getOrgObligations(orgId, referenceDate)
    if (!orgResult) continue

    // Determine worst status across all materials
    const hasRed = orgResult.materials.some(m => m.status === 'red')
    const hasAmber = orgResult.materials.some(m => m.status === 'amber')

    let worstStatus
    if (hasRed) {
      worstStatus = 'red'
    } else if (hasAmber) {
      worstStatus = 'amber'
    } else {
      worstStatus = 'green'
    }

    // Calculate aggregated percentage across all materials
    const totalAccepted = orgResult.materials.reduce((sum, m) => sum + m.acceptedTonnes, 0)
    const totalObligation = orgResult.materials.reduce((sum, m) => sum + m.obligationTonnes, 0)
    const aggregatedPercent = totalObligation > 0
      ? Math.round((totalAccepted / totalObligation) * 100)
      : 100

    // Derive typeLabel from producerSize
    const typeLabel = orgResult.producerSize === 'compliance-scheme'
      ? 'Compliance scheme'
      : 'Direct producer'

    result.push({
      orgId: orgId,
      orgName: orgResult.orgName,
      producerSize: orgResult.producerSize,
      typeLabel: typeLabel,
      worstStatus: worstStatus,
      aggregatedPercent: aggregatedPercent,
      materialCount: orgResult.materials.length
    })
  }

  return result
}

// ============================================
// HELPER: Get merged tracking data
// ============================================

/**
 * Merge certificates.json with PRN obligation data for the tracking tab.
 * Uses certificates as the primary data source (all orgs), enriched with
 * obligation progress from prn-obligations.json.
 *
 * @param {Date} referenceDate - Current/reference date
 * @returns {Array} Array of merged org objects with submissionStatus, needsAttention
 */
function getTrackingData (referenceDate) {
  var allCerts = certificatesData.certificates || {}
  var prnOrgs = getAllOrgObligationsForTracking(referenceDate)
  var result = []

  for (var orgId in allCerts) {
    var cert = allCerts[orgId]
    var prnOrg = prnOrgs.find(function (o) { return o.orgId === orgId })

    result.push({
      orgId: cert.orgId,
      orgName: cert.orgName,
      typeLabel: cert.typeLabel,
      producerSize: cert.type,
      submissionStatus: cert.submissionStatus,
      worstStatus: prnOrg ? prnOrg.worstStatus : null,
      aggregatedPercent: prnOrg ? prnOrg.aggregatedPercent : 0,
      needsAttention: prnOrg ? needsAttention(prnOrg.aggregatedPercent, referenceDate) : false
    })
  }

  return result
}

// ============================================
// HELPER: Format CH officer name
// ============================================

/**
 * Format a Companies House officer name from "SURNAME, Forename" to "Forename Surname".
 *
 * @param {string} chName - Officer name in CH format
 * @returns {string} Readable name
 */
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

/**
 * Extract all unique team members from team-config.json as regulators.
 *
 * @returns {Array} Array of { name, id } objects
 */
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

// ============================================
// ROUTE REGISTRATION
// ============================================

/**
 * Register all certificate of compliance routes.
 *
 * @param {object} router - Express router instance from v3 index
 */
function registerCocRoutes (router) {
  const basePath = '/certificates-of-compliance/certificates-of-compliance'
  const clearPath = '/certificates-of-compliance/certificates-of-compliance-clear'
  const templatePath = version + '/certificates-of-compliance/certificates-of-compliance'
  const itemsPerPage = 50

  // ============================================
  // GET: Main list page with tabs
  // ============================================
  router.get(basePath, function (req, res) {
    try {
      const activeTab = req.query.tab || 'review'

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

      let tabData = []
      let hasFilters = false
      let totalItems = 0
      let behindCount = 0

      var justAssigned = null
      var regulators = getAllRegulators()

      if (activeTab === 'review') {
        // Review tab: submitted + pending certificates
        var reviewCerts = getReviewCertificates(allCerts, sessionOverrides, scenarioActive)

        // Seed allocations on first visit
        if (req.session.data['v3-coc-allocations'] === undefined) {
          var allocations = {}
          var seedCount = Math.min(6, reviewCerts.length)
          for (var si = 0; si < seedCount; si++) {
            allocations[reviewCerts[si].orgId] = regulators[si % 3].id
          }
          req.session.data['v3-coc-allocations'] = allocations
        }

        // Enrich review certs with allocation data (before filtering)
        var currentAllocations = req.session.data['v3-coc-allocations'] || {}
        var regMap = {}
        regulators.forEach(function (r) { regMap[r.id] = r.name })
        reviewCerts = reviewCerts.map(function (cert) {
          var regId = currentAllocations[cert.orgId]
          return Object.assign({}, cert, {
            assignedTo: regId ? (regMap[regId] || null) : null,
            assignedToId: regId || null
          })
        })

        const filterValues = getCocReviewFilterValues(req.session.data || {})
        tabData = filterCocReviewCertificates(reviewCerts, filterValues)
        hasFilters = hasActiveCocReviewFilters(filterValues)

        // Check for assignment success banner
        justAssigned = req.session.data['coc-just-assigned']
        if (justAssigned) {
          delete req.session.data['coc-just-assigned']
        }
      } else if (activeTab === 'tracking') {
        // Tracking tab: all orgs from certificates.json merged with PRN obligations
        const allOrgs = getTrackingData(new Date())
        const filterValues = getCocTrackingFilterValues(req.session.data || {})
        tabData = filterCocTrackingOrgs(allOrgs, filterValues)
        hasFilters = hasActiveCocTrackingFilters(filterValues)
        // Count non-submitters for summary line (before filtering)
        behindCount = allOrgs.filter(org => org.submissionStatus === 'Not submitted').length
      } else if (activeTab === 'completed') {
        // Completed tab: reviewed certificates
        const completedCerts = getCompletedCertificates(allCerts, sessionOverrides)
        const filterValues = getCocCompletedFilterValues(req.session.data || {})
        tabData = filterCocCompletedCertificates(completedCerts, filterValues)
        hasFilters = hasActiveCocCompletedFilters(filterValues)
      }

      totalItems = tabData.length

      // Pagination
      const totalPages = Math.ceil(totalItems / itemsPerPage) || 1
      const currentPage = Math.max(1, Math.min(parseInt(req.query.page) || 1, totalPages))
      const startIndex = (currentPage - 1) * itemsPerPage
      const paginatedData = tabData.slice(startIndex, startIndex + itemsPerPage)
      const pagination = buildPagination(currentPage, totalPages, basePath + '?tab=' + activeTab)

      res.render(templatePath, {
        version: version,
        activeTab: activeTab,
        tabData: paginatedData,
        hasFilters: hasFilters,
        pagination: pagination,
        currentPage: currentPage,
        totalPages: totalPages,
        totalItems: totalItems,
        behindCount: behindCount,
        nonSubmissionCount: behindCount,
        scenarioActive: scenarioActive,
        regulators: regulators,
        justAssigned: justAssigned
      })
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
    const tab = req.query.tab || req.body.tab || 'review'
    res.redirect(basePath + '?tab=' + tab)
  })

  // ============================================
  // POST: Assign certificates to regulator
  // ============================================
  router.post('/certificates-of-compliance/assign-certificates', function (req, res) {
    var selectedOrgIds = req.body['selected-certificates']
    if (!selectedOrgIds) selectedOrgIds = []
    if (typeof selectedOrgIds === 'string') selectedOrgIds = [selectedOrgIds]
    var assignTo = req.body['coc-assign-to']

    if (selectedOrgIds.length === 0 || !assignTo) {
      return res.redirect(basePath + '?tab=review')
    }

    if (!req.session.data['v3-coc-allocations']) {
      req.session.data['v3-coc-allocations'] = {}
    }
    selectedOrgIds.forEach(function (orgId) {
      req.session.data['v3-coc-allocations'][orgId] = assignTo
    })

    var regulators = getAllRegulators()
    var reg = regulators.find(function (r) { return r.id === assignTo })
    var name = reg ? reg.name : assignTo

    req.session.data['coc-just-assigned'] = {
      count: selectedOrgIds.length,
      regulatorName: name
    }

    // Clear form data from session to prevent stale selections
    delete req.session.data['coc-assign-to']
    delete req.session.data['selected-certificates']

    res.redirect(basePath + '?tab=review')
  })

  // ============================================
  // GET: Clear filters
  // ============================================
  router.get(clearPath, function (req, res) {
    const tab = req.query.tab || 'review'

    if (tab === 'review') {
      clearCocReviewFilters(req.session.data)
    } else if (tab === 'tracking') {
      clearCocTrackingFilters(req.session.data)
    } else if (tab === 'completed') {
      clearCocCompletedFilters(req.session.data)
    }

    res.redirect(basePath + '?tab=' + tab)
  })

  // ============================================
  // GET: Certificate detail page
  // ============================================
  var detailPath = '/certificates-of-compliance/certificate-details'
  var detailTemplatePath = version + '/certificates-of-compliance/certificate-details'

  router.get(detailPath, async function (req, res) {
    try {
      var orgId = req.query.orgId
      var allCerts = certificatesData.certificates || {}
      var cert = allCerts[orgId]

      if (!cert) {
        return res.redirect(basePath)
      }

      // Apply session status override if actioned this session
      var sessionOverrides = req.session.data['coc-status-overrides'] || {}
      var actionData = sessionOverrides[orgId] || null
      if (actionData) {
        cert = Object.assign({}, cert, { reviewStatus: actionData.reviewStatus })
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
          // Check session cache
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

            // Format officers for display
            formattedOfficers = []
            for (var i = 0; i < officers.length; i++) {
              formattedOfficers.push({
                formattedName: formatOfficerName(officers[i].name),
                role: officers[i].role,
                appointedOn: officers[i].appointedOn
              })
            }

            // Add formatted matched name if matched officer exists
            if (personResult.matchedOfficer) {
              personResult.formattedMatchedName = formatOfficerName(personResult.matchedOfficer.name)
            }

            // Cache results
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

      // Session flag checks for banners (Phase 18)
      var showApprovalBanner = req.session.data['coc-just-approved'] === orgId
      var showQueryBanner = req.session.data['coc-just-queried'] === orgId
      var showCancelBanner = req.session.data['coc-just-cancelled'] === orgId

      // Contact banner
      var showContactBanner = req.session.data['coc-just-contacted'] === orgId
      if (showContactBanner) delete req.session.data['coc-just-contacted']

      // Clear flags after reading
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
        showCompanyWarning: true,
        showApprovalBanner: showApprovalBanner,
        showQueryBanner: showQueryBanner,
        showCancelBanner: showCancelBanner,
        showContactBanner: showContactBanner,
        actionData: actionData,
        activityLog: (req.session.data['coc-activity-log'] || {})[orgId] || [],
        scenarioActive: req.session.data['coc-scenario-late'] || false,
        assignedToName: assignedToName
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
    req.session.data['coc-just-approved'] = orgId
    if (!req.session.data['coc-status-overrides']) {
      req.session.data['coc-status-overrides'] = {}
    }
    req.session.data['coc-status-overrides'][orgId] = {
      reviewStatus: 'Approved',
      actionDate: '17 March 2026'
    }

    // Append to activity log
    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: '17 March 2026',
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
    var checkboxItems = breakdown.map(function (m) {
      var label = m.materialLabel
      if (m.status === 'not-met') {
        label += ' \u2014 shortfall of ' + m.shortfall + ' tonnes'
      }
      return {
        value: m.materialKey,
        text: label,
        checked: m.status === 'not-met'
      }
    })
    res.render(version + '/certificates-of-compliance/query-certificate', {
      version: version,
      cert: cert,
      orgId: orgId,
      checkboxItems: checkboxItems
    })
  })

  // ============================================
  // POST: Query certificate
  // ============================================
  router.post(queryPath, function (req, res) {
    var orgId = req.body.orgId
    var queriedMaterials = req.body['queried-materials'] || []
    if (typeof queriedMaterials === 'string') queriedMaterials = [queriedMaterials]
    var reason = req.body['query-reason'] || ''

    // Build material labels for display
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
    req.session.data['coc-status-overrides'][orgId] = {
      reviewStatus: 'Queried',
      actionDate: '17 March 2026',
      reason: reason,
      queriedMaterials: queriedMaterials,
      queriedMaterialLabels: queriedMaterialLabels
    }

    // Append to activity log
    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: '17 March 2026',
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
    var reason = req.body['cancel-reason'] || ''
    var resubmission = req.body['resubmission'] === 'yes'

    req.session.data['coc-just-cancelled'] = orgId
    if (!req.session.data['coc-status-overrides']) {
      req.session.data['coc-status-overrides'] = {}
    }
    req.session.data['coc-status-overrides'][orgId] = {
      reviewStatus: 'Cancelled',
      actionDate: '17 March 2026',
      reason: reason,
      resubmissionRequested: resubmission
    }

    // Append to activity log
    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: '17 March 2026',
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Cancelled',
      note: reason,
      resubmissionRequested: resubmission
    })
    req.session.data['coc-activity-log'] = log

    res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId)
  })

  // ============================================
  // GET: Contact producer form
  // ============================================
  var contactPath = '/certificates-of-compliance/contact-producer'
  router.get(contactPath, function (req, res) {
    var orgId = req.query.orgId
    var allCerts = certificatesData.certificates || {}
    var cert = allCerts[orgId]
    if (!cert) {
      return res.redirect(basePath)
    }
    res.render(version + '/certificates-of-compliance/contact-producer', {
      version: version,
      cert: cert,
      orgId: orgId
    })
  })

  // ============================================
  // POST: Record contact
  // ============================================
  router.post(contactPath, function (req, res) {
    var orgId = req.body.orgId
    var method = req.body['contact-method']
    var notes = req.body['contact-notes']

    // Validate required fields
    var errors = {}
    if (!method) errors['contact-method'] = 'Select how you contacted the producer'
    if (!notes || notes.trim() === '') errors['contact-notes'] = 'Enter details of the contact'

    if (Object.keys(errors).length > 0) {
      var allCerts = certificatesData.certificates || {}
      var cert = allCerts[orgId]
      return res.render(version + '/certificates-of-compliance/contact-producer', {
        version: version,
        cert: cert || {},
        orgId: orgId,
        errors: errors
      })
    }

    // Append to activity log
    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: '17 March 2026',
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Contact',
      method: method,
      note: notes
    })
    req.session.data['coc-activity-log'] = log

    // Banner flag
    req.session.data['coc-just-contacted'] = orgId

    // Clear form data from session
    delete req.session.data['contact-method']
    delete req.session.data['contact-notes']

    res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId)
  })
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  registerCocRoutes
}
