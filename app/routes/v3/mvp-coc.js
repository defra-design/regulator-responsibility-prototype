// ============================================
// MVP COC ROUTES
// ============================================
//
// Certificate list and detail pages for the MVP
// CoC review tool. Simplified from the exploration
// prototype — no allocation, no scenario mode, no
// filter panels, no checkboxes.
//
// Exports: registerMvpCocRoutes
// ============================================

var url = require('url')
var certificatesData = require('../../data/certificates.json')
var cocUtils = require('../../lib/coc-utils')
var getObligationStatus = cocUtils.getObligationStatus
var getMaterialBreakdown = cocUtils.getMaterialBreakdown

var version = 'v3'

var SESSION_KEYS = {
  SORT_BY: 'mvp-coc-sort-by',
  SUCCESS_BANNER: 'mvp-coc-success-banner',
  TAB: 'mvp-coc-tab',
  SEARCH: 'mvp-coc-search',
  STATUS_OVERRIDES: 'mvp-coc-status-overrides',
  ACCEPT_SUCCESS: 'mvp-coc-accept-success',
  CANCEL_SUCCESS: 'mvp-coc-cancel-success',
  DEADLINE_PASSED: 'mvp-coc-deadline-passed'
}

// ============================================
// HELPER: Format today's date
// ============================================

function todayFormatted () {
  return new Date().toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })
}

// ============================================
// HELPER: Enrich certificates with obligation data
// ============================================

function enrichCertificates (sessionOverrides) {
  var overrides = sessionOverrides || {}
  var certs = Object.values(certificatesData.certificates)

  // Apply session overrides (actioned certificates from Phase 24)
  certs = certs.map(function (c) {
    var override = overrides[c.orgId]
    if (override) {
      var merged = Object.assign({}, c, {
        reviewStatus: override.reviewStatus || c.reviewStatus,
        reviewedBy: override.reviewedBy || c.reviewedBy,
        reviewDate: override.actionDate || c.reviewDate,
        cancelReason: override.cancelReason || null,
        cancelNote: override.cancelNote || null
      })
      if (override.submissionStatus) {
        merged.submissionStatus = override.submissionStatus
      }
      if (override.submissionDate) {
        merged.submissionDate = override.submissionDate
      }
      return merged
    }
    return c
  })

  // Enrich each certificate with obligation status and breakdown
  return certs.map(function (cert) {
    var obligationStatus = getObligationStatus(cert.materials)
    var breakdown = getMaterialBreakdown(cert.materials)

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
      obligationPercent: obligationPercent,
      breakdown: breakdown
    })
  })
}

// ============================================
// ROUTE REGISTRATION
// ============================================

function registerMvpCocRoutes (router) {

  // ------------------------------------------
  // GET /mvp/coc/certificates — List page
  // ------------------------------------------
  router.get('/mvp/coc/certificates', function (req, res) {
    var parsedUrl = url.parse(req.url, true)
    var activeTab = parsedUrl.query[SESSION_KEYS.TAB] || 'review'
    var searchTerm = (parsedUrl.query[SESSION_KEYS.SEARCH] || '').trim()

    // Clean up session keys (Prototype Kit auto-stores query params)
    delete req.session.data[SESSION_KEYS.TAB]
    delete req.session.data[SESSION_KEYS.SEARCH]

    // Get enriched certificates
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})

    // Apply search filter
    if (searchTerm) {
      var term = searchTerm.toLowerCase()
      allCerts = allCerts.filter(function (cert) {
        return cert.orgName.toLowerCase().indexOf(term) !== -1 ||
               cert.orgId.toLowerCase().indexOf(term) !== -1
      })
    }

    // Split into tab arrays and apply default sort per tab
    var reviewData = allCerts.filter(function (cert) {
      return cert.submissionStatus !== 'Not submitted' &&
             cert.submissionStatus !== 'Late' &&
             cert.reviewStatus === 'Pending'
    }).sort(function (a, b) {
      // Submission date chronological (oldest first)
      return new Date(a.submissionDate) - new Date(b.submissionDate)
    })

    var inProgressData = allCerts.filter(function (cert) {
      return cert.submissionStatus === 'Not submitted' ||
             cert.submissionStatus === 'Late'
    }).sort(function (a, b) {
      // Lowest obligations met first
      return (a.obligationPercent || 0) - (b.obligationPercent || 0)
    })

    var completedData = allCerts.filter(function (cert) {
      return cert.reviewStatus === 'Accepted' ||
             cert.reviewStatus === 'Cancelled'
    }).sort(function (a, b) {
      // Most recent submission date first
      return new Date(b.submissionDate) - new Date(a.submissionDate)
    })

    // Select data for active tab
    var tabData
    if (activeTab === 'in-progress') {
      tabData = inProgressData
    } else if (activeTab === 'completed') {
      tabData = completedData
    } else {
      tabData = reviewData
    }

    res.render(version + '/mvp/coc/certificates', {
      tabData: tabData,
      activeTab: activeTab,
      reviewCount: reviewData.length,
      inProgressCount: inProgressData.length,
      completedCount: completedData.length,
      totalItems: tabData.length,
      searchTerm: searchTerm,
      deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
      version: version
    })
  })

  // ------------------------------------------
  // GET /mvp/coc/certificate-details — Detail page
  // ------------------------------------------
  router.get('/mvp/coc/certificate-details', function (req, res) {
    var orgId = req.query.orgId
    var activeTab = req.query[SESSION_KEYS.TAB] || 'review'

    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var cert = allCerts.find(function (c) { return c.orgId === orgId })

    if (!cert) {
      return res.redirect('/' + version + '/mvp/coc/certificates')
    }

    var breakdown = getMaterialBreakdown(cert.materials)

    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS]
    delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]

    // Not yet submitted certs are monitoring-only (no actions, no declaration)
    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'

    res.render(version + '/mvp/coc/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: breakdown,
      activeTab: activeTab,
      acceptSuccess: acceptSuccess === orgId,
      cancelSuccess: cancelSuccess === orgId,
      isMonitoring: isMonitoring,
      deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
      version: version
    })
  })

  // ------------------------------------------
  // GET /mvp/coc/accept-certificate — Accept confirmation page
  // ------------------------------------------
  router.get('/mvp/coc/accept-certificate', function (req, res) {
    var orgId = req.query.orgId

    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var cert = allCerts.find(function (c) { return c.orgId === orgId })

    if (!cert) {
      return res.redirect('/' + version + '/mvp/coc/certificates')
    }

    res.render(version + '/mvp/coc/accept-certificate', {
      cert: cert,
      orgId: orgId,
      deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
      version: version
    })
  })

  // ------------------------------------------
  // POST /mvp/coc/accept-certificate — Accept action
  // ------------------------------------------
  router.post('/mvp/coc/accept-certificate', function (req, res) {
    var orgId = req.body.orgId
    var allCerts = certificatesData.certificates || {}
    if (!orgId || !allCerts[orgId]) {
      return res.redirect('/' + version + '/mvp/coc/certificates')
    }

    var currentUser = req.session.data['currentUser']

    if (!req.session.data[SESSION_KEYS.STATUS_OVERRIDES]) {
      req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = {}
    }

    var existingOverride = req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId]

    req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId] = {
      reviewStatus: 'Accepted',
      reviewedBy: (currentUser && currentUser.name) || 'Current user',
      actionDate: todayFormatted(),
      resubmission: (existingOverride && existingOverride.resubmission) || false
    }

    req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] = orgId
    res.redirect('/' + version + '/mvp/coc/certificate-details?orgId=' + orgId)
  })

  // ------------------------------------------
  // GET /mvp/coc/cancel-certificate — Cancel form page
  // ------------------------------------------
  router.get('/mvp/coc/cancel-certificate', function (req, res) {
    var orgId = req.query.orgId

    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var cert = allCerts.find(function (c) { return c.orgId === orgId })

    if (!cert) {
      return res.redirect('/' + version + '/mvp/coc/certificates')
    }

    res.render(version + '/mvp/coc/cancel-certificate', {
      cert: cert,
      orgId: orgId,
      deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
      version: version
    })
  })

  // ------------------------------------------
  // POST /mvp/coc/cancel-certificate — Cancel action
  // ------------------------------------------
  router.post('/mvp/coc/cancel-certificate', function (req, res) {
    var orgId = req.body.orgId
    if (!orgId || !(certificatesData.certificates || {})[orgId]) {
      return res.redirect('/' + version + '/mvp/coc/certificates')
    }

    var reasonLabels = {
      'data-issue': 'Data issue',
      'incorrect-signer': 'Incorrect signer',
      'other': 'Other'
    }
    var reasonLabel = reasonLabels[req.body['cancel-reason']] || 'Other'

    var currentUser = req.session.data['currentUser']

    if (!req.session.data[SESSION_KEYS.STATUS_OVERRIDES]) {
      req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = {}
    }

    req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId] = {
      reviewStatus: 'Cancelled',
      reviewedBy: (currentUser && currentUser.name) || 'Current user',
      actionDate: todayFormatted(),
      cancelReason: reasonLabel,
      cancelNote: req.body['cancel-note'] || ''
    }

    req.session.data[SESSION_KEYS.CANCEL_SUCCESS] = orgId
    res.redirect('/' + version + '/mvp/coc/certificate-details?orgId=' + orgId)
  })

  // ------------------------------------------
  // POST /mvp/coc/advance-deadline — Time machine toggle
  // ------------------------------------------
  router.post('/mvp/coc/advance-deadline', function (req, res) {
    var baseCerts = enrichCertificates({})
    var notSubmitted = baseCerts.filter(function (c) {
      return c.submissionStatus === 'Not submitted'
    }).sort(function (a, b) {
      return a.orgId.localeCompare(b.orgId)
    })

    var keepCount = 18
    var toMove = notSubmitted.slice(keepCount)

    var existingOverrides = req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}
    var newOverrides = {}
    toMove.forEach(function (c) {
      newOverrides[c.orgId] = Object.assign({}, existingOverrides[c.orgId] || {}, {
        submissionStatus: 'Submitted',
        submissionDate: '31 January 2027',
        reviewStatus: 'Pending'
      })
    })

    req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = Object.assign({}, existingOverrides, newOverrides)
    req.session.data[SESSION_KEYS.DEADLINE_PASSED] = true
    res.redirect('/' + version + '/mvp/coc/certificates')
  })

  // ------------------------------------------
  // GET /mvp/coc/export-not-submitted — CSV export
  // ------------------------------------------
  router.get('/mvp/coc/export-not-submitted', function (req, res) {
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})

    var notSubmitted = allCerts.filter(function (cert) {
      return cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
    })

    var rows = ['Organisation name,Organisation ID,Type,Obligation status,Obligations met (%)']
    notSubmitted.forEach(function (cert) {
      var orgName = cert.orgName.indexOf(',') !== -1 ? '"' + cert.orgName + '"' : cert.orgName
      var typeLabel = cert.typeLabel.indexOf(',') !== -1 ? '"' + cert.typeLabel + '"' : cert.typeLabel
      var obligationLabel = cert.obligationStatus === 'met' ? 'Met' : 'Not met'
      rows.push(orgName + ',' + cert.orgId + ',' + typeLabel + ',' + obligationLabel + ',' + cert.obligationPercent)
    })

    var csvString = rows.join('\n')
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="not-submitted-coc-2026.csv"')
    res.send(csvString)
  })
}

module.exports = { registerMvpCocRoutes }
