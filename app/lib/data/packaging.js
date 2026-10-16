// ============================================
// PACKAGING DATA — one source for every v3 journey
// ============================================
//
// The packaging data submissions every v3 journey lists: one per registered
// producer record (compliance schemes and large and small producers), with
// its packaging status. Caseworking allocation and CDP migration options 2
// and 2.1 all read these rows and add their own display on top.
//
// A registration re-submission is nested under its original record, so it
// is never listed here as a packaging submission of its own.
// ============================================

var allSubmissions = require('../../data/submissions.json')

var PRODUCER_TYPE_LABELS = ['Compliance scheme', 'Large producer', 'Small producer']

// The packaging status: packagingStatus first, then the generic status
// field — the same fallback the v1 packaging data list uses.
function statusOf (s) {
  return s.packagingStatus || s.status || 'Pending'
}

function rows () {
  return allSubmissions.filter(function (s) { return PRODUCER_TYPE_LABELS.indexOf(s.typeLabel) !== -1 })
}

function findByRef (refNumber) {
  if (!refNumber) return null
  return rows().find(function (s) { return s.refNumber === refNumber }) || null
}

module.exports = {
  PRODUCER_TYPE_LABELS: PRODUCER_TYPE_LABELS,
  rows: rows,
  statusOf: statusOf,
  findByRef: findByRef
}
