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
  STATUS_OVERRIDES: 'mvp-coc-status-overrides'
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
      return Object.assign({}, c, {
        reviewStatus: override.reviewStatus,
        reviewedBy: override.reviewedBy || c.reviewedBy,
        reviewDate: override.actionDate || c.reviewDate
      })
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

    // Split into tab arrays
    var reviewData = allCerts.filter(function (cert) {
      return cert.submissionStatus !== 'Not submitted' &&
             cert.submissionStatus !== 'Late' &&
             cert.reviewStatus === 'Pending'
    })

    var inProgressData = allCerts.filter(function (cert) {
      return cert.submissionStatus === 'Not submitted' ||
             cert.submissionStatus === 'Late'
    })

    var completedData = allCerts.filter(function (cert) {
      return cert.reviewStatus === 'Accepted' ||
             cert.reviewStatus === 'Cancelled'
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

    res.render(version + '/mvp/coc/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: breakdown,
      activeTab: activeTab,
      version: version
    })
  })
}

module.exports = { registerMvpCocRoutes }
