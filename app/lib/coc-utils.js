// ============================================
// COC OBLIGATION STATUS UTILITIES
// ============================================
//
// Derives obligation status and auto-accept candidacy from
// per-material certificate data. All functions are pure — they
// take data as parameters and return computed results without
// requiring internal data file imports.
//
// Consumed by: CoC portfolio dashboard, review page, action routes
// Data source: app/data/certificates.json (materials object shape)
//
// Exports: getObligationStatus, isAutoAcceptCandidate,
//          getMaterialBreakdown, getObligationPercent, needsAttention,
//          filterBySearch, synthesizeCancellationDetails,
//          withCancellationHistory, withAcceptanceHistory,
//          applyOwedSubmissionView, buildCurrentYearSubmissions,
//          buildHistoryWithLinks, buildEventLog
//
// ============================================

const formatDisplayDate = require('../utils/date-utils').formatDisplayDate

// Standard pEPR material list (alphabetical). Every cert is rendered
// against this canonical list — materials missing from the cert's data
// surface as zero rows so the table always shows the same six rows.
const STANDARD_MATERIALS = [
  { key: 'aluminium', label: 'Aluminium' },
  { key: 'glass', label: 'Glass' },
  { key: 'paper', label: 'Paper, board or fibre-based composite material' },
  { key: 'plastic', label: 'Plastic' },
  { key: 'steel', label: 'Steel' },
  { key: 'wood', label: 'Wood' }
]

// ============================================
// OBLIGATION STATUS
// ============================================

/**
 * Derive overall obligation status from a certificate's materials object.
 *
 * Iterates all material keys and checks whether acquiredTonnes >= obligationTonnes
 * for each. Returns 'met' only if ALL materials are met, otherwise 'not-met'.
 * Empty or undefined materials returns 'not-met'.
 *
 * @param {object} materials - Certificate materials object keyed by material type
 * @returns {string} 'met' | 'not-met'
 */
function getObligationStatus (materials) {
  if (!materials) return 'not-met'

  const keys = Object.keys(materials)
  if (keys.length === 0) return 'not-met'

  for (const key of keys) {
    const m = materials[key]
    if (m.acquiredTonnes < m.obligationTonnes) {
      return 'not-met'
    }
  }

  return 'met'
}

// ============================================
// AUTO-ACCEPT CANDIDACY
// ============================================

/**
 * Determine whether a certificate record is an auto-accept candidate.
 *
 * Returns true only when ALL three conditions are met:
 * 1. All material obligations are met (getObligationStatus === 'met')
 * 2. Review status is 'Pending' (not already reviewed)
 * 3. Submission status is 'Submitted' (late submissions require manual review)
 *
 * @param {object} cert - Full certificate record from certificates.json
 * @returns {boolean} True if certificate qualifies for auto-acceptance
 */
function isAutoAcceptCandidate (cert) {
  if (!cert) return false

  return (
    getObligationStatus(cert.materials) === 'met' &&
    cert.reviewStatus === 'Pending' &&
    cert.submissionStatus === 'Submitted'
  )
}

// ============================================
// MATERIAL BREAKDOWN
// ============================================

/**
 * Generate per-material breakdown with status, shortfall, and surplus.
 *
 * Returns an array sorted alphabetically by materialLabel. Each entry
 * includes the material key, label, obligation/acquired tonnes, met/not-met
 * status, and calculated shortfall (if not met) or surplus (if met).
 *
 * @param {object} materials - Certificate materials object keyed by material type
 * @returns {Array<object>} Sorted array of material breakdown objects
 */
function getMaterialBreakdown (materials) {
  const data = materials || {}

  return STANDARD_MATERIALS.map(({ key, label }) => {
    const m = data[key] || {}
    const obligationTonnes = m.obligationTonnes || 0
    const acquiredTonnes = m.acquiredTonnes || 0
    const isMet = acquiredTonnes >= obligationTonnes
    const shortfall = isMet ? 0 : obligationTonnes - acquiredTonnes
    // awaitingTonnes: PRNs purchased but not yet accepted by the regulator.
    // Use explicit value from data if present, otherwise derive from shortfall.
    const awaitingTonnes = isMet ? 0 : (m.awaitingTonnes !== undefined ? m.awaitingTonnes : Math.round(shortfall * 0.4))

    return {
      materialKey: key,
      materialLabel: label,
      obligationTonnes: obligationTonnes,
      acquiredTonnes: acquiredTonnes,
      awaitingTonnes: awaitingTonnes,
      status: isMet ? 'met' : 'not-met',
      shortfall: shortfall,
      surplus: isMet ? acquiredTonnes - obligationTonnes : 0
    }
  })
}

// ============================================
// OBLIGATION PERCENTAGE
// ============================================

/**
 * Calculate total obligation percentage across all materials.
 *
 * Caps each material's acquired tonnes at its obligation tonnes before
 * summing (surplus in one material cannot offset shortfall in another).
 * Returns 0-100 integer. If status is 'not-met' but calculated % >= 100,
 * caps at 99 (edge case: individual materials not met but aggregate appears met).
 *
 * @param {Array<object>} breakdown - From getMaterialBreakdown()
 * @param {string} [obligationStatus] - Overall status for the 99% cap rule
 * @returns {number} Integer percentage 0-100
 */
function getObligationPercent (breakdown, obligationStatus) {
  if (!breakdown || breakdown.length === 0) return 0

  var totalObligation = 0
  var totalAcquired = 0
  breakdown.forEach(function (m) {
    totalObligation += m.obligationTonnes || 0
    totalAcquired += Math.min(m.acquiredTonnes || 0, m.obligationTonnes || 0)
  })
  var percent = totalObligation > 0 ? Math.round((totalAcquired / totalObligation) * 100) : 0

  // Cap at 99 when individual materials not met but aggregate looks met
  if (obligationStatus === 'not-met' && percent >= 100) {
    percent = 99
  }

  return percent
}

// ============================================
// NEEDS ATTENTION FLAG
// ============================================

/**
 * Determine whether an organisation needs attention for outreach.
 *
 * Returns true when BOTH conditions are met:
 * 1. Aggregated PRN acquisition is below 50%
 * 2. Less than 3 months remain until the CoC deadline (31 January of the year
 *    following the obligation year, per Reg 41(2))
 *
 * @param {number} aggregatedPercent - Overall PRN acquisition percentage (0-100)
 * @param {Date} referenceDate - Current/reference date
 * @param {string} [obligationYear] - Obligation year (e.g., "2025"). Defaults to sla-config value.
 * @returns {boolean} True if organisation needs attention
 */
function needsAttention (aggregatedPercent, referenceDate, obligationYear) {
  var slaConfig = require('../data/sla-config.json')
  var year = parseInt(obligationYear || slaConfig.prnBased.obligationYear)
  // CoC deadline is 31 January of the year AFTER the obligation year
  var deadline = new Date(year + 1, 0, 31)
  var diffMs = deadline - referenceDate
  var monthsToDeadline = diffMs / (1000 * 60 * 60 * 24 * 30)
  return aggregatedPercent < 50 && monthsToDeadline < 3
}

// ============================================
// SEARCH FILTER
// ============================================

/**
 * Filter certificates by search term (matches orgName or orgId).
 *
 * @param {Array} certs - Array of certificate objects
 * @param {string} searchTerm - Search string (case-insensitive)
 * @returns {Array} Filtered certificates
 */
function filterBySearch (certs, searchTerm) {
  if (!searchTerm) return certs
  var term = searchTerm.toLowerCase()
  return certs.filter(function (cert) {
    return cert.orgName.toLowerCase().indexOf(term) !== -1 ||
           cert.orgId.toLowerCase().indexOf(term) !== -1
  })
}

// ============================================
// CANCELLATION HISTORY
// ============================================

/**
 * Deterministically pick cancellation details for a cert whose data doesn't
 * carry any. Prototype-only: the static JSON marks certs Cancelled without
 * saying why, and every view needs a reason to show.
 *
 * @param {string} orgId - Organisation ID (the seed, so a cert always gets the
 *                         same reason)
 * @param {Object} templates - CANCEL_REASON_TEMPLATES { key: { label, note } }
 * @returns {Object} One template
 */
function synthesizeCancellationDetails (orgId, templates) {
  var keys = Object.keys(templates)
  var hash = 0
  var seed = (orgId || '') + '-cancel-reason'
  for (var i = 0; i < seed.length; i++) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(i)
    hash = hash & hash
  }
  return templates[keys[Math.abs(hash) % keys.length]]
}

/**
 * Make sure every cancelled cert carries a Cancelled entry in its
 * submissionHistory, and a reason and note to go with it.
 *
 * Without this a cancellation is invisible to buildCurrentYearSubmissions,
 * which reads submissionHistory to find where one submission ends and the next
 * begins — so the cancelled submission vanishes from search and from the
 * history table, and only the submission it left owing shows.
 *
 * Two sources need it: the static JSON marks certs Cancelled without shipping a
 * history array, and a cert cancelled in-session gets its entry from the
 * override's historyEntries — which the caller must merge in BEFORE calling
 * this, or a second entry is synthesised on top of the real one.
 *
 * @param {Array} certs - Certificates, session overrides already applied
 * @param {Object} templates - CANCEL_REASON_TEMPLATES
 * @returns {Array} Certs, cancelled ones carrying history/reason/note
 */
function withCancellationHistory (certs, templates) {
  return certs.map(function (cert) {
    if (cert.reviewStatus !== 'Cancelled') return cert
    var synth = synthesizeCancellationDetails(cert.orgId, templates)
    var cancelReason = cert.cancelReason || synth.label
    var cancelNote = cert.cancelNote || synth.note
    var hasCancel = (cert.submissionHistory || []).some(function (h) {
      return h.action === 'Cancelled'
    })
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
}

/**
 * Make sure every accepted cert carries an Accepted entry in its
 * submissionHistory — the acceptance twin of withCancellationHistory.
 *
 * The static JSON marks 39 certs Accepted without shipping a history array, so
 * before this ran the cohort held exactly one Accepted event against those 39.
 * That is invisible on a detail page, which reads the cert's own status, but a
 * report counting review events sees an Accepted table of one row under a
 * headline figure of 39.
 *
 * As with the cancellation twin, a cert accepted in-session already gets its
 * entry from the override's historyEntries, so the caller must merge those in
 * BEFORE calling this or a second entry is synthesised on top of the real one.
 *
 * An Accepted entry does not close a submission (see buildCurrentYearSubmissions),
 * so appending one cannot change how a cert's submissions are segmented.
 *
 * @param {Array} certs - Certificates, session overrides already applied
 * @returns {Array} Certs, accepted ones carrying an Accepted history entry
 */
function withAcceptanceHistory (certs) {
  return certs.map(function (cert) {
    if (cert.reviewStatus !== 'Accepted') return cert
    var hasAccept = (cert.submissionHistory || []).some(function (h) {
      return h.action === 'Accepted'
    })
    if (hasAccept) return cert
    return Object.assign({}, cert, {
      submissionHistory: (cert.submissionHistory || []).concat([{
        action: 'Accepted',
        date: cert.reviewDate || null,
        time: cert.actionTime || null,
        by: cert.reviewedBy || ''
      }])
    })
  })
}

/**
 * Overlay the submission a cancellation leaves the producer owing.
 *
 * The data model stores one cert per producer, so the owed submission has no
 * record of its own — it is the cancelled one with everything the producer has
 * not done yet stripped off. It has no submission date, signer or review, so it
 * mirrors a genuine not-submitted cert and the detail page falls into its
 * monitoring state: live figures, no declaration, no review actions.
 *
 * submissionHistory is left alone, so the cancelled record it replaces stays
 * reachable from the history.
 *
 * Callers reach this via `?resubmissionView=not-submitted` — the URL
 * buildCurrentYearSubmissions hands out for an owed submission. Without it the
 * page shows the cancelled certificate, contradicting the row that linked here.
 *
 * @param {Object} cert - The cancelled certificate
 * @returns {Object} A copy representing the owed submission
 */
function applyOwedSubmissionView (cert) {
  return Object.assign({}, cert, {
    submissionStatus: 'Not submitted',
    reviewStatus: 'Not submitted',
    submissionDate: null,
    submissionTime: null,
    reviewDate: null,
    reviewedBy: null,
    actionTime: null,
    cancelReason: null,
    cancelNote: null
  })
}

// ============================================
// SUBMISSIONS WITHIN A COMPLIANCE YEAR
// ============================================

/**
 * Split a certificate into the separate submissions it represents.
 *
 * A producer can submit more than once in a compliance year: a cancellation
 * ends a submission and the producer resubmits. The data model stores one cert
 * per producer, so the sequence lives in submissionHistory — each 'Cancelled'
 * entry closes a submission, and any entries after it belong to the next one.
 * An 'Accepted' entry does NOT close a submission: the regulator can accept and
 * later cancel the same one (see orgId 100167).
 *
 * Returns the submissions in the order they happened, each with the status it
 * ended in and a link to the view that shows it. Closed submissions point at
 * the frozen cancelled-submission snapshot; the last, still-open submission
 * points at the live certificate-details page.
 *
 * The last submission is always the one the cert's own status describes, except
 * where that status is Cancelled — a cancellation leaves the producer owing a
 * new, Not submitted one, so that is appended instead.
 *
 * URLs are passed in rather than built here: main/ and allocation/ render the
 * same submissions under different journeys, and only the caller knows its own
 * base path.
 *
 * @param {Object} cert - Certificate (needs submissionHistory, reviewStatus,
 *                        submissionStatus, submissionDate)
 * @param {Object} urls - { detailsUrl, snapshotUrl } for this cert. detailsUrl
 *                        must already carry its query string — the owed-
 *                        submission link appends `&resubmissionView=...`.
 * @returns {Array} [{ status, statusClass, date, viewUrl, events }] oldest first
 */
function buildCurrentYearSubmissions (cert, urls) {
  var detailsUrl = urls.detailsUrl
  var snapshotUrl = urls.snapshotUrl

  var submissions = []
  var events = []

  ;(cert.submissionHistory || []).forEach(function (entry) {
    events.push(entry)
    if (entry.action === 'Cancelled') {
      submissions.push({
        status: 'Cancelled',
        statusClass: 'govuk-tag--yellow',
        // Only the cancellation date is recorded — a closed submission's own
        // submission date isn't in the data model.
        date: entry.date || null,
        // Where the submission stood when it was cancelled. It was accepted
        // first if an acceptance sits before the cancellation in its own
        // events (see orgId 100167); otherwise it was still waiting on one.
        statusWhenCancelled: events.some(function (e) { return e.action === 'Accepted' }) ? 'Accepted' : 'Pending',
        viewUrl: snapshotUrl,
        events: events
      })
      events = []
    }
  })

  // Cancelling ends a submission, so the producer immediately owes a new one.
  // That new submission exists and is Not submitted until they resubmit — it's
  // what the regulator is waiting on, and what the Not submitted tab lists.
  // It carries no submission date, signer or declaration yet, so it points at
  // the certificate-details monitoring view rather than the cancelled record.
  if (cert.reviewStatus === 'Cancelled') {
    submissions.push({
      status: 'Not submitted',
      statusClass: 'govuk-tag--grey',
      date: null,
      viewUrl: detailsUrl + '&resubmissionView=not-submitted',
      events: []
    })
    return submissions
  }

  // Whatever is left is the live submission — the one the cert's own status
  // describes.
  var status, statusClass
  if (cert.reviewStatus === 'Accepted') {
    status = 'Accepted'
    statusClass = 'govuk-tag--teal'
  } else if (cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late') {
    status = 'Not submitted'
    statusClass = 'govuk-tag--grey'
  } else {
    status = 'Pending'
    statusClass = ''
  }
  submissions.push({
    status: status,
    statusClass: statusClass,
    date: cert.submissionDate || null,
    viewUrl: detailsUrl,
    events: events
  })

  return submissions
}

/**
 * Decorate each current-year history entry with a link to the submission it
 * belongs to, so the regulator can open the submission an action was taken on
 * rather than only the latest one. Entries keep their original order.
 *
 * @param {Object} cert - Certificate
 * @param {Object} urls - { detailsUrl, snapshotUrl }, as buildCurrentYearSubmissions
 * @returns {Array} History entries, each with a viewUrl
 */
function buildHistoryWithLinks (cert, urls) {
  var entries = []
  buildCurrentYearSubmissions(cert, urls).forEach(function (submission) {
    submission.events.forEach(function (entry) {
      entries.push(Object.assign({}, entry, { viewUrl: submission.viewUrl }))
    })
  })
  return entries
}

/**
 * Flatten a certificate's current year into one row per review event.
 *
 * buildHistoryWithLinks answers "what happened to this certificate" for one
 * detail page. This answers "what did the regulator do in this period" for a
 * whole cohort, so it adds the two things a report row needs and a detail page
 * does not: a sortable date, because history dates are display strings that
 * sort alphabetically, and the event's position in that organisation's
 * sequence.
 *
 * That position is what makes a cancel-then-resubmit-then-accept producer read
 * correctly across two separate tables — the cancellation says 1 of 2 and the
 * acceptance says 2 of 2, so neither row looks like the whole story.
 *
 * @param {Object} cert - Certificate (needs submissionHistory, reviewStatus)
 * @param {Object} urls - { detailsUrl, snapshotUrl }, as buildCurrentYearSubmissions
 * @returns {Array} [{ orgId, orgName, typeLabel, action, date, dateIso, time,
 *                     by, reason, contact, viewUrl, occurrence, occurrenceTotal }]
 *                  oldest first
 */
var ONE_DAY = 86400000

function toDate (value) {
  if (!value) return null
  var parsed = new Date(value)
  return isNaN(parsed.getTime()) ? null : parsed
}

// Stable between requests: the same organisation and the same position in its
// sequence always produce the same number of days.
function sentHash (seed) {
  var str = String(seed)
  var h = 0
  for (var i = 0; i < str.length; i++) { h = ((h << 5) - h) + str.charCodeAt(i); h = h & h }
  return Math.abs(h)
}

function submittedDateFor (cert, index, total, decidedOn, currentSubmission) {
  var decided = decidedOn[index]
  if (!decided) return null
  var previous = index > 0 ? decidedOn[index - 1] : null

  // The certificate's own submission date belongs to the submission the LAST
  // decision was taken on. Used only where it sits between the decision before
  // it and the decision it led to — otherwise the sequence would read backwards.
  var isLast = index === total - 1
  if (isLast && currentSubmission && currentSubmission <= decided &&
      (!previous || currentSubmission > previous)) {
    return currentSubmission
  }

  var candidate = new Date(decided.getTime() - (3 + sentHash(cert.orgId + '-sent-' + index) % 8) * ONE_DAY)
  // Never on or before the decision that closed the submission before this one.
  if (previous && candidate <= previous) candidate = new Date(previous.getTime() + ONE_DAY)
  return candidate
}

function buildEventLog (cert, urls) {
  var entries = buildHistoryWithLinks(cert, urls).filter(function (entry) {
    return entry.action === 'Accepted' || entry.action === 'Cancelled'
  })

  // WHEN EACH SUBMISSION ARRIVED.
  //
  // A decision is taken on a submission, and a producer cancelled twice sent
  // three of them. The data model records the decision dates and the date of
  // the submission the producer is on NOW — a closed submission's own date was
  // never held — so the earlier ones are worked out here.
  //
  // The last decision belongs to the submission the certificate itself dates,
  // so that one is the real date wherever it fits the sequence. The rest are
  // INVENTED: a few days before the decision they led to, never on or before
  // the decision that closed the submission before them, and seeded on the
  // organisation so the same date comes back on every request.
  var decidedOn = entries.map(function (entry) { return toDate(entry.date) })
  var currentSubmission = toDate(cert.submissionDate)

  return entries.map(function (entry, index) {
    var parsed = entry.date ? new Date(entry.date) : null
    var valid = parsed && !isNaN(parsed.getTime())
    var submitted = submittedDateFor(cert, index, entries.length, decidedOn, currentSubmission)
    return {
      orgId: cert.orgId,
      orgName: cert.orgName,
      type: cert.type,
      typeLabel: cert.typeLabel,
      // The entry's OWN outcome where it has one — a producer accepted,
      // cancelled and accepted again has an outcome per acceptance, and the
      // certificate-level value is only the last of them. Falls back to the
      // certificate so a history with no per-entry outcome behaves as before.
      obligationStatus: entry.obligationStatus || cert.obligationStatus || null,
      action: entry.action,
      // Display form stays whatever the source held — the static JSON already
      // carries '2 November 2026' and reformatting it would be a no-op.
      date: valid ? formatDisplayDate(parsed.toISOString()) : (entry.date || null),
      // Sortable form. Without it a date column sorts '2 November' above
      // '20 December' because it is comparing strings.
      dateIso: valid ? parsed.toISOString().split('T')[0] : null,
      time: entry.time || null,
      // When the submission this decision was taken on arrived. See the block
      // above: real for the last one, worked out for the rest.
      submittedDate: submitted ? formatDisplayDate(submitted.toISOString()) : null,
      submittedDateIso: submitted ? submitted.toISOString().split('T')[0] : null,
      by: entry.by || null,
      reason: entry.reason || null,
      // The producer's contact, carried through so a report row can say who to
      // chase. `by` is the regulator caseworker who took the action — the two
      // are never the same person.
      contact: cert.contact || null,
      viewUrl: entry.viewUrl,
      occurrence: index + 1,
      occurrenceTotal: entries.length
    }
  })
}

// ============================================
// CANCELLATIONS — ONE ROW PER CANCELLATION
// ============================================
//
// The Cancelled tab every certificates list renders. It lives here rather than
// in a route because four journeys show it — main, the allocation admin user,
// and CDP migration options 2 and 3 — and a tab built separately in each is a
// tab that drifts. Each journey passes its own URL builder; nothing else about
// the rows differs between them.
//
/**
 * When each of a certificate's submissions arrived, in the same order as
 * buildCurrentYearSubmissions. A cancelled submission's date is worked out by
 * buildEventLog; the live one carries the certificate's own date; one that is
 * Not submitted never arrived, so it has none.
 *
 * @param {Object} cert - Certificate
 * @param {Object} urls - { detailsUrl, snapshotUrl }, as buildCurrentYearSubmissions
 * @returns {Array} display dates or null, one per submission
 */
function submittedDatesFor (cert, urls) {
  var cancellations = buildEventLog(cert, urls).filter(function (entry) {
    return entry.action === 'Cancelled'
  })
  return buildCurrentYearSubmissions(cert, urls).map(function (submission, index) {
    if (submission.status === 'Cancelled') return (cancellations[index] || {}).submittedDate || null
    if (submission.status === 'Not submitted' || !cert.submissionDate) return null
    return formatDisplayDate(cert.submissionDate)
  })
}

// ONE ROW PER CANCELLATION, not per producer. The two are not the same list:
// several producers have been cancelled more than once, and a row each could
// name only the most recent reason and the most recent caseworker — which is
// the one thing this list exists to show.
//
// THE RE-SUBMISSION'S STATUS, not the producer's. The other tabs are lists of
// PRODUCERS, one row each, so a bare status column here got read as the
// producer's status — and that is the one thing a row here cannot tell you,
// because the producer's live submission is a different row in a different
// tab. What each row carries instead is the submission that REPLACED this one.
//
// ONLY THE MOST RECENT CANCELLATION CARRIES IT. That is the only row whose
// replacement is the submission the producer is actually on; an earlier one was
// replaced by a submission that was itself cancelled. Those rows read
// Cancelled, so a producer's live re-submission status appears once however
// many times they were cancelled.
//
// Both halves come off buildCurrentYearSubmissions, which is what the tabs
// themselves are built from, so a row here and the tab a producer appears in
// cannot disagree. It splits the year at each cancellation: submissions 0..n-1
// are the cancelled ones in order, and submission n is the live one. So the
// cancelled submission at index i is replaced by the submission at i + 1.
//
// @param {Array} certs - enriched certificates, already scoped to one population
// @param {Function} urlsFor - (cert) => { detailsUrl, snapshotUrl }
// @param {Number} [limit] - display cap, applied without splitting a producer
// @returns {Object} { data, count }
function buildCancellationRows (certs, urlsFor, limit, alwaysShowOrgIds) {
  var rows = []

  ;(certs || []).forEach(function (cert) {
    var urls = urlsFor(cert)
    var submissions = buildCurrentYearSubmissions(cert, urls)
    // One per cancelled submission, in the same order, so an index into one
    // list is an index into the other.
    var cancellations = buildEventLog(cert, urls).filter(function (entry) {
      return entry.action === 'Cancelled'
    })

    submissions.forEach(function (submission, index) {
      if (submission.status !== 'Cancelled') return
      var event = cancellations[index]
      if (!event) return
      var replacedBy = submissions[index + 1]
      if (!replacedBy) return

      rows.push({
        orgName: event.orgName,
        orgId: event.orgId,
        // When this cancelled submission arrived.
        submittedDate: event.submittedDate,
        submittedDateIso: event.submittedDateIso,
        date: event.date,
        dateIso: event.dateIso,
        by: event.by,
        reason: event.reason,
        // Whether this is the producer's most recent cancellation, and so the
        // one row of theirs that has a re-submission status to state.
        isLatestCancellation: index === cancellations.length - 1,
        // Pending, Accepted or Not submitted. Not submitted means the
        // re-submission has not arrived — the producer never came back.
        replacedByStatus: replacedBy.status,
        replacedByClass: replacedBy.statusClass,
        // THIS cancelled submission, named by its position in the producer's
        // cancellations. Without the index a producer cancelled twice has one
        // link for both rows, and it can only ever open one of them.
        viewUrl: event.viewUrl + '&cancellation=' + index
      })
    })
  })

  // Organisation ascending, newest first within a producer, so the cap below
  // can keep each producer's rows together.
  rows.sort(function (a, b) {
    if (a.orgName !== b.orgName) return a.orgName.localeCompare(b.orgName)
    return String(b.dateIso || '').localeCompare(String(a.dateIso || ''))
  })

  // That is also the order the tab opens in — the header claims organisation
  // name ascending, so the rows have to arrive in it.
  var shown = limit ? capToWholeProducers(rows, limit, alwaysShowOrgIds) : rows

  return { data: shown, count: shown.length }
}

// How many cancelled submissions the tab shows, per population.
//
// A count rather than a share, because the two populations are different sizes
// and a proportion of each would read wrongly at both ends. The live data holds
// 45 cancellations across 336 direct producers and 5 across 14 compliance
// schemes — a third of each, neither of which reads as a year of casework. The
// period report closes its own window on the same judgement.
//
// A display cap and nothing else. The Not submitted tab and the downloads all
// still count every cancellation.
var CANCELLED_TAB_LIMIT = {
  'direct-producer': 8,
  'compliance-scheme': 1
}

// Cut the list to the limit WITHOUT splitting a producer.
//
// The rows arrive grouped by producer, so cutting at a row number would show
// one of a producer's two cancellations and hide the other — and the hidden one
// is where the re-submission status the reader is looking at came from.
// Producers are taken whole, in the order the table opens, until the next one
// would take the list past the limit.
//
// A producer the regulator has cancelled in this session is always kept, on
// top of the limit, wherever it falls in the order. Otherwise cancelling
// anyone past the first few names left the cancellation reachable by search
// but missing from the tab it had just moved into.
function capToWholeProducers (rows, limit, alwaysShowOrgIds) {
  var keep = (alwaysShowOrgIds || []).map(String)
  var out = []
  var full = false
  var at = 0
  while (at < rows.length) {
    var end = at
    while (end < rows.length && rows[end].orgId === rows[at].orgId) end++
    var group = rows.slice(at, end)
    if (keep.indexOf(String(rows[at].orgId)) > -1) {
      out = out.concat(group)
    } else if (!full) {
      if (out.length + group.length > limit) full = true
      else out = out.concat(group)
    }
    at = end
  }
  return out
}

// The producers the regulator has cancelled in this session, for the
// Cancelled tab to keep past its display cap. Read from the history each
// session action appends to, so accepting or allocating a producer does not
// pin it, and a producer cancelled then re-accepted is still kept.
function sessionCancelledOrgIds (overrides) {
  return Object.keys(overrides || {}).filter(function (orgId) {
    return (overrides[orgId].historyEntries || []).some(function (entry) {
      return entry.action === 'Cancelled'
    })
  })
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  buildCancellationRows,
  sessionCancelledOrgIds,
  CANCELLED_TAB_LIMIT,
  getObligationStatus,
  isAutoAcceptCandidate,
  getMaterialBreakdown,
  getObligationPercent,
  needsAttention,
  filterBySearch,
  synthesizeCancellationDetails,
  withCancellationHistory,
  withAcceptanceHistory,
  applyOwedSubmissionView,
  buildCurrentYearSubmissions,
  submittedDatesFor,
  buildHistoryWithLinks,
  buildEventLog
}
