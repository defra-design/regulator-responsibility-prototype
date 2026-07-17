// ============================================
// M2 NOTIFICATION ROUTES
// ============================================
//
// Bulk email notification flow for team leads.
// Select a scenario, review recipient count,
// preview the email template, and confirm send.
// Sent history tracks all previous bulk sends.
//
// Exports: registerM2NotificationRoutes
// ============================================

var certificatesData = require('../../data/certificates.json')
var cocUtils = require('../../lib/coc-utils')
var dateUtils = require('../../utils/date-utils')
var getObligationStatus = cocUtils.getObligationStatus
var getMaterialBreakdown = cocUtils.getMaterialBreakdown
var getObligationPercent = cocUtils.getObligationPercent
var formatDisplayDate = dateUtils.formatDisplayDate
var version = 'v3'

var filterBySearch = cocUtils.filterBySearch
var SESSION_KEYS = {
  SENT_HISTORY: 'm2-notification-sent-history',
  SEND_SUCCESS: 'm2-notification-send-success',
  STATUS_OVERRIDES: 'mvp-coc-status-overrides',
  TAB: 'mvp-coc-tab',
  SEARCH: 'mvp-coc-search',
  ACCEPT_SUCCESS: 'mvp-coc-accept-success',
  CANCEL_SUCCESS: 'mvp-coc-cancel-success',
  DEADLINE_PASSED: 'mvp-coc-deadline-passed'
}

// ============================================
// SCENARIOS CONFIG
// ============================================

var SCENARIOS = {
  'obligation-met-not-submitted': {
    label: 'Obligations met but certificate not submitted',
    templatePath: 'email-obligation-met-not-submitted',
    filter: function (cert) {
      return cert.submissionStatus === 'Not submitted' && cert.obligationStatus === 'met'
    }
  },
  'prns-not-accepted': {
    label: 'PRNs purchased but not accepted',
    templatePath: 'email-prns-not-accepted',
    filter: function (cert) {
      return cert.submissionStatus === 'Not submitted' &&
             cert.obligationStatus === 'not-met' &&
             cert.obligationPercent >= 50
    }
  },
  'near-deadline': {
    label: 'Near deadline \u2014 need to purchase PRNs',
    templatePath: 'email-nearly-met-deadline',
    filter: function (cert) {
      return cert.submissionStatus === 'Not submitted' &&
             cert.obligationStatus === 'not-met' &&
             cert.obligationPercent >= 75
    }
  },
  'reminder-prn-purchase': {
    label: 'Reminder to purchase PRNs',
    templatePath: 'email-reminder-prn-purchase',
    filter: function (cert) {
      return cert.submissionStatus === 'Not submitted' &&
             cert.obligationStatus === 'not-met' &&
             cert.obligationPercent < 50
    }
  }
}

// ============================================
// HELPER: Enrich certificates with obligation data
// ============================================

function enrichCertificates (sessionOverrides) {
  var overrides = sessionOverrides || {}
  var certs = Object.values(certificatesData.certificates)

  // Apply session overrides (actioned certificates)
  certs = certs.map(function (c) {
    var override = overrides[c.orgId]
    if (override) {
      var merged = Object.assign({}, c, {
        reviewStatus: override.reviewStatus || c.reviewStatus,
        reviewedBy: override.reviewedBy || c.reviewedBy,
        reviewDate: override.actionDate || c.reviewDate,
        actionTime: override.actionTime || null,
        cancelReason: override.cancelReason || null,
        cancelNote: override.cancelNote || null,
        resubmission: override.resubmission || c.resubmission || false,
        previousCancellation: override.previousCancellation || c.previousCancellation || null
      })
      if (override.submissionStatus) {
        merged.submissionStatus = override.submissionStatus
      }
      if (override.submissionDate) {
        merged.submissionDate = override.submissionDate
      }
      if (override.contacted) {
        merged.contacted = override.contacted
        merged.contactedDate = override.contactedDate
        merged.contactedScenario = override.contactedScenario
      }
      return merged
    }
    return c
  })

  // Enrich each certificate with obligation status and breakdown
  return certs.map(function (cert) {
    var obligationStatus = getObligationStatus(cert.materials)
    var breakdown = getMaterialBreakdown(cert.materials)
    var obligationPercent = getObligationPercent(breakdown, obligationStatus)

    // Apply obligation overrides from session
    var override = overrides[cert.orgId]
    if (override && override.obligationStatus) {
      obligationStatus = override.obligationStatus
      obligationPercent = override.obligationPercent
    }

    return Object.assign({}, cert, {
      obligationStatus: obligationStatus,
      obligationPercent: obligationPercent,
      breakdown: breakdown
    })
  })
}

// ============================================
// HELPER: Get scenario counts
// ============================================

function getScenarioCounts (allCerts) {
  var counts = {}
  Object.keys(SCENARIOS).forEach(function (key) {
    counts[key] = allCerts.filter(SCENARIOS[key].filter).length
  })
  return counts
}

// ============================================
// ROUTE REGISTRATION
// ============================================

// ============================================
// HELPER: Look up a certificate by orgId or redirect to list
// ============================================

function findCertOrRedirect (req, res) {
  var orgId = req.query.orgId || req.body.orgId
  var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
  var cert = allCerts.find(function (c) { return c.orgId === orgId })
  if (!cert) {
    res.redirect('/' + version + '/certificates-of-compliance/exploration/notifications/certificates--cards-submissions')
    return null
  }
  return cert
}

function registerM2NotificationRoutes (router) {

  // ------------------------------------------
  // HELPER: Build render data for certificate list pages
  // Shared by m2 overview and submissions pages
  // ------------------------------------------
  function getCertificatesRenderData (req) {
    var activeTab = req.query[SESSION_KEYS.TAB] || 'submitted'
    var searchTerm = (req.query[SESSION_KEYS.SEARCH] || '').trim()

    delete req.session.data[SESSION_KEYS.TAB]
    delete req.session.data[SESSION_KEYS.SEARCH]

    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})

    var searchResults = searchTerm ? filterBySearch(allCerts, searchTerm) : []

    var submittedData = allCerts.filter(function (cert) {
      return cert.submissionStatus !== 'Not submitted' &&
             cert.submissionStatus !== 'Late' &&
             cert.reviewStatus === 'Pending'
    }).sort(function (a, b) {
      return new Date(a.submissionDate) - new Date(b.submissionDate)
    })

    var compliantData = allCerts.filter(function (cert) {
      return cert.reviewStatus === 'Accepted' && cert.obligationStatus === 'met'
    }).sort(function (a, b) {
      return new Date(b.submissionDate) - new Date(a.submissionDate)
    })

    var nonCompliantData = allCerts.filter(function (cert) {
      return cert.reviewStatus === 'Accepted' && cert.obligationStatus !== 'met'
    }).sort(function (a, b) {
      return new Date(b.submissionDate) - new Date(a.submissionDate)
    })

    var cancelledData = allCerts.filter(function (cert) {
      return cert.reviewStatus === 'Cancelled'
    }).sort(function (a, b) {
      return new Date(b.submissionDate) - new Date(a.submissionDate)
    })

    var notSubmittedData = allCerts.filter(function (cert) {
      return cert.submissionStatus === 'Not submitted' ||
             cert.submissionStatus === 'Late'
    }).sort(function (a, b) {
      return (b.obligationPercent || 0) - (a.obligationPercent || 0)
    })

    var tabData
    if (activeTab === 'compliant') {
      tabData = compliantData
    } else if (activeTab === 'non-compliant') {
      tabData = nonCompliantData
    } else if (activeTab === 'cancelled') {
      tabData = cancelledData
    } else if (activeTab === 'not-submitted') {
      tabData = notSubmittedData
    } else {
      tabData = submittedData
    }

    searchResults = searchResults.map(function (cert) {
      var statusLabel, statusClass
      if (cert.reviewStatus === 'Cancelled') {
        statusLabel = 'Cancelled'
        statusClass = 'govuk-tag--yellow'
      } else if (cert.reviewStatus === 'Accepted' && cert.obligationStatus === 'met') {
        statusLabel = 'Compliant'
        statusClass = 'govuk-tag--green'
      } else if (cert.reviewStatus === 'Accepted') {
        statusLabel = 'Non-compliant'
        statusClass = 'govuk-tag--red'
      } else if (cert.submissionStatus === 'Not submitted') {
        statusLabel = 'Not submitted'
        statusClass = 'govuk-tag--grey'
      } else if (cert.submissionStatus === 'Late') {
        statusLabel = 'Late'
        statusClass = 'govuk-tag--orange'
      } else {
        statusLabel = 'Submitted'
        statusClass = 'govuk-tag--blue'
      }
      return Object.assign({}, cert, {
        displayStatus: statusLabel,
        displayStatusClass: statusClass
      })
    })

    var totalOrgs = submittedData.length + compliantData.length + nonCompliantData.length + cancelledData.length + notSubmittedData.length

    // Pagination
    var perPage = 50
    var currentPage = parseInt(req.query.page, 10) || 1
    var totalItems = tabData.length
    var totalPages = Math.ceil(totalItems / perPage)
    if (currentPage > totalPages) currentPage = totalPages
    if (currentPage < 1) currentPage = 1
    var paginatedData = tabData.slice((currentPage - 1) * perPage, currentPage * perPage)

    delete req.session.data['page']

    return {
      tabData: paginatedData,
      activeTab: activeTab,
      submittedCount: submittedData.length,
      compliantCount: compliantData.length,
      nonCompliantCount: nonCompliantData.length,
      cancelledCount: cancelledData.length,
      notSubmittedCount: notSubmittedData.length,
      totalOrgs: totalOrgs,
      totalItems: totalItems,
      searchTerm: searchTerm,
      searchResults: searchResults,
      deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
      version: version,
      pageNumber: currentPage,
      totalPages: totalPages
    }
  }

  // ------------------------------------------
  // GET /m2/certificates--cards-overview
  // ------------------------------------------
  router.get('/certificates-of-compliance/exploration/notifications/certificates--cards-overview', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/certificates-of-compliance/exploration/notifications/certificates--cards-overview', data)
  })

  // ------------------------------------------
  // GET /m2/certificates--cards-submissions
  // ------------------------------------------
  router.get('/certificates-of-compliance/exploration/notifications/certificates--cards-submissions', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/certificates-of-compliance/exploration/notifications/certificates--cards-submissions', data)
  })

  // ------------------------------------------
  // GET /m2/certificate-details
  // ------------------------------------------
  router.get('/certificates-of-compliance/exploration/notifications/certificate-details', function (req, res) {
    var activeTab = req.query[SESSION_KEYS.TAB] || 'submitted'
    var cert = findCertOrRedirect(req, res)
    if (!cert) return

    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS]
    delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]

    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'

    res.render(version + '/certificates-of-compliance/exploration/notifications/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      activeTab: activeTab,
      acceptSuccess: acceptSuccess === cert.orgId,
      cancelSuccess: cancelSuccess === cert.orgId,
      isMonitoring: isMonitoring,
      deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
      version: version
    })
  })

  // ------------------------------------------
  // GET /m2/notifications/select-scenario
  // ------------------------------------------
  router.get('/certificates-of-compliance/exploration/notifications/notifications/select-scenario', function (req, res) {
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var scenarioCounts = getScenarioCounts(allCerts)

    res.render(version + '/certificates-of-compliance/exploration/notifications/notifications/select-scenario', {
      scenarioCounts: scenarioCounts,
      error: req.query.error === 'true',
      version: version
    })
  })

  // ------------------------------------------
  // POST /m2/notifications/select-scenario
  // ------------------------------------------
  router.post('/certificates-of-compliance/exploration/notifications/notifications/select-scenario', function (req, res) {
    var scenario = req.body['notification-scenario']
    if (!scenario) {
      return res.redirect('/' + version + '/certificates-of-compliance/exploration/notifications/notifications/select-scenario?error=true')
    }
    req.session.data['m2-notification-scenario'] = scenario
    res.redirect('/' + version + '/certificates-of-compliance/exploration/notifications/notifications/review-send')
  })

  // ------------------------------------------
  // GET /m2/notifications/review-send
  // ------------------------------------------
  router.get('/certificates-of-compliance/exploration/notifications/notifications/review-send', function (req, res) {
    var scenarioKey = req.session.data['m2-notification-scenario']
    if (!scenarioKey || !SCENARIOS[scenarioKey]) {
      return res.redirect('/' + version + '/certificates-of-compliance/exploration/notifications/notifications/select-scenario')
    }

    var scenario = SCENARIOS[scenarioKey]
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var matchingCerts = allCerts.filter(scenario.filter)

    res.render(version + '/certificates-of-compliance/exploration/notifications/notifications/review-send', {
      scenarioLabel: scenario.label,
      recipientCount: matchingCerts.length,
      templatePath: scenario.templatePath,
      version: version
    })
  })

  // ------------------------------------------
  // POST /m2/notifications/send
  // ------------------------------------------
  router.post('/certificates-of-compliance/exploration/notifications/notifications/send', function (req, res) {
    var scenarioKey = req.session.data['m2-notification-scenario']
    if (!scenarioKey || !SCENARIOS[scenarioKey]) {
      return res.redirect('/' + version + '/certificates-of-compliance/exploration/notifications/notifications/select-scenario')
    }

    var scenario = SCENARIOS[scenarioKey]
    var overrides = req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}
    var allCerts = enrichCertificates(overrides)
    var matchingCerts = allCerts.filter(scenario.filter)
    var count = matchingCerts.length

    // Mark each matching cert as contacted, preserving existing overrides
    matchingCerts.forEach(function (cert) {
      var existingOverride = overrides[cert.orgId] || {}
      overrides[cert.orgId] = Object.assign({}, existingOverride, {
        contacted: true,
        contactedDate: formatDisplayDate(new Date().toISOString().split('T')[0]),
        contactedScenario: scenarioKey
      })
    })
    req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = overrides

    // Add to sent history
    var currentUser = req.session.data['currentUser']
    var sentHistory = req.session.data[SESSION_KEYS.SENT_HISTORY] || []
    sentHistory.unshift({
      scenario: scenario.label,
      recipientCount: count,
      dateSent: formatDisplayDate(new Date().toISOString().split('T')[0]),
      sentBy: (currentUser && currentUser.name) || 'Current user'
    })
    req.session.data[SESSION_KEYS.SENT_HISTORY] = sentHistory

    // Set success banner and clear scenario selection
    req.session.data[SESSION_KEYS.SEND_SUCCESS] = 'Email sent to ' + count + ' producers'
    delete req.session.data['m2-notification-scenario']

    res.redirect('/' + version + '/certificates-of-compliance/exploration/notifications/notifications/sent-history')
  })

  // ------------------------------------------
  // GET /m2/notifications/sent-history
  // ------------------------------------------
  router.get('/certificates-of-compliance/exploration/notifications/notifications/sent-history', function (req, res) {
    var sentHistory = req.session.data[SESSION_KEYS.SENT_HISTORY] || []
    var sendSuccess = req.session.data[SESSION_KEYS.SEND_SUCCESS]
    delete req.session.data[SESSION_KEYS.SEND_SUCCESS]

    res.render(version + '/certificates-of-compliance/exploration/notifications/notifications/sent-history', {
      sentHistory: sentHistory,
      sendSuccess: sendSuccess,
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      version: version
    })
  })
}

module.exports = { registerM2NotificationRoutes }
