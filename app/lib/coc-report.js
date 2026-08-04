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
  let received = 0
  let pending = 0
  let notSubmitted = 0

  inPeriod.forEach(function (cert) {
    const urls = urlsFor(cert)

    // A submission is "received" once the producer has actually sent it. The
    // submission a cancellation leaves owing has not been received, so it is
    // counted as outstanding instead. This is why received is not simply the
    // number of producers: a producer who was cancelled and resubmitted has
    // sent the regulator two.
    cocUtils.buildCurrentYearSubmissions(cert, urls).forEach(function (submission) {
      if (submission.status === 'Not submitted') {
        notSubmitted++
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

  return {
    periodLabel: complianceYear ? String(complianceYear) : null,
    totals: {
      received: received,
      accepted: acceptedRows.length,
      cancelled: cancelledRows.length,
      pending: pending,
      notSubmitted: notSubmitted,
      acceptedPercent: percentOf(acceptedRows.length, received),
      cancelledPercent: percentOf(cancelledRows.length, received)
    },
    acceptedRows: acceptedRows,
    cancelledRows: cancelledRows,
    acceptedTotal: acceptedRows.length,
    cancelledTotal: cancelledRows.length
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

// The two column sets the requirement lists, in its order. Cancelled carries
// the reason; accepted has none to carry.
const REPORT_COLUMNS = {
  accepted: [
    { label: 'Organisation name', value: function (r) { return r.orgName } },
    { label: 'Organisation ID', value: function (r) { return r.orgId } },
    { label: 'Accepted by', value: function (r) { return r.by || 'No data' } },
    { label: 'Accepted date', value: function (r) { return r.date || 'No data' } },
    { label: 'Count', value: function (r) { return r.countLabel } },
    { label: 'User type', value: function (r) { return r.typeLabel } }
  ],
  cancelled: [
    { label: 'Organisation name', value: function (r) { return r.orgName } },
    { label: 'Organisation ID', value: function (r) { return r.orgId } },
    { label: 'Cancelled by', value: function (r) { return r.by || 'No data' } },
    { label: 'Cancelled date', value: function (r) { return r.date || 'No data' } },
    { label: 'Cancelled reason', value: function (r) { return r.reason || 'No data' } },
    { label: 'Count', value: function (r) { return r.countLabel } },
    { label: 'User type', value: function (r) { return r.typeLabel } }
  ]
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
  const sectionLabel = key === 'accepted' ? 'Accepted' : 'Cancelled'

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
  REPORT_COLUMNS
}
