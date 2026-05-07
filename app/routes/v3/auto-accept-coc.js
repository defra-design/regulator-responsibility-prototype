// ============================================
// AUTO-ACCEPT COC ROUTES — proof of concept
// ============================================
//
// Throwaway exploration: certificates are automatically
// accepted on submission. Regulators only see Accepted,
// Cancelled, and Not submitted tabs and can cancel any
// auto-accepted cert that should not stand.
//
// Isolated from mvp-coc.js:
//   - Separate session keys (no cross-contamination
//     with the mvp prototype's overrides)
//   - Reuses the same certificates.json data (read-only)
//   - Routes mounted under /v3/certificates-of-compliance/auto-accept
//
// Exports: registerAutoAcceptCocRoutes
// ============================================

var certificatesData = require('../../data/certificates.json')
var cocUtils = require('../../lib/coc-utils')
var dateUtils = require('../../utils/date-utils')
var getObligationStatus = cocUtils.getObligationStatus
var getMaterialBreakdown = cocUtils.getMaterialBreakdown
var getObligationPercent = cocUtils.getObligationPercent
var filterBySearch = cocUtils.filterBySearch
var formatDisplayDate = dateUtils.formatDisplayDate
var version = 'v3'

// All session keys are namespaced "auto-accept-coc-*" so this POC
// never reads or writes the mvp prototype's session state.
var SESSION_KEYS = {
  TAB: 'auto-accept-coc-tab',
  SEARCH: 'auto-accept-coc-search',
  STATUS_OVERRIDES: 'auto-accept-coc-status-overrides',
  CANCEL_SUCCESS: 'auto-accept-coc-cancel-success'
}

var CANCEL_REASON_TEMPLATES = {
  'incorrect-signer': {
    label: 'Person signing the declaration doesn\'t match approved or delegated person',
    note: 'The person who signed the declaration does not match the approved person or delegated person we hold on record. Please check the approved and delegated persons listed on your account and resubmit with the correct signatory.'
  },
  'obligations-changed': {
    label: 'Obligations have changed',
    note: 'Your recycling obligations have changed since this certificate was submitted. The declaration no longer reflects your current obligation data. Please review your updated obligations and resubmit your certificate.'
  },
  'submitted-early': {
    label: 'Submitted early with time to purchase PRNs',
    note: 'This certificate was submitted before the deadline and there is still time to purchase PRNs or PERNs to meet your recycling obligations. We encourage you to acquire any outstanding evidence before resubmitting your certificate.'
  },
  'producer-request': {
    label: 'Requested by the producer',
    note: 'You asked us to cancel this certificate. We have actioned the cancellation on your behalf. You can submit a new certificate at any time before the deadline.'
  }
}

function synthesizeCancellationDetails (orgId) {
  var keys = Object.keys(CANCEL_REASON_TEMPLATES)
  var hash = 0
  var seed = (orgId || '') + '-cancel-reason'
  for (var i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i)
    hash = hash & hash
  }
  return CANCEL_REASON_TEMPLATES[keys[Math.abs(hash) % keys.length]]
}

// ============================================
// HELPER: Enrich certificates with obligation data
// AUTO-ACCEPT BEHAVIOUR: any cert that has been submitted (and was
// not cancelled in-session) is treated as Accepted. The underlying
// JSON data is unchanged — we only flip the in-memory reviewStatus
// for the regulator-facing view.
// ============================================
function enrichCertificates (sessionOverrides) {
  var overrides = sessionOverrides || {}
  var certs = Object.values(certificatesData.certificates)

  certs = certs.map(function (c) {
    var override = overrides[c.orgId]
    if (override) {
      var merged = Object.assign({}, c, {
        reviewStatus: override.reviewStatus || c.reviewStatus,
        reviewedBy: override.reviewedBy || c.reviewedBy,
        reviewDate: override.actionDate || c.reviewDate,
        actionTime: override.actionTime || null,
        cancelReason: override.cancelReason || null,
        cancelNote: override.cancelNote || null
      })
      if (override.historyEntries && override.historyEntries.length > 0) {
        merged.submissionHistory = (c.submissionHistory || []).concat(override.historyEntries)
      }
      return merged
    }
    return c
  })

  // Auto-accept: anything submitted that is still Pending in the
  // source data gets flipped to Accepted for this view.
  certs = certs.map(function (cert) {
    if (cert.submissionStatus === 'Submitted' && cert.reviewStatus === 'Pending') {
      return Object.assign({}, cert, { reviewStatus: 'Accepted' })
    }
    return cert
  })

  // Synthesise cancellation details so every cancelled cert renders
  // with a reason/note (matches mvp behaviour for static-JSON cancellations).
  certs = certs.map(function (cert) {
    if (cert.reviewStatus !== 'Cancelled') return cert
    var synth = synthesizeCancellationDetails(cert.orgId)
    var cancelReason = cert.cancelReason || synth.label
    var cancelNote = cert.cancelNote || synth.note
    var hasCancel = (cert.submissionHistory || []).some(function (h) { return h.action === 'Cancelled' })
    var nextHistory = cert.submissionHistory || []
    if (!hasCancel) {
      nextHistory = nextHistory.concat([{
        action: 'Cancelled',
        date: cert.reviewDate || null,
        time: cert.actionTime || null,
        by: cert.reviewedBy || '',
        reason: cancelReason
      }])
    }
    return Object.assign({}, cert, {
      cancelReason: cancelReason,
      cancelNote: cancelNote,
      submissionHistory: nextHistory
    })
  })

  return certs.map(function (cert) {
    var obligationStatus = getObligationStatus(cert.materials)
    var breakdown = getMaterialBreakdown(cert.materials)
    var obligationPercent = getObligationPercent(breakdown, obligationStatus)

    var submissionTime = cert.submissionTime
    if (!submissionTime && cert.submissionStatus === 'Submitted') {
      var hash = 0
      for (var i = 0; i < cert.orgId.length; i++) {
        hash = ((hash << 5) - hash) + cert.orgId.charCodeAt(i)
        hash = hash & hash
      }
      var hours = Math.abs(hash % 10) + 8
      var minutes = Math.abs((hash >> 4) % 60)
      submissionTime = ('0' + hours).slice(-2) + ':' + ('0' + minutes).slice(-2)
    }

    return Object.assign({}, cert, {
      obligationStatus: obligationStatus,
      obligationPercent: obligationPercent,
      breakdown: breakdown,
      submissionTime: submissionTime
    })
  })
}

function findCertOrRedirect (req, res) {
  var orgId = req.query.orgId || req.body.orgId
  var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
  var cert = allCerts.find(function (c) { return c.orgId === orgId })
  if (!cert) {
    res.redirect('/' + version + '/certificates-of-compliance/auto-accept/certificates')
    return null
  }
  return cert
}

// ============================================
// ROUTE REGISTRATION
// ============================================
function registerAutoAcceptCocRoutes (router) {

  function getTabsData (req) {
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    // When the search input is present in the URL (even if empty — that's
    // how the Clear search link works) it wins over any session value.
    var searchTerm
    if (req.query['mvp-coc-search'] !== undefined) {
      searchTerm = String(req.query['mvp-coc-search']).trim()
      req.session.data[SESSION_KEYS.SEARCH] = searchTerm
    } else {
      searchTerm = (req.session.data[SESSION_KEYS.SEARCH] || '').trim()
    }
    if (searchTerm === '') {
      delete req.session.data[SESSION_KEYS.SEARCH]
    }

    var producerType = req.query['producer-type'] || 'direct-producer'
    if (producerType !== 'direct-producer' && producerType !== 'compliance-scheme') {
      producerType = 'direct-producer'
    }
    allCerts = allCerts.filter(function (cert) { return cert.type === producerType })

    var searchResults = searchTerm ? filterBySearch(allCerts, searchTerm) : []

    var acceptedMetData = allCerts.filter(function (cert) {
      return cert.reviewStatus === 'Accepted' && cert.obligationStatus === 'met'
    }).sort(function (a, b) {
      return new Date(b.submissionDate) - new Date(a.submissionDate)
    })

    var acceptedNotMetData = allCerts.filter(function (cert) {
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
      return (cert.submissionStatus === 'Not submitted' ||
              cert.submissionStatus === 'Late') &&
              cert.reviewStatus !== 'Cancelled'
    }).sort(function (a, b) {
      return (a.obligationPercent || 0) - (b.obligationPercent || 0)
    })

    var activeTab = req.query['mvp-coc-tab'] || req.session.data[SESSION_KEYS.TAB] || 'accepted-met'
    var validTabs = ['accepted-met', 'accepted-not-met', 'cancelled', 'not-submitted']
    if (validTabs.indexOf(activeTab) === -1) {
      activeTab = 'accepted-met'
    }
    req.session.data[SESSION_KEYS.TAB] = activeTab

    searchResults = searchResults.map(function (cert) {
      var statusLabel, statusClass
      if (cert.reviewStatus === 'Cancelled') {
        statusLabel = 'Cancelled'
        statusClass = 'govuk-tag--grey'
      } else if (cert.reviewStatus === 'Accepted') {
        statusLabel = 'Accepted'
        statusClass = 'govuk-tag--blue'
      } else {
        statusLabel = 'Not submitted'
        statusClass = 'govuk-tag--grey'
      }
      return Object.assign({}, cert, {
        displayStatus: statusLabel,
        displayStatusClass: statusClass
      })
    })

    function buildTab (data) {
      return { data: data, count: data.length }
    }

    // Trimmed dataset for the client-side substring search — only the fields
    // the live results table needs. Keeps the inline JSON small.
    var searchData = allCerts.map(function (cert) {
      var statusLabel, statusClass
      if (cert.reviewStatus === 'Cancelled') {
        statusLabel = 'Cancelled'; statusClass = 'govuk-tag--grey'
      } else if (cert.reviewStatus === 'Accepted') {
        statusLabel = 'Accepted'; statusClass = 'govuk-tag--blue'
      } else if (cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late') {
        statusLabel = 'Not submitted'; statusClass = 'govuk-tag--grey'
      } else {
        statusLabel = 'Pending'; statusClass = 'govuk-tag--dark-grey'
      }
      return {
        orgId: cert.orgId,
        orgName: cert.orgName,
        displayStatus: statusLabel,
        displayStatusClass: statusClass,
        obligationStatus: cert.obligationStatus
      }
    })

    return {
      activeTab: activeTab,
      producerType: producerType,
      acceptedMetTab: buildTab(acceptedMetData),
      acceptedNotMetTab: buildTab(acceptedNotMetData),
      cancelledTab: buildTab(cancelledData),
      notSubmittedTab: buildTab(notSubmittedData),
      acceptedMetCount: acceptedMetData.length,
      acceptedNotMetCount: acceptedNotMetData.length,
      cancelledCount: cancelledData.length,
      notSubmittedCount: notSubmittedData.length,
      totalOrgs: acceptedMetData.length + acceptedNotMetData.length + cancelledData.length + notSubmittedData.length,
      searchTerm: searchTerm,
      searchResults: searchResults,
      searchData: searchData,
      deadlinePassed: false,
      version: version
    }
  }

  // Historical helpers (mirrors mvp-coc — kept local so we don't reach into mvp internals)
  function historicalHash (seed) {
    var h = 0
    for (var i = 0; i < seed.length; i++) {
      h = ((h << 5) - h) + seed.charCodeAt(i)
      h = h & h
    }
    return Math.abs(h)
  }

  function getHistoricalStatus (orgId, year) {
    var val = historicalHash(orgId + '-' + year) % 100
    if (val < 75) return { text: 'Met', classes: 'govuk-tag--green' }
    if (val < 88) return { text: 'Not met', classes: 'govuk-tag--red' }
    return { text: 'Met', classes: 'govuk-tag--green' }
  }

  function getHistoricalDate (orgId, year) {
    var hash = historicalHash(orgId + '-date-' + year)
    var month = (hash % 11) + 1
    var day = ((hash >> 4) % 28) + 1
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    return day + ' ' + months[month] + ' ' + (year + 1)
  }

  function getHistoricalRef (orgId, year) {
    var hash = historicalHash(orgId + '-ref-' + year)
    var num = (hash % 9000000) + 1000000
    return 'C' + (year % 100) + 'EP' + num
  }

  function buildPreviousCertificates (cert) {
    var complianceYear = parseInt(cert.complianceYear, 10) || 2026
    var detailBase = '/' + version + '/certificates-of-compliance/auto-accept/historical-certificate-details'
    var previous = []

    var orgHash = historicalHash(cert.orgId)
    var patterns = [
      ['submitted-met',     'submitted-met',     'submitted-met'],
      ['submitted-not-met', 'submitted-met',     'submitted-met'],
      ['submitted-met',     'submitted-met',     'submitted-not-met'],
      ['submitted-met',     'submitted-not-met', 'submitted-met'],
      ['not-submitted',     'submitted-met',     'submitted-met'],
      ['submitted-met',     'not-submitted',     'submitted-met'],
      ['submitted-met',     'submitted-not-met', 'not-submitted'],
      ['submitted-not-met', 'submitted-not-met', 'submitted-met']
    ]
    var pattern = patterns[orgHash % patterns.length]

    for (var offset = 3; offset >= 1; offset--) {
      var year = complianceYear - offset
      var state = pattern[3 - offset]
      var entry = { year: year }

      if (state === 'not-submitted') {
        entry.submissionStatus = 'Not submitted'
        entry.submissionStatusClass = 'govuk-tag--grey'
        entry.obligationStatus = 'Not met'
        entry.obligationStatusClass = 'govuk-tag--red'
        entry.submissionDate = null
        entry.reference = '–'
        entry.linkUrl = null
      } else {
        var isMet = state === 'submitted-met'
        entry.submissionStatus = 'Submitted'
        entry.submissionStatusClass = 'govuk-tag--blue'
        entry.obligationStatus = isMet ? 'Met' : 'Not met'
        entry.obligationStatusClass = isMet ? 'govuk-tag--green' : 'govuk-tag--red'
        entry.submissionDate = getHistoricalDate(cert.orgId, year)
        entry.reference = getHistoricalRef(cert.orgId, year)
        entry.linkUrl = detailBase + '?orgId=' + encodeURIComponent(cert.orgId) + '&year=' + year
      }

      previous.push(entry)
    }
    return previous
  }

  // ------------------------------------------
  // GET /auto-accept/certificates — list page
  // ------------------------------------------
  router.get('/certificates-of-compliance/auto-accept/certificates', function (req, res) {
    res.render(version + '/certificates-of-compliance/auto-accept/certificates', getTabsData(req))
  })

  // ------------------------------------------
  // GET /auto-accept/certificate-details — detail page
  // ------------------------------------------
  router.get('/certificates-of-compliance/auto-accept/certificate-details', function (req, res) {
    var activeTab = req.query['mvp-coc-tab'] || req.session.data[SESSION_KEYS.TAB] || 'accepted-met'
    var cert = findCertOrRedirect(req, res)
    if (!cert) return

    var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS]
    delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]

    var isMonitoring = cert.submissionStatus === 'Not submitted' ||
                       cert.submissionStatus === 'Late'

    res.render(version + '/certificates-of-compliance/auto-accept/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      activeTab: activeTab,
      acceptSuccess: false,
      cancelSuccess: cancelSuccess === cert.orgId,
      isMonitoring: isMonitoring,
      deadlinePassed: false,
      returnTo: req.query.returnTo || null,
      returnSearch: req.query.search || null,
      previousCertificates: buildPreviousCertificates(cert),
      stickyFooter: req.query.layout === 'sticky-footer',
      version: version
    })
  })

  // ------------------------------------------
  // GET /auto-accept/cancelled-submission — read-only snapshot
  // ------------------------------------------
  router.get('/certificates-of-compliance/auto-accept/cancelled-submission', function (req, res) {
    var cert = findCertOrRedirect(req, res)
    if (!cert) return
    if (cert.reviewStatus !== 'Cancelled') {
      return res.redirect('/' + version + '/certificates-of-compliance/auto-accept/certificate-details?orgId=' + cert.orgId)
    }

    res.render(version + '/certificates-of-compliance/auto-accept/cancelled-submission', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      isMonitoring: false,
      version: version
    })
  })

  // ------------------------------------------
  // GET /auto-accept/cancel-certificate — cancel reason form
  // ------------------------------------------
  router.get('/certificates-of-compliance/auto-accept/cancel-certificate', function (req, res) {
    var cert = findCertOrRedirect(req, res)
    if (!cert) return

    res.render(version + '/certificates-of-compliance/auto-accept/cancel-certificate', {
      cert: cert,
      orgId: cert.orgId,
      deadlinePassed: false,
      version: version
    })
  })

  // ------------------------------------------
  // POST /auto-accept/cancel-certificate — save reason and go to check page
  // ------------------------------------------
  router.post('/certificates-of-compliance/auto-accept/cancel-certificate', function (req, res) {
    var orgId = req.body.orgId
    if (!orgId || !(certificatesData.certificates || {})[orgId]) {
      return res.redirect('/' + version + '/certificates-of-compliance/auto-accept/certificates')
    }
    req.session.data['auto-accept-cancel-reason'] = req.body['cancel-reason']
    res.redirect('/' + version + '/certificates-of-compliance/auto-accept/cancel-certificate-check?orgId=' + orgId)
  })

  // ------------------------------------------
  // GET /auto-accept/cancel-certificate-check — check answers page
  // ------------------------------------------
  router.get('/certificates-of-compliance/auto-accept/cancel-certificate-check', function (req, res) {
    var cert = findCertOrRedirect(req, res)
    if (!cert) return

    var reasonKey = req.session.data['auto-accept-cancel-reason'] || 'incorrect-signer'
    var template = CANCEL_REASON_TEMPLATES[reasonKey] || CANCEL_REASON_TEMPLATES['incorrect-signer']

    res.render(version + '/certificates-of-compliance/auto-accept/cancel-certificate-check', {
      cert: cert,
      orgId: cert.orgId,
      reasonKey: reasonKey,
      reasonLabel: template.label,
      reasonNote: template.note,
      version: version
    })
  })

  // ------------------------------------------
  // POST /auto-accept/cancel-certificate-confirm — confirm cancellation
  // ------------------------------------------
  router.post('/certificates-of-compliance/auto-accept/cancel-certificate-confirm', function (req, res) {
    var orgId = req.body.orgId
    if (!orgId || !(certificatesData.certificates || {})[orgId]) {
      return res.redirect('/' + version + '/certificates-of-compliance/auto-accept/certificates')
    }

    var reasonKey = req.body['cancel-reason'] || req.session.data['auto-accept-cancel-reason'] || ''
    var template = CANCEL_REASON_TEMPLATES[reasonKey] || { label: 'Other', note: '' }

    var currentUser = req.session.data['currentUser']

    if (!req.session.data[SESSION_KEYS.STATUS_OVERRIDES]) {
      req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = {}
    }

    var now = new Date()
    var actionDateDisplay = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    var actionTimeDisplay = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    var userName = (currentUser && currentUser.name) || 'Current user'

    var existingOverride = req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId]
    var existingHistory = (existingOverride && existingOverride.historyEntries) || []
    existingHistory = existingHistory.concat([{
      action: 'Cancelled',
      date: actionDateDisplay,
      time: actionTimeDisplay,
      by: userName,
      reason: template.label
    }])

    req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId] = {
      reviewStatus: 'Cancelled',
      reviewedBy: userName,
      actionDate: now.toISOString(),
      actionTime: actionTimeDisplay,
      cancelReason: template.label,
      cancelNote: template.note,
      historyEntries: existingHistory
    }

    delete req.session.data['auto-accept-cancel-reason']
    req.session.data[SESSION_KEYS.CANCEL_SUCCESS] = orgId
    res.redirect('/' + version + '/certificates-of-compliance/auto-accept/certificate-details?orgId=' + orgId)
  })

  // ------------------------------------------
  // GET /auto-accept/email-cancelled — cancellation email preview
  // ------------------------------------------
  router.get('/certificates-of-compliance/auto-accept/email-cancelled', function (req, res) {
    var cert = findCertOrRedirect(req, res)
    if (!cert) return

    var override = (req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})[cert.orgId] || {}

    res.render(version + '/certificates-of-compliance/auto-accept/email-cancelled', {
      cert: cert,
      cancelReason: override.cancelReason || cert.cancelReason || null,
      cancelNote: override.cancelNote || cert.cancelNote || null,
      version: version
    })
  })

  // ------------------------------------------
  // GET /auto-accept/historical-certificate-details — historical year detail
  // ------------------------------------------
  router.get('/certificates-of-compliance/auto-accept/historical-certificate-details', function (req, res) {
    var orgId = req.query.orgId
    var year = parseInt(req.query.year, 10) || 2026
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var cert = allCerts.find(function (c) { return c.orgId === orgId })

    if (!cert) {
      return res.redirect('/' + version + '/certificates-of-compliance/auto-accept/certificates')
    }

    var historicalStatus = getHistoricalStatus(cert.orgId, year)
    var entry = {
      year: year,
      status: historicalStatus.text,
      statusClass: historicalStatus.classes,
      submissionDate: getHistoricalDate(cert.orgId, year),
      reference: getHistoricalRef(cert.orgId, year)
    }
    var isMet = entry.status === 'Met'
    var historicalBreakdown = (cert.breakdown || []).map(function (m) {
      if (isMet) {
        var acquired = Math.max(m.acquiredTonnes || 0, m.obligationTonnes || 0)
        return Object.assign({}, m, {
          acquiredTonnes: acquired,
          awaitingTonnes: 0,
          shortfall: 0,
          status: 'met'
        })
      }
      return Object.assign({}, m, { status: 'met', shortfall: 0 })
    })

    var reviewers = ['Rachel Thompson', 'James Walker', 'Mark Anderson', 'Emily Chen', 'David Wilson']
    var reviewer = reviewers[historicalHash(cert.orgId + '-rev-' + year) % reviewers.length]
    var hourHash = historicalHash(cert.orgId + '-hr-' + year)
    var hours = (hourHash % 10) + 8
    var minutes = (hourHash >> 4) % 60
    var submissionTime = ('0' + hours).slice(-2) + ':' + ('0' + minutes).slice(-2)

    res.render(version + '/certificates-of-compliance/auto-accept/historical-certificate-details', {
      cert: cert,
      year: year,
      entry: entry,
      mock: { reviewer: reviewer, reviewDate: entry.submissionDate, submissionTime: submissionTime, isMet: isMet },
      historicalBreakdown: historicalBreakdown,
      version: version
    })
  })
}

module.exports = { registerAutoAcceptCocRoutes }
