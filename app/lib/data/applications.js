// ============================================
// APPROVED AND DELEGATED PEOPLE — one source for every v3 journey
// ============================================
//
// The data holds people on registration records, not applications. This
// turns them into one list of applicants that every v3 journey reads, so
// caseworking allocation and CDP migration count the same people.
//
// One rule decides who is listed: live records are read before cancelled
// ones, and a person already seen is skipped. A cancelled registration
// repeats the live record's people under a -C reference, so without this
// the same person would be listed twice.
// ============================================

var allSubmissions = require('../../data/submissions.json')
// Organisations that have enrolled but not submitted yet (made up, 3 Dec
// 2026). v4 reads them; v3 is kept as a record, so it does not.
var enrolments = require('../../data/enrolments.json').enrolments

var APPLICATION_TYPE_LABELS = ['Approved person', 'Delegated person']

// Records in the order applicants are read: live first, then cancelled.
function orderedRecords () {
  return allSubmissions.filter(function (r) { return r.registrationStatus !== 'Cancelled' })
    .concat(allSubmissions.filter(function (r) { return r.registrationStatus === 'Cancelled' }))
}

// Every applicant once, as { person, record }, in reading order.
// excludeOrg(orgId) drops an organisation's records (for example one
// transferred to another regulator this session). options.withEnrolments
// adds the enrolment-only organisations' people after them.
function getApplicants (excludeOrg, options) {
  var seen = {}
  var out = []
  var records = orderedRecords()
  if (options && options.withEnrolments) records = records.concat(enrolments)
  records.forEach(function (record) {
    if (excludeOrg && excludeOrg(record.orgId)) return
    ;(record.persons || []).forEach(function (person) {
      if (APPLICATION_TYPE_LABELS.indexOf(person.type) === -1) return
      if (seen[person.id]) return
      seen[person.id] = true
      out.push({ person: person, record: record })
    })
  })
  return out
}

// The record an applicant belongs to: the live one if the person is on both
// a live and a cancelled record.
function findApplicationRecord (personId) {
  if (!personId) return null
  var match = null
  allSubmissions.concat(enrolments).forEach(function (record) {
    var holds = (record.persons || []).some(function (p) { return p.id === personId })
    if (!holds) return
    if (!match || (match.registrationStatus === 'Cancelled' && record.registrationStatus !== 'Cancelled')) {
      match = record
    }
  })
  return match
}

module.exports = {
  APPLICATION_TYPE_LABELS: APPLICATION_TYPE_LABELS,
  orderedRecords: orderedRecords,
  getApplicants: getApplicants,
  enrolments: enrolments,
  findApplicationRecord: findApplicationRecord
}
