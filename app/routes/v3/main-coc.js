// ============================================
// MVP COC ROUTES
// ============================================
//
// Certificate list and detail pages for the MVP
// CoC review tool. Simplified from the exploration
// prototype — no allocation, no scenario mode, no
// filter panels, no checkboxes.
//
// Exports: registerMainCocRoutes
// ============================================

var fs = require('fs')
var path = require('path')
var certificatesData = require('../../data/certificates.json')
var cocUtils = require('../../lib/coc-utils')
var cocReport = require('../../lib/coc-report')
var reportWorkbook = require('../../lib/report-workbook')
var dateUtils = require('../../utils/date-utils')
var getObligationStatus = cocUtils.getObligationStatus
var getMaterialBreakdown = cocUtils.getMaterialBreakdown
var getObligationPercent = cocUtils.getObligationPercent
var filterBySearch = cocUtils.filterBySearch
var formatDisplayDate = dateUtils.formatDisplayDate
var version = 'v3'
// The relevant year the list pages are scoped to. Used to name export files.
var COMPLIANCE_YEAR = '2026'

// Demo simulation config — grouped for easy year-over-year updates
var DEMO_CONFIG = {
  keepNotSubmitted: 88,
  submissionStartDate: new Date(2026, 11, 8),
  submissionEndDate: new Date(2027, 0, 31),
  metRatio: 0.8,
  resubStartDate: new Date(2027, 0, 15),
  resubEndDate: new Date(2027, 0, 31),
  reviewers: ['Rachel Thompson', 'James Walker', 'Mark Anderson', 'Emily Chen', 'David Wilson'],
  movedMetToComplete: 83
}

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

// Shared between enrichCertificates (synthesises reasons for static-JSON
// cancellations) and the cancel-certificate flow (uses them when a regulator
// cancels in-session). Keep the keys/labels in sync with cancel-certificate.njk.
// Reason templates can embed {{ cert.<path> }} tokens (e.g. the signer name).
// The view prints these strings verbatim, so fill the tokens with live values
// here — otherwise the unresolved braces show literally in the email.
function fillReasonTokens (str, cert) {
  if (!str) return str
  return str.replace(/\{\{\s*cert\.([\w.]+)\s*\}\}/g, function (match, path) {
    var val = path.split('.').reduce(function (obj, key) { return obj == null ? undefined : obj[key] }, cert)
    return val == null ? '' : String(val)
  })
}

var CANCEL_REASON_TEMPLATES = {
  'incorrect-signer': {
    label: 'Not signed by correct person',
    note: 'The name you typed into the certificate of compliance declaration does not match the name on your account.',
    note2: 'Resubmit your certificate of compliance before 31 January 2027 making sure that the name you type into the declaration exactly matches: {{ cert.signer.name }}'
  },
  'obligations-changed': {
    label: 'Recycling obligations changed',
    note: 'Your recycling obligations have changed since you submitted your certificate of compliance.',
    note2: 'Meet your new recyling obligations and resubmit your certificate of compliance before 31 January 2027.'
  },
  'submitted-early': {
    label: 'Producer can meet recycling obligations',
    note: 'You have time to buy enough packaging recycling notes (PRNs) or packaging export recycling notes (PERNs) to meet your recycling obligations.',
    note2: 'Buy enough PRNs or PERNs to meet the recycling obligations detailed in the report packaging data service and resubmit your certificate of compliance before 31 January 2027.'
  },
  'producer-request': {
    label: 'Producer requested to cancel',
    note: 'You have asked us to cancel your certificate of compliance.',
    note2: 'Resubmit your certificate of compliance before 31 January 2027.'
  }
}

function synthesizeCancellationDetails (orgId) {
  return cocUtils.synthesizeCancellationDetails(orgId, CANCEL_REASON_TEMPLATES)
}

// Prototype-only: deterministically pick a follow-up status for a cancelled
// cert so the Cancelled tab can show whether the producer has resubmitted
// (pending / accepted) or not (not-submitted). The data model only stores
// one cert per producer, so this is purely for the regulator-facing view.
function synthesizeResubmissionStatus (orgId) {
  var hash = 0
  var seed = (orgId || '') + '-resubmission'
  for (var i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i)
    hash = hash & hash
  }
  return ['pending', 'accepted', 'not-submitted'][Math.abs(hash) % 3]
}

// ============================================
// HELPER: Split a producer's current year into its separate submissions
// ============================================
//
// The logic lives in app/lib/coc-utils.js — allocation/ renders the same
// submissions under its own journey, and the two folders are due to be merged.
// These wrappers bind it to main's URLs; see the lib for how the sequence is
// derived from submissionHistory.
function submissionUrlsFor (cert) {
  return {
    detailsUrl: '/' + version + '/certificates-of-compliance/main/certificate-details?orgId=' + encodeURIComponent(cert.orgId),
    snapshotUrl: '/' + version + '/certificates-of-compliance/main/cancelled-submission?orgId=' + encodeURIComponent(cert.orgId)
  }
}

function buildCurrentYearSubmissions (cert) {
  return cocUtils.buildCurrentYearSubmissions(cert, submissionUrlsFor(cert))
}

// The Current year table on the details page and the cancelled submission page.
// A record of what has happened this year, as the live service shows it: one
// row for every acceptance and every cancellation, oldest first — including an
// acceptance on a submission that was later cancelled (see orgId 100167). A
// Pending or Not submitted submission has not been actioned, so it adds no row;
// with nothing actioned, the table's empty state shows.
//
// Date actioned is the date and time the regulator took the decision, not when
// the producer sent the submission in. By is that regulator, and Reason the
// cancellation's.
//
// Only cancellations link, each to the snapshot of the submission it closed
// (by ?cancellation=, so a producer cancelled twice opens the right one). The
// cancellation of the submission the page is showing has no link, because that
// is the page already open. Acceptances never link. Every link opens in a new
// tab (the template does that), so the regulator keeps their place.
//
// An acceptance made in this session is an Accepted event in the history. One
// in the data has no event — it is the cert's reviewDate, actionTime and
// reviewedBy, added when the current submission is Accepted with no event.
//
// A cancelled submission's page is a snapshot: its Current year stops at that
// submission's own cancellation, so nothing that happened after it — a later
// acceptance, cancellation or re-submission — is listed there.
function buildCurrentYearHistory (cert, viewing) {
  var urls = submissionUrlsFor(cert)
  var submissions = buildCurrentYearSubmissions(cert)
  var rows = []
  var isSnapshot = viewing !== null && viewing !== undefined

  submissions.forEach(function (submission, index) {
    if (isSnapshot && index > viewing) return

    // buildCurrentYearSubmissions always ends on the live (or owed) submission;
    // everything before it was cancelled.
    var isCurrent = index === submissions.length - 1

    submission.events.forEach(function (entry) {
      if (entry.action === 'Accepted') {
        rows.push({
          status: 'Accepted',
          statusClass: 'govuk-tag--teal',
          date: entry.date || null,
          time: entry.time || null,
          by: entry.by || null,
          viewUrl: null
        })
      } else if (entry.action === 'Cancelled') {
        rows.push({
          status: 'Cancelled',
          statusClass: 'govuk-tag--yellow',
          date: entry.date || null,
          time: entry.time || null,
          by: entry.by || null,
          reason: entry.reason || null,
          viewUrl: viewing === index ? null : urls.snapshotUrl + '&cancellation=' + index
        })
      }
    })

    var hasAcceptance = submission.events.some(function (e) { return e.action === 'Accepted' })
    if (isCurrent && submission.status === 'Accepted' && !hasAcceptance) {
      rows.push({
        status: 'Accepted',
        statusClass: 'govuk-tag--teal',
        date: cert.reviewDate || null,
        time: cert.actionTime || null,
        by: cert.reviewedBy || null,
        viewUrl: null
      })
    }
  })

  return rows
}

// The producer's accept and cancel decisions in order, each linked to the
// submission it was taken on. The report reads the cohort through this; the
// v2 list page reads the cancellations and the decision block through it too,
// so the two cannot describe one producer's period differently.
function buildEventLog (cert) {
  return cocUtils.buildEventLog(cert, submissionUrlsFor(cert))
}

// ============================================
// HELPER: One CSV cell
// ============================================
//
// Always quote, escape an internal quote by doubling it, and defuse a leading
// character a spreadsheet would read as a formula. Shared by every export on
// these pages so two files cannot escape the same value differently.
function csvEscape (val) {
  var str = (val === undefined || val === null) ? '' : String(val)
  if (/^[=+\-@\t\r]/.test(str)) str = "'" + str
  return '"' + str.replace(/"/g, '""') + '"'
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
      // Merge session history entries with static JSON history
      if (override.historyEntries && override.historyEntries.length > 0) {
        merged.submissionHistory = (c.submissionHistory || []).concat(override.historyEntries)
      }
      return merged
    }
    return c
  })

  // For any cert currently Cancelled, make sure submissionHistory carries a
  // Cancelled entry so the "Current year submissions" component on the detail
  // page shows it. Static JSON cancellations don't ship a history array;
  // session-cancelled certs already get one via override.historyEntries.
  // Shared with allocation/, which needs the same guarantee — see coc-utils.
  certs = cocUtils.withCancellationHistory(certs, CANCEL_REASON_TEMPLATES)

  // The same guarantee for acceptances. The static JSON marks certs Accepted
  // without a history array, so without this the period report — which counts
  // review events rather than terminal statuses — finds one Accepted event
  // across the whole cohort.
  certs = cocUtils.withAcceptanceHistory(certs)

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

    // Generate a stable submission time from orgId if not set
    var submissionTime = cert.submissionTime
    if (!submissionTime && cert.submissionStatus === 'Submitted') {
      var hash = 0
      for (var i = 0; i < cert.orgId.length; i++) {
        hash = ((hash << 5) - hash) + cert.orgId.charCodeAt(i)
        hash = hash & hash
      }
      var hours = Math.abs(hash % 10) + 8 // 08–17
      var minutes = Math.abs((hash >> 4) % 60)
      submissionTime = ('0' + hours).slice(-2) + ':' + ('0' + minutes).slice(-2)
    }

    // Reg 43(3)(c) is the recycling obligation, so a compliance scheme
    // that hasn't met its recycling obligations cannot be compliant with
    // reg 43 overall — cascade the failure regardless of the source value.
    var reg43Status = cert.reg43Status
    if (cert.type === 'compliance-scheme' && reg43Status && obligationStatus !== 'met') {
      reg43Status = 'not-compliant'
    }

    return Object.assign({}, cert, {
      obligationStatus: obligationStatus,
      obligationPercent: obligationPercent,
      breakdown: breakdown,
      submissionTime: submissionTime,
      reg43Status: reg43Status
    })
  })
}

// ============================================
// HELPER: Stable pseudo-random number from a seed
// ============================================
//
// The same seed always gives the same number, so anything derived from it —
// a caseworker's name, a number of days — comes back identical on every
// request instead of changing under the reader.
function stableHash (seed) {
  var str = String(seed || '')
  var hash = 0
  for (var i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i)
    hash = hash & hash
  }
  return Math.abs(hash)
}

// ============================================
// HELPER: The period as it stands once the window has shut
// ============================================
//
// Nothing is left waiting on a decision. Every certificate that arrived has
// been actioned, so a pending one becomes an accepted one — a few days after
// it arrived, by one of the caseworkers who reviewed the rest.
//
// Cancellations and outstanding submissions are untouched. A cancellation is a
// decision that has already been taken, and a producer that never sent a
// certificate has nothing to decide, so both are already where the end of the
// period leaves them.
//
// A VIEW TRANSFORM AND NOTHING ELSE. It runs over the enriched array on the
// way to one page, and writes to neither certificates.json nor the session, so
// every other page still reads the period mid-year with its review queue
// intact. Only the second-iteration list page and its own download see this.
function closeReviewPeriod (certs) {
  var reviewers = DEMO_CONFIG.reviewers
  var closed = certs.map(function (cert) {
    if (cert.reviewStatus !== 'Pending') return cert
    // Nothing arrived, so there is nothing to accept.
    if (cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late') return cert

    var h = stableHash(cert.orgId + '-window-closed')
    var sent = cert.submissionDate ? new Date(cert.submissionDate) : null
    var reviewed = (sent && !isNaN(sent.getTime()))
      ? new Date(sent.getTime() + (3 + h % 18) * 86400000)
      : null

    return Object.assign({}, cert, {
      reviewStatus: 'Accepted',
      reviewDate: reviewed ? formatDisplayDate(reviewed.toISOString()) : cert.reviewDate,
      reviewedBy: reviewers[h % reviewers.length]
    })
  })

  // The acceptance has to be in the history as well as on the status, or the
  // decision the page states has no event behind it and the download's Date
  // actioned column comes back empty. Idempotent — see the lib.
  return cocUtils.withAcceptanceHistory(closed)
}

// ============================================
// HELPER: Most accepted certificates met their obligations
// ============================================
//
// A year that ended with three producers in five missing their recycling
// obligations is not the year the regulator is planning for, and a list where
// most rows are red says nothing about which of them to look at. The share
// here is DEMO_CONFIG.metRatio, the same figure the rest of these pages spin
// to and the same shape the period report draws — around four in five met.
//
// ONLY UPWARDS. The not-met rows it keeps are producers whose materials really
// are short, picked by a stable hash so the same ones come back on every
// request; the rest are moved to met. Nothing is moved the other way, so no
// producer is shown missing an obligation it actually met, and a population
// with fewer real shortfalls than the ratio asks for simply keeps the ones it
// has.
//
// The percentage moves with the status or the row contradicts itself: met
// states 100%, and a not-met one takes the calculated figure, which
// getObligationPercent has already capped at 99 for exactly this reason.
//
// Same footing as closeReviewPeriod above — a view transform on the way to one
// page, writing nothing to certificates.json or the session.
function spinAcceptedObligations (certs) {
  var accepted = certs.filter(function (cert) { return cert.reviewStatus === 'Accepted' })
  var notMetTarget = Math.round(accepted.length * (1 - DEMO_CONFIG.metRatio))

  // The real shortfalls, ranked. The first `notMetTarget` of them stay short.
  var staysNotMet = {}
  accepted
    .filter(function (cert) { return cert.obligationStatus !== 'met' && cert.type !== 'compliance-scheme' })
    .map(function (cert) { return { orgId: cert.orgId, rank: stableHash(cert.orgId + '-obligation') } })
    .sort(function (a, b) {
      if (a.rank !== b.rank) return a.rank - b.rank
      return String(a.orgId).localeCompare(String(b.orgId))
    })
    .slice(0, notMetTarget)
    .forEach(function (entry) { staysNotMet[entry.orgId] = true })

  return certs.map(function (cert) {
    if (cert.reviewStatus !== 'Accepted') return cert
    if (cert.obligationStatus === 'met') return cert
    if (staysNotMet[cert.orgId]) return cert
    // A scheme's shortfall is left alone: it is what makes the scheme not
    // compliant with Regulation 43, and the two must not disagree.
    if (cert.type === 'compliance-scheme') return cert

    // The materials move with the status. A met overall status means every
    // material was met — see the obligation-status rules in CLAUDE.md — so the
    // shortfalls are closed rather than left underneath a green tag for a
    // material table to contradict.
    var materials = {}
    Object.keys(cert.materials || {}).forEach(function (key) {
      var material = cert.materials[key]
      materials[key] = Object.assign({}, material, {
        acquiredTonnes: Math.max(material.acquiredTonnes || 0, material.obligationTonnes || 0),
        awaitingTonnes: 0
      })
    })

    return Object.assign({}, cert, {
      obligationStatus: 'met',
      obligationPercent: 100,
      materials: materials,
      breakdown: getMaterialBreakdown(materials)
    })
  })
}

// The period as the second-iteration list page reads it: the window has shut,
// and most of what was accepted met its obligations. One function, so the page
// and its download cannot resolve the year differently.
function closeV2Period (certs) {
  return spinAcceptedObligations(closeReviewPeriod(certs))
}

// ============================================
// HELPER: Look up a certificate by orgId or redirect to list
// ============================================

// listPath is where an unknown orgId lands. Defaults to main's list; CDP
// migration option 2 passes its own so a walkthrough never drops out of the
// option.
function findCertOrRedirect (req, res, listPath) {
  var orgId = req.query.orgId || req.body.orgId
  var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
  var cert = allCerts.find(function (c) { return c.orgId === orgId })
  if (!cert) {
    res.redirect(listPath || '/' + version + '/certificates-of-compliance/main/certificates')
    return null
  }
  return cert
}

// ============================================
// ROUTE REGISTRATION
// ============================================

// Read-only access to the certificates list data, for a page that shows the
// same list outside main/ (CDP migration option 2). Filled in when the routes
// register, because the helper lives inside that function.
// ============================================
// PREVIOUS YEARS — one builder for every journey
// ============================================
//
// The "Previous years" table on every CSoC details page, and the producer's
// certificate it opens, read their rows from here: main and CDP migration 2
// through main's routes, allocation and CDP migration 2.1 and the auto-accept
// exploration by requiring it. Copies of this in each journey had drifted —
// dates a day apart, a different Regulation 43 for a year never submitted.

function previousYearsHash (seed) {
  var hash = 0
  var str = String(seed)
  for (var i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i)
    hash = hash & hash
  }
  return Math.abs(hash)
}

var MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// When a year's certificate was submitted. A certificate for year Y is due by
// 31 January Y+1 (Reg 41(2)), so the date falls between 1 October Y and that
// deadline — never after it, and never after the regulator reviewed it.
function getHistoricalDate (orgId, year, reviewedOn) {
  var windowStart = new Date(year, 9, 1)
  var deadline = new Date(year + 1, 0, 31)
  var days = Math.round((deadline - windowStart) / 86400000)
  // Year first in the seed: with it last, consecutive years gave
  // consecutive days.
  var date = new Date(year, 9, 1 + previousYearsHash(year + '-date-' + orgId) % (days + 1))
  var reviewed = reviewedOn ? new Date(reviewedOn) : null
  if (reviewed && !isNaN(reviewed.getTime()) && date >= reviewed) {
    date = new Date(reviewed.getTime() - 3 * 86400000)
  }
  return date.getDate() + ' ' + MONTH_NAMES[date.getMonth()] + ' ' + date.getFullYear()
}

// A deterministic certificate reference for a year.
function getHistoricalRef (orgId, year) {
  var num = previousYearsHash(orgId + '-ref-' + year) % 9000000 + 1000000
  return 'C' + (year % 100) + 'EP' + num
}

// The last 3 compliance years, most recent first. A year the organisation's
// record covers (cert.history) takes its outcome from the record; the rest
// follow a pattern seeded on orgId, so each organisation keeps a stable
// history. Each year is one of:
//   submitted-met       submitted, obligations met
//   submitted-not-met   submitted, obligations not met
//   not-submitted       no certificate submitted at all
// A year with no submission is Not met, and for a scheme Not compliant with
// Regulation 43: submitting is a legal requirement, and every previous year's
// deadline has passed.
var PREVIOUS_YEAR_PATTERNS = [
  ['submitted-met', 'submitted-met', 'submitted-met'],
  ['submitted-not-met', 'submitted-met', 'submitted-met'],
  ['submitted-met', 'submitted-met', 'submitted-not-met'],
  ['submitted-met', 'submitted-not-met', 'submitted-met'],
  ['not-submitted', 'submitted-met', 'submitted-met'],
  ['submitted-met', 'not-submitted', 'submitted-met'],
  ['submitted-met', 'submitted-not-met', 'not-submitted'],
  ['submitted-not-met', 'submitted-not-met', 'submitted-met']
]

function buildPreviousCertificates (cert) {
  var complianceYear = parseInt(cert.complianceYear, 10) || 2026
  var orgHash = 0
  for (var i = 0; i < cert.orgId.length; i++) {
    orgHash = ((orgHash << 5) - orgHash) + cert.orgId.charCodeAt(i)
    orgHash = orgHash & orgHash
  }
  var pattern = PREVIOUS_YEAR_PATTERNS[Math.abs(orgHash) % PREVIOUS_YEAR_PATTERNS.length]
  var previous = []

  // Most recent year first.
  for (var offset = 1; offset <= 3; offset++) {
    var year = complianceYear - offset
    var recorded = (cert.history || []).find(function (h) { return String(h.year) === String(year) })
    var state = pattern[3 - offset]
    if (recorded) state = recorded.outcome === 'Met' ? 'submitted-met' : 'submitted-not-met'
    var entry = { year: year }

    if (state === 'not-submitted') {
      entry.submissionStatus = 'Not submitted'
      entry.submissionStatusClass = 'govuk-tag--grey'
      entry.obligationStatus = 'Not met'
      entry.obligationStatusClass = 'govuk-tag--red'
      entry.submissionDate = null
      entry.reference = '–'
    } else {
      var isMet = state === 'submitted-met'
      entry.submissionStatus = 'Submitted'
      entry.submissionStatusClass = ''
      entry.obligationStatus = isMet ? 'Met' : 'Not met'
      entry.obligationStatusClass = isMet ? 'govuk-tag--green' : 'govuk-tag--red'
      entry.submissionDate = getHistoricalDate(cert.orgId, year, recorded && recorded.dateReviewed)
      entry.reference = getHistoricalRef(cert.orgId, year)
    }

    // Regulation 43 — compliance schemes (statements of compliance) only.
    // Compliant only when the statement was submitted and obligations met.
    if (cert.type === 'compliance-scheme') {
      var compliant = state === 'submitted-met'
      entry.reg43Status = compliant ? 'Compliant' : 'Not compliant'
      entry.reg43StatusClass = compliant ? 'govuk-tag--green' : 'govuk-tag--red'
    }

    previous.push(entry)
  }
  return previous
}

var helpers = {}

function registerMainCocRoutes (router) {
  helpers.getSimplifiedTabsData = getSimplifiedTabsData
  helpers.buildCancellationsTab = buildCancellationsTab
  helpers.getCertificateDetailsData = getCertificateDetailsData
  helpers.getCancelledSubmissionData = getCancelledSubmissionData


  // ------------------------------------------
  // HELPER: Build render data for certificate list pages
  // Shared by base page and variant pages (charts, stats)
  // ------------------------------------------
  function getCertificatesRenderData (req) {
    var activeTab = req.query[SESSION_KEYS.TAB] || 'submitted'
    var searchTerm = (req.query[SESSION_KEYS.SEARCH] || '').trim()

    // Clean up session keys (Prototype Kit auto-stores query params)
    delete req.session.data[SESSION_KEYS.TAB]
    delete req.session.data[SESSION_KEYS.SEARCH]

    // Get enriched certificates
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})

    // Search results shown in search panel (across all tabs), not used to filter tabs
    var searchResults = searchTerm ? filterBySearch(allCerts, searchTerm) : []

    // Split into tab arrays and apply default sort per tab
    var submittedData = allCerts.filter(function (cert) {
      return cert.submissionStatus !== 'Not submitted' &&
             cert.submissionStatus !== 'Late' &&
             cert.reviewStatus === 'Pending'
    }).sort(function (a, b) {
      return new Date(b.submissionDate) - new Date(a.submissionDate)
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

    // Select data for active tab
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

    // Enrich search results with a display-friendly submission status
    searchResults = searchResults.map(function (cert) {
      var statusLabel, statusClass
      if (cert.reviewStatus === 'Cancelled') {
        statusLabel = 'Cancelled'
        statusClass = 'govuk-tag--yellow'
      } else if (cert.reviewStatus === 'Accepted') {
        statusLabel = 'Accepted'
        statusClass = 'govuk-tag--teal'
      } else if (cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late') {
        statusLabel = 'Not submitted'
        statusClass = 'govuk-tag--grey'
      } else {
        statusLabel = 'Submitted'
        statusClass = ''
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

    // Clean up page from session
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
  // Shared helper for simplified 3-tab data
  // ------------------------------------------
  // opts.transform reshapes the cohort before the tabs are built from it, for
  // a variant that shows the period at a different point in the year. Left
  // unset, every caller gets the live period exactly as before.
  function getSimplifiedTabsData (req, opts) {
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    if (opts && opts.transform) allCerts = opts.transform(allCerts)
    // Search term is read from the URL only — leaving and returning to the
    // page clears the search. (Don't persist in session.)
    var searchTerm = String(req.query['mvp-coc-search'] || '').trim()

    // Producer-type sub-nav split (direct producers vs compliance schemes).
    // Defaults to direct-producer because that's the bulk of submissions.
    var producerType = req.query['producer-type'] || 'direct-producer'
    if (producerType !== 'direct-producer' && producerType !== 'compliance-scheme') {
      producerType = 'direct-producer'
    }
    allCerts = allCerts.filter(function (cert) { return cert.type === producerType })

    var searchResults = searchTerm ? filterBySearch(allCerts, searchTerm) : []

    var pendingData = allCerts.filter(function (cert) {
      return cert.submissionStatus !== 'Not submitted' &&
             cert.submissionStatus !== 'Late' &&
             cert.reviewStatus === 'Pending'
    }).sort(function (a, b) {
      return new Date(b.submissionDate) - new Date(a.submissionDate)
    })

    var acceptedData = allCerts.filter(function (cert) {
      return cert.reviewStatus === 'Accepted'
    }).sort(function (a, b) {
      return new Date(b.submissionDate) - new Date(a.submissionDate)
    })

    // Cancelled certs belong here because a cancellation leaves the producer
    // owing a new submission. The row represents that new submission, not the
    // cancelled one, so it links to the new submission's view rather than the
    // cancelled record — which is the producer's last submission in the list.
    var notSubmittedData = allCerts.filter(function (cert) {
      return cert.submissionStatus === 'Not submitted' ||
             cert.submissionStatus === 'Late' ||
             cert.reviewStatus === 'Cancelled'
    }).map(function (cert) {
      var submissions = buildCurrentYearSubmissions(cert)
      return Object.assign({}, cert, {
        viewUrl: submissions[submissions.length - 1].viewUrl,
        // Regulation 43 is declared in the submission, and this one has not
        // arrived. A cancelled scheme's old declaration belongs to the
        // cancelled submission, not to the one this row is waiting for.
        reg43Status: null
      })
    }).sort(function (a, b) {
      return (a.obligationPercent || 0) - (b.obligationPercent || 0)
    })

    // Cancelled tab — exploration view of cancelled submissions so regulators
    // can track producers who'll need to resubmit. Each cert is decorated with a synthesised resubmission
    // status so the tab can show follow-up state.
    var cancelledData = allCerts.filter(function (cert) {
      return cert.reviewStatus === 'Cancelled'
    }).map(function (cert) {
      return Object.assign({}, cert, {
        resubmissionStatus: synthesizeResubmissionStatus(cert.orgId)
      })
    }).filter(function (cert) {
      return cert.resubmissionStatus !== 'accepted'
    }).sort(function (a, b) {
      var priority = { 'pending': 1, 'accepted': 2 }
      return (priority[b.resubmissionStatus] || 3) - (priority[a.resubmissionStatus] || 3)
    })

    var activeTab = req.query['mvp-coc-tab'] || req.session.data[SESSION_KEYS.TAB] || 'pending'
    if (activeTab !== 'pending' && activeTab !== 'accepted' && activeTab !== 'cancelled' && activeTab !== 'not-submitted') {
      activeTab = 'pending'
    }
    req.session.data[SESSION_KEYS.TAB] = activeTab

    // One row per submission, not per producer. A cancellation ends a
    // submission and the producer resubmits, so a producer can have several in
    // a year — the regulator needs to see the cancelled one alongside the most
    // recent, rather than only the latest state. Cancelled submissions were
    // previously mislabelled 'Not submitted' here, which contradicted the
    // detail page.
    //
    // Newest submission first: the regulator is acting on the most recent one
    // (the re-submission), so cancellations fall to the bottom in the order
    // they happened. buildCurrentYearSubmissions returns them oldest-first, so
    // reverse a copy — the history table and the Not submitted tab both rely
    // on its chronological order.
    searchResults = searchResults.reduce(function (rows, cert) {
      var submittedDates = cocUtils.submittedDatesFor(cert, submissionUrlsFor(cert))
      buildCurrentYearSubmissions(cert).map(function (submission, index) {
        return Object.assign({}, cert, {
          displayStatus: submission.status,
          displayStatusClass: submission.statusClass,
          viewUrl: submission.viewUrl,
          displaySubmittedDate: submittedDates[index]
        })
      }).reverse().forEach(function (row) { rows.push(row) })
      return rows
    }, [])

    // No server-side pagination — each tab renders its full pre-sorted
    // dataset so MoJ sortable-table can sort across all rows. Visual
    // pagination is layered on client-side by the JS pagination module
    // in application.js (opt-in via data-paginate-rows on the table).
    function buildTab (data) {
      return { data: data, count: data.length }
    }

    var pendingTab = buildTab(pendingData)
    var acceptedTab = buildTab(acceptedData)
    var cancelledTab = buildTab(cancelledData)
    var notSubmittedTab = buildTab(notSubmittedData)

    // Trimmed dataset for the client-side substring search — only the fields
    // the live results table needs. Keeps the inline JSON small.
    var searchData = allCerts.map(function (cert) {
      var statusLabel, statusClass
      if (cert.reviewStatus === 'Cancelled') {
        statusLabel = 'Cancelled'; statusClass = 'govuk-tag--yellow'
      } else if (cert.reviewStatus === 'Accepted') {
        statusLabel = 'Accepted'; statusClass = 'govuk-tag--teal'
      } else if (cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late') {
        statusLabel = 'Not submitted'; statusClass = 'govuk-tag--grey'
      } else {
        statusLabel = 'Pending'; statusClass = ''
      }
      return {
        orgId: cert.orgId,
        orgName: cert.orgName,
        displayStatus: statusLabel,
        displayStatusClass: statusClass,
        obligationStatus: cert.obligationStatus,
        obligationPercent: cert.obligationPercent,
        reg43Status: cert.reg43Status,
        type: cert.type
      }
    })

    return {
      activeTab: activeTab,
      producerType: producerType,
      pendingTab: pendingTab,
      acceptedTab: acceptedTab,
      cancelledTab: cancelledTab,
      notSubmittedTab: notSubmittedTab,
      pendingCount: pendingData.length,
      acceptedCount: acceptedData.length,
      cancelledCount: cancelledData.length,
      notSubmittedCount: notSubmittedData.length,
      totalOrgs: pendingData.length + acceptedData.length + notSubmittedData.length,
      searchTerm: searchTerm,
      searchResults: searchResults,
      searchData: searchData,
      deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
      version: version
    }
  }

  // ------------------------------------------
  // HELPER: Generate historical compliance status from orgId + year
  // ------------------------------------------
  function getHistoricalStatus (orgId, year) {
    var hash = 0
    var seed = orgId + '-' + year
    for (var i = 0; i < seed.length; i++) {
      hash = ((hash << 5) - hash) + seed.charCodeAt(i)
      hash = hash & hash
    }
    var val = Math.abs(hash % 100)
    if (val < 75) return { text: 'Met', classes: 'govuk-tag--green' }
    if (val < 88) return { text: 'Not met', classes: 'govuk-tag--red' }
    return { text: 'Met', classes: 'govuk-tag--green' }
  }

  // ------------------------------------------
  // HELPER: Build compliance history for an org (last 3 years)
  // ------------------------------------------
  function buildComplianceHistory (cert, searchTerm) {
    var history = []
    var currentYear = 2026
    var startYear = currentYear - 2

    var detailBase = '/' + version + '/caseworking/historical-certificates/certificate-details'

    for (var year = startYear; year <= currentYear; year++) {
      var entry = { year: year }
      if (year === currentYear) {
        // Real data from certificate
        var obligationStatus = getObligationStatus(cert.materials)
        if (cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late') {
          entry.status = 'Not submitted'
          entry.statusClass = 'govuk-tag--grey'
          entry.submissionDate = null
          entry.reference = '–'
        } else if (obligationStatus === 'met') {
          entry.status = 'Met'
          entry.statusClass = 'govuk-tag--green'
          entry.submissionDate = formatDisplayDate(cert.submissionDate) || cert.submissionDate
          entry.reference = cert.refNumber || getHistoricalRef(cert.orgId, year)
        } else {
          entry.status = 'Not met'
          entry.statusClass = 'govuk-tag--red'
          entry.submissionDate = formatDisplayDate(cert.submissionDate) || cert.submissionDate
          entry.reference = cert.refNumber || getHistoricalRef(cert.orgId, year)
        }
      } else {
        // Historical — seeded from orgId
        var historicalStatus = getHistoricalStatus(cert.orgId, year)
        entry.status = historicalStatus.text
        entry.statusClass = historicalStatus.classes
        entry.submissionDate = getHistoricalDate(cert.orgId, year)
        entry.reference = getHistoricalRef(cert.orgId, year)
      }
      var qs = '?orgId=' + encodeURIComponent(cert.orgId) + '&year=' + year
      if (searchTerm) {
        qs += '&search=' + encodeURIComponent(searchTerm)
      }
      entry.linkUrl = entry.status === 'Not submitted' ? null : (detailBase + qs)
      history.push(entry)
    }
    return history
  }

  // ------------------------------------------
  // GET /main/organisation-view — Producer organisation interstitial
  // ------------------------------------------
  router.get('/caseworking/historical-certificates/organisation-view', function (req, res) {
    var orgId = req.query.orgId
    var searchTerm = req.query.search || null
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var org = null
    var complianceHistory = []
    var searchResults = []

    if (orgId) {
      var cert = allCerts.find(function (c) { return c.orgId === orgId })
      if (cert) {
        org = {
          orgId: cert.orgId,
          orgName: cert.orgName,
          typeLabel: cert.typeLabel,
          companyNumber: cert.companyNumber,
          contact: cert.contact
        }
        complianceHistory = buildComplianceHistory(cert, searchTerm)
      }
    }

    if (searchTerm) {
      searchResults = filterBySearch(allCerts, searchTerm)
      var seen = {}
      searchResults = searchResults.filter(function (c) {
        if (seen[c.orgId]) return false
        seen[c.orgId] = true
        return true
      })
    }

    res.render(version + '/caseworking/historical-certificates/organisation-view', {
      searchTerm: searchTerm,
      searchResults: searchResults,
      org: org,
      complianceHistory: complianceHistory,
      version: version
    })
  })

  // ------------------------------------------
  // POST /main/organisation-view — Producer search handler
  // ------------------------------------------
  router.post('/caseworking/historical-certificates/organisation-view', function (req, res) {
    var searchTerm = (req.body['org-search'] || '').trim()
    var redirectUrl = '/' + version + '/caseworking/historical-certificates/organisation-view'
    if (searchTerm) {
      redirectUrl += '?search=' + encodeURIComponent(searchTerm)
    }
    res.redirect(redirectUrl)
  })

  // ------------------------------------------
  // GET /main/historical-certificates/search-results — Search certificates
  // ------------------------------------------
  router.get('/caseworking/historical-certificates/search-results', function (req, res) {
    var searchTerm = (req.query.search || '').trim()
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var searchResults = []

    if (searchTerm) {
      searchResults = filterBySearch(allCerts, searchTerm)
      var seen = {}
      searchResults = searchResults.filter(function (c) {
        if (seen[c.orgId]) return false
        seen[c.orgId] = true
        return true
      })
    }

    res.render(version + '/caseworking/historical-certificates/search-results', {
      searchTerm: searchTerm || null,
      searchResults: searchResults,
      version: version
    })
  })

  // ------------------------------------------
  // HELPER: Build deterministic historical review details from orgId + year
  // Used by the main historical detail page so every past year has
  // reviewer name, review date, submission time, and a reference —
  // no blank fields, reproducible across requests.
  // ------------------------------------------
  function historicalHash (seed) {
    var h = 0
    for (var i = 0; i < seed.length; i++) {
      h = ((h << 5) - h) + seed.charCodeAt(i)
      h = h & h
    }
    return Math.abs(h)
  }

  // ------------------------------------------
  // HELPER: Derive a material breakdown consistent with the year's overall
  // obligation status.
  //   Rule: If overall status is "Met", every material MUST be met.
  //         If overall status is "Not met", at least one material MUST be
  //         not-met. Mixed per-material states can never sit under a "Met"
  //         overall status.
  // ------------------------------------------
  function buildHistoricalBreakdown (cert, year, isMet) {
    if (!cert.breakdown || cert.breakdown.length === 0) return []

    if (isMet) {
      // Force every material to met: acquired >= obligation, zero shortfall.
      return cert.breakdown.map(function (m) {
        var acquired = Math.max(m.acquiredTonnes || 0, m.obligationTonnes || 0)
        return Object.assign({}, m, {
          acquiredTonnes: acquired,
          awaitingTonnes: 0,
          shortfall: 0,
          status: 'met'
        })
      })
    }

    // Not met — make sure at least one material is marked not-met.
    var alreadyHasShortfall = cert.breakdown.some(function (m) { return m.status === 'not-met' })
    if (alreadyHasShortfall) return cert.breakdown

    // Only a material with an obligation can fall short of it. Picking one
    // with a 0 tonne obligation gave it a shortfall of 1 against nothing to
    // meet, so the year read Not met with every material met.
    var candidates = []
    cert.breakdown.forEach(function (m, idx) { if ((m.obligationTonnes || 0) > 0) candidates.push(idx) })
    if (candidates.length === 0) return cert.breakdown
    var pickIdx = candidates[historicalHash(cert.orgId + '-shortfall-' + year) % candidates.length]
    return cert.breakdown.map(function (m, idx) {
      if (idx === pickIdx) {
        var shortfall = Math.max(1, Math.round((m.obligationTonnes || 0) * 0.15))
        var obligation = m.obligationTonnes || 0
        return Object.assign({}, m, {
          acquiredTonnes: Math.max(0, obligation - shortfall),
          awaitingTonnes: 0,
          shortfall: shortfall,
          status: 'not-met'
        })
      }
      return Object.assign({}, m, { status: 'met', shortfall: 0 })
    })
  }

  function buildHistoricalDetails (cert, year, entry) {
    var hash = historicalHash
    var reviewerIdx = hash(cert.orgId + '-rev-' + year) % DEMO_CONFIG.reviewers.length
    var reviewer = DEMO_CONFIG.reviewers[reviewerIdx]

    var hourHash = hash(cert.orgId + '-hr-' + year)
    var hours = (hourHash % 10) + 8 // 08–17
    var minutes = ((hourHash >> 4) % 60)
    var submissionTime = ('0' + hours).slice(-2) + ':' + ('0' + minutes).slice(-2)

    // Review date: a few days after submission (mock — just tack on days)
    var revHash = hash(cert.orgId + '-revdate-' + year)
    var reviewOffsetDays = (revHash % 10) + 1 // 1–10 days
    var reviewDate = entry && entry.submissionDate
      ? addBusinessDays(entry.submissionDate, reviewOffsetDays)
      : null

    return {
      reviewer: reviewer,
      reviewDate: reviewDate,
      submissionTime: submissionTime,
      isMet: entry && entry.status === 'Met'
    }
  }

  function addBusinessDays (displayDate, days) {
    // displayDate is already formatted (e.g. "8 May 2024") — return same form shifted.
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
    var parts = String(displayDate).split(' ')
    if (parts.length !== 3) return displayDate
    var day = parseInt(parts[0], 10)
    var monthIdx = months.indexOf(parts[1])
    var year = parseInt(parts[2], 10)
    if (isNaN(day) || monthIdx < 0 || isNaN(year)) return displayDate
    var d = new Date(year, monthIdx, day)
    d.setDate(d.getDate() + days)
    return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear()
  }

  // ------------------------------------------
  // GET /historical-certificates/certificate-details — Read-only year detail
  // ------------------------------------------
  router.get('/caseworking/historical-certificates/certificate-details', function (req, res) {
    var orgId = req.query.orgId
    var year = parseInt(req.query.year, 10) || 2026
    var searchTerm = req.query.search || null
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var cert = allCerts.find(function (c) { return c.orgId === orgId })

    if (!cert) {
      return res.redirect('/' + version + '/caseworking/historical-certificates/regulator-index--historical')
    }

    var complianceHistory = buildComplianceHistory(cert, searchTerm)
    var entry = complianceHistory.find(function (e) { return e.year === year }) || null

    res.render(version + '/caseworking/historical-certificates/certificate-details', {
      cert: cert,
      year: year,
      entry: entry,
      searchTerm: searchTerm,
      version: version
    })
  })

  // ------------------------------------------
  // GET /main/historical-certificate-details — mvp-journey historical detail
  // Same data as the historical-certificates version, but skinned to match
  // the main detail page and with a back link to the current compliance year.
  // ------------------------------------------
  router.get('/certificates-of-compliance/main/historical-certificate-details', function (req, res) {
    var orgId = req.query.orgId
    var year = parseInt(req.query.year, 10) || 2026
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var cert = allCerts.find(function (c) { return c.orgId === orgId })

    if (!cert) {
      return res.redirect('/' + version + '/certificates-of-compliance/main/certificates')
    }

    // Generate entry data directly from helpers so any historical year
    // works — buildComplianceHistory only covers the last 3 years.
    var historicalStatus = getHistoricalStatus(cert.orgId, year)
    var entry = {
      year: year,
      status: historicalStatus.text,
      statusClass: historicalStatus.classes,
      submissionDate: getHistoricalDate(cert.orgId, year),
      reference: getHistoricalRef(cert.orgId, year)
    }
    var mock = buildHistoricalDetails(cert, year, entry)
    var historicalBreakdown = buildHistoricalBreakdown(cert, year, mock.isMet)

    res.render(version + '/certificates-of-compliance/main/historical-certificate-details', {
      cert: cert,
      year: year,
      entry: entry,
      mock: mock,
      historicalBreakdown: historicalBreakdown,
      version: version
    })
  })

  // ------------------------------------------
  // GET /main/producer-certificate — the certificate or statement of
  // compliance as the producer sees it, recreated from the producer
  // prototype's csoc/certificate-of-compliance-met (and its not-met and
  // statement twins). Opened in a new tab from the "Previous years" table
  // (v3/macros/coc-previous-years) on every CSoC details page, so one page
  // serves main, allocation, CDP migration 2 and 2.1 and the auto-accept
  // exploration.
  //
  // Everything comes off the Previous years row for that year, so the page
  // cannot disagree with the row that linked to it: met or not met,
  // Regulation 43, the date submitted. The per-material figures are the ones
  // the historical certificate page builds for the same year.
  // ------------------------------------------
  router.get('/certificates-of-compliance/main/producer-certificate', function (req, res) {
    var orgId = req.query.orgId
    var year = parseInt(req.query.year, 10)
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var cert = allCerts.find(function (c) { return c.orgId === orgId })

    if (!cert) {
      return res.redirect('/' + version + '/certificates-of-compliance/main/certificates')
    }

    // Only a year that was submitted has a certificate to show. The table
    // gives a Not submitted year no link, so anything else came from a typed
    // address.
    var entry = buildPreviousCertificates(cert).find(function (e) { return e.year === year })
    if (!entry || entry.submissionStatus !== 'Submitted') {
      return res.redirect('/' + version + '/certificates-of-compliance/main/certificate-details?orgId=' + encodeURIComponent(orgId))
    }

    var isMet = entry.obligationStatus === 'Met'
    var breakdown = buildHistoricalBreakdown(cert, year, isMet)

    function row (label, obligation, awaiting, accepted) {
      var outstanding = Math.max(0, obligation - accepted)
      return {
        label: label,
        obligation: obligation,
        awaiting: awaiting,
        accepted: accepted,
        outstanding: outstanding,
        met: outstanding === 0
      }
    }
    function totals (rows) {
      return rows.reduce(function (t, r) {
        t.obligation += r.obligation
        t.awaiting += r.awaiting
        t.accepted += r.accepted
        t.outstanding += r.outstanding
        return t
      }, { label: 'Totals', obligation: 0, awaiting: 0, accepted: 0, outstanding: 0 })
    }

    var materialRows = breakdown.map(function (m) {
      return row(m.materialLabel, m.obligationTonnes || 0, m.awaitingTonnes || 0, m.acquiredTonnes || 0)
    })
    var materialTotals = totals(materialRows)
    materialTotals.met = materialTotals.outstanding === 0

    // Glass splits into remelt (75%) and remaining glass, as the details
    // page's glass breakdown does.
    var glass = breakdown.find(function (m) { return m.materialKey === 'glass' }) || {}
    var glassObligation = glass.obligationTonnes || 0
    var glassAwaiting = glass.awaitingTonnes || 0
    var glassAccepted = glass.acquiredTonnes || 0
    var remelt = row('Glass remelt', Math.round(glassObligation * 0.75), Math.round(glassAwaiting * 0.75), Math.round(glassAccepted * 0.75))
    var remaining = row('Remaining glass', glassObligation - remelt.obligation, glassAwaiting - remelt.awaiting, glassAccepted - remelt.accepted)
    var glassRows = [remelt, remaining]
    var glassTotals = totals(glassRows)
    glassTotals.met = glassTotals.outstanding === 0

    res.render(version + '/certificates-of-compliance/main/producer-certificate', {
      cert: cert,
      year: year,
      isStatement: cert.type === 'compliance-scheme',
      isMet: isMet,
      reg43Met: entry.reg43Status === 'Compliant',
      submissionDate: entry.submissionDate,
      nameOnAccount: (cert.contact && cert.contact.name) || '',
      signatoryName: (cert.signer && cert.signer.name) || '',
      materialRows: materialRows,
      materialTotals: materialTotals,
      glassRows: glassRows,
      glassTotals: glassTotals,
      version: version
    })
  })

  // ------------------------------------------
  // GET /main/certificates — List page (simplified 3-tab)
  // ------------------------------------------
  router.get('/certificates-of-compliance/main/certificates', function (req, res) {
    var data = getSimplifiedTabsData(req)

    // Support ?showEmpty=<tab> so the empty-states audit doc can deep-link
    // directly to a tab in its empty state. Empties one tab and activates it.
    var emptyTab = req.query.showEmpty
    if (emptyTab === 'pending' || emptyTab === 'accepted' || emptyTab === 'not-submitted') {
      var tabKey = emptyTab === 'not-submitted' ? 'notSubmittedTab' : (emptyTab + 'Tab')
      var countKey = emptyTab === 'not-submitted' ? 'notSubmittedCount' : (emptyTab + 'Count')
      data[tabKey] = { data: [], count: 0 }
      data[countKey] = 0
      data.activeTab = emptyTab
    }

    // The Cancelled tab. No transform: this page reads the period as it
    // stands, mid-year.
    data.cancellationsTab = buildCancellationsTab(req, data.producerType)

    res.render(version + '/certificates-of-compliance/main/certificates', data)
  })

  // ------------------------------------------
  // GET /main/certificates--submission-rows — design variant of the list
  // ------------------------------------------
  //
  // The list page exactly as /main/certificates, with its Download report
  // pointed at the one-row-per-submission export.
  router.get('/certificates-of-compliance/main/certificates--submission-rows', function (req, res) {
    var data = getSimplifiedTabsData(req)
    data.cancellationsTab = buildCancellationsTab(req, data.producerType)
    res.render(version + '/certificates-of-compliance/main/certificates--submission-rows', data)
  })

  // ------------------------------------------
  // HELPER: Every cancellation in the period, one row each
  // ------------------------------------------
  //
  // One row per CANCELLATION, not per producer. The two are not the same list:
  // several producers have been cancelled more than once, and a tab that showed
  // one row each could name only the most recent reason and the most recent
  // caseworker.
  //
  // THE RE-SUBMISSION'S STATUS, not the producer's.
  //
  // The other three tabs are lists of PRODUCERS, one row each. This one is a
  // list of SUBMISSIONS, so a bare status column in it got read as the
  // producer's status — and that is the one thing a row here cannot tell you,
  // because the producer's live submission is a different row in a different
  // tab. It also said Pending twice for a producer cancelled twice, claiming
  // two live submissions.
  //
  // What each row carries instead is the submission that REPLACED this one,
  // and the column names it, so the tag is read as that submission's status
  // rather than the producer's.
  //
  // ONLY THE MOST RECENT CANCELLATION CARRIES IT. That is the only row whose
  // replacement is the submission the producer is actually on; an earlier one
  // was replaced by a submission that was itself cancelled, and saying so put a
  // second status tag on the same producer with nothing in it for the reader —
  // the row above already says where they got to. Those rows show the not-
  // applicable empty state instead, so a producer's re-submission status
  // appears once however many times it was cancelled.
  //
  // Both halves come off buildCurrentYearSubmissions, which is what the tabs
  // themselves are built from, so a row here and the tab a producer appears in
  // cannot disagree. It splits the year at each cancellation: submissions 0..n-1
  // are the cancelled ones in order, and submission n is the live one. So the
  // cancelled submission at index i is replaced by the submission at i + 1,
  // and the last cancellation is the only one whose replacement is live.
  // The rows themselves are built in app/lib/coc-utils.js, because four
  // journeys render this tab — main, the allocation admin user, and CDP
  // migration options 2 and 3 — and a tab assembled separately in each is a tab
  // that drifts. All this adds is main's own scope and URLs.
  function buildCancellationsTab (req, producerType, opts) {
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    if (opts && opts.transform) allCerts = opts.transform(allCerts)
    allCerts = allCerts.filter(function (cert) { return cert.type === producerType })

    return cocUtils.buildCancellationRows(allCerts, submissionUrlsFor)
  }

  // ------------------------------------------
  // GET|POST /main/export-all — every producer, one file
  // ------------------------------------------
  //
  // The whole population in one file, whatever state each producer is in, for
  // management reporting: the reader filters the columns rather than opening
  // four downloads and matching them up.
  //
  // ONE ROW PER PRODUCER, and every producer in the population exactly once, so
  // the row count is the size of the population and a filter on Status
  // reproduces the tabs. The cancellations are therefore a COUNT and a block of
  // decision columns, never extra rows — the same shape the period report's
  // single sheet has, which is the file this was asked to carry the data of.
  //
  // Scoped to the sub-navigation's population. Direct producers and compliance
  // schemes are judged on different things and are never added together, so one
  // file holding both would need a column the reader has to filter on before
  // any total in it means anything.
  //
  // Two ways in, one builder, as the per-tab export had:
  //   GET   the plain link — the page's default order (also the no-JS path)
  //   POST  carries `_row-order` from a sorted table. Nothing on this page
  //         sorts the whole population, so it is the same file either way.
  function buildAllExport (req, res, opts, next) {
    // The certificates--submission-rows variant: one row per SUBMISSION, so a
    // cancelled submission is a row of its own with Status Cancelled, rather
    // than a block of columns on the end of its producer's row.
    var perSubmission = !!(opts && opts.perSubmission)
    var producerType = req.query['producer-type']
    if (producerType !== 'direct-producer' && producerType !== 'compliance-scheme') {
      producerType = 'direct-producer'
    }
    var isCs = producerType === 'compliance-scheme'

    // The file reads the period the same way the page it came from does, or
    // the file and the screen state different numbers of pending submissions.
    // main/certificates, allocation and CDP migration show the year part-way
    // through. ?period=closed reads it closed, as the retired certificates--v2
    // page did.
    var closed = (req.query.period || req.body.period) === 'closed'
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var certs = (closed ? closeV2Period(allCerts) : allCerts)
      .filter(function (cert) { return cert.type === producerType })
      .sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

    // Each producer's period, resolved once: where it is now, how many times it
    // has been cancelled, and every decision in order.
    var rows = certs.map(function (cert) {
      var submissions = buildCurrentYearSubmissions(cert)
      var current = submissions[submissions.length - 1]
      var decisions = buildEventLog(cert)
      return {
        cert: cert,
        status: current.status,
        // The date on the submission the producer is on now. A cancelled
        // producer's owed submission has none — it has not been sent.
        submissionDate: current.date,
        // The cancellations on their own, oldest first. The count column and
        // the blocks at the end of the row are both read off this, so they can
        // never disagree.
        cancellationEvents: decisions.filter(function (d) { return d.action === 'Cancelled' }),
        // Pending or Accepted for each cancellation, in the same order —
        // submissions 0..n-1 are the cancelled ones.
        statusesWhenCancelled: submissions
          .filter(function (s) { return s.status === 'Cancelled' })
          .map(function (s) { return s.statusWhenCancelled }),
        decisions: decisions
      }
    })

    // PER SUBMISSION: each producer's current submission, then its cancelled
    // ones most recent first, so the producer's rows read down from where they
    // are now. A cancelled row carries its own dates, who cancelled it and why.
    if (perSubmission) {
      rows = rows.reduce(function (all, r) {
        all.push(r)
        // cancellationEvents and statusesWhenCancelled run oldest first, in
        // step, so the same index is the same cancelled submission.
        for (var i = r.cancellationEvents.length - 1; i >= 0; i--) {
          all.push({
            cert: r.cert,
            status: 'Cancelled',
            cancellation: r.cancellationEvents[i],
            statusWhenCancelled: r.statusesWhenCancelled[i] || ''
          })
        }
        return all
      }, [])
    }

    // What was done to the submission the producer is on NOW. Accepted is the
    // only status that has been actioned: a cancellation does not leave the
    // producer sitting in a cancelled state, it puts them back to owing a
    // submission.
    //
    // EMPTY, NOT "No data", where a value could exist and does not yet. This is
    // a spreadsheet: a reader filters, sorts and counts these columns, and every
    // one of those treats "No data" as a value of its own. An empty cell is the
    // one thing every spreadsheet already reads as nothing.
    var currentAction = function (r, field) {
      if (r.cancellation) return r.cancellation[field] || ''
      if (r.status !== 'Accepted') return ''
      var last = r.decisions[r.decisions.length - 1] || {}
      return last[field] || ''
    }

    var columns = [
      { label: 'Organisation name', value: function (r) { return r.cert.orgName } },
      // Written bare, so a spreadsheet reads it as a number on import rather
      // than as text that has to be converted before a formula will touch it.
      { label: 'Organisation ID', value: function (r) { return r.cert.orgId } },
      // Which of the page's lists this producer is in. One value per row and
      // every row has one, so filtering this column splits the population into
      // the tabs and nothing else. Cancelled is not among them: a cancellation
      // ends a submission rather than being a state a producer sits in, and the
      // Cancellations column below is what that is read from.
      { label: 'Status', value: function (r) { return r.status } }
    ]

    if (isCs) {
      columns.push({
        label: 'Regulation 43',
        // A certificate that was never submitted has not declared reg 43 — that
        // is absent data, not a compliance judgement, so the cell is left empty.
        value: function (r) {
          if (r.status === 'Not submitted') return ''
          return r.cert.reg43Status === 'compliant' ? 'Compliant' : 'Not compliant'
        }
      })
    }

    columns.push(
      { label: 'Recycling obligations', value: function (r) { return r.cert.obligationStatus === 'met' ? 'Met' : 'Not met' } },
      { label: 'Percentage met', value: function (r) { return r.cert.obligationPercent } },
      // What the producer is obligated to recycle across every material, which
      // is the figure the percentage beside it is a share of. Without it the
      // percentage cannot be weighted against anything — a shortfall of 2% on
      // 40 tonnes and on 40,000 are not the same problem.
      {
        label: 'Total obligation (tonnes)',
        value: function (r) {
          return (r.cert.breakdown || []).reduce(function (sum, m) {
            return sum + (m.obligationTonnes || 0)
          }, 0)
        }
      },
      {
        label: 'Date submitted',
        value: function (r) {
          if (r.cancellation) return r.cancellation.submittedDate || ''
          if (r.submissionDate) return formatDisplayDate(r.submissionDate)
          return ''
        }
      },
      // When that submission was actioned, and by whom. Both were readable off
      // the last decision block until the block became cancellations only, and
      // both belong here: with Date submitted above them they are the current
      // submission, which is what the Status column is about.
      //
      // Only an accepted producer has been actioned on the submission it is on.
      // A pending one is waiting, and one that has not submitted has nothing to
      // action — the same distinction Date submitted draws.
      {
        label: 'Date accepted',
        value: function (r) { return currentAction(r, 'date') }
      },
      {
        label: 'Accepted by',
        value: function (r) { return currentAction(r, 'by') }
      },
      // How many times this producer has been cancelled, and nothing else about
      // it. Above zero is the Cancelled tab's membership; what happened next,
      // when and why are in the decision columns at the end of the row.
      perSubmission
        ? { label: 'Status when cancelled', value: function (r) { return r.statusWhenCancelled || '' } }
        : null,
      perSubmission
        ? { label: 'Cancellation reason', value: function (r) { return r.cancellation ? (r.cancellation.reason || '') : '' } }
        : { label: 'Cancellations', value: function (r) { return r.cancellationEvents.length } }
    )

    // ONE BLOCK PER CANCELLATION, five columns each, as far as the most
    // cancelled producer in the population goes. Variable-width, so it goes
    // last and never sits between two columns anyone filters on.
    //
    // Everything to the left is the period as it stands NOW — the Status column
    // and the three that describe the submission it is on. Everything here is
    // what came BEFORE, and the only part of that anyone opens this file for is
    // the cancellations.
    //
    // Blocks named for the submission repeated the lot. The last block WAS the
    // current submission — the same date as Date submitted, and a decision
    // Status had already given — on every producer whose latest submission had
    // been decided, and there was no block at all where it had not. So whether
    // the file's last block held the current submission or the one before it
    // depended on a value in a different column.
    //
    // Same block, same words, as the period report's own download.
    // None in the per-submission variant: each cancellation is a row instead.
    var longest = perSubmission ? 0 : rows.reduce(function (most, row) {
      return Math.max(most, row.cancellationEvents.length)
    }, 0)
    // OLDEST FIRST, as the client asked on 5 Oct 2026: Cancellation 1 is the
    // first cancelled, Cancellation 2 the next, and so on. (This reverses the
    // 30 Sep "most recent first" ordering.)
    for (var step = 0; step < longest; step++) {
      ;(function (at) {
        var label = 'Cancellation ' + (at + 1)
        // cancellationEvents and statusesWhenCancelled already run oldest first.
        var nth = function (list) { return list[at] }
        var cancellation = function (r) { return nth(r.cancellationEvents) || {} }
        columns.push(
          // Cancellation N heads the block as a merged cell in the row above,
          // so the five columns under it can carry short headings and read as
          // one set.
          // When the cancelled submission arrived. Read with the date beside
          // it, this is how long it sat before the regulator closed it.
          { label: 'Date submitted', group: label, value: function (r) { return cancellation(r).submittedDate || '' } },
          { label: 'Date cancelled', group: label, value: function (r) { return cancellation(r).date || '' } },
          { label: 'Cancelled by', group: label, value: function (r) { return cancellation(r).by || '' } },
          { label: 'Reason', group: label, value: function (r) { return cancellation(r).reason || '' } },
          { label: 'Status when cancelled', group: label, value: function (r) { return nth(r.statusesWhenCancelled) || '' } }
        )
      })(step)
    }

    // No contact or approved/delegated person columns: not feasible yet, so
    // left as a future improvement.

    // NO TITLE ROW, unlike the per-tab exports. Those name the list they hold,
    // which this one does not need — it holds all of them. Filtering is what
    // this file is for, so the header is the frozen, filtered row. The one row
    // above it is the cancellation blocks' merged headings, and only when the
    // file has blocks.
    // Drop the variant-only columns this file is not carrying.
    columns = columns.filter(Boolean)

    var downloadedOn = new Date()
    var pad = function (n) { return String(n).padStart(2, '0') }
    var fileDate = pad(downloadedOn.getDate()) + '-' + pad(downloadedOn.getMonth() + 1) +
      '-' + downloadedOn.getFullYear()
    var filename = COMPLIANCE_YEAR + '-csoc-' +
      (isCs ? 'compliance-schemes' : 'direct-producers') +
      (perSubmission ? '-all-submissions-' : '-all-') + fileDate + '.xlsx'

    // A workbook rather than a CSV so each cancellation's heading can be a
    // merged cell over its five columns (6 Oct 2026).
    reportWorkbook.buildGroupedSheetWorkbook({
      columns: columns,
      rows: rows.map(function (row) {
        return columns.map(function (col) { return col.value(row) })
      })
    }).then(function (body) {
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"')
      res.send(body)
    }).catch(function (err) { next(err) })
  }

  // Wrapped, so Express's `next` never arrives as buildAllExport's opts.
  router.get('/certificates-of-compliance/main/export-all', function (req, res, next) { buildAllExport(req, res, {}, next) })
  router.post('/certificates-of-compliance/main/export-all', function (req, res, next) { buildAllExport(req, res, {}, next) })

  // ------------------------------------------
  // GET /main/export-all--submission-rows — design variant of export-all
  // ------------------------------------------
  //
  // One row per submission. A cancelled submission is its own row, Status
  // Cancelled, with Date actioned and Actioned by saying when and by whom, and
  // a Cancellation reason column — in place of the Cancellations count and the
  // "Cancellation N" column blocks.
  router.get('/certificates-of-compliance/main/export-all--submission-rows', function (req, res, next) {
    buildAllExport(req, res, { perSubmission: true }, next)
  })

  // ------------------------------------------
  // Thin-iteration list pages — serve a scaffolded iteration's certificates
  // page with main's list data so it renders fully. Guarded by a
  // .iteration.json marker so it never shadows main/ or the flat feature
  // folders (no marker → next(), letting their own routes / auto-serve win).
  // ------------------------------------------
  router.get('/certificates-of-compliance/:capability/:iteration/:page', function (req, res, next) {
    var cap = req.params.capability
    var iter = req.params.iteration
    var page = req.params.page
    var iterDir = path.join(__dirname, '..', '..', 'views', 'v3', 'certificates-of-compliance', cap, iter)
    if (!fs.existsSync(path.join(iterDir, '.iteration.json'))) return next()
    if (!fs.existsSync(path.join(iterDir, page + '.njk'))) return next()
    // Only list pages need main's data; other pages auto-serve via next().
    if (page === 'certificates' || page.indexOf('certificates--') === 0) {
      return res.render(version + '/certificates-of-compliance/' + cap + '/' + iter + '/' + page, getSimplifiedTabsData(req))
    }
    return next()
  })

  // ------------------------------------------
  // GET /dashboard/certificates--simplified-tabs — Legacy URL redirect
  // ------------------------------------------
  router.get('/caseworking/dashboard/certificates--simplified-tabs', function (req, res) {
    var data = getSimplifiedTabsData(req)
    res.render(version + '/certificates-of-compliance/main/certificates', data)
  })

  // ------------------------------------------
  // Shared helper for sub-nav variant data (used by dashboard + main routes)
  // ------------------------------------------
  function getSubNavData (req) {
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    // Search term is read from the URL only — leaving and returning to the
    // page clears the search. (Don't persist in session.)
    var searchTerm = String(req.query['mvp-coc-search'] || '').trim()
    var searchResults = searchTerm ? filterBySearch(allCerts, searchTerm) : []

    var pendingData = allCerts.filter(function (cert) {
      return cert.submissionStatus !== 'Not submitted' &&
             cert.submissionStatus !== 'Late' &&
             cert.reviewStatus === 'Pending'
    }).sort(function (a, b) {
      return new Date(b.submissionDate) - new Date(a.submissionDate)
    })

    var acceptedCompliantData = allCerts.filter(function (cert) {
      return cert.reviewStatus === 'Accepted' && cert.obligationStatus === 'met'
    }).sort(function (a, b) {
      return new Date(b.submissionDate) - new Date(a.submissionDate)
    })

    var acceptedNonCompliantData = allCerts.filter(function (cert) {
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
      return (b.obligationPercent || 0) - (a.obligationPercent || 0)
    })

    var activeSection = req.query['section'] || 'pending'
    var activeAcceptedTab = req.query['accepted-tab'] || 'compliant'

    var allData = allCerts.sort(function (a, b) {
      var dateA = a.submissionDate ? new Date(a.submissionDate) : new Date(0)
      var dateB = b.submissionDate ? new Date(b.submissionDate) : new Date(0)
      return dateB - dateA
    })

    var tabData
    var totalItems
    if (activeSection === 'accepted') {
      if (activeAcceptedTab === 'non-compliant') {
        tabData = acceptedNonCompliantData
      } else {
        tabData = acceptedCompliantData
        activeAcceptedTab = 'compliant'
      }
      totalItems = tabData.length
    } else if (activeSection === 'cancelled') {
      tabData = cancelledData
      totalItems = cancelledData.length
    } else if (activeSection === 'not-submitted') {
      tabData = notSubmittedData
      totalItems = notSubmittedData.length
    } else if (activeSection === 'pending') {
      tabData = pendingData
      totalItems = pendingData.length
    } else {
      tabData = allData
      activeSection = 'all'
      totalItems = allData.length
    }

    searchResults = searchResults.map(function (cert) {
      var statusLabel, statusClass
      if (cert.reviewStatus === 'Accepted') {
        statusLabel = 'Accepted'
        statusClass = 'govuk-tag--teal'
      } else if (cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late' || cert.reviewStatus === 'Cancelled') {
        statusLabel = 'Not submitted'
        statusClass = 'govuk-tag--grey'
      } else {
        statusLabel = 'Pending'
        statusClass = ''
      }
      return Object.assign({}, cert, {
        displayStatus: statusLabel,
        displayStatusClass: statusClass
      })
    })

    var perPage = 50
    var currentPage = parseInt(req.query.page, 10) || 1
    var totalPages = Math.ceil(totalItems / perPage)
    if (currentPage > totalPages) currentPage = totalPages
    if (currentPage < 1) currentPage = 1
    var paginatedData = tabData.slice((currentPage - 1) * perPage, currentPage * perPage)
    delete req.session.data['page']

    return {
      tabData: paginatedData,
      activeSection: activeSection,
      activeAcceptedTab: activeAcceptedTab,
      pendingCount: pendingData.length,
      acceptedCount: acceptedCompliantData.length + acceptedNonCompliantData.length,
      compliantCount: acceptedCompliantData.length,
      nonCompliantCount: acceptedNonCompliantData.length,
      cancelledCount: cancelledData.length,
      notSubmittedCount: notSubmittedData.length,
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
  // GET /dashboard/certificates--sub-nav — original sub-nav variant URL
  // ------------------------------------------
  router.get('/caseworking/dashboard/certificates--sub-nav', function (req, res) {
    res.render(version + '/caseworking/dashboard/certificates--sub-nav', getSubNavData(req))
  })

  // ------------------------------------------
  // GET /main/certificates--sub-nav — mvp-folder copy of sub-nav variant
  // Renders the main template with the same data as the dashboard version.
  // ------------------------------------------
  router.get('/certificates-of-compliance/main/certificates--sub-nav', function (req, res) {
    res.render(version + '/certificates-of-compliance/main/certificates--sub-nav', getSubNavData(req))
  })

  // ------------------------------------------
  // GET /dashboard/certificates--five-tabs — 5-tab variant
  // ------------------------------------------
  router.get('/caseworking/dashboard/certificates--five-tabs', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/caseworking/dashboard/certificates--five-tabs', data)
  })

  // ------------------------------------------
  // GET /main/certificates--five-tabs — mvp-folder copy of 5-tab variant
  // ------------------------------------------
  router.get('/certificates-of-compliance/main/certificates--five-tabs', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/certificates-of-compliance/main/certificates--five-tabs', data)
  })

  // ------------------------------------------
  // GET /dashboard/certificates--charts-overview — Charts sub-nav overview
  // ------------------------------------------
  router.get('/caseworking/dashboard/certificates--charts-overview', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/caseworking/dashboard/certificates--charts-overview', data)
  })

  // ------------------------------------------
  // GET /dashboard/certificates--charts-submissions — Charts sub-nav submissions
  // ------------------------------------------
  router.get('/caseworking/dashboard/certificates--charts-submissions', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/caseworking/dashboard/certificates--charts-submissions', data)
  })

  // ------------------------------------------
  // GET /dashboard/certificates--stats-overview — Stats sub-nav overview
  // ------------------------------------------
  router.get('/caseworking/dashboard/certificates--stats-overview', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/caseworking/dashboard/certificates--stats-overview', data)
  })

  // ------------------------------------------
  // GET /dashboard/certificates--stats-submissions — Stats sub-nav submissions
  // ------------------------------------------
  router.get('/caseworking/dashboard/certificates--stats-submissions', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/caseworking/dashboard/certificates--stats-submissions', data)
  })

  // ------------------------------------------
  // GET /dashboard/certificates--doughnut — Doughnut sub-nav overview
  // ------------------------------------------
  router.get('/caseworking/dashboard/certificates--doughnut', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/caseworking/dashboard/certificates--doughnut', data)
  })

  // ------------------------------------------
  // GET /dashboard/certificates--doughnut-submissions — Doughnut sub-nav submissions
  // ------------------------------------------
  router.get('/caseworking/dashboard/certificates--doughnut-submissions', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/caseworking/dashboard/certificates--doughnut-submissions', data)
  })

  // ------------------------------------------
  // GET /dashboard/certificates--cards-overview — Full doughnut cards sub-nav overview
  // ------------------------------------------
  router.get('/caseworking/dashboard/certificates--cards-overview', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/caseworking/dashboard/certificates--cards-overview', data)
  })

  // ------------------------------------------
  // GET /dashboard/certificates--cards-submissions — Full doughnut cards sub-nav submissions
  // ------------------------------------------
  router.get('/caseworking/dashboard/certificates--cards-submissions', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/caseworking/dashboard/certificates--cards-submissions', data)
  })

  // ------------------------------------------
  // GET /allocation/archive/certificates--copy-button-submissions — Copy button per-row variant (archived)
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/archive/certificates--copy-button-submissions', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/certificates-of-compliance/allocation/archive/certificates--copy-button-submissions', data)
  })

  // ------------------------------------------
  // GET /allocation/archive/certificates--multi-select-submissions — Multi-select CSV download variant (archived)
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/archive/certificates--multi-select-submissions', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/certificates-of-compliance/allocation/archive/certificates--multi-select-submissions', data)
  })

  // ------------------------------------------
  // GET /allocation/archive/certificates--clipboard-submissions — Multi-select clipboard variant (archived)
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/archive/certificates--clipboard-submissions', function (req, res) {
    var data = getCertificatesRenderData(req)
    res.render(version + '/certificates-of-compliance/allocation/archive/certificates--clipboard-submissions', data)
  })

  // ------------------------------------------
  // POST /allocation/export-selected — CSV of selected certificates
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/export-selected', function (req, res) {
    var selectedOrgIds = []
    try { selectedOrgIds = JSON.parse(req.body['selected-orgs'] || '[]') } catch (e) { selectedOrgIds = [] }
    if (!selectedOrgIds.length) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/archive/certificates--multi-select-submissions')
    }

    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var selected = allCerts.filter(function (c) { return selectedOrgIds.indexOf(c.orgId) !== -1 })

    function csvEscape (val) {
      var str = (val === undefined || val === null) ? '' : String(val)
      if (/^[=+\-@\t\r]/.test(str)) { str = "'" + str }
      return '"' + str.replace(/"/g, '""') + '"'
    }

    var rows = ['Organisation name,Organisation ID,Type,Obligation,Submission date']
    selected.forEach(function (cert) {
      var obligationLabel = cert.obligationStatus === 'met' ? 'Met' : 'Not met - ' + cert.obligationPercent + '%'
      var dateLabel = formatDisplayDate(cert.submissionDate) || ''
      rows.push([csvEscape(cert.orgName), cert.orgId, csvEscape(cert.typeLabel), obligationLabel, dateLabel].join(','))
    })

    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="selected-coc-2026.csv"')
    res.send(rows.join('\n'))
  })

  // ------------------------------------------
  // GET /main/certificate-details — Detail page
  // ------------------------------------------
  // Built as a helper rather than inline so CDP migration option 2, which
  // renders the same body template under its own chrome, reads the certificate
  // exactly as main does. opts.listPath is where an unknown orgId lands.
  // Returns null when it has already redirected.
  function getCertificateDetailsData (req, res, opts) {
    var options = opts || {}
    var activeTab = req.query[SESSION_KEYS.TAB] || 'submitted'
    var cert = findCertOrRedirect(req, res, options.listPath)
    if (!cert) return null

    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS]
    delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]

    // Prototype-only: when a regulator follows the "View submission" link
    // from a cancelled cert's Re-submission status cell, simulate the
    // resubmission view. The data model only stores one cert per producer,
    // so we overlay a synthetic Pending or Accepted state on top of the
    // cancelled record so the page reads like the new submission.
    var resubmissionView = req.query.resubmissionView

    // The new submission a cancellation leaves the producer owing. It has no
    // submission date, signer or review yet, so it mirrors a genuine
    // not-submitted cert (both statuses 'Not submitted', dates null) and the
    // page falls into its monitoring state — live figures, no declaration, no
    // review actions. The cancelled record it replaces stays reachable from
    // the Current year history.
    if (resubmissionView === 'not-submitted') {
      cert = cocUtils.applyOwedSubmissionView(cert)
    }

    if (resubmissionView === 'pending' || resubmissionView === 'accepted') {
      cert = Object.assign({}, cert, {
        reviewStatus: resubmissionView === 'pending' ? 'Pending' : 'Accepted',
        submissionStatus: 'Submitted',
        cancelReason: null,
        cancelNote: null
      })
      if (resubmissionView === 'pending') {
        cert.reviewedBy = null
        cert.reviewDate = null
        cert.actionTime = null
        // Re-submission shows the producer's new claim: obligation met at 100%.
        // Mirror this consistently across the overall status and per-material
        // breakdown (CLAUDE.md domain rule: 'met' overall implies every material met).
        cert.obligationStatus = 'met'
        cert.obligationPercent = 100
        cert.breakdown = (cert.breakdown || []).map(function (m) {
          return Object.assign({}, m, {
            acquiredTonnes: m.obligationTonnes,
            awaitingTonnes: 0,
            shortfall: 0,
            surplus: 0,
            status: 'met'
          })
        })
      } else {
        cert.reviewedBy = cert.reviewedBy || 'Sam Patel'
        cert.reviewDate = cert.reviewDate || cert.submissionDate
        cert.actionTime = cert.actionTime || '14:30:00'
      }
    }

    // Not-yet-submitted certs are monitoring-only (no actions, no declaration).
    // Cancelled certs keep their full submission state (declaration, dates, signer)
    // and overlay a Cancelled status — the regulator's decision is part of the record,
    // not a reset back to "not submitted".
    var isMonitoring = cert.submissionStatus === 'Not submitted' ||
                       cert.submissionStatus === 'Late'

    // Support ?showEmpty=<key> so the empty-states audit doc can deep-link
    // directly to a section in its empty state.
    var showEmpty = req.query.showEmpty
    var breakdown = cert.breakdown
    var previousCertificates = buildPreviousCertificates(cert)
    var renderedCert = Object.assign({}, cert, {
      submissionHistory: buildCurrentYearHistory(cert, null)
    })
    if (showEmpty === 'materials') {
      breakdown = []
    } else if (showEmpty === 'previous-certificates') {
      previousCertificates = []
    } else if (showEmpty === 'submission-history') {
      renderedCert = Object.assign({}, cert, { submissionHistory: [] })
    }

    return {
      cert: renderedCert,
      obligationStatus: renderedCert.obligationStatus,
      breakdown: breakdown,
      activeTab: activeTab,
      acceptSuccess: acceptSuccess === renderedCert.orgId,
      cancelSuccess: cancelSuccess === renderedCert.orgId,
      isMonitoring: isMonitoring,
      deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
      returnTo: req.query.returnTo || null,
      returnSearch: req.query.search || null,
      previousCertificates: previousCertificates,
      stickyFooter: req.query.layout === 'sticky-footer',
      version: version
    }
  }

  router.get('/certificates-of-compliance/main/certificate-details', function (req, res) {
    var data = getCertificateDetailsData(req, res)
    if (!data) return
    res.render(version + '/certificates-of-compliance/main/certificate-details', data)
  })

  // ------------------------------------------
  // GET /main/cancelled-submission — Snapshot of a cancelled submission
  // ------------------------------------------
  // Reachable from the "View cancelled submission" link on the Not submitted
  // tab. Renders the cert in a frozen, comment-free read-only view — useful
  // for comparing against a future resubmission. The default
  // certificate-details page now also shows cancelled certs with their full
  // submission state, but with the regulator's review tools layered on top.
  // ANY cancellation in the producer's year, not only a producer whose CURRENT
  // state is cancelled.
  //
  // It served the second and redirected everything else to the live
  // certificate, which is exactly wrong for a producer that was cancelled and
  // then re-submitted: the cancelled submission is the one being asked for, and
  // the page handed back the pending one instead.
  //
  // ?cancellation=<n> says WHICH, because a producer cancelled twice has two of
  // them and one orgId. It is the position in that producer's cancellations,
  // oldest first — the same index the list pages number their submissions by.
  // Without it the most recent is served, which is what a link with no index
  // used to mean.
  //
  // The cert is overlaid with that cancellation's own details before rendering.
  // The certificate's reviewedBy / reviewDate / cancelReason describe its LAST
  // decision, so on a producer now waiting on a review they are either blank or
  // describe something else entirely.
  // Built as a helper for the same reason as the details page above: CDP
  // migration option 2 renders the same body template under its own chrome.
  // opts.listPath and opts.detailPath are where an unknown orgId and a producer
  // with nothing cancelled land. Returns null when it has already redirected.
  function getCancelledSubmissionData (req, res, opts) {
    var options = opts || {}
    var cert = findCertOrRedirect(req, res, options.listPath)
    if (!cert) return null

    var cancellations = (cert.submissionHistory || []).filter(function (entry) {
      return entry.action === 'Cancelled'
    })
    // Nothing was ever cancelled, so there is no snapshot to show.
    if (!cancellations.length) {
      var detailPath = options.detailPath ||
        '/' + version + '/certificates-of-compliance/main/certificate-details'
      res.redirect(detailPath + '?orgId=' + cert.orgId)
      return null
    }

    var at = parseInt(req.query.cancellation, 10)
    var entry = (at >= 0 && cancellations[at]) ? cancellations[at] : cancellations[cancellations.length - 1]
    // Is this the submission the producer is on now? Only then does the
    // certificate's own submission date belong to it — otherwise that date is
    // the re-submission's, which was sent AFTER this one was cancelled.
    var isCurrent = cert.reviewStatus === 'Cancelled' &&
      entry === cancellations[cancellations.length - 1]

    // When this submission arrived — the same worked-out date the history
    // table and the Download all CSV give it (buildEventLog), so all three
    // agree. Its time is known only when the date is the certificate's own.
    var cancelledEvents = cocUtils.buildEventLog(cert, submissionUrlsFor(cert)).filter(function (event) {
      return event.action === 'Cancelled'
    })
    var submittedOn = (cancelledEvents[cancellations.indexOf(entry)] || {}).submittedDateIso || null
    // Parsed the way buildEventLog parses it, so the two compare: the data
    // holds display dates ('19 December 2026'), not ISO ones.
    var ownParsed = cert.submissionDate ? new Date(cert.submissionDate) : null
    var ownDate = ownParsed && !isNaN(ownParsed.getTime()) ? ownParsed.toISOString().split('T')[0] : null
    var keepsTime = isCurrent && submittedOn && submittedOn === ownDate

    var snapshot = Object.assign({}, cert, {
      reviewStatus: 'Cancelled',
      reviewedBy: entry.by || null,
      reviewDate: entry.date || null,
      actionTime: entry.time || null,
      cancelReason: entry.reason || cert.cancelReason || null,
      submissionDate: submittedOn,
      submissionTime: keepsTime ? cert.submissionTime : null,
      // The current year up to and including this submission's cancellation;
      // its own cancellation is unlinked.
      submissionHistory: buildCurrentYearHistory(cert, cancellations.indexOf(entry))
    })

    return {
      cert: snapshot,
      obligationStatus: snapshot.obligationStatus,
      breakdown: snapshot.breakdown,
      isMonitoring: false,
      version: version
    }
  }

  router.get('/certificates-of-compliance/main/cancelled-submission', function (req, res) {
    var data = getCancelledSubmissionData(req, res)
    if (!data) return
    res.render(version + '/certificates-of-compliance/main/cancelled-submission', data)
  })

  // ------------------------------------------
  // GET /main/accept-certificate — Accept confirmation page
  // ------------------------------------------
  router.get('/certificates-of-compliance/main/accept-certificate', function (req, res) {
    var cert = findCertOrRedirect(req, res)
    if (!cert) return

    // Support ?showError=1 so the error-audit doc can deep-link directly
    // into the error state without making the user submit the form first.
    var errors = null
    if (req.query.showError) {
      var docTypeLower = cert.type === 'compliance-scheme' ? 'statement' : 'certificate'
      var errText = 'Select yes or no'
      errors = {
        summary: [{ text: errText, href: '#confirm-accept' }],
        confirmAccept: { text: errText }
      }
    }

    res.render(version + '/certificates-of-compliance/main/accept-certificate', {
      cert: cert,
      orgId: cert.orgId,
      deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
      version: version,
      errors: errors
    })
  })

  // ------------------------------------------
  // POST /main/accept-certificate — Accept action
  // ------------------------------------------
  router.post('/certificates-of-compliance/main/accept-certificate', function (req, res) {
    var orgId = req.body.orgId
    var allCerts = certificatesData.certificates || {}
    if (!orgId || !allCerts[orgId]) {
      return res.redirect('/' + version + '/certificates-of-compliance/main/certificates')
    }

    var choice = req.body['confirm-accept']

    // No selection — re-render the form with an inline error so the user
    // knows why they're back on the same page.
    if (choice !== 'yes' && choice !== 'no') {
      var cert = findCertOrRedirect(req, res)
      if (!cert) return
      var docTypeLower = cert.type === 'compliance-scheme' ? 'statement' : 'certificate'
      var errText = 'Select yes or no'
      return res.render(version + '/certificates-of-compliance/main/accept-certificate', {
        cert: cert,
        orgId: cert.orgId,
        deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
        version: version,
        errors: {
          summary: [{ text: errText, href: '#confirm-accept' }],
          confirmAccept: { text: errText }
        }
      })
    }

    if (choice !== 'yes') {
      return res.redirect('/' + version + '/certificates-of-compliance/main/certificate-details?orgId=' + orgId)
    }

    var currentUser = req.session.data['currentUser']

    if (!req.session.data[SESSION_KEYS.STATUS_OVERRIDES]) {
      req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = {}
    }

    var existingOverride = req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId]

    var now = new Date()
    var actionDateDisplay = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    var actionTimeDisplay = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    var userName = (currentUser && currentUser.name) || 'Current user'

    var existingHistory = (existingOverride && existingOverride.historyEntries) || []
    existingHistory = existingHistory.concat([{
      action: 'Accepted',
      date: actionDateDisplay,
      time: actionTimeDisplay,
      by: userName
    }])

    req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId] = {
      reviewStatus: 'Accepted',
      reviewedBy: userName,
      actionDate: now.toISOString(),
      actionTime: actionTimeDisplay,
      resubmission: (existingOverride && existingOverride.resubmission) || false,
      historyEntries: existingHistory
    }

    req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] = orgId
    res.redirect('/' + version + '/certificates-of-compliance/main/certificate-details?orgId=' + orgId)
  })

  // ------------------------------------------
  // GET /main/cancel-certificate — Cancel form page
  // ------------------------------------------
  router.get('/certificates-of-compliance/main/cancel-certificate', function (req, res) {
    var cert = findCertOrRedirect(req, res)
    if (!cert) return

    // Support ?showError=1 so the error-audit doc can deep-link directly
    // into the error state without making the user submit the form first.
    var errors = null
    if (req.query.showError) {
      errors = {
        summary: [{ text: 'Select a reason for cancelling', href: '#cancel-reason' }],
        cancelReason: { text: 'Select a reason for cancelling' }
      }
    }

    res.render(version + '/certificates-of-compliance/main/cancel-certificate', {
      cert: cert,
      orgId: cert.orgId,
      deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
      version: version,
      errors: errors
    })
  })

  // Module-level CANCEL_REASON_TEMPLATES is the source of truth for both the
  // in-session cancel flow and the synthesised reasons in enrichCertificates.
  var cancelReasonTemplates = CANCEL_REASON_TEMPLATES

  // ------------------------------------------
  // POST /main/cancel-certificate — Save reason and redirect to check page
  // ------------------------------------------
  router.post('/certificates-of-compliance/main/cancel-certificate', function (req, res) {
    var orgId = req.body.orgId
    if (!orgId || !(certificatesData.certificates || {})[orgId]) {
      return res.redirect('/' + version + '/certificates-of-compliance/main/certificates')
    }

    var reason = req.body['cancel-reason']
    var validReasons = Object.keys(cancelReasonTemplates)
    if (!reason || validReasons.indexOf(reason) === -1) {
      var cert = findCertOrRedirect(req, res)
      if (!cert) return
      return res.render(version + '/certificates-of-compliance/main/cancel-certificate', {
        cert: cert,
        orgId: cert.orgId,
        deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
        version: version,
        errors: {
          summary: [{ text: 'Select why you are cancelling this certificate', href: '#cancel-reason' }],
          cancelReason: { text: 'Select why you are cancelling this certificate' }
        }
      })
    }

    req.session.data['mvp-cancel-reason'] = reason
    res.redirect('/' + version + '/certificates-of-compliance/main/cancel-certificate-check?orgId=' + orgId)
  })

  // ------------------------------------------
  // GET /main/cancel-certificate-check — Check your answers page
  // ------------------------------------------
  router.get('/certificates-of-compliance/main/cancel-certificate-check', function (req, res) {
    var cert = findCertOrRedirect(req, res)
    if (!cert) return

    var reasonKey = req.session.data['mvp-cancel-reason'] || 'incorrect-signer'
    var template = cancelReasonTemplates[reasonKey] || cancelReasonTemplates['incorrect-signer']

    res.render(version + '/certificates-of-compliance/main/cancel-certificate-check', {
      cert: cert,
      orgId: cert.orgId,
      reasonKey: reasonKey,
      reasonLabel: template.label,
      reasonNote: fillReasonTokens(template.note, cert),
      reasonNote2: fillReasonTokens(template.note2, cert),
      version: version
    })
  })

  // ------------------------------------------
  // GET /main/cancel-certificate-email-preview — Read-only preview of the
  // cancellation email so reviewers can see what the producer will get
  // before they hit "Confirm and send".
  // ------------------------------------------
  router.get('/certificates-of-compliance/main/cancel-certificate-email-preview', function (req, res) {
    var cert = findCertOrRedirect(req, res)
    if (!cert) return

    // Allow ?reason=<key> to override session so the index can deep-link
    // directly to a specific template variant for demo purposes.
    var reasonKey = req.query.reason || req.session.data['mvp-cancel-reason'] || 'incorrect-signer'
    var template = cancelReasonTemplates[reasonKey] || cancelReasonTemplates['incorrect-signer']

    res.render(version + '/certificates-of-compliance/main/cancel-certificate-email-preview', {
      cert: cert,
      orgId: cert.orgId,
      reasonKey: reasonKey,
      reasonLabel: template.label,
      reasonNote: fillReasonTokens(template.note, cert),
      reasonNote2: fillReasonTokens(template.note2, cert),
      version: version
    })
  })

  // ------------------------------------------
  // POST /main/cancel-certificate-confirm — Confirm cancellation
  // ------------------------------------------
  router.post('/certificates-of-compliance/main/cancel-certificate-confirm', function (req, res) {
    var orgId = req.body.orgId
    if (!orgId || !(certificatesData.certificates || {})[orgId]) {
      return res.redirect('/' + version + '/certificates-of-compliance/main/certificates')
    }

    var reasonKey = req.body['cancel-reason'] || req.session.data['mvp-cancel-reason'] || ''
    var template = cancelReasonTemplates[reasonKey] || { label: 'Other', note: '' }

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

    delete req.session.data['mvp-cancel-reason']
    req.session.data[SESSION_KEYS.CANCEL_SUCCESS] = orgId
    res.redirect('/' + version + '/certificates-of-compliance/main/certificate-details?orgId=' + orgId)
  })

  // ------------------------------------------
  // POST /main/advance-deadline — Time machine toggle
  // ------------------------------------------
  router.post('/certificates-of-compliance/main/advance-deadline', function (req, res) {
    var baseCerts = enrichCertificates({})
    var notSubmitted = baseCerts.filter(function (c) {
      return c.submissionStatus === 'Not submitted'
    }).sort(function (a, b) {
      return a.orgId.localeCompare(b.orgId)
    })

    var toMove = notSubmitted.slice(DEMO_CONFIG.keepNotSubmitted)

    var startDate = DEMO_CONFIG.submissionStartDate
    var endDate = DEMO_CONFIG.submissionEndDate
    var dateRange = endDate.getTime() - startDate.getTime()

    var metCount = Math.round(toMove.length * DEMO_CONFIG.metRatio)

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
    var resubStartDate = DEMO_CONFIG.resubStartDate
    var resubEndDate = DEMO_CONFIG.resubEndDate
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

    // Move earliest "met" certs to completed (simulate active review)
    var reviewers = DEMO_CONFIG.reviewers
    var originalMet = baseCerts.filter(function (c) {
      return c.submissionStatus !== 'Not submitted' &&
             c.submissionStatus !== 'Late' &&
             c.reviewStatus === 'Pending' &&
             c.obligationStatus === 'met'
    }).sort(function (a, b) {
      return new Date(a.submissionDate) - new Date(b.submissionDate)
    })

    // Take all original met + first batch of moved met (earliest Dec dates)
    var movedMet = toMove.slice(0, metCount).sort(function (a, b) {
      return a.orgId.localeCompare(b.orgId)
    }).slice(0, DEMO_CONFIG.movedMetToComplete)

    var toComplete = originalMet.concat(movedMet)
    toComplete.forEach(function (c, index) {
      // Review date: 5-10 days after submission date
      var subDate = newOverrides[c.orgId] && newOverrides[c.orgId].submissionDate
        ? new Date(newOverrides[c.orgId].submissionDate)
        : new Date(c.submissionDate)
      var daysAfter = 5 + Math.round((index / (toComplete.length - 1)) * 5)
      var reviewDate = new Date(subDate.getTime() + daysAfter * 86400000)
      var isoReviewDate = reviewDate.toISOString().split('T')[0]

      var reviewer = reviewers[index % reviewers.length]
      var carried = Object.assign({}, newOverrides[c.orgId] || {}, existingOverrides[c.orgId] || {})

      // Record the acceptance as an event, not just a status. The report counts
      // events, so without this the time machine would raise its Accepted
      // headline by 83 while the table beneath it gained no rows.
      //
      // Guarded the same way withAcceptanceHistory guards: this route can be
      // POSTed more than once in a session, and a second run would otherwise
      // append a second acceptance for a certificate already accepted, quietly
      // inflating the report's headline every time it is clicked.
      var history = carried.historyEntries || []
      var hasAccept = history.some(function (h) { return h.action === 'Accepted' })

      newOverrides[c.orgId] = Object.assign(carried, {
        reviewStatus: 'Accepted',
        reviewedBy: reviewer,
        actionDate: isoReviewDate,
        historyEntries: hasAccept ? history : history.concat([{
          action: 'Accepted',
          date: formatDisplayDate(isoReviewDate),
          time: carried.actionTime || null,
          by: reviewer
        }])
      })
    })

    req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = Object.assign({}, existingOverrides, newOverrides)
    req.session.data[SESSION_KEYS.DEADLINE_PASSED] = true

    // Redirect back to the page the user was on (supports variant pages)
    var referer = req.get('Referer') || ''
    var returnPath = '/' + version + '/certificates-of-compliance/main/certificates'
    if (referer.includes('certificates--charts')) {
      returnPath = '/' + version + '/caseworking/dashboard/certificates--charts'
    } else if (referer.includes('certificates--stats')) {
      returnPath = '/' + version + '/caseworking/dashboard/certificates--stats'
    }
    res.redirect(returnPath)
  })

  // ------------------------------------------
  // GET /main/email-cancelled — Cancellation email preview
  // ------------------------------------------
  router.get('/certificates-of-compliance/main/email-cancelled', function (req, res) {
    var cert = findCertOrRedirect(req, res)
    if (!cert) return

    // Session-cancelled certs carry override.cancelReason/Note; static-JSON
    // cancelled certs fall back to cert.cancelReason/Note (synthesised by
    // enrichCertificates).
    var override = (req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})[cert.orgId] || {}

    res.render(version + '/certificates-of-compliance/main/email-cancelled', {
      cert: cert,
      cancelReason: override.cancelReason || cert.cancelReason || null,
      cancelNote: override.cancelNote || cert.cancelNote || null,
      version: version
    })
  })

  // ------------------------------------------
  // GET|POST /main/export-list — CSV of one tab's list
  // ------------------------------------------
  //
  // The same export the allocation list gives, minus "Assigned to" — main does
  // no allocation. A tab paginates at 50 rows, so a 266-row Pending list takes
  // six pages to read; the export is that tab in one file, in the order the tab
  // shows it, with the columns the tables carry plus the contact details a
  // regulator needs to chase a producer.
  //
  // Two ways in, one builder, so the file cannot differ between them:
  //   GET   the plain link — the tab's default order (also the no-JS path)
  //   POST  carries `_row-order`, the orgIds in the order the user has sorted
  //         the table into. The leading underscore keeps prototype-kit's
  //         autoStoreData from writing the payload into session data.
  function buildTabExport (req, res) {
    // Tab ids are the page's own — 'pending', not 'submitted'. The tabs have
    // always passed ?tab=pending, so an id-per-page mismatch here silently
    // served the wrong list rather than erroring.
    var tabId = req.query.tab || 'pending'
    var searchTerm = (req.query.search || '').trim()
    // Scope to a producer type only where the calling page has a producer-type
    // sub-nav to scope by. The variant and dashboard pages sharing this route
    // list both types in one table, so filtering there would hand them a file
    // shorter than their own screen. Those keep the Type column instead.
    var producerType = req.query['producer-type']
    if (producerType !== 'direct-producer' && producerType !== 'compliance-scheme') producerType = null
    var isCs = producerType === 'compliance-scheme'

    // The Cancelled tab on a producer-scoped list is one row per cancellation,
    // so its file is too. Unscoped pages keep the per-producer file below.
    if (tabId === 'cancelled' && producerType) return buildCancelledTabExport(req, res, producerType)

    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})

    allCerts = filterBySearch(allCerts, searchTerm)
    if (producerType) {
      allCerts = allCerts.filter(function (cert) { return cert.type === producerType })
    }

    // Filters and sorts mirror the list page exactly — same membership, same
    // default order — so the file cannot drift from the screen. A cancelled
    // cert sits in Not submitted because the cancellation leaves the producer
    // owing a new submission.
    var byNewest = function (a, b) { return new Date(b.submissionDate) - new Date(a.submissionDate) }
    var TABS = {
      pending: {
        label: 'Pending',
        filter: function (c) {
          return c.submissionStatus !== 'Not submitted' && c.submissionStatus !== 'Late' && c.reviewStatus === 'Pending'
        },
        sort: byNewest
      },
      accepted: {
        label: 'Accepted',
        filter: function (c) { return c.reviewStatus === 'Accepted' },
        sort: byNewest
      },
      'not-submitted': {
        label: 'Not submitted',
        filter: function (c) {
          return c.submissionStatus === 'Not submitted' || c.submissionStatus === 'Late' || c.reviewStatus === 'Cancelled'
        },
        sort: function (a, b) { return (a.obligationPercent || 0) - (b.obligationPercent || 0) }
      },
      cancelled: {
        label: 'Cancelled',
        filter: function (c) { return c.reviewStatus === 'Cancelled' },
        sort: byNewest
      }
    }
    if (!TABS[tabId]) tabId = 'pending'
    var tab = TABS[tabId]
    var certs = allCerts.filter(tab.filter).sort(tab.sort)

    // The producer-scoped lists (main, CDP migration) serve the live service's
    // file. The unscoped variant and dashboard pages keep the file below.
    if (producerType && !searchTerm) return sendScopedTabCsv(res, tabId, tab.label, certs, producerType)

    // The table is sortable client-side, so the order on screen is not always
    // the order it loaded in. `_row-order` carries what the user is actually
    // looking at. Anything the payload does not name keeps its default position
    // at the end rather than being dropped — a stale or partial list must never
    // silently shrink the file.
    var rowOrder = String((req.body || {})['_row-order'] || '').split(',')
      .map(function (id) { return id.trim() })
      .filter(Boolean)
    if (rowOrder.length) {
      var rank = {}
      rowOrder.forEach(function (id, i) {
        if (!(id in rank)) rank[id] = i
      })
      certs = certs.map(function (cert, i) { return { cert: cert, i: i } })
        .sort(function (a, b) {
          var ra = rank[String(a.cert.orgId)]
          var rb = rank[String(b.cert.orgId)]
          if (ra === undefined && rb === undefined) return a.i - b.i
          if (ra === undefined) return 1
          if (rb === undefined) return -1
          return ra - rb
        })
        .map(function (entry) { return entry.cert })
    }

    function notSubmitted (cert) {
      return cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
    }

    // Columns mirror the tab's on-screen table, then the contact details needed
    // to chase a producer. Not submitted has no Date submitted column, and an
    // accepted case needs no chasing so carries no contacts. Compliance schemes
    // show Regulation 43 in place of Percentage met.
    var includeDate = tabId !== 'not-submitted'
    var includeContacts = tabId !== 'accepted'

    var columns = [
      { label: 'Organisation name', value: function (c) { return c.orgName } },
      { label: 'Organisation ID', value: function (c) { return c.orgId } }
    ]
    // Unscoped pages list both types together, so the file has to say which is
    // which — the column the old export always carried.
    if (!producerType) {
      columns.push({ label: 'Type', value: function (c) { return c.typeLabel } })
    }
    if (isCs) {
      columns.push({
        label: 'Regulation 43',
        // A cert that was never submitted has not declared reg 43 — that is
        // absent data, not a compliance judgement.
        value: function (c) {
          // Every row on Not submitted is waiting on a submission, including a
          // cancelled scheme's re-submission, so none has declared anything yet.
          if (tabId === 'not-submitted' || notSubmitted(c) || !c.reg43Status) return 'No data'
          return c.reg43Status === 'compliant' ? 'Compliant' : 'Not compliant'
        }
      })
    }
    columns.push({
      label: 'Recycling obligations',
      value: function (c) { return c.obligationStatus === 'met' ? 'Met' : 'Not met' }
    })
    if (!isCs) {
      columns.push({ label: 'Percentage met', value: function (c) { return c.obligationPercent + '%' } })
    }
    if (includeDate) {
      columns.push({
        label: 'Date submitted',
        value: function (c) {
          if (c.submissionDate) return formatDisplayDate(c.submissionDate)
          return notSubmitted(c) ? 'Not applicable' : 'No data'
        }
      })
    }
    if (includeContacts) {
      columns.push(
        { label: 'Contact name', value: function (c) { return (c.contact || {}).name || '' } },
        { label: 'Contact email', value: function (c) { return (c.contact || {}).email || '' } },
        { label: 'Contact phone', value: function (c) { return (c.contact || {}).phone || '' } }
      )
    }

    // Direct producers certify; compliance schemes give a statement.
    var docLabel = isCs ? 'statement of compliance' : 'certificate of compliance'
    var downloadedOn = new Date()
    var titleDate = downloadedOn.toLocaleDateString('en-GB', {
      weekday: 'long', day: 'numeric', month: 'long'
    })

    // A title row above the header, so a file opened away from the service
    // still says which list it is and when it was taken.
    var rows = [csvEscape(tab.label + ' ' + docLabel + ' submissions, ' + titleDate)]
    rows.push(columns.map(function (col) { return csvEscape(col.label) }).join(','))
    certs.forEach(function (cert) {
      rows.push(columns.map(function (col) { return csvEscape(col.value(cert)) }).join(','))
    })

    var pad = function (n) { return String(n).padStart(2, '0') }
    var fileDate = pad(downloadedOn.getDate()) + '-' + pad(downloadedOn.getMonth() + 1) + '-' + downloadedOn.getFullYear()
    var filename = COMPLIANCE_YEAR + '-' + (isCs ? 'statements' : 'certificates') +
      '-of-compliance-' + tabId + '-' + fileDate + '.csv'


    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"')
    res.send(rows.join('\n'))
  }

  // ------------------------------------------
  // Per-tab CSVs on the producer-scoped lists (main and CDP migration)
  // ------------------------------------------
  //
  // Matched to the live service's "Download list (CSV)" files, which
  // regulators use to take new submissions into their own systems:
  //   - a quoted title row naming the tab, with the date, year and time
  //   - the tab's on-screen columns, nothing more
  //   - fields quoted only where they have to be
  //   - rows A to Z by organisation name, whatever order the table is in
  //   - filename <year>-<certificates|statements>-of-compliance-<tab>-<YYYY-MM-DD-HH-MM-SS>.csv
  // The Cancelled file follows the same shape; the live service has no
  // Cancelled tab, so its columns are this prototype's tab.
  function csvField (val) {
    var str = (val === undefined || val === null) ? '' : String(val)
    if (/^[=+\-@\t\r]/.test(str)) str = "'" + str
    return /[",\r\n]/.test(str) ? '"' + str.replace(/"/g, '""') + '"' : str
  }

  function sendListCsv (res, opts) {
    var isCs = opts.producerType === 'compliance-scheme'
    var now = new Date()
    var parts = {}
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/London', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    }).formatToParts(now).forEach(function (part) { parts[part.type] = part.value })
    var monthNum = String(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', month: '2-digit' }).format(now))
    var dayNum = String(parts.day).padStart(2, '0')
    var time = parts.hour + ':' + parts.minute + ':' + parts.second

    var docLabel = isCs ? 'statement of compliance' : 'certificate of compliance'
    var title = opts.tabLabel + ' ' + docLabel + ' submissions, ' +
      parts.weekday + ' ' + parts.day + ' ' + parts.month + ' ' + parts.year + ', ' + time

    var lines = ['"' + title.replace(/"/g, '""') + '"']
    lines.push(opts.columns.map(function (col) { return csvField(col.label) }).join(','))
    opts.rows.forEach(function (row) {
      lines.push(opts.columns.map(function (col) { return csvField(col.value(row)) }).join(','))
    })

    var filename = COMPLIANCE_YEAR + '-' + (isCs ? 'statements' : 'certificates') + '-of-compliance-' +
      opts.tabSlug + '-' + parts.year + '-' + monthNum + '-' + dayNum + '-' +
      parts.hour + '-' + parts.minute + '-' + parts.second + '.csv'

    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"')
    res.send(lines.join('\n') + '\n')
  }

  var byOrgName = function (a, b) { return String(a.orgName).localeCompare(String(b.orgName)) }

  // Pending, Accepted and Not submitted: the tab's own population, as the live
  // service lays it out. Compliance schemes swap Percentage met for
  // Regulation 43, in the live list's column order.
  function sendScopedTabCsv (res, tabId, tabLabel, certs, producerType) {
    var isCs = producerType === 'compliance-scheme'
    var columns = [
      { label: 'Organisation name', value: function (c) { return c.orgName } },
      { label: 'Organisation ID', value: function (c) { return c.orgId } },
      { label: 'Recycling obligations', value: function (c) { return c.obligationStatus === 'met' ? 'Met' : 'Not met' } }
    ]
    if (isCs) {
      columns.push({
        label: 'Regulation 43',
        value: function (c) {
          if (tabId === 'not-submitted' || c.submissionStatus === 'Not submitted' || c.submissionStatus === 'Late' || !c.reg43Status) return 'No data'
          return c.reg43Status === 'compliant' ? 'Compliant' : 'Not compliant'
        }
      })
    } else {
      columns.push({
        label: 'Percentage met',
        value: function (c) { return (c.obligationPercent === undefined || c.obligationPercent === null) ? '' : c.obligationPercent + '%' }
      })
    }
    if (tabId !== 'not-submitted') {
      columns.push({ label: 'Date submitted', value: function (c) { return c.submissionDate ? formatDisplayDate(c.submissionDate) : '' } })
    }

    sendListCsv(res, {
      producerType: producerType,
      tabLabel: tabLabel,
      tabSlug: tabId,
      columns: columns,
      rows: certs.slice().sort(byOrgName)
    })
  }

  // The Cancelled tab: one row per cancellation, built by the same helper as
  // the tab. It already arrives A to Z by organisation, newest cancellation
  // first within one.
  function buildCancelledTabExport (req, res, producerType) {
    sendListCsv(res, {
      producerType: producerType,
      tabLabel: 'Cancelled',
      tabSlug: 'cancelled',
      columns: [
        { label: 'Organisation name', value: function (r) { return r.orgName } },
        { label: 'Organisation ID', value: function (r) { return r.orgId } },
        { label: 'Date submitted', value: function (r) { return r.submittedDate || '' } },
        { label: 'Date cancelled', value: function (r) { return r.date || '' } },
        { label: 'Cancelled by', value: function (r) { return r.by || '' } },
        { label: 'Reason', value: function (r) { return r.reason || '' } },
        // As the tab: only a producer's latest cancellation carries its
        // re-submission's status; earlier ones were replaced by a cancelled one.
        { label: 'Re-submission status', value: function (r) { return r.isLatestCancellation ? r.replacedByStatus : 'Cancelled' } }
      ],
      rows: buildCancellationsTab(req, producerType).data
    })
  }

  router.get('/certificates-of-compliance/main/export-list', buildTabExport)
  router.post('/certificates-of-compliance/main/export-list', buildTabExport)

  // ------------------------------------------
  // GET /main/report — Period report
  // ------------------------------------------
  //
  // Counts review decisions across the period rather than certificates, so a
  // producer cancelled in November and accepted in January appears in both
  // tables. The view model is built in lib so allocation/ can mount the same
  // report against its own decorated certificate array.
  // The report is a year-end artefact, so the period is resolved to its final
  // shape before it is counted: nothing pending, every submission either
  // accepted, cancelled or still owed. The certificate list pages keep the live
  // mid-year data — only the report closes the window.
  function buildReport (req, page) {
    var certs = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    // Direct producers only. A compliance scheme operator submits one
    // certificate on behalf of every member, so its single row is not the same
    // unit as a producer's and cannot share a total, a percentage or a ring
    // with them. Schemes get their own report.
    //
    // Filtered BEFORE the window closes, not after: closeSubmissionWindow
    // hands out a fixed number of cancelled and not-submitted outcomes across
    // whatever it is given, so filtering afterwards would have dropped some of
    // them onto schemes and quietly shrunk those figures.
    var directProducers = certs.filter(function (cert) { return cert.type === 'direct-producer' })

    // The population and the obligation ratio are spun to the shape the design
    // is being reviewed at — 390 producers, 20% of them missing their
    // obligations. Nothing is written to certificates.json and no other page
    // sees it; see DEMO SPIN in app/lib/coc-report.js for what that costs.
    // Delete these two calls to get the real population back.
    var population = cocReport.spinReportPopulation(directProducers, cocReport.SPIN)
    var closed = cocReport.spinObligationRatio(cocReport.closeSubmissionWindow(population), cocReport.SPIN)

    var base = '/' + version + '/certificates-of-compliance/main/' + (page || 'report')
    return cocReport.buildReportViewModel(closed, {
      complianceYear: COMPLIANCE_YEAR,
      urlsFor: submissionUrlsFor,
      // Each chart segment links to the list behind it, on whichever page is
      // rendering — the two designs must not link at each other.
      tabUrlFor: function (tab) {
        return base + '?tab=' + tab + '#' + tab
      }
    })
  }

  // The scheme half of the report, for the design option that carries both
  // populations on one page. Not spun: there are 14 schemes and the real number
  // is the number, so nothing is padded and no outcome is reassigned.
  function buildSchemeReport (req) {
    var certs = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var schemes = certs.filter(function (cert) { return cert.type === 'compliance-scheme' })
    var closed = cocReport.closeSubmissionWindow(schemes, cocReport.CLOSED_WINDOW_SCHEMES)
    return cocReport.buildSchemeReportViewModel(closed, {
      complianceYear: COMPLIANCE_YEAR,
      urlsFor: submissionUrlsFor
    })
  }

  // The scheme lists are named for the Regulation 43 test, not the producers'
  // recycling-obligation one, so they are a separate set of tab ids.
  var SCHEME_REPORT_TABS = [
    'reg43-compliant', 'reg43-not-compliant', 'schemes-not-submitted', 'schemes-cancelled'
  ]

  function activeSchemeTab (req) {
    return SCHEME_REPORT_TABS.indexOf(req.query['scheme-tab']) > -1
      ? req.query['scheme-tab']
      : 'reg43-compliant'
  }

  var REPORT_TABS = ['obligations-met', 'obligations-not-met', 'cancelled', 'not-submitted']

  function activeReportTab (req) {
    return REPORT_TABS.indexOf(req.query.tab) > -1 ? req.query.tab : 'obligations-met'
  }

  // Every design carries both populations now, so every one of them needs the
  // scheme view model as well as the producer one.
  //
  // producerType is only read by the designs that split the two across a
  // sub-navigation; the ones that stack them ignore it. Validated here rather
  // than trusted from the query, as the certificates page does.
  function reportProducerType (req) {
    return req.query['producer-type'] === 'compliance-scheme'
      ? 'compliance-scheme'
      : 'direct-producer'
  }

  function renderReport (template) {
    return function (req, res) {
      res.render(version + '/certificates-of-compliance/main/' + template, {
        report: buildReport(req, template),
        schemeReport: buildSchemeReport(req),
        activeTab: activeReportTab(req),
        activeSchemeTab: activeSchemeTab(req),
        producerType: reportProducerType(req),
        version: version
      })
    }
  }

  // Three summary designs over the same data and the same tables. dp-report is
  // the one the regulator index links to, so it has a url of its own rather
  // than an option-numbered one, and it is the working space the report design
  // is developed in — it now draws its rings with d3-shape. The hand-drawn ring
  // it replaced is kept beside it as report--donut so the two can be compared.
  router.get('/certificates-of-compliance/main/report', renderReport('report'))
  router.get('/certificates-of-compliance/main/report--donut', renderReport('report--donut'))
  router.get('/certificates-of-compliance/main/dp-report', renderReport('dp-report'))

  // The Accepted sub-total design that was not taken, kept beside dp-report so
  // the two can be compared. Accepted groups two of the ring's three states, so
  // it can be neither an arc nor a row in the count and percentage columns:
  // this one bands it across the table, dp-report makes it the table's caption.
  // Same view model either way — the design is a variable the page sets, not a
  // second copy of the report.
  router.get('/certificates-of-compliance/main/dp-report--subtotal-band', renderReport('dp-report--subtotal-band'))

  // The designs with no chart of any kind, off the same data as the two above.
  // The third is the period as plain tables, on a page of its own under the
  // header options 1 and 2 use. The fourth is those same tables on the
  // certificates page itself, under its heading and its search, with the two
  // populations in tabs. The fifth is the third page again with its summary
  // tables replaced by contained sections and large figures.
  function renderTableReport (template) {
    return function (req, res) {
      res.render(version + '/certificates-of-compliance/main/' + template, {
        report: buildReport(req, template),
        schemeReport: buildSchemeReport(req),
        // Options 3 and 5 carry the organisation lists and the population
        // sub-navigation that options 1 and 2 have; option 4 keeps to the
        // summary tables and ignores all three.
        activeTab: activeReportTab(req),
        activeSchemeTab: activeSchemeTab(req),
        producerType: reportProducerType(req),
        version: version
      })
    }
  }

  router.get('/certificates-of-compliance/main/report--tables-stacked', renderTableReport('report--tables-stacked'))
  router.get('/certificates-of-compliance/main/report--tables', renderTableReport('report--tables'))
  router.get('/certificates-of-compliance/main/report--sections', renderTableReport('report--sections'))

  // ------------------------------------------
  // GET /main/reporting — reporting across the service, a process at a time
  // ------------------------------------------

  // The processes a regulator works, in the order the reporting page lists
  // them. Certificates leads because it is the only one with a report built;
  // the other four are named so the shape of the page can be reviewed before
  // they exist. Validated here rather than trusted from the query, as the
  // report pages do with their population.
  var REPORT_PROCESSES = [
    'certificates', 'approved-people', 'registrations', 'packaging-data'
  ]

  router.get('/certificates-of-compliance/main/reporting', function (req, res) {
    res.render(version + '/certificates-of-compliance/main/reporting', {
      // The direct producer half only. The compliance schemes are a population
      // of their own on a separate test, and stay on the report page.
      report: buildReport(req, 'reporting'),
      activeTab: activeReportTab(req),
      process: REPORT_PROCESSES.indexOf(req.query.process) > -1 ? req.query.process : 'certificates',
      version: version
    })
  })

  // ------------------------------------------
  // GET|POST /main/export-report — Report tables as CSV
  // ------------------------------------------
  //
  // Both verbs, as the list export does: the plain link is the no-JS path, and
  // app-table-download POSTs the same URL to carry the table's current sort.
  // The section is validated in the lib rather than trusted from the query —
  // the last defect here was a tab downloading the wrong list.
  function buildReportExport (req, res) {
    var report = buildReport(req)
    // One file of the whole report by default. The download sits above the tabs
    // now, so it is not asking about the list you happen to be looking at — a
    // per-tab section is still honoured for anything linking straight to one.
    // Submission history is not one of the tabs — it is the section under the
    // charts — so it is allowed here alongside them rather than in REPORT_TABS.
    var EXPORT_SECTIONS = REPORT_TABS.concat(['submission-history', 'cancellations'])
    var section = EXPORT_SECTIONS.indexOf(req.query.section) > -1 ? req.query.section : 'all'
    var rowsBySection = {
      all: cocReport.buildCombinedReportRows(report),
      'obligations-met': report.obligationsMetRows,
      'obligations-not-met': report.obligationsNotMetRows,
      cancelled: report.cancelledRows,
      'not-submitted': report.notSubmittedRows,
      'submission-history': report.submissionHistoryRows,
      // One row per cancellation rather than per producer — the list behind
      // the reasons ring, and the only place a reason sits on its own row.
      cancellations: report.cancellationEvents
    }

    var file = cocReport.buildReportCsv(rowsBySection[section], section, { complianceYear: COMPLIANCE_YEAR })
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="' + file.filename + '"')
    res.send(file.body)
  }

  router.get('/certificates-of-compliance/main/export-report', buildReportExport)
  router.post('/certificates-of-compliance/main/export-report', buildReportExport)

  // ------------------------------------------
  // GET|POST /main/export-report-workbook — the report as a spreadsheet
  // GET|POST /main/export-scheme-report-workbook — the schemes, as their own
  // ------------------------------------------
  //
  // One sheet per tab, which is the shape the page has and the shape a CSV
  // cannot hold. Both verbs, as the CSV does, so the no-JS link and the
  // sort-carrying POST both work.
  //
  // A file per population rather than one file with both in it. Producers and
  // schemes are separate counts on separate tests, so the plain-table report
  // gives each its own tab and its own download; there is nothing a reader
  // would do with the two stacked in one workbook.
  function sendWorkbook (res, building) {
    building
      .then(function (file) {
        res.setHeader('Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        res.setHeader('Content-Disposition', 'attachment; filename="' + file.filename + '"')
        res.send(file.body)
      })
      .catch(function (err) {
        console.error('Report workbook failed:', err.message)
        res.status(500).send('The report spreadsheet could not be built.')
      })
  }

  function buildReportWorkbookExport (req, res) {
    sendWorkbook(res, reportWorkbook.buildReportWorkbook(
      buildReport(req), { complianceYear: COMPLIANCE_YEAR }))
  }

  function buildSchemeReportWorkbookExport (req, res) {
    sendWorkbook(res, reportWorkbook.buildSchemeReportWorkbook(
      buildSchemeReport(req), { complianceYear: COMPLIANCE_YEAR }))
  }

  router.get('/certificates-of-compliance/main/export-report-workbook', buildReportWorkbookExport)
  router.post('/certificates-of-compliance/main/export-report-workbook', buildReportWorkbookExport)
  router.get('/certificates-of-compliance/main/export-scheme-report-workbook', buildSchemeReportWorkbookExport)
  router.post('/certificates-of-compliance/main/export-scheme-report-workbook', buildSchemeReportWorkbookExport)

  // ------------------------------------------
  // GET|POST /main/export-report-flat — the period as ONE sheet
  // GET|POST /main/export-scheme-report-flat — the schemes, the same way
  // ------------------------------------------
  //
  // The other half of the same report. The workbook is a sheet per list, which
  // is the shape the page has and the shape to read; this is one row per
  // organisation, which is the shape to filter. See "THE PERIOD AS ONE SHEET"
  // in app/lib/coc-report.js for what each column is for.
  //
  // CSVs, not workbooks. Each is a single sheet — a header and a row per
  // organisation — so the workbook format bought nothing and cost the reader a
  // conversion: a spreadsheet asked to open an .xlsx takes every cell as the
  // file gives it, where a CSV lets the numbers arrive as numbers.

  function sendCsv (res, file) {
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="' + file.filename + '"')
    res.send(file.body)
  }

  function buildFlatReportExport (req, res) {
    var report = buildReport(req)
    sendCsv(res, cocReport.buildFlatReportCsv(
      report,
      cocReport.buildCombinedReportRows(report),
      {
        complianceYear: COMPLIANCE_YEAR,
        population: 'Direct producers',
        filePrefix: 'direct-producers'
      }))
  }

  function buildFlatSchemeReportExport (req, res) {
    var report = buildSchemeReport(req)
    sendCsv(res, cocReport.buildFlatReportCsv(
      report,
      cocReport.buildCombinedSchemeRows(report),
      {
        complianceYear: COMPLIANCE_YEAR,
        population: 'Compliance schemes',
        filePrefix: 'compliance-schemes'
      }))
  }

  router.get('/certificates-of-compliance/main/export-report-flat', buildFlatReportExport)
  router.post('/certificates-of-compliance/main/export-report-flat', buildFlatReportExport)
  router.get('/certificates-of-compliance/main/export-scheme-report-flat', buildFlatSchemeReportExport)
  router.post('/certificates-of-compliance/main/export-scheme-report-flat', buildFlatSchemeReportExport)
}

// enrichCertificates and closeV2Period are exported for scripts/data-states,
// which checks the data the pages show rather than the raw JSON.
module.exports = { registerMainCocRoutes, helpers, enrichCertificates, closeV2Period, buildPreviousCertificates, getHistoricalDate, getHistoricalRef }
