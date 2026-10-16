// ============================================
// REGISTRATIONS — one source for every v3 journey
// ============================================
//
// Every registration submission is its own row (decided 16 Oct 2026). A
// compliance scheme registers twice, once for its large producers and once
// for its small, in different windows, so each is its own submission with
// its own reference, date and status. Rows come in four lanes, the
// sub-navigation every registration list uses:
//
//   large-producer           Direct producers: Large
//   small-producer           Direct producers: Small
//   compliance-scheme-large  Compliance schemes: Large
//   compliance-scheme-small  Compliance schemes: Small
//
// A cancelled scheme is the exception. The cancellation is its own parent
// record: it repeats the live scheme's organisation, carries a -C reference,
// and holds the same two nested submissions as the live record. Expanding
// those would list the scheme twice. So a cancelled parent is a row of its
// own, in the Large lane only.
//
// Rows are the raw records (plus orgName for a scheme's nested submission
// and the lane). Each journey adds its own display fields on top.
// ============================================

var allSubmissions = require('../../data/submissions.json')

var LANES = [
  { value: 'large-producer', label: 'Direct producers: Large', typeLabel: 'Large producer' },
  { value: 'small-producer', label: 'Direct producers: Small', typeLabel: 'Small producer' },
  { value: 'compliance-scheme-large', label: 'Compliance schemes: Large', size: 'large' },
  { value: 'compliance-scheme-small', label: 'Compliance schemes: Small', size: 'small' }
]

var REGISTRATION_TYPE_LABELS = ['Compliance scheme', 'Large producer', 'Small producer']

function laneFor (value) {
  return LANES.find(function (l) { return l.value === value }) || null
}

// A scheme's nested submission as a row: its own reference, date and status;
// the organisation name comes from the scheme.
function schemeRow (scheme, submission) {
  return Object.assign({}, submission, { orgName: scheme.orgName })
}

function schemeSubmissions (size) {
  var rows = []
  allSubmissions.forEach(function (scheme) {
    if (scheme.typeLabel !== 'Compliance scheme') return
    if (scheme.registrationStatus === 'Cancelled') {
      if (size === 'large') rows.push(schemeRow(scheme, scheme))
      return
    }
    var key = size === 'large' ? 'largeProducerSubmissions' : 'smallProducerSubmissions'
    ;(scheme[key] || []).forEach(function (submission) {
      rows.push(Object.assign(schemeRow(scheme, submission), { size: size }))
    })
  })
  return rows
}

// A re-submission is its own submission, nested under the original it
// follows (decided 16 Oct 2026). As a row it carries the organisation's
// details, its own reference, date and status, and the original's reference
// and status. The original keeps its own status: Granted or Refused.
function resubmissionRow (original, resubmission) {
  var row = Object.assign({}, original, resubmission, {
    isResubmission: true,
    originalRef: original.refNumber,
    originalStatus: original.registrationStatus
  })
  delete row.resubmissions
  return row
}

// A record, then each of its re-submissions.
function withResubmissions (record) {
  return [record].concat((record.resubmissions || []).map(function (r) { return resubmissionRow(record, r) }))
}

function directSubmissions (typeLabel) {
  var rows = []
  allSubmissions.forEach(function (s) {
    if (s.typeLabel === typeLabel) rows = rows.concat(withResubmissions(s))
  })
  return rows
}

// Every top-level registration record, each followed by its re-submissions.
function topLevelRows () {
  var rows = []
  allSubmissions.forEach(function (s) {
    if (REGISTRATION_TYPE_LABELS.indexOf(s.typeLabel) !== -1) rows = rows.concat(withResubmissions(s))
  })
  return rows
}

// The re-submissions that follow one original, as rows.
function resubmissionRowsOf (refNumber) {
  return topLevelRows().filter(function (r) { return r.isResubmission && r.originalRef === refNumber })
}

// A re-submission's decision is Accepted or Rejected; an original's is
// Granted or Refused. A journey asks to grant or refuse; this names it.
var RESUBMISSION_DECISION = { Granted: 'Accepted', Refused: 'Rejected' }
function decisionStatusFor (refNumber, status) {
  var match = findByRef(refNumber)
  if (match && match.record.isResubmission) return RESUBMISSION_DECISION[status] || status
  return status
}

// The status tab a row sits in: an Accepted re-submission in Granted, a
// Rejected one in Refused (decided 16 Oct 2026). Its tag still says
// Accepted or Rejected.
var TAB_STATUS = { Accepted: 'Granted', Rejected: 'Refused' }
function tabStatusFor (status) {
  return TAB_STATUS[status] || status
}

// Colour names for the Re-submission status tag on an original
// (read through the tagColourClass filter).
var STATUS_COLOURS = { Pending: 'blue', Queried: 'purple', Accepted: 'green', Rejected: 'red' }

// On each original that has re-submissions, the status of its latest one,
// so the Re-submission status column and summary row show it. Run after a
// journey has laid its decisions over the rows; statusField names the field
// holding each row's own status (displayStatus by default).
function withResubmissionStatus (rows, statusField) {
  var field = statusField || 'displayStatus'
  var latest = {}
  rows.forEach(function (r) { if (r.isResubmission) latest[r.originalRef] = r[field] })
  return rows.map(function (r) {
    if (r.isResubmission || !latest[r.refNumber]) return r
    return Object.assign({}, r, {
      resubmissionStatus: latest[r.refNumber],
      resubmissionStatusColour: STATUS_COLOURS[latest[r.refNumber]] || 'blue'
    })
  })
}

// The rows in one lane.
function laneRows (value) {
  var lane = laneFor(value)
  if (!lane) return []
  return lane.size ? schemeSubmissions(lane.size) : directSubmissions(lane.typeLabel)
}

// Every registration row, each carrying its lane.
function allRows () {
  var rows = []
  LANES.forEach(function (lane) {
    laneRows(lane.value).forEach(function (row) {
      rows.push(Object.assign({}, row, { lane: lane.value }))
    })
  })
  return rows
}

// A row by reference. A scheme's parent record and its large-producer
// submission can share a reference, and the parent carries the whole year's
// fees, so when the row came from a scheme lane (size given) that lane's
// submission is resolved first.
function findByRef (refNumber, size) {
  if (!refNumber) return null
  var match = null

  if (size === 'large' || size === 'small') {
    var key = size === 'large' ? 'largeProducerSubmissions' : 'smallProducerSubmissions'
    allSubmissions.forEach(function (scheme) {
      if (match || scheme.typeLabel !== 'Compliance scheme') return
      ;(scheme[key] || []).forEach(function (nested) {
        if (match || nested.refNumber !== refNumber) return
        match = { record: schemeRow(scheme, nested), typeLabel: scheme.typeLabel }
      })
    })
    if (match) return match
  }

  allSubmissions.forEach(function (record) {
    if (match || REGISTRATION_TYPE_LABELS.indexOf(record.typeLabel) === -1) return
    if (record.refNumber === refNumber) match = { record: record, typeLabel: record.typeLabel }
    ;(record.resubmissions || []).forEach(function (r) {
      if (!match && r.refNumber === refNumber) match = { record: resubmissionRow(record, r), typeLabel: record.typeLabel }
    })
  })
  if (match) return match

  allSubmissions.forEach(function (scheme) {
    if (match || scheme.typeLabel !== 'Compliance scheme') return
    ;['largeProducerSubmissions', 'smallProducerSubmissions'].forEach(function (k) {
      ;(scheme[k] || []).forEach(function (nested) {
        if (match || nested.refNumber !== refNumber) return
        match = { record: schemeRow(scheme, nested), typeLabel: scheme.typeLabel }
      })
    })
  })
  return match
}

module.exports = {
  LANES: LANES,
  REGISTRATION_TYPE_LABELS: REGISTRATION_TYPE_LABELS,
  laneFor: laneFor,
  laneRows: laneRows,
  allRows: allRows,
  schemeSubmissions: schemeSubmissions,
  topLevelRows: topLevelRows,
  resubmissionRowsOf: resubmissionRowsOf,
  findByRef: findByRef,
  decisionStatusFor: decisionStatusFor,
  tabStatusFor: tabStatusFor,
  withResubmissionStatus: withResubmissionStatus
}
