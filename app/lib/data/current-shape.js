// ============================================
// Compatibility view: today's records from the production-shaped data files
// ============================================
//
// app/data/certificates.json, organisations.json and submissions.json hold
// their records in the production shape (brief
// briefs/2026-12-13-production-data-shape.md). Each record has parts named
// after the production system it comes from, and one `notInProduction` block
// holding, word for word, every value production has no field for.
//
// Every page, route, script and test reads the records through this view,
// which rebuilds them exactly as they were before the change: same fields,
// same values, same record order. Read `raw` only to get a production field.
//
//   certificates   { certificates: { <orgId>: record }, aliases }
//   organisations  { _comment, _source, organisations: { <orgId>: record } }
//   submissions    [ record ]
//
// Like a required JSON file, each is built once and shared, so a reader that
// changes a record in place changes it for everyone, as before. fresh(name)
// reads the file again for the readers that used to read it on every request.
//
// No app requires here: the loaders in this folder require this file.

var fs = require('fs')
var path = require('path')

var DATA = path.join(__dirname, '..', '..', 'data')
var FILES = {
  certificates: path.join(DATA, 'certificates.json'),
  organisations: path.join(DATA, 'organisations.json'),
  submissions: path.join(DATA, 'submissions.json')
}

var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

var PRODUCER_TYPES = { DIRECT_PRODUCER: 'direct-producer', COMPLIANCE_SCHEME: 'compliance-scheme' }
var REVIEW_STATUSES = { SUBMITTED: 'Pending', ACCEPTED: 'Accepted', CANCELLED: 'Cancelled' }
var REG43 = { true: 'compliant', false: 'not-compliant' }

var londonParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  hourCycle: 'h23',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit'
})

// An ISO date or date-time as today's text, in London time:
// '2026-12-15T09:15:00Z' → { date: '15 December 2026', time: '09:15' }.
// A date with no time ('2026-12-15') is a date the prototype holds no time for.
function fromIso (iso) {
  var dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (dateOnly) return { date: Number(dateOnly[3]) + ' ' + MONTHS[Number(dateOnly[2]) - 1] + ' ' + dateOnly[1], time: null }
  var p = {}
  londonParts.formatToParts(new Date(iso)).forEach(function (part) { p[part.type] = part.value })
  return { date: Number(p.day) + ' ' + MONTHS[Number(p.month) - 1] + ' ' + p.year, time: p.hour + ':' + p.minute }
}

function isPlainObject (v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

// Lay the notInProduction values over the fields rebuilt from production's.
function merge (target, extra) {
  Object.keys(extra || {}).forEach(function (k) {
    if (isPlainObject(target[k]) && isPlainObject(extra[k])) merge(target[k], extra[k])
    else target[k] = extra[k]
  })
  return target
}

// Account API person → today's contact.
function personToday (p) {
  return { name: p.firstName + ' ' + p.lastName, role: p.jobTitle, email: p.email, phone: p.telephoneNumber }
}

function certificateToday (rec) {
  var c = rec.case
  var d = rec.declaration
  var o = rec.organisation
  var persons = rec.persons
  var out = { orgId: o.referenceNumber, orgName: o.name }
  if (c) out.type = PRODUCER_TYPES[c.producerType]
  out.companyNumber = o.companiesHouseNumber
  if (d) out.complianceYear = String(d.obligationYear)
  if (c) {
    var submitted = fromIso(c.submittedAt)
    var decided = c.timeline.filter(function (t) { return t.action === 'state-changed' })[0]
    var decidedAt = decided ? fromIso(decided.performedAt) : null
    out.submissionStatus = 'Submitted'
    out.submissionDate = submitted.date
    out.submissionTime = submitted.time
    out.reviewStatus = REVIEW_STATUSES[c.stateId]
    out.reviewDate = decidedAt ? decidedAt.date : null
    out.reviewedBy = decided ? decided.performedByName : null
    if (decidedAt && decidedAt.time) out.actionTime = decidedAt.time
    out.assignedTo = c.assignedToName
    if (c.decision && c.decision.reason) out.cancelReason = c.decision.reason
  }
  if (d) {
    out.signer = { name: d.submitterName }
    out.materials = {}
    d.obligations.forEach(function (ob) {
      out.materials[ob.material.toLowerCase()] = { material: ob.material, obligationTonnes: ob.tonnages.obligated, acquiredTonnes: ob.tonnages.accepted }
    })
    if (d.isRegulation43Compliant !== null) out.reg43Status = REG43[d.isRegulation43Compliant]
  }
  if (persons) {
    ;['contact', 'secondaryContact', 'approvedPerson'].forEach(function (slot) {
      if (persons[slot]) out[slot] = personToday(persons[slot])
    })
    if (persons.delegatedPersons) out.delegatedPersons = persons.delegatedPersons.map(personToday)
  }
  return merge(out, rec.notInProduction)
}

function organisationToday (rec) {
  var o = rec.organisation
  var out = { orgId: o.referenceNumber, orgName: o.name, companyNumber: o.companiesHouseNumber }
  out.registeredAddress = [o.address.addressLine1, o.address.postcode].filter(Boolean).join(', ')
  return merge(out, rec.notInProduction)
}

// Registration, packaging data and approved people keep today's fields; the
// case management wrappers sit after them and are taken off.
var CASE_KEYS = ['case', 'packagingDataCase']

function submissionToday (rec) {
  var out = {}
  Object.keys(rec).forEach(function (k) {
    if (CASE_KEYS.indexOf(k) !== -1) return
    var v = rec[k]
    if (k === 'persons') v = v.map(function (p) { var q = Object.assign({}, p); delete q.case; return q })
    if (k === 'largeProducerSubmissions' || k === 'smallProducerSubmissions') v = v.map(submissionToday)
    out[k] = v
  })
  return out
}

var build = {
  certificates: function (file) {
    var certificates = {}
    Object.keys(file.certificates).forEach(function (id) { certificates[id] = certificateToday(file.certificates[id]) })
    return { certificates: certificates, aliases: file.aliases }
  },
  organisations: function (file) {
    var organisations = {}
    Object.keys(file.organisations).forEach(function (id) { organisations[id] = organisationToday(file.organisations[id]) })
    return { _comment: file._comment, _source: file._source, organisations: organisations }
  },
  submissions: function (file) {
    return file.submissions.map(submissionToday)
  }
}

function read (name) {
  return JSON.parse(fs.readFileSync(FILES[name], 'utf8'))
}

var raw = {}
var view = {}

module.exports = {
  // The production-shaped files as stored.
  raw: raw,
  // A new copy read from the file, for readers that read it on every request.
  fresh: function (name) { return build[name](read(name)) },
  // For scripts/production-shape/convert.js and its test.
  build: build,
  certificateToday: certificateToday,
  organisationToday: organisationToday,
  submissionToday: submissionToday,
  fromIso: fromIso,
  FILES: FILES
}

// Built on first use, then shared, like a required JSON file.
Object.keys(FILES).forEach(function (name) {
  Object.defineProperty(module.exports, name, {
    enumerable: true,
    get: function () {
      if (!view[name]) view[name] = build[name](raw[name])
      return view[name]
    }
  })
  Object.defineProperty(raw, name, {
    enumerable: true,
    configurable: true,
    get: function () {
      var file = read(name)
      Object.defineProperty(raw, name, { value: file, enumerable: true })
      return file
    }
  })
})
