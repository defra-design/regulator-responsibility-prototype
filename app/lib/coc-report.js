// ============================================
// COC PERIOD REPORT
// ============================================
//
// Builds the view model behind the certificates and statements of compliance
// period report, and the CSV of either of its tables.
//
// The report counts review EVENTS, not certificates. A producer cancelled in
// November and accepted in January is two decisions the regulator made, and the
// requirement asks for both — so the row grain is the event and a single
// organisation can appear in both tables. Everything here reads the event log
// (app/lib/coc-utils.js) and never a certificate's terminal status, because
// accepting a certificate overwrites the fields the earlier cancellation wrote.
//
// Takes an already-enriched certificate array and returns plain data — no req,
// no res, no HTML, and no knowledge of which folder called it. main/ passes
// enrichCertificates(...); allocation/ can pass its own decorated array.
//
// Exports: buildReportViewModel, buildReportCsv
//
// ============================================

const cocUtils = require('./coc-utils')

// Three vocabularies describe the same handful of cancellation reasons: the
// CANCEL_REASON_TEMPLATES labels used by the live cancel flow, and two older
// phrasings still sitting in the authored history. A Reason column showing four
// wordings of the same reason is a credibility problem, so they are mapped onto
// the template labels here. The templates themselves are live email copy and
// are never reworded to make this fit.
const REASON_ALIASES = {
  'Obligations have changed': 'Recycling obligations changed',
  "Person signing the declaration doesn't match approved or delegated person": 'Not signed by correct person',
  'Submitted early with time to purchase PRNs': 'Producer can meet recycling obligations',
  'Incorrect signer': 'Not signed by correct person',
  'Data issue': 'Recycling obligations changed'
}

function normaliseReason (reason) {
  if (!reason) return null
  return REASON_ALIASES[reason] || reason
}

// ============================================
// CLOSED SUBMISSION WINDOW
// ============================================

// The report is a year-end artefact: it shows what the period came to, not
// what is still in the tray. The working data is mid-year, with 271
// certificates still pending, so a report built straight off it is mostly a
// picture of unfinished work.
//
// This resolves the period into its final shape. It is applied by the report
// routes only — the certificate list pages keep their pending worklist, which
// is what the rest of the prototype is for.
const CLOSED_WINDOW = {
  neverSubmitted: 12,
  cancelledTerminal: 5,
  cancelledThenAccepted: 5,
  reviewers: ['Rachel Thompson', 'James Walker', 'Mark Anderson', 'Emily Chen', 'David Wilson', 'Ben Taylor'],
  reasons: [
    'Not signed by correct person',
    'Recycling obligations changed',
    'Producer can meet recycling obligations',
    'Producer requested to cancel'
  ]
}

function hashOf (seed) {
  let h = 0
  for (let i = 0; i < seed.length; i++) { h = ((h << 5) - h) + seed.charCodeAt(i); h = h & h }
  return Math.abs(h)
}

function displayDate (date) {
  return date.toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })
}

function clockTime (n) {
  return String(8 + (n % 9)).padStart(2, '0') + ':' + String((n * 7) % 60).padStart(2, '0')
}

// Submissions ran to the 31 January deadline; reviews followed through February.
const WINDOW_OPENS = new Date(2026, 11, 1)
const WINDOW_CLOSES = new Date(2027, 0, 31)

function submissionDateFor (orgId) {
  const span = WINDOW_CLOSES.getTime() - WINDOW_OPENS.getTime()
  return new Date(WINDOW_OPENS.getTime() + (hashOf(orgId + '-sent') % span))
}

/**
 * Resolve every certificate into a terminal state, as at the close of the
 * submission window. Nothing is left pending.
 *
 * Deterministic: the same organisation lands in the same bucket on every
 * request, so the figures on the page do not move between refreshes.
 *
 * @param {Array} certs - Enriched certificates
 * @param {Object} opts - optional overrides of the bucket sizes
 * @returns {Array} Certificates with terminal statuses and a full history
 */
function closeSubmissionWindow (certs, opts) {
  const config = Object.assign({}, CLOSED_WINDOW, opts || {})
  const ordered = certs.slice().sort(function (a, b) { return String(a.orgId).localeCompare(String(b.orgId)) })

  const neverEnd = config.neverSubmitted
  const terminalEnd = neverEnd + config.cancelledTerminal
  const resubmittedEnd = terminalEnd + config.cancelledThenAccepted

  return ordered.map(function (cert, index) {
    const h = hashOf(cert.orgId)
    const reviewer = config.reviewers[h % config.reviewers.length]
    const reason = config.reasons[hashOf(cert.orgId + '-why') % config.reasons.length]
    const sent = submissionDateFor(cert.orgId)
    const reviewed = new Date(sent.getTime() + (3 + h % 18) * 86400000)

    // Never submitted. No submission, so no decision to report — they appear
    // only in the outstanding list.
    if (index < neverEnd) {
      return Object.assign({}, cert, {
        submissionStatus: 'Not submitted',
        reviewStatus: 'Not submitted',
        submissionDate: null,
        reviewDate: null,
        reviewedBy: null,
        submissionHistory: []
      })
    }

    // Cancelled and never resubmitted. The cancellation closes the submission
    // and leaves the producer owing one, so these organisations show in both
    // the cancelled list and the outstanding list.
    if (index < terminalEnd) {
      return Object.assign({}, cert, {
        submissionStatus: 'Submitted',
        reviewStatus: 'Cancelled',
        submissionDate: displayDate(sent),
        reviewDate: displayDate(reviewed),
        reviewedBy: reviewer,
        cancelReason: reason,
        submissionHistory: [{
          action: 'Cancelled',
          date: displayDate(reviewed),
          time: clockTime(h),
          by: reviewer,
          reason: reason
        }]
      })
    }

    // Cancelled, resubmitted, then accepted — the case the requirement calls
    // out. These organisations appear in both the accepted and cancelled lists.
    if (index < resubmittedEnd) {
      const cancelled = new Date(sent.getTime() + (4 + h % 10) * 86400000)
      const resent = new Date(cancelled.getTime() + (6 + h % 12) * 86400000)
      const accepted = new Date(resent.getTime() + (3 + h % 9) * 86400000)
      const secondReviewer = config.reviewers[(h + 3) % config.reviewers.length]
      return Object.assign({}, cert, {
        submissionStatus: 'Submitted',
        reviewStatus: 'Accepted',
        submissionDate: displayDate(resent),
        reviewDate: displayDate(accepted),
        reviewedBy: secondReviewer,
        submissionHistory: [
          { action: 'Cancelled', date: displayDate(cancelled), time: clockTime(h), by: reviewer, reason: reason },
          { action: 'Accepted', date: displayDate(accepted), time: clockTime(h + 5), by: secondReviewer }
        ]
      })
    }

    // Everyone else submitted once and was accepted.
    return Object.assign({}, cert, {
      submissionStatus: 'Submitted',
      reviewStatus: 'Accepted',
      submissionDate: displayDate(sent),
      reviewDate: displayDate(reviewed),
      reviewedBy: reviewer,
      submissionHistory: [{
        action: 'Accepted',
        date: displayDate(reviewed),
        time: clockTime(h),
        by: reviewer
      }]
    })
  })
}

/**
 * Turn one event-log entry into a report row.
 *
 * `count` is the event's place in that organisation's sequence for the period.
 * A producer cancelled once and then accepted reads "1 of 2" on the cancelled
 * row and "2 of 2" on the accepted row, so neither row can be mistaken for the
 * whole story. Where an organisation has a single event it reads "1 of 1".
 */
function toRow (event) {
  return {
    orgName: event.orgName,
    orgId: event.orgId,
    by: event.by || null,
    date: event.date || null,
    dateIso: event.dateIso || null,
    reason: normaliseReason(event.reason),
    count: event.occurrence,
    countTotal: event.occurrenceTotal,
    countLabel: event.occurrence + ' of ' + event.occurrenceTotal,
    typeLabel: event.typeLabel,
    viewUrl: event.viewUrl
  }
}

// Newest decision first, and a stable tie-break so two events on the same day
// do not swap places between requests.
function byNewest (a, b) {
  if (a.dateIso && b.dateIso && a.dateIso !== b.dateIso) return a.dateIso < b.dateIso ? 1 : -1
  if (a.dateIso && !b.dateIso) return -1
  if (!a.dateIso && b.dateIso) return 1
  return a.orgId.localeCompare(b.orgId)
}

function percentOf (part, whole) {
  if (!whole) return 0
  return Math.round((part / whole) * 100)
}

/**
 * Build the period report.
 *
 * @param {Array} certs - Enriched certificates, session overrides applied
 * @param {Object} opts - { complianceYear, urlsFor(cert) }
 * @returns {Object} { periodLabel, totals, acceptedRows, cancelledRows,
 *                     acceptedTotal, cancelledTotal, breakdownRows }
 */
function buildReportViewModel (certs, opts) {
  const options = opts || {}
  const complianceYear = options.complianceYear
  const urlsFor = options.urlsFor || function () { return {} }

  const inPeriod = complianceYear
    // Scope on the compliance year, never on submissionDate — a certificate for
    // 2026 is legitimately submitted in December 2026 or January 2027 under
    // reg 41(2), so a date range would drop half the period.
    ? certs.filter(function (cert) { return String(cert.complianceYear) === String(complianceYear) })
    : certs

  const acceptedRows = []
  const cancelledRows = []
  const notSubmittedRows = []
  let received = 0
  let pending = 0

  inPeriod.forEach(function (cert) {
    const urls = urlsFor(cert)

    // A submission is "received" once the producer has actually sent it. The
    // submission a cancellation leaves owing has not been received, so it is
    // counted as outstanding instead. This is why received is not simply the
    // number of producers: a producer who was cancelled and resubmitted has
    // sent the regulator two.
    cocUtils.buildCurrentYearSubmissions(cert, urls).forEach(function (submission) {
      if (submission.status === 'Not submitted') {
        notSubmittedRows.push({
          orgName: cert.orgName,
          orgId: cert.orgId,
          typeLabel: cert.typeLabel,
          viewUrl: submission.viewUrl
        })
        return
      }
      received++
      if (submission.status === 'Pending') pending++
    })

    cocUtils.buildEventLog(cert, urls).forEach(function (event) {
      if (event.action === 'Accepted') acceptedRows.push(toRow(event))
      if (event.action === 'Cancelled') cancelledRows.push(toRow(event))
    })
  })

  acceptedRows.sort(byNewest)
  cancelledRows.sort(byNewest)
  notSubmittedRows.sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

  const notSubmitted = notSubmittedRows.length
  // Every submission the period expected: the ones sent, plus the ones still
  // owed. Each figure on the page is a share of this one number, so the
  // percentages can be read against each other.
  const totalSubmissions = received + notSubmitted

  return {
    periodLabel: complianceYear ? String(complianceYear) : null,
    totals: {
      received: received,
      accepted: acceptedRows.length,
      cancelled: cancelledRows.length,
      pending: pending,
      notSubmitted: notSubmitted,
      totalSubmissions: totalSubmissions,
      receivedPercent: percentOf(received, totalSubmissions),
      acceptedPercent: percentOf(acceptedRows.length, totalSubmissions),
      cancelledPercent: percentOf(cancelledRows.length, totalSubmissions),
      notSubmittedPercent: percentOf(notSubmitted, totalSubmissions)
    },
    acceptedRows: acceptedRows,
    cancelledRows: cancelledRows,
    notSubmittedRows: notSubmittedRows,
    acceptedTotal: acceptedRows.length,
    cancelledTotal: cancelledRows.length,
    notSubmittedTotal: notSubmitted
  }
}

// ============================================
// CSV EXPORT
// ============================================

// Carried from the list export in main-coc.js: always quote, escape internal
// quotes, and defuse a leading character a spreadsheet would read as a formula.
function csvEscape (val) {
  let str = (val === undefined || val === null) ? '' : String(val)
  if (/^[=+\-@\t\r]/.test(str)) str = "'" + str
  return '"' + str.replace(/"/g, '""') + '"'
}

// One set per tab, matching that tab's on-screen columns. Cancelled carries the
// reason; accepted has none to carry; an outstanding submission has no decision
// behind it at all, so it carries only the organisation.
const REPORT_COLUMNS = {
  accepted: [
    { label: 'Organisation name', value: function (r) { return r.orgName } },
    { label: 'Organisation ID', value: function (r) { return r.orgId } },
    { label: 'Accepted by', value: function (r) { return r.by || 'No data' } },
    { label: 'Accepted date', value: function (r) { return r.date || 'No data' } },
    { label: 'User type', value: function (r) { return r.typeLabel } }
  ],
  cancelled: [
    { label: 'Organisation name', value: function (r) { return r.orgName } },
    { label: 'Organisation ID', value: function (r) { return r.orgId } },
    { label: 'Cancelled by', value: function (r) { return r.by || 'No data' } },
    { label: 'Cancelled date', value: function (r) { return r.date || 'No data' } },
    { label: 'Cancelled reason', value: function (r) { return r.reason || 'No data' } },
    { label: 'User type', value: function (r) { return r.typeLabel } }
  ],
  'not-submitted': [
    { label: 'Organisation name', value: function (r) { return r.orgName } },
    { label: 'Organisation ID', value: function (r) { return r.orgId } },
    { label: 'User type', value: function (r) { return r.typeLabel } }
  ]
}

const SECTION_LABELS = {
  accepted: 'Accepted',
  cancelled: 'Cancelled',
  'not-submitted': 'Not submitted'
}

/**
 * Build one of the report's two tables as a CSV.
 *
 * @param {Array} rows - acceptedRows or cancelledRows from the view model
 * @param {string} section - 'accepted' or 'cancelled'
 * @param {Object} opts - { complianceYear, downloadedOn }
 * @returns {Object} { filename, body }
 */
function buildReportCsv (rows, section, opts) {
  const options = opts || {}
  const key = REPORT_COLUMNS[section] ? section : 'accepted'
  const columns = REPORT_COLUMNS[key]
  const complianceYear = options.complianceYear || ''
  const downloadedOn = options.downloadedOn || new Date()

  const titleDate = downloadedOn.toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long'
  })
  const sectionLabel = SECTION_LABELS[key]

  // A title row above the header, so a file opened away from the service still
  // says which list it is, which period it covers and when it was taken.
  const lines = [csvEscape(sectionLabel + ' certificates and statements of compliance ' +
    complianceYear + ', ' + titleDate)]
  lines.push(columns.map(function (col) { return csvEscape(col.label) }).join(','))
  ;(rows || []).forEach(function (row) {
    lines.push(columns.map(function (col) { return csvEscape(col.value(row)) }).join(','))
  })

  const pad = function (n) { return String(n).padStart(2, '0') }
  const fileDate = pad(downloadedOn.getDate()) + '-' + pad(downloadedOn.getMonth() + 1) +
    '-' + downloadedOn.getFullYear()

  return {
    filename: complianceYear + '-csoc-report-' + key + '-' + fileDate + '.csv',
    body: lines.join('\n')
  }
}

module.exports = {
  buildReportViewModel,
  buildReportCsv,
  closeSubmissionWindow,
  REPORT_COLUMNS
}
