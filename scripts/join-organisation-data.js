#!/usr/bin/env node

/**
 * One-off: put certificates and registrations onto one organisation list.
 *
 * Before this, certificates.json (350 organisations, from the public register)
 * and submissions.json (198 organisations, from Companies House) had no
 * organisation in common. Decision 16 Oct 2026: add, never renumber.
 *
 *  1. A certificate whose organisation is already registered under another
 *     orgId moves onto that orgId (MERGE below). The old id is kept in
 *     certificates.json `aliases`, and v3 redirects ?orgId=<old> to the new one,
 *     so links in docs and change records keep working.
 *  2. Every other certificate organisation is added to organisations.json and
 *     given a Granted 2025 registration with Accepted packaging data, so the
 *     chain registration → packaging data → obligations → certificate holds.
 *     They are decided records, so no work queue grows.
 *  3. Every registered large producer and scheme that had no certificate gets
 *     a 2026 certificate, cloned from an existing certificate of the same type
 *     and status so every field the pages read is present.
 *
 * Deterministic: re-running on the original files gives the same output.
 *
 * Usage: node scripts/join-organisation-data.js [--dry-run]
 */

require('./production-shape/guard')('scripts/join-organisation-data.js')

const fs = require('fs')
const path = require('path')

const DATA = path.join(__dirname, '..', 'app', 'data')
const CSV = path.join(__dirname, '..', 'app', 'assets', 'Public_Register_Producers_23_March_2026.csv')
const dryRun = process.argv.includes('--dry-run')

const submissions = JSON.parse(fs.readFileSync(path.join(DATA, 'submissions.json'), 'utf8'))
const certFile = JSON.parse(fs.readFileSync(path.join(DATA, 'certificates.json'), 'utf8'))
const orgFile = JSON.parse(fs.readFileSync(path.join(DATA, 'organisations.json'), 'utf8'))

if (certFile.aliases) {
  console.error('certificates.json already has aliases: this has already run.')
  process.exit(1)
}

// Certificate orgId -> the orgId the organisation is registered under.
// Matched on company name (the certificate company numbers are synthetic).
const MERGE = {
  100566: '900157', // APOLLO GARDENING LIMITED
  101174: '900107', // Target Components Ltd
  111223: '900112', // TRIP DRINK LTD
  900000: '727374', // Wastepack GB (SEPA) -> WASTEPACK COMPLIANCE LIMITED
  900001: '123456', // Valpak -> VALPAK LIMITED
  900002: '454647', // Beyondly -> BEYONDLY LTD
  900004: '787980', // Biffpack -> BIFFA WASTE LIMITED
  900005: '394041', // Ecosurety (EA) -> ECOSURETY LIMITED
  900006: '901234', // Veolia (EA) -> VEOLIA ENVIRONMENTAL SERVICES GROUP (UK) LIMITED
  900007: '545556', // ERP UK Ltd -> ERP UK LIMITED
  900009: '575859', // Kite Environmental Solutions -> KITE ENVIRONMENTAL SOLUTIONS LIMITED
  900012: '697071', // Wastepack Northern Ireland (NIEA) -> WASTEPACK LIMITED
  900013: '636465', // Smart Comply (EA) -> SMART COMPLY LTD
  900015: '363738', // REPIC -> REPIC LIMITED
  900016: '666768' // Recycling Lives Compliance Services -> RECYCLING LIVES COMPLIANCE SERVICES LIMITED
}
// LAPORTE INDUSTRIES UK LTD is registered as a small producer (767778), and a
// small producer has no recycling obligations, so its certificate is removed.
const REMOVE = ['104320']

// ── Helpers ─────────────────────────────────────────────────

function hash (s) {
  let h = 0
  for (let i = 0; i < s.length; i++) { h = ((h << 5) - h) + s.charCodeAt(i); h = h & h }
  return Math.abs(h)
}
function pick (list, key) { return list[hash(key) % list.length] }
function clone (o) { return JSON.parse(JSON.stringify(o)) }

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function parseCsv (text) {
  const rows = []
  let row = []; let cell = ''; let q = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ } else if (ch === '"') q = false
      else cell += ch
    } else if (ch === '"') q = true
    else if (ch === ',') { row.push(cell); cell = '' } else if (ch === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = '' } else cell += ch
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows
}

const csv = parseCsv(fs.readFileSync(CSV, 'utf8'))
const header = csv[3]
const col = name => header.indexOf(name)
const register = new Map()
csv.slice(4).forEach(r => {
  const id = r[col('Organisation ID')]
  if (id && !register.has(id) && !r[col('Subsidiary ID')]) register.set(id, r)
})
function addressFor (id) {
  const r = register.get(id)
  if (!r) return null
  const parts = [r[col('Address line 1')], r[col('Address line 2')], r[col('Town')], r[col('Postcode')]]
    .map(s => (s || '').replace(/\s+/g, ' ').trim()).filter(Boolean)
  return { address: parts.join(', '), nation: r[col('Country')] || 'England' }
}

// organisations.json is keyed by orgId.
const orgMap = orgFile.organisations
const orgIndex = new Map(Object.entries(orgMap))
const certs = certFile.certificates

// Unique ids for people and reference numbers.
const usedRefs = new Set()
let maxPerson = 0
submissions.forEach(r => {
  usedRefs.add(r.refNumber)
  ;(r.largeProducerSubmissions || []).concat(r.smallProducerSubmissions || []).forEach(n => usedRefs.add(n.refNumber))
  ;(r.persons || []).forEach(p => { maxPerson = Math.max(maxPerson, parseInt(String(p.id).split('-')[1], 10) || 0) })
})
let nextPerson = Math.max(maxPerson + 1, 20000)
function personId (type) { return ({ 'Approved person': 'app', 'Delegated person': 'del' }[type] || 'app') + '-' + (nextPerson++) }
function refFor (orgId) {
  let n = 0; let ref
  do { ref = 'R25EP' + String(hash(orgId + ':' + n++) % 10000000000).padStart(10, '0') } while (usedRefs.has(ref))
  usedRefs.add(ref)
  return ref
}
function dateIn2026 (key, fromMonth, toMonth) {
  const m = fromMonth + hash(key + 'm') % (toMonth - fromMonth + 1)
  const d = 1 + hash(key + 'd') % 28
  return { long: d + ' ' + MONTHS[m] + ' 2026', short: d + ' ' + SHORT[m] + ' 2026', short25: d + ' ' + SHORT[m] + ' 2025' }
}
function timeFor (key) {
  const h = 8 + hash(key + 'h') % 10; const m = hash(key + 'min') % 60; const s = hash(key + 's') % 60
  return [h, m, s].map(n => String(n).padStart(2, '0')).join(':')
}
function telFor (orgId) { return '07400' + String(orgId).padStart(6, '0').slice(-6) }

// Sign a certificate with the organisation's own approved person, so the
// signer is always someone on its registration.
function signFromRegistration (cert, rec) {
  const ap = (rec.persons || []).find(p => p.type === 'Approved person' && p.applicationStatus === 'Accepted') ||
             (rec.persons || []).find(p => p.type === 'Approved person') || (rec.persons || [])[0]
  if (!ap) return
  cert.signer = Object.assign({}, cert.signer, { name: ap.name, personType: ap.type === 'Delegated person' ? 'Delegated person' : 'Approved person', role: ap.role })
  cert.contact = Object.assign({}, cert.contact, { name: ap.name, role: ap.role, email: ap.email || cert.contact.email, phone: ap.telephone || cert.contact.phone })
  if (cert.approvedPerson) cert.approvedPerson = Object.assign({}, cert.approvedPerson, { name: ap.name })
}

// ── 1. Merge certificates onto registered organisations ─────

const aliases = {}
const stats = { merged: 0, removed: 0, addedOrgs: 0, addedRegistrations: 0, addedCertificates: 0 }

Object.entries(MERGE).forEach(([from, to]) => {
  const cert = certs[from]
  const org = orgIndex.get(to)
  if (!cert || !org) throw new Error(`Cannot merge ${from} -> ${to}`)
  if (certs[to]) throw new Error(`${to} already has a certificate`)
  delete certs[from]
  cert.orgId = to
  cert.orgName = org.orgName
  cert.companyNumber = org.companyNumber || cert.companyNumber
  const rec = submissions.find(x => String(x.orgId) === to && x.registrationStatus !== 'Cancelled') || submissions.find(x => String(x.orgId) === to)
  signFromRegistration(cert, rec)
  certs[to] = cert
  aliases[from] = to
  stats.merged++
})
REMOVE.forEach(id => { if (certs[id]) { delete certs[id]; stats.removed++ } })

// ── 2. Register every other certificate organisation ────────

// The two schemes with no registration yet are not on the public register.
const SCHEME_ADDRESS = {
  900011: 'Unit 3, Riverside Business Park, Leeds, LS10 1QN',
  900014: '14 Melville Street, Edinburgh, EH3 7NS'
}

const LARGE_TEMPLATE = submissions.find(s => s.orgId === '112233') // Granted large producer
const SCHEME_TEMPLATE = submissions.find(s => s.orgId === '454647') // Granted scheme

function largeProducerRecord (cert) {
  const id = cert.orgId
  const where = addressFor(id) || { address: (cert.registeredAddress || ''), nation: 'England' }
  const rec = clone(LARGE_TEMPLATE)
  const submitted = dateIn2026(id + 'reg', 0, 4)
  const signerType = (cert.signer && cert.signer.personType) || 'Approved person'
  const persons = [{
    id: personId(signerType),
    name: cert.signer ? cert.signer.name : cert.contact.name,
    type: signerType,
    role: cert.signer ? cert.signer.role : cert.contact.role,
    telephone: cert.contact.phone,
    email: cert.contact.email.replace(/^[^@]+/, (cert.signer ? cert.signer.name : cert.contact.name).toLowerCase().replace(/[^a-z]+/g, '.')),
    applicationDate: dateIn2026(id + 'ap', 0, 2).short25,
    applicationStatus: 'Accepted'
  }]
  if (signerType === 'Delegated person') persons[0].employeeOfOrganisation = 'Yes'
  Object.assign(rec, {
    orgName: cert.orgName,
    orgId: id,
    companyNumber: cert.companyNumber,
    refNumber: refFor(id),
    date: submitted.long,
    time: timeFor(id),
    telephone: telFor(id),
    email: cert.contact.email,
    persons: persons,
    submittedBy: persons[0].name,
    accountRole: signerType === 'Delegated person' ? 'Delegated Person' : 'Approved Person',
    registeredAddress: where.address,
    companiesHouseNumber: cert.companyNumber,
    registeredNation: where.nation,
    SubmissionPeriod: 'July to December 2025'
  })
  rec.feeBreakdown = { groups: [{ label: 'Application fee', items: [{ description: 'Large organisation registration fee', units: 1, amount: 2842 }] }], subTotal: 2842, totalOutstanding: 2842 }
  return rec
}

function schemeRecord (cert) {
  const id = cert.orgId
  const rec = clone(SCHEME_TEMPLATE)
  const base = refFor(id)
  const signerType = (cert.signer && cert.signer.personType) || 'Approved person'
  const person = {
    id: personId(signerType),
    name: cert.signer.name,
    type: signerType,
    role: cert.signer.role,
    telephone: cert.contact.phone,
    email: cert.contact.email.replace(/^[^@]+/, cert.signer.name.toLowerCase().replace(/[^a-z]+/g, '.')),
    applicationDate: dateIn2026(id + 'ap', 0, 2).short25,
    applicationStatus: 'Accepted'
  }
  if (signerType === 'Delegated person') person.employeeOfOrganisation = 'Yes'
  const common = {
    orgName: cert.orgName,
    orgId: id,
    telephone: telFor(id),
    email: cert.contact.email,
    submittedBy: person.name,
    accountRole: signerType === 'Delegated person' ? 'Delegated Person' : 'Approved Person',
    registeredAddress: SCHEME_ADDRESS[id] || '',
    companiesHouseNumber: cert.companyNumber
  }
  const top = dateIn2026(id + 'reg', 0, 4)
  Object.assign(rec, common, { companyNumber: cert.companyNumber, refNumber: base, persons: [person], date: top.long, time: timeFor(id) })
  const nested = (n, suffix) => {
    const when = dateIn2026(id + suffix, 0, 4)
    return Object.assign(n, common, { refNumber: base + suffix, date: when.long, time: timeFor(id + suffix) }, n.persons ? { persons: [clone(person)] } : {})
  }
  rec.largeProducerSubmissions = rec.largeProducerSubmissions.map(n => nested(n, '-L'))
  rec.smallProducerSubmissions = (rec.smallProducerSubmissions || []).map(n => nested(n, '-S'))
  return rec
}

Object.values(certs).forEach(cert => {
  const id = String(cert.orgId)
  if (orgIndex.has(id)) return
  const isScheme = cert.type === 'compliance-scheme'
  const where = addressFor(id)
  const rec = isScheme ? schemeRecord(cert) : largeProducerRecord(cert)
  const org = {
    orgId: id,
    orgName: cert.orgName,
    companyNumber: cert.companyNumber,
    registeredAddress: rec.registeredAddress || (where && where.address) || '',
    typeLabel: isScheme ? 'Compliance scheme' : 'Large producer'
  }
  orgMap[id] = org
  orgIndex.set(id, org)
  submissions.push(rec)
  stats.addedOrgs++
  stats.addedRegistrations++
})

// ── 3. Certificates for registered organisations without one ─

const templates = {}
Object.values(certs).forEach(c => {
  const k = c.type + '|' + c.reviewStatus
  ;(templates[k] = templates[k] || []).push(c)
})
// Same mix of review statuses as the existing certificates.
const STATUS_MIX = Object.values(certs).map(c => c.reviewStatus).filter(s => s !== 'Cancelled').sort()

const needCert = []
const seenOrg = new Set()
submissions.forEach(s => {
  const id = String(s.orgId)
  if (seenOrg.has(id)) return
  if (!/Large producer|Compliance scheme/.test(s.typeLabel)) return
  const live = submissions.filter(x => String(x.orgId) === id && x.registrationStatus !== 'Cancelled')
  if (!live.length) return
  seenOrg.add(id)
  if (!certs[id]) needCert.push(live[0])
})

needCert.forEach(s => {
  const id = String(s.orgId)
  const isScheme = s.typeLabel === 'Compliance scheme'
  const type = isScheme ? 'compliance-scheme' : 'direct-producer'
  const status = pick(STATUS_MIX, id + 'status')
  const pool = templates[type + '|' + status] || templates[type + '|Pending']
  const cert = clone(pick(pool, id + 'tpl'))
  cert.orgId = id
  cert.orgName = s.orgName
  cert.companyNumber = s.companyNumber || cert.companyNumber
  cert.assignedTo = null
  delete cert.submissionHistory
  delete cert.resubmission
  signFromRegistration(cert, s)
  certs[id] = cert
  stats.addedCertificates++
})

// ── Write ───────────────────────────────────────────────────

certFile.aliases = aliases
orgFile._comment = orgFile._comment + ' Exceptions: Packcare (900011) and Scotpak (900014) are not on the register, so their company numbers and addresses are placeholders.'
// Keep `certificates` first so the file still reads the same way.
const outCerts = { certificates: certs, aliases: aliases }

console.log(stats)
console.log('organisations:', Object.keys(orgMap).length, ' submissions:', submissions.length, ' certificates:', Object.keys(certs).length)
if (!dryRun) {
  fs.writeFileSync(path.join(DATA, 'organisations.json'), JSON.stringify(orgFile, null, 2) + '\n')
  fs.writeFileSync(path.join(DATA, 'submissions.json'), JSON.stringify(submissions, null, 2) + '\n')
  fs.writeFileSync(path.join(DATA, 'certificates.json'), JSON.stringify(outCerts, null, 2) + '\n')
  console.log('Written.')
}
