#!/usr/bin/env node

// ============================================
// Write app/data/certificates.json, organisations.json and submissions.json
// in the production shape (brief briefs/2026-12-13-production-data-shape.md)
// ============================================
//
// Reads today's records (through the compatibility view if a file is already
// converted, so it can be run again), turns each into production's parts, and
// puts every value production has no field for, word for word, in
// `notInProduction`. A value goes there whenever production's field cannot
// give it back exactly.
//
// It refuses to write unless the compatibility view, app/lib/data/current-shape.js,
// rebuilds every record from the new files exactly as it was.
//
// Usage: node scripts/production-shape/convert.js [--dry-run]

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const assert = require('assert')
const view = require('../../app/lib/data/current-shape.js')

const SOURCES = {
  caseManagement: 'DEFRA/waste-regulator-case-management at 54bb02d (11 Dec 2026): WasteRegulatorCaseManagement/Cases/Case.cs, CaseModuleConfigs/CSoC.json',
  wasteObligations: 'DEFRA/waste-packaging-regulators-fe at 7618fed (11 Dec 2026), as mocked: src/mocks/waste-obligations/declaration.js, obligation-data.js',
  wasteOrganisations: 'DEFRA/waste-packaging-regulators-fe at 7618fed, as mocked: src/mocks/waste-organisations/fixtures.js',
  accountApi: 'DEFRA/waste-packaging-regulators-fe at 7618fed, as mocked: src/mocks/account-api/fixtures.js'
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

// ---------- ids: made from today's ids, so a re-run gives the same ones ----------

function hash (seed) {
  return crypto.createHash('sha256').update(seed).digest()
}

// UUID-shaped (version 5 layout) from a seed.
function uuidFor (seed) {
  const h = hash(seed).toString('hex')
  return [h.slice(0, 8), h.slice(8, 12), '5' + h.slice(13, 16), ((parseInt(h[16], 16) & 3) | 8).toString(16) + h.slice(17, 20), h.slice(20, 32)].join('-')
}

// ULID-shaped (26 Crockford base32 characters) from a seed. Not time-ordered.
const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
function ulidFor (seed) {
  const h = hash(seed)
  let out = ''
  for (let i = 0; i < 26; i++) out += CROCKFORD[h[i] % 32]
  return out
}

// ---------- dates: today's London text ↔ ISO ----------

function londonOffsetMinutes (utcMs) {
  const p = {}
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    .formatToParts(new Date(utcMs)).forEach(x => { p[x.type] = x.value })
  return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - utcMs) / 60000
}

// '15 December 2026' and '09:15' (London) → '2026-12-15T09:15:00Z'.
// No time → '2026-12-15'. Returns undefined when the text is not a date.
function toIso (dateText, timeText) {
  const d = /^(\d{1,2}) ([A-Z][a-z]+) (\d{4})$/.exec(dateText || '')
  // Full month names, or their first three letters ('Sep').
  const m = d ? MONTHS.findIndex(n => n === d[2] || (d[2].length === 3 && n.slice(0, 3) === d[2])) : -1
  if (m === -1) return undefined
  const y = Number(d[3]); const day = Number(d[1])
  if (timeText == null) return [y, String(m + 1).padStart(2, '0'), String(day).padStart(2, '0')].join('-')
  const t = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(timeText)
  if (!t) return undefined
  const local = Date.UTC(y, m, day, Number(t[1]), Number(t[2]), Number(t[3] || 0))
  let utc = local - londonOffsetMinutes(local) * 60000
  utc = local - londonOffsetMinutes(utc) * 60000
  return new Date(utc).toISOString().replace('.000Z', 'Z')
}

// ---------- nation: the rule regulator-nation.js used before the change ----------
//
// A Scottish or Northern Irish company number prefix first, then the postcode
// area of the registered address. Anything else is England.

const SCOTTISH_PREFIXES = ['SC', 'SO', 'SL']
const NORTHERN_IRISH_PREFIXES = ['NI', 'NC', 'R0']
const WELSH_AREAS = ['CF', 'LL', 'NP', 'SA', 'LD']
const SCOTTISH_AREAS = ['AB', 'DD', 'DG', 'EH', 'FK', 'G', 'HS', 'IV', 'KA', 'KW', 'KY', 'ML', 'PA', 'PH', 'TD', 'ZE']

function nationRule (org) {
  if (!org) return 'England'
  const prefix = String(org.companyNumber || '').toUpperCase().slice(0, 2)
  if (SCOTTISH_PREFIXES.includes(prefix)) return 'Scotland'
  if (NORTHERN_IRISH_PREFIXES.includes(prefix)) return 'Northern Ireland'
  const pc = String(org.registeredAddress || '').toUpperCase().match(/([A-Z]{1,2})\d[A-Z\d]? ?\d[A-Z]{2}\s*$/)
  const area = pc ? pc[1] : ''
  if (area === 'BT') return 'Northern Ireland'
  if (WELSH_AREAS.includes(area)) return 'Wales'
  if (SCOTTISH_AREAS.includes(area)) return 'Scotland'
  return 'England'
}

// Production's values: case management `nation`, Waste Organisations `businessCountry`.
const CASE_NATION = { England: 'ENGLAND', Wales: 'WALES', Scotland: 'SCOTLAND', 'Northern Ireland': 'N_IRELAND' }
const BUSINESS_COUNTRY = { England: 'GB-ENG', Wales: 'GB-WLS', Scotland: 'GB-SCT', 'Northern Ireland': 'GB-NIR' }

// ---------- the diff that fills notInProduction ----------

function isPlainObject (v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

// Every value in `today` that `rebuilt` (from production's fields) does not
// give back exactly. `rebuilt` must never hold a field `today` lacks.
function notInProduction (today, rebuilt, where) {
  const out = {}
  Object.keys(rebuilt).forEach(k => {
    if (!(k in today)) throw new Error(where + ': production gives ' + k + ', which today\'s record does not have')
  })
  Object.keys(today).forEach(k => {
    if (!(k in rebuilt)) out[k] = today[k]
    else if (isPlainObject(today[k]) && isPlainObject(rebuilt[k])) {
      const inner = notInProduction(today[k], rebuilt[k], where + '.' + k)
      if (inner) out[k] = inner
    } else if (!assertDeepEqual(today[k], rebuilt[k])) out[k] = today[k]
  })
  return Object.keys(out).length ? out : undefined
}

function assertDeepEqual (a, b) {
  try { assert.deepStrictEqual(a, b); return true } catch (e) { return false }
}

// The record as production shapes it, plus the notInProduction block.
function withNotInProduction (parts, today, rebuild, where) {
  const nip = notInProduction(today, rebuild(parts), where)
  if (nip) parts.notInProduction = nip
  return parts
}

// ---------- certificates of compliance ----------

const PRODUCER_TYPE = { 'direct-producer': 'DIRECT_PRODUCER', 'compliance-scheme': 'COMPLIANCE_SCHEME' }
const CSOC_STATE = { Pending: 'SUBMITTED', Accepted: 'ACCEPTED', Cancelled: 'CANCELLED' }
const DECLARATION_STATUS = { Pending: 'Submitted', Accepted: 'Accepted', Cancelled: 'Cancelled' }
// Waste Obligations material names; the key is today's materials key.
const MATERIAL = { aluminium: 'Aluminium', glass: 'Glass', paper: 'Paper', plastic: 'Plastic', steel: 'Steel', wood: 'Wood' }

function person (p, serviceRole) {
  const i = p.name.indexOf(' ')
  const out = { firstName: i > 0 ? p.name.slice(0, i) : p.name, lastName: i > 0 ? p.name.slice(i + 1) : '', jobTitle: p.role, email: p.email, telephoneNumber: p.phone }
  if (serviceRole) out.serviceRole = serviceRole
  return out
}

function certificateToProduction (c, nation) {
  const organisation = {
    id: uuidFor('organisation:' + c.orgId),
    referenceNumber: c.orgId,
    name: c.orgName,
    companiesHouseNumber: c.companyNumber,
    businessCountry: BUSINESS_COUNTRY[nation]
  }
  // A never-submitted CSoC has no case and no declaration (v4 rule).
  if (c.submissionStatus !== 'Submitted' || !CSOC_STATE[c.reviewStatus]) {
    return withNotInProduction({ organisation }, c, view.certificateToday, c.orgId)
  }

  const stateId = CSOC_STATE[c.reviewStatus]
  const submittedAt = toIso(c.submissionDate, c.submissionTime)
  const timeline = [{ action: 'case-created', performedAt: submittedAt, stateId: 'SUBMITTED' }]
  if (c.reviewDate) {
    timeline.push({ action: 'state-changed', performedAt: toIso(c.reviewDate, c.actionTime || null), performedByName: c.reviewedBy, stateId })
  }
  const kase = {
    id: ulidFor('csoc:' + c.orgId),
    caseType: 'CSoC',
    stateId,
    isTerminal: stateId !== 'SUBMITTED',
    submittedAt,
    nation: CASE_NATION[nation],
    orgId: organisation.id,
    producerType: PRODUCER_TYPE[c.type],
    decision: c.cancelReason ? { reason: c.cancelReason } : null,
    assignedToId: null,
    assignedToName: c.assignedTo,
    timeline
  }

  const obligations = Object.keys(c.materials || {}).filter(k => MATERIAL[k]).map(k => {
    const m = c.materials[k]
    return {
      material: MATERIAL[k],
      tonnages: { material: MATERIAL[k], obligated: m.obligationTonnes, accepted: m.acquiredTonnes },
      status: m.acquiredTonnes >= m.obligationTonnes ? 'Met' : 'NotMet'
    }
  })
  const declaration = {
    id: uuidFor('declaration:' + c.orgId),
    created: submittedAt,
    status: DECLARATION_STATUS[c.reviewStatus],
    obligationYear: Number(c.complianceYear),
    obligations,
    obligationStatus: obligations.length && obligations.every(o => o.status === 'Met') ? 'Met' : 'NotMet',
    submitterName: c.signer ? c.signer.name : null,
    isRegulation43Compliant: c.reg43Status === 'compliant' ? true : c.reg43Status === 'not-compliant' ? false : null
  }

  const persons = {}
  if (c.contact) persons.contact = person(c.contact)
  if (c.secondaryContact) persons.secondaryContact = person(c.secondaryContact)
  if (c.approvedPerson) persons.approvedPerson = person(c.approvedPerson, 'Approved Person')
  if (c.delegatedPersons) persons.delegatedPersons = c.delegatedPersons.map(p => person(p, 'Delegated Person'))

  return withNotInProduction({ case: kase, declaration, organisation, persons }, c, view.certificateToday, c.orgId)
}

// ---------- organisations ----------

function organisationToProduction (o, nation) {
  const a = /^(.*), ([A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2})$/i.exec(o.registeredAddress || '')
  const organisation = {
    id: uuidFor('organisation:' + o.orgId),
    referenceNumber: o.orgId,
    name: o.orgName,
    companiesHouseNumber: o.companyNumber,
    businessCountry: BUSINESS_COUNTRY[nation],
    address: a ? { addressLine1: a[1], postcode: a[2] } : { addressLine1: o.registeredAddress }
  }
  return withNotInProduction({ organisation }, o, view.organisationToday, o.orgId)
}

// ---------- registration, packaging data and approved people: case wrapper only ----------
//
// Production has no case type for these yet (audit Q5): caseType and the
// state ids are today's names in production's style. Assumption.

const REGISTRATION_STATE = { Pending: 'PENDING', Queried: 'QUERIED', Granted: 'GRANTED', Refused: 'REFUSED', Cancelled: 'CANCELLED' }
const RESUBMISSION_STATE = { Pending: 'PENDING', Queried: 'QUERIED', Granted: 'ACCEPTED', Accepted: 'ACCEPTED', Refused: 'REJECTED', Rejected: 'REJECTED' }
const DECISION_STATE = { Pending: 'PENDING', Accepted: 'ACCEPTED', Rejected: 'REJECTED' }
const OPEN_STATES = ['PENDING', 'QUERIED']

function wrapper (caseType, seed, stateId, submittedAt, orgId, nation, producerType) {
  const out = { id: ulidFor(seed), caseType, stateId, isTerminal: OPEN_STATES.indexOf(stateId) === -1 }
  if (submittedAt) out.submittedAt = submittedAt
  out.nation = CASE_NATION[nation]
  out.orgId = uuidFor('organisation:' + orgId)
  if (producerType) out.producerType = producerType
  return out
}

function submissionToProduction (s, nationOf) {
  const nation = nationOf(s.orgId)
  const producerType = (s.type || []).indexOf('compliance-scheme') !== -1 ? 'COMPLIANCE_SCHEME' : 'DIRECT_PRODUCER'
  const submittedAt = toIso(s.date, s.time)
  const out = {}
  Object.keys(s).forEach(k => {
    let v = s[k]
    if (k === 'persons') {
      v = v.map(p => Object.assign({}, p, {
        case: wrapper('ApprovedPerson', 'approved-person:' + s.refNumber + ':' + p.id, DECISION_STATE[p.applicationStatus], toIso(p.applicationDate, p.applicationTime || null), s.orgId, nation)
      }))
    }
    if (k === 'largeProducerSubmissions' || k === 'smallProducerSubmissions') v = v.map(x => submissionToProduction(x, nationOf))
    out[k] = v
  })
  out.case = wrapper('Registration', 'registration:' + s.refNumber, (s.isResubmission ? RESUBMISSION_STATE : REGISTRATION_STATE)[s.status], submittedAt, s.orgId, nation, producerType)
  out.packagingDataCase = wrapper('PackagingData', 'packaging-data:' + s.refNumber, DECISION_STATE[s.packagingStatus], submittedAt, s.orgId, nation, producerType)
  return out
}

// ---------- whole files ----------

const NOTE = {
  _productionShape: {
    about: 'Each record is split into parts named after the production system that holds the field. `notInProduction` holds, word for word, every value production has no field for yet: that is what is new. Pages read these files through app/lib/data/current-shape.js, which rebuilds the records exactly as they were. Brief: briefs/2026-12-13-production-data-shape.md.',
    sources: SOURCES,
    ids: 'Every UUID and case id is made from a hash of the record\'s orgId, refNumber or person id, so it is stable. Case ids are ULID-shaped but not time-ordered.',
    dates: 'ISO 8601 in UTC. A date with no time (2026-12-15) is one the prototype holds no time for.',
    assumptions: 'The Waste Obligations, Waste Organisations and Account API fields come from the front end\'s mocks, not the real APIs.'
  }
}

const NOTES = {
  certificates: {
    parts: {
      case: 'Case management case (CSoC case type). Absent for a CSoC that was never submitted.',
      declaration: 'Waste Obligations declaration. Absent for a CSoC that was never submitted.',
      organisation: 'Waste Organisations organisation. referenceNumber is the prototype\'s 6-digit orgId, which every URL still uses.',
      persons: 'Account API persons, by the role the prototype gives them.',
      notInProduction: 'Not in production yet.'
    },
    notAligned: 'Production keeps each submission as its own case, and a cancel after acceptance as its own case type. The earlier submissions of a CSoC (submissionHistory, previousCancellation, activityLog) stay word for word in notInProduction, with no made-up case ids or dates.'
  },
  organisations: {
    parts: {
      organisation: 'Waste Organisations organisation. businessCountry is the regulator nation app/lib/v4/regulator-nation.js reads.',
      notInProduction: 'Not in production yet.'
    }
  },
  submissions: {
    parts: {
      case: 'Case management wrapper for the registration. caseType and stateId follow production\'s style; production has no such case type yet (Assumption).',
      packagingDataCase: 'Case management wrapper for the packaging data. Assumption, as above.',
      'persons[].case': 'Case management wrapper for each approved person application. Assumption, as above.',
      other: 'Every other field is today\'s, unchanged: production has no shape for registration, packaging data or approved people yet.'
    }
  }
}

function today (name) {
  const file = JSON.parse(fs.readFileSync(view.FILES[name], 'utf8'))
  const converted = name === 'submissions' ? !Array.isArray(file) : !!file._productionShape
  return converted ? view.build[name](file) : file
}

function convertAll (now) {
  const orgsByOrgId = now.organisations.organisations
  const nationOf = id => nationRule(orgsByOrgId[String(id)])

  const certificates = {}
  Object.keys(now.certificates.certificates).forEach(id => {
    certificates[id] = certificateToProduction(now.certificates.certificates[id], nationOf(id))
  })
  const organisations = {}
  Object.keys(orgsByOrgId).forEach(id => {
    organisations[id] = organisationToProduction(orgsByOrgId[id], nationOf(id))
  })
  return {
    certificates: Object.assign({}, NOTE, { _productionShape: Object.assign({}, NOTE._productionShape, NOTES.certificates) }, { certificates, aliases: now.certificates.aliases }),
    organisations: Object.assign({ _comment: now.organisations._comment, _source: now.organisations._source }, { _productionShape: Object.assign({}, NOTE._productionShape, NOTES.organisations) }, { organisations }),
    submissions: Object.assign({ _productionShape: Object.assign({}, NOTE._productionShape, NOTES.submissions) }, { submissions: now.submissions.map(s => submissionToProduction(s, nationOf)) })
  }
}

// ---------- the proof ----------

// Deep-equal, plus the key order of the maps whose order pages show:
// the records, the aliases and each certificate's materials.
function sameAsToday (name, rebuilt, original) {
  assert.deepStrictEqual(rebuilt, original, name + ': rebuilt records differ')
  const keys = o => JSON.stringify(Object.keys(o || {}))
  if (name === 'certificates') {
    assert.strictEqual(keys(rebuilt.certificates), keys(original.certificates), 'certificate order')
    assert.strictEqual(keys(rebuilt.aliases), keys(original.aliases), 'alias order')
    Object.keys(original.certificates).forEach(id => {
      assert.strictEqual(keys(rebuilt.certificates[id].materials), keys(original.certificates[id].materials), id + ' materials order')
    })
  }
  if (name === 'organisations') assert.strictEqual(keys(rebuilt.organisations), keys(original.organisations), 'organisation order')
  if (name === 'submissions') {
    assert.strictEqual(JSON.stringify(rebuilt.map(s => s.refNumber)), JSON.stringify(original.map(s => s.refNumber)), 'submission order')
    // Submissions keep every field where it was, so their key order holds too.
    assert.strictEqual(JSON.stringify(rebuilt), JSON.stringify(original), 'submissions differ in key order')
  }
}

function main () {
  const dryRun = process.argv.includes('--dry-run')
  const now = { certificates: today('certificates'), organisations: today('organisations'), submissions: today('submissions') }
  const out = convertAll(now)
  Object.keys(out).forEach(name => sameAsToday(name, view.build[name](JSON.parse(JSON.stringify(out[name]))), now[name]))

  const nip = Object.values(out.certificates.certificates).map(r => Object.keys(r.notInProduction || {}))
  const counts = {}
  nip.flat().forEach(k => { counts[k] = (counts[k] || 0) + 1 })
  console.log('Rebuilt exactly: ' + Object.keys(now.certificates.certificates).length + ' certificates, ' +
    Object.keys(now.organisations.organisations).length + ' organisations, ' + now.submissions.length + ' submissions.')
  console.log('Certificate fields in notInProduction (records):', counts)
  if (dryRun) return console.log('Dry run: nothing written.')
  Object.keys(out).forEach(name => fs.writeFileSync(view.FILES[name], JSON.stringify(out[name], null, 2) + '\n'))
  console.log('Written.')
}

if (require.main === module) main()

module.exports = { convertAll, certificateToProduction, organisationToProduction, submissionToProduction, nationRule, toIso, uuidFor, ulidFor, sameAsToday, BUSINESS_COUNTRY, CASE_NATION }
