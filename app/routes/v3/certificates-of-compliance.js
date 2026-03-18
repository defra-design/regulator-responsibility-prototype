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
      { date: '15 December 2025', user: 'Sarah Sheridan', type: 'Note', noteType: 'Conversation', note: 'Called to discuss H2 packaging data submission timeline. Producer confirmed they expect to submit by end of January.' },
      { date: '8 January 2026', user: 'Sarah Sheridan', type: 'Email', emailTemplate: 'Reminder', subject: 'Reminder: Certificate of compliance deadline', note: 'Sent reminder about 31 January deadline for 2024 compliance year certificate.' },
      { date: '20 January 2026', user: 'James Walker', type: 'Note', noteType: 'Decision made', note: 'Reviewed packaging data submission. H1 and H2 data accepted. Ready for certificate review once submitted.' }
    ],
    '667788': [
      { date: '3 January 2026', user: 'Priya Patel', type: 'Note', noteType: 'Conversation', note: 'Spoke with compliance manager. They are gathering PRN evidence for aluminium shortfall.' },
      { date: '12 January 2026', user: 'Priya Patel', type: 'Email', emailTemplate: 'Query', subject: 'Query regarding your certificate of compliance', note: 'Requested clarification on steel PRN acquisition timeline.' },
      { date: '28 January 2026', user: 'Priya Patel', type: 'Note', noteType: 'Query raised', note: 'Aluminium obligation still showing shortfall of 12 tonnes. Awaiting producer response to query.' }
    ],
    '112233': [
      { date: '20 December 2025', user: 'James Walker', type: 'Email', emailTemplate: 'Guidance', subject: 'Your recycling obligation requirements under EPR', note: 'Sent guidance on PRN acquisition requirements for first compliance year.' },
      { date: '15 January 2026', user: 'James Walker', type: 'Note', noteType: 'Conversation', note: 'Producer called asking about glass PRN requirements. Explained per-material targets.' },
      { date: '2 February 2026', user: 'Sarah Sheridan', type: 'Note', noteType: 'Reminder sent', note: 'Left voicemail reminding about overdue certificate submission.' }
    ],
    '998877': [
      { date: '10 January 2026', user: 'Sarah Sheridan', type: 'Note', noteType: 'Conversation', note: 'Discussed compliance scheme member reporting requirements. Producer confirmed they will submit through their scheme.' },
      { date: '25 January 2026', user: 'James Walker', type: 'Note', noteType: 'Decision made', note: 'Certificate submitted with all obligations met. Flagged for expedited review.' }
    ],
    '445566': [
      { date: '5 January 2026', user: 'Priya Patel', type: 'Email', emailTemplate: 'Warning', subject: 'Warning: Non-compliance with recycling obligations', note: 'Sent warning regarding significant plastic obligation shortfall.' },
      { date: '18 January 2026', user: 'Priya Patel', type: 'Note', noteType: 'Conversation', note: 'Producer acknowledged warning. Claim they have acquired additional PRNs not yet reflected in system.' },
      { date: '1 February 2026', user: 'Priya Patel', type: 'Note', noteType: 'Query raised', note: 'Requested evidence of additional PRN acquisitions claimed by producer.' }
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
      return Object.assign({}, c, { reviewStatus: override.reviewStatus })
    }
    return c
  })

  // Enrich each certificate
  return certs.map(cert => {
    var obligationStatus = cert.submissionStatus === 'Not submitted'
      ? null
      : getObligationStatus(cert.materials)
    var autoApprove = isAutoApproveCandidate(cert)
    var breakdown = getMaterialBreakdown(cert.materials)
    var metCount = breakdown.filter(m => m.status === 'met').length
    var totalCount = breakdown.length
    var materialsSummary = totalCount > 0 ? metCount + ' of ' + totalCount + ' met' : ''

    return Object.assign({}, cert, {
      obligationStatus: obligationStatus,
      isAutoApprove: autoApprove,
      materialsSummary: materialsSummary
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

// ============================================
// ROUTE REGISTRATION
// ============================================

function registerCocRoutes (router) {
  const basePath = '/certificates-of-compliance/certificates-of-compliance'
  const clearPath = '/certificates-of-compliance/certificates-of-compliance-clear'
  const templatePath = version + '/certificates-of-compliance/certificates-of-compliance'
  const itemsPerPage = 50

  // ============================================
  // GET: Main list page
  // ============================================
  router.get(basePath, function (req, res) {
    try {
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
      const totalPages = Math.ceil(totalItems / itemsPerPage) || 1
      const currentPage = Math.max(1, Math.min(parseInt(req.query.page) || 1, totalPages))
      const startIndex = (currentPage - 1) * itemsPerPage
      const paginatedData = tabData.slice(startIndex, startIndex + itemsPerPage)
      const pagination = buildPagination(currentPage, totalPages, basePath)

      res.render(templatePath, {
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
    res.redirect(basePath)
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
      return res.redirect(basePath)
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

    res.redirect(basePath)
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
        showCompanyWarning: true,
        showApprovalBanner: showApprovalBanner,
        showQueryBanner: showQueryBanner,
        showCancelBanner: showCancelBanner,
        showContactBanner: showContactBanner,
        showNoteBanner: showNoteBanner,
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
    req.session.data['coc-status-overrides'][orgId] = {
      reviewStatus: 'Approved',
      actionDate: todayFormatted()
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
    req.session.data['coc-status-overrides'][orgId] = {
      reviewStatus: 'Queried',
      actionDate: todayFormatted(),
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
    var resubmission = req.body['resubmission'] === 'yes'

    req.session.data['coc-just-cancelled'] = orgId
    if (!req.session.data['coc-status-overrides']) {
      req.session.data['coc-status-overrides'] = {}
    }
    req.session.data['coc-status-overrides'][orgId] = {
      reviewStatus: 'Cancelled',
      actionDate: todayFormatted(),
      reason: reason,
      resubmissionRequested: resubmission
    }

    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: todayFormatted(),
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Cancelled',
      note: reason,
      resubmissionRequested: resubmission
    })
    req.session.data['coc-activity-log'] = log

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
    if (!orgId || !(certificatesData.certificates || {})[orgId]) return res.redirect(basePath)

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

    var log = req.session.data['coc-activity-log'] || {}
    if (!log[orgId]) log[orgId] = []
    var currentUser = req.session.data['currentUser']
    log[orgId].push({
      date: todayFormatted(),
      user: (currentUser && currentUser.name) || 'Current user',
      type: 'Contact',
      method: method,
      note: notes
    })
    req.session.data['coc-activity-log'] = log

    req.session.data['coc-just-contacted'] = orgId

    delete req.session.data['contact-method']
    delete req.session.data['contact-notes']

    res.redirect('/v3/certificates-of-compliance/certificate-details?orgId=' + orgId)
  })
}

module.exports = {
  registerCocRoutes
}
