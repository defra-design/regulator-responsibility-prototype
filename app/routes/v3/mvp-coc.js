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

var certificatesData = require('../../data/certificates.json')
var cocUtils = require('../../lib/coc-utils')
var dateUtils = require('../../utils/date-utils')
var getObligationStatus = cocUtils.getObligationStatus
var getMaterialBreakdown = cocUtils.getMaterialBreakdown
var getObligationPercent = cocUtils.getObligationPercent
var formatDisplayDate = dateUtils.formatDisplayDate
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
      return merged
    }
    return c
  })

  // Enrich each certificate with obligation status and breakdown
  return certs.map(function (cert) {
    var obligationStatus = getObligationStatus(cert.materials)
    var breakdown = getMaterialBreakdown(cert.materials)
    var obligationPercent = getObligationPercent(breakdown, obligationStatus)

    // Apply obligation overrides from session (e.g. post-deadline simulation)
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
// ROUTE REGISTRATION
// ============================================

function registerMvpCocRoutes (router) {

  // ------------------------------------------
  // GET /mvp/coc/certificates — List page
  // ------------------------------------------
  router.get('/mvp/coc/certificates', function (req, res) {
    var activeTab = req.query[SESSION_KEYS.TAB] || 'review'
    var searchTerm = (req.query[SESSION_KEYS.SEARCH] || '').trim()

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

    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS]
    delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]

    // Not yet submitted certs are monitoring-only (no actions, no declaration)
    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'

    res.render(version + '/mvp/coc/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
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
      actionDate: new Date().toISOString().split('T')[0],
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
      actionDate: new Date().toISOString().split('T')[0],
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

    // Spread submission dates from 8 Dec 2026 to 31 Jan 2027
    var startDate = new Date(2026, 11, 8)
    var endDate = new Date(2027, 0, 31)
    var dateRange = endDate.getTime() - startDate.getTime()

    // Early submissions = obligations met (~80%), late submissions = not met
    var metCount = Math.round(toMove.length * 0.8)

    var existingOverrides = req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}
    var newOverrides = {}
    toMove.forEach(function (c, index) {
      var dateOffset = Math.round((index / (toMove.length - 1)) * dateRange)
      var submissionDate = new Date(startDate.getTime() + dateOffset)
      var isoDate = submissionDate.toISOString().split('T')[0]

      var override = Object.assign({}, existingOverrides[c.orgId] || {}, {
        submissionStatus: 'Submitted',
        submissionDate: isoDate,
        reviewStatus: 'Pending'
      })
      if (index < metCount) {
        override.obligationStatus = 'met'
        override.obligationPercent = 100
      }
      newOverrides[c.orgId] = override
    })

    // Original "not met" awaiting-review certs: simulate cancelled and
    // resubmitted closer to the deadline (mid-Jan to 31 Jan 2027)
    var originalReview = baseCerts.filter(function (c) {
      return c.submissionStatus !== 'Not submitted' &&
             c.submissionStatus !== 'Late' &&
             c.reviewStatus === 'Pending' &&
             c.obligationStatus !== 'met'
    })
    var resubStartDate = new Date(2027, 0, 15)
    var resubEndDate = new Date(2027, 0, 31)
    var resubRange = resubEndDate.getTime() - resubStartDate.getTime()
    originalReview.forEach(function (c, index) {
      var dateOffset = originalReview.length > 1
        ? Math.round((index / (originalReview.length - 1)) * resubRange)
        : 0
      var resubDate = new Date(resubStartDate.getTime() + dateOffset)
      var isoDate = resubDate.toISOString().split('T')[0]
      newOverrides[c.orgId] = Object.assign({}, existingOverrides[c.orgId] || {}, {
        submissionDate: isoDate
      })
    })

    // Move ~34 earliest "met" certs to completed (simulate active review)
    var reviewers = ['Rachel Thompson', 'James Walker', 'Mark Anderson', 'Emily Chen', 'David Wilson']
    var originalMet = baseCerts.filter(function (c) {
      return c.submissionStatus !== 'Not submitted' &&
             c.submissionStatus !== 'Late' &&
             c.reviewStatus === 'Pending' &&
             c.obligationStatus === 'met'
    }).sort(function (a, b) {
      return new Date(a.submissionDate) - new Date(b.submissionDate)
    })

    // Take all 17 original met + first 17 moved met (earliest Dec dates)
    var movedMet = toMove.slice(0, metCount).sort(function (a, b) {
      return a.orgId.localeCompare(b.orgId)
    }).slice(0, 17)

    var toComplete = originalMet.concat(movedMet)
    toComplete.forEach(function (c, index) {
      // Review date: 5-10 days after submission date
      var subDate = newOverrides[c.orgId] && newOverrides[c.orgId].submissionDate
        ? new Date(newOverrides[c.orgId].submissionDate)
        : new Date(c.submissionDate)
      var daysAfter = 5 + Math.round((index / (toComplete.length - 1)) * 5)
      var reviewDate = new Date(subDate.getTime() + daysAfter * 86400000)
      var isoReviewDate = reviewDate.toISOString().split('T')[0]

      newOverrides[c.orgId] = Object.assign({}, newOverrides[c.orgId] || {}, existingOverrides[c.orgId] || {}, {
        reviewStatus: 'Accepted',
        reviewedBy: reviewers[index % reviewers.length],
        actionDate: isoReviewDate
      })
    })

    req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = Object.assign({}, existingOverrides, newOverrides)
    req.session.data[SESSION_KEYS.DEADLINE_PASSED] = true
    res.redirect('/' + version + '/mvp/coc/certificates')
  })

  // ------------------------------------------
  // GET /mvp/coc/email-cancelled — Cancellation email preview
  // ------------------------------------------
  router.get('/mvp/coc/email-cancelled', function (req, res) {
    var orgId = req.query.orgId

    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var cert = allCerts.find(function (c) { return c.orgId === orgId })

    if (!cert) {
      return res.redirect('/' + version + '/mvp/coc/certificates')
    }

    // Get cancellation details from session override
    var override = (req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})[orgId] || {}

    res.render(version + '/mvp/coc/email-cancelled', {
      cert: cert,
      cancelReason: override.cancelReason || null,
      cancelNote: override.cancelNote || null,
      version: version
    })
  })

  // ------------------------------------------
  // GET /mvp/coc/email-accepted — Acceptance email preview
  // ------------------------------------------
  router.get('/mvp/coc/email-accepted', function (req, res) {
    var orgId = req.query.orgId

    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var cert = allCerts.find(function (c) { return c.orgId === orgId })

    if (!cert) {
      return res.redirect('/' + version + '/mvp/coc/certificates')
    }

    res.render(version + '/mvp/coc/email-accepted', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      version: version
    })
  })

  // ------------------------------------------
  // GET /mvp/coc/export-list — CSV export matching active tab view
  // ------------------------------------------
  router.get('/mvp/coc/export-list', function (req, res) {
    var tab = req.query.tab || 'review'
    var searchTerm = (req.query.search || '').trim()
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})

    // Apply search filter (same as list page)
    if (searchTerm) {
      var term = searchTerm.toLowerCase()
      allCerts = allCerts.filter(function (cert) {
        return cert.orgName.toLowerCase().indexOf(term) !== -1 ||
               cert.orgId.toLowerCase().indexOf(term) !== -1
      })
    }

    // Apply same tab filters as list page
    var filtered
    var filename
    var header
    if (tab === 'review') {
      filtered = allCerts.filter(function (cert) {
        return cert.submissionStatus !== 'Not submitted' &&
               cert.submissionStatus !== 'Late' &&
               cert.reviewStatus === 'Pending'
      }).sort(function (a, b) {
        return new Date(a.submissionDate) - new Date(b.submissionDate)
      })
      filename = 'awaiting-review-coc-2026.csv'
      header = 'Organisation name,Organisation ID,Type,Obligation,Submission date'
    } else if (tab === 'in-progress') {
      filtered = allCerts.filter(function (cert) {
        return cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
      }).sort(function (a, b) {
        return (a.obligationPercent || 0) - (b.obligationPercent || 0)
      })
      filename = 'not-submitted-coc-2026.csv'
      header = 'Organisation name,Organisation ID,Type,Status,Obligations met (%)'
    } else {
      filtered = allCerts.filter(function (cert) {
        return cert.reviewStatus === 'Accepted' || cert.reviewStatus === 'Cancelled'
      }).sort(function (a, b) {
        return new Date(b.submissionDate) - new Date(a.submissionDate)
      })
      filename = 'completed-coc-2026.csv'
      header = 'Organisation name,Organisation ID,Type,Obligation,Outcome,Submission date'
    }

    // Build CSV rows matching the columns shown in each tab
    function csvEscape (val) {
      var str = (val === undefined || val === null) ? '' : String(val)
      return str.indexOf(',') !== -1 ? '"' + str + '"' : str
    }

    var rows = [header]
    filtered.forEach(function (cert) {
      var obligationLabel = cert.obligationStatus === 'met' ? 'Met' : 'Not met · ' + cert.obligationPercent + '%'
      var dateLabel = formatDisplayDate(cert.submissionDate) || ''

      if (tab === 'review') {
        rows.push([
          csvEscape(cert.orgName), cert.orgId, csvEscape(cert.typeLabel),
          obligationLabel, dateLabel
        ].join(','))
      } else if (tab === 'in-progress') {
        var statusLabel = cert.submissionStatus === 'Late' ? 'Late' : 'Not submitted'
        rows.push([
          csvEscape(cert.orgName), cert.orgId, csvEscape(cert.typeLabel),
          statusLabel, cert.obligationPercent + '%'
        ].join(','))
      } else {
        rows.push([
          csvEscape(cert.orgName), cert.orgId, csvEscape(cert.typeLabel),
          obligationLabel, cert.reviewStatus, dateLabel
        ].join(','))
      }
    })

    var csvString = rows.join('\n')
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"')
    res.send(csvString)
  })
}

module.exports = { registerMvpCocRoutes }
