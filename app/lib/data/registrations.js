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

function directSubmissions (typeLabel) {
  return allSubmissions.filter(function (s) { return s.typeLabel === typeLabel })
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
  findByRef: findByRef
}
