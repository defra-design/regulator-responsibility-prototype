// ============================================
// CERTIFICATES — one source for every v3 journey
// ============================================
//
// Builds the certificate rows every v3 CSoC page shows, from
// app/data/certificates.json plus the session's decisions, and the
// Previous years history. Moved here unchanged from routes/v3/main-coc.js
// so main, allocation, notifications, auto-accept and CDP migration can
// all read the same rows instead of keeping their own copies.
// ============================================

var certificatesData = require('../../data/certificates.json')
var cocUtils = require('../coc-utils')
var dateUtils = require('../../utils/date-utils')
var getObligationStatus = cocUtils.getObligationStatus
var getMaterialBreakdown = cocUtils.getMaterialBreakdown
var getObligationPercent = cocUtils.getObligationPercent
var formatDisplayDate = dateUtils.formatDisplayDate
var version = 'v3'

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
//
// urls (optional): { snapshotUrl } for the cancelled submission links. v4
// passes its own so they stay in v4 (CSOC-02); main's are the default.
function buildCurrentYearHistory (cert, viewing, urls) {
  urls = urls || submissionUrlsFor(cert)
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
          statusClass: 'govuk-tag--green',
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
        statusClass: 'govuk-tag--green',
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
// HELPER: Enrich certificates with obligation data
// ============================================

// opts (for journeys that ask for a variant):
//   cancelReasonTemplates  the journey's own cancel reason wording
//   autoAcceptPending      treat every submitted, still-pending certificate
//                          as Accepted (the auto-accept exploration)
function enrichCertificates (sessionOverrides, opts) {
  opts = opts || {}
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
      // A cert accepted in the data has no Accepted event of its own, so add it
      // before the session's decisions, or cancelling it loses the acceptance.
      if (override.historyEntries && override.historyEntries.length > 0) {
        merged.submissionHistory = cocUtils.withAcceptanceHistory([c])[0].submissionHistory || []
        merged.submissionHistory = merged.submissionHistory.concat(override.historyEntries)
      }
      // A producer contacted from the notifications journey
      if (override.contacted) {
        merged.contacted = override.contacted
        merged.contactedDate = override.contactedDate
        merged.contactedScenario = override.contactedScenario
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
  certs = cocUtils.withCancellationHistory(certs, opts.cancelReasonTemplates || CANCEL_REASON_TEMPLATES)

  // The same guarantee for acceptances. The static JSON marks certs Accepted
  // without a history array, so without this the period report — which counts
  // review events rather than terminal statuses — finds one Accepted event
  // across the whole cohort.
  certs = cocUtils.withAcceptanceHistory(certs)

  // Auto-accept has no review event, so it is applied after the acceptance
  // history: an auto-accepted certificate carries no Accepted entry.
  if (opts.autoAcceptPending) {
    certs = certs.map(function (cert) {
      if (cert.submissionStatus === 'Submitted' && cert.reviewStatus === 'Pending') {
        return Object.assign({}, cert, { reviewStatus: 'Accepted' })
      }
      return cert
    })
  }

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

    // Day and time as one sortable value (YYYY-MM-DDTHH:MM), standing in for
    // the live service's created timestamp. Pages still show submissionDate.
    var day = cert.submissionDate ? new Date(cert.submissionDate) : null
    var submittedAt = day && !isNaN(day.getTime())
      ? day.getFullYear() + '-' + ('0' + (day.getMonth() + 1)).slice(-2) + '-' + ('0' + day.getDate()).slice(-2) +
        'T' + (submissionTime || '00:00')
      : null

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
      submittedAt: submittedAt,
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

// One previous year's outcome for a producer, from the Previous years
// builder, in the { text, classes } shape the older history pages use.
// Every page that shows a previous year now agrees with Previous years.
function previousYearOutcome (cert, year) {
  var row = buildPreviousCertificates(cert).find(function (r) { return Number(r.year) === Number(year) })
  if (!row || row.submissionStatus === 'Not submitted') {
    return { text: 'Not submitted', classes: 'govuk-tag--grey', submitted: false, submissionDate: null, reference: '–' }
  }
  return { text: row.obligationStatus, classes: row.obligationStatusClass, submitted: true, submissionDate: row.submissionDate, reference: row.reference }
}

module.exports = {
  DEMO_CONFIG: DEMO_CONFIG,
  fillReasonTokens: fillReasonTokens,
  CANCEL_REASON_TEMPLATES: CANCEL_REASON_TEMPLATES,
  synthesizeCancellationDetails: synthesizeCancellationDetails,
  synthesizeResubmissionStatus: synthesizeResubmissionStatus,
  submissionUrlsFor: submissionUrlsFor,
  buildCurrentYearSubmissions: buildCurrentYearSubmissions,
  buildCurrentYearHistory: buildCurrentYearHistory,
  buildEventLog: buildEventLog,
  enrichCertificates: enrichCertificates,
  stableHash: stableHash,
  closeReviewPeriod: closeReviewPeriod,
  spinAcceptedObligations: spinAcceptedObligations,
  closeV2Period: closeV2Period,
  previousYearsHash: previousYearsHash,
  MONTH_NAMES: MONTH_NAMES,
  getHistoricalDate: getHistoricalDate,
  getHistoricalRef: getHistoricalRef,
  PREVIOUS_YEAR_PATTERNS: PREVIOUS_YEAR_PATTERNS,
  buildPreviousCertificates: buildPreviousCertificates,
  previousYearOutcome: previousYearOutcome
}
