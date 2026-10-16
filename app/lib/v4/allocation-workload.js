// ============================================
// ALLOCATION WORKLOAD
// ============================================
//
// v4's own copy, forked from app/lib/allocation-workload.js on 16 Oct 2026 so v4 can change
// allocation without touching v3. "v3" below means where this came from; the
// templates it names are v4's copies in app/views/v4/includes/allocation/.
//
// One row per team member, counted against a workflow's own status columns, so
// the Team workload table reconciles with the tabs above it.
//
// Every v3 allocation list needs this same count, and each one used to carry
// its own copy of it. The copies differed only in which field held the status
// and what the output keys were called — both of which the workflow already
// declares in `workloadColumns`, so neither needs to be written out again.
//
// A column counts either by status:
//
//   { key: 'granted', label: 'Granted', status: 'Granted' }
//   { key: 'granted', label: 'Granted', status: 'Granted', statusField: 'registrationStatus' }
//
// or, where one figure is not a single status, by predicate — the certificates
// list counts a cancelled certificate as a submission the producer still owes:
//
//   { key: 'notSubmitted', label: 'Not submitted', predicate: function (c) { ... } }
//
// Exports: workloadFor
// ============================================

// Does this record count towards this column? A column names its own field
// where it needs to; otherwise the caller's `statusField` decides, so a
// workflow whose records carry `registrationStatus` needs no remapping.
function matchesColumn (record, col, defaultField) {
  if (typeof col.predicate === 'function') return col.predicate(record)
  return record[col.statusField || defaultField || 'status'] === col.status
}

// members  [{ id, name }] — everyone who could be holding one of these cases
// opts     { idField, columns, activeStatuses, activeField, activePredicate }
//
// Returns one row per member: the id and name, a total, a count per declared
// column, and `awaitingReview` — the active caseload that drives the
// heaviest-first sort on the panel.
function workloadFor (records, allocations, members, opts) {
  var o = opts || {}
  var idField = o.idField || 'orgId'
  var columns = o.columns || []
  var activeStatuses = o.activeStatuses || []
  var activeField = o.activeField || o.statusField || 'status'

  return (members || []).map(function (member) {
    var held = (records || []).filter(function (record) {
      return allocations[record[idField]] === member.id
    })

    var row = { id: member.id, name: member.name, totalAllocated: held.length }

    columns.forEach(function (col) {
      row[col.key] = held.filter(function (record) {
        return matchesColumn(record, col, o.statusField)
      }).length
    })

    row.awaitingReview = held.filter(function (record) {
      if (typeof o.activePredicate === 'function') return o.activePredicate(record)
      return activeStatuses.indexOf(record[activeField]) !== -1
    }).length

    return row
  })
}

module.exports = { workloadFor: workloadFor, matchesColumn: matchesColumn }
