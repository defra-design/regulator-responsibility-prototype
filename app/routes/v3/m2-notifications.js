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

var SESSION_KEYS = {
  SENT_HISTORY: 'm2-notification-sent-history',
  SEND_SUCCESS: 'm2-notification-send-success',
  STATUS_OVERRIDES: 'mvp-coc-status-overrides'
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

function registerM2NotificationRoutes (router) {

  // ------------------------------------------
  // GET /m2/notifications/select-scenario
  // ------------------------------------------
  router.get('/m2/notifications/select-scenario', function (req, res) {
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var scenarioCounts = getScenarioCounts(allCerts)

    res.render(version + '/m2/notifications/select-scenario', {
      scenarioCounts: scenarioCounts,
      error: req.query.error === 'true',
      version: version
    })
  })

  // ------------------------------------------
  // POST /m2/notifications/select-scenario
  // ------------------------------------------
  router.post('/m2/notifications/select-scenario', function (req, res) {
    var scenario = req.body['notification-scenario']
    if (!scenario) {
      return res.redirect('/' + version + '/m2/notifications/select-scenario?error=true')
    }
    req.session.data['m2-notification-scenario'] = scenario
    res.redirect('/' + version + '/m2/notifications/review-send')
  })

  // ------------------------------------------
  // GET /m2/notifications/review-send
  // ------------------------------------------
  router.get('/m2/notifications/review-send', function (req, res) {
    var scenarioKey = req.session.data['m2-notification-scenario']
    if (!scenarioKey || !SCENARIOS[scenarioKey]) {
      return res.redirect('/' + version + '/m2/notifications/select-scenario')
    }

    var scenario = SCENARIOS[scenarioKey]
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var matchingCerts = allCerts.filter(scenario.filter)

    res.render(version + '/m2/notifications/review-send', {
      scenarioLabel: scenario.label,
      recipientCount: matchingCerts.length,
      templatePath: scenario.templatePath,
      version: version
    })
  })

  // ------------------------------------------
  // POST /m2/notifications/send
  // ------------------------------------------
  router.post('/m2/notifications/send', function (req, res) {
    var scenarioKey = req.session.data['m2-notification-scenario']
    if (!scenarioKey || !SCENARIOS[scenarioKey]) {
      return res.redirect('/' + version + '/m2/notifications/select-scenario')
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

    res.redirect('/' + version + '/m2/notifications/sent-history')
  })

  // ------------------------------------------
  // GET /m2/notifications/sent-history
  // ------------------------------------------
  router.get('/m2/notifications/sent-history', function (req, res) {
    var sentHistory = req.session.data[SESSION_KEYS.SENT_HISTORY] || []
    var sendSuccess = req.session.data[SESSION_KEYS.SEND_SUCCESS]
    delete req.session.data[SESSION_KEYS.SEND_SUCCESS]

    res.render(version + '/m2/notifications/sent-history', {
      sentHistory: sentHistory,
      sendSuccess: sendSuccess,
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      version: version
    })
  })
}

module.exports = { registerM2NotificationRoutes }
