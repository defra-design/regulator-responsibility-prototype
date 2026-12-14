#!/usr/bin/env node

/**
 * Data integrity check for the data that feeds v3.
 *
 * Checks the rules in CLAUDE-REFERENCE.md "Domain rules" ("Status vocabularies", "Obligation-status
 * data rules") and that every record points at one shared organisation list.
 * Read-only: it never changes a file.
 *
 * Usage:
 *   node scripts/check-v3-data.js            # every finding
 *   node scripts/check-v3-data.js --summary  # counts only
 *
 * Exit code 1 if any check fails.
 */

const path = require('path')
const DATA = path.join(__dirname, '..', 'app', 'data')

const currentShape = require('../app/lib/data/current-shape')
const submissions = currentShape.submissions
const certificates = Object.values(currentShape.certificates.certificates)
const organisations = currentShape.organisations.organisations
const comparison = require(path.join(DATA, 'data-comparison-poc.json'))

const summaryOnly = process.argv.includes('--summary')
const results = []

function check (name, findings) {
  results.push({ name, findings })
}

const orgs = new Map((Array.isArray(organisations) ? organisations : Object.values(organisations)).map(o => [String(o.orgId), o]))

// Every submission row, nested scheme submissions included.
const rows = []
submissions.forEach(s => {
  rows.push({ row: s, parent: null })
  ;(s.largeProducerSubmissions || []).concat(s.smallProducerSubmissions || []).forEach(n => rows.push({ row: n, parent: s }))
  ;(s.resubmissions || []).forEach(r => rows.push({ row: Object.assign({}, r, { isResubmission: true, originalStatus: s.registrationStatus }), parent: s }))
})

// ── Registration ────────────────────────────────────────────

const ORIGINAL = ['Pending', 'Queried', 'Granted', 'Refused', 'Cancelled', 'Not submitted']
const RESUBMISSION = ['Pending', 'Queried', 'Accepted', 'Rejected']

check('Registration reference numbers are unique', (() => {
  const seen = {}
  rows.forEach(({ row }) => { if (row.refNumber) seen[row.refNumber] = (seen[row.refNumber] || 0) + 1 })
  return Object.entries(seen).filter(([, n]) => n > 1).map(([ref, n]) => `${ref} appears ${n} times`)
})())

check('Original registrations use Pending, Queried, Granted, Refused or Cancelled', rows
  .filter(({ row }) => row.registrationStatus && !row.isResubmission && !ORIGINAL.includes(row.registrationStatus))
  .map(({ row }) => `${row.refNumber || row.orgId}: ${row.registrationStatus}`))

check('Re-submissions use Pending, Queried, Accepted or Rejected', rows
  .filter(({ row }) => row.isResubmission && !RESUBMISSION.includes(row.registrationStatus))
  .map(({ row }) => `${row.refNumber || row.orgId}: ${row.registrationStatus}`))

check('Re-submissions follow a Granted or Refused original', rows
  .filter(({ row }) => row.isResubmission && !['Granted', 'Refused'].includes(row.originalStatus))
  .map(({ row }) => `${row.refNumber || row.orgId}: original ${row.originalStatus || 'missing'}`))

check('Nothing follows a cancelled registration', submissions
  .filter(s => s.registrationStatus === 'Cancelled' && (s.resubmissionStatus || (s.resubmissions || []).length))
  .map(s => s.refNumber))

// A producer's records (e.g. R25EP4567823456 and its -C2 record) share their people; a clash is one id across organisations.
check('Approved and delegated person ids belong to one organisation among live registrations', (() => {
  const orgsById = {}
  submissions.filter(s => s.registrationStatus !== 'Cancelled').forEach(s => (s.persons || []).forEach(p => { (orgsById[p.id] = orgsById[p.id] || new Set()).add(String(s.orgId)) }))
  return Object.entries(orgsById).filter(([, o]) => o.size > 1).map(([id, o]) => `${id} appears in ${o.size} organisations`)
})())

// ── Certificates ────────────────────────────────────────────

const CSOC = ['Pending', 'Accepted', 'Cancelled', 'Not submitted']

check('Certificates use Pending, Accepted, Cancelled or Not submitted', certificates
  .filter(c => !CSOC.includes(c.reviewStatus))
  .map(c => `${c.orgId}: ${c.reviewStatus}`))

check('Certificate overall status agrees with its materials', certificates
  .filter(c => c.obligationStatus && c.materials)
  .filter(c => {
    const notMet = Object.values(c.materials).some(m => m.acquiredTonnes < m.obligationTonnes)
    return (c.obligationStatus === 'Met' && notMet) || (c.obligationStatus === 'Not met' && !notMet)
  })
  .map(c => `${c.orgId}: overall ${c.obligationStatus}`))

// ── One organisation list ───────────────────────────────────

check('Every submission organisation is in organisations.json', [...new Set(submissions.map(s => String(s.orgId)))]
  .filter(id => !orgs.has(id)))

// The organisation view shows every direct producer's size (briefs/2026-11-12-organisation-view.md).
check('Every direct producer has a producer size', [...orgs.values()]
  .filter(o => o.typeLabel !== 'Compliance scheme' && ['Large producer', 'Small producer'].indexOf(o.producerSize) === -1)
  .map(o => `${o.orgId}: ${o.producerSize || 'none'}`))

// A registered direct producer's size agrees with what it registered as.
check('Producer size matches the registration', submissions
  .filter(s => ['Large producer', 'Small producer'].indexOf(s.typeLabel) !== -1 && orgs.has(String(s.orgId)) && orgs.get(String(s.orgId)).producerSize !== s.typeLabel)
  .map(s => `${s.orgId}: registered ${s.typeLabel}, size ${orgs.get(String(s.orgId)).producerSize}`))

check('Every certificate organisation is in organisations.json', certificates
  .map(c => String(c.orgId)).filter(id => !orgs.has(id)))

check('Organisation names match organisations.json', [
  ...submissions.map(s => ({ src: 'submissions', id: s.orgId, name: s.orgName })),
  ...certificates.map(c => ({ src: 'certificates', id: c.orgId, name: c.orgName }))
].filter(r => orgs.has(String(r.id)) && orgs.get(String(r.id)).orgName.toLowerCase() !== String(r.name).toLowerCase())
  .map(r => `${r.src} ${r.id}: "${r.name}" vs "${orgs.get(String(r.id)).orgName}"`))

check('Every certificate organisation has a registration', certificates
  .map(c => String(c.orgId)).filter(id => !submissions.some(s => String(s.orgId) === id)))

check('Certificate signers are people on the organisation\'s registration', certificates.filter(c => {
  const people = submissions.filter(s => String(s.orgId) === String(c.orgId)).flatMap(s => s.persons || []).map(p => p.name)
  return people.length && c.signer && !people.includes(c.signer.name)
}).map(c => `${c.orgId}: ${c.signer.name}`))

check('Every registered large producer and scheme has a certificate', [...new Set(submissions
  .filter(s => /Large producer|Compliance scheme/.test(s.typeLabel) && s.registrationStatus !== 'Cancelled')
  .map(s => String(s.orgId)))]
  .filter(id => !certificates.some(c => String(c.orgId) === id)))

check('Data comparison organisations match organisations.json', (() => {
  const list = Array.isArray(comparison) ? comparison : (comparison.producers || comparison.organisations || Object.values(comparison).find(Array.isArray) || [])
  return list.filter(p => p.orgId && orgs.has(String(p.orgId)) && p.orgName && orgs.get(String(p.orgId)).orgName.toLowerCase() !== p.orgName.toLowerCase())
    .map(p => `${p.orgId}: "${p.orgName}" vs "${orgs.get(String(p.orgId)).orgName}"`)
})())

// ── Report ──────────────────────────────────────────────────

let failed = 0
results.forEach(({ name, findings }) => {
  const ok = findings.length === 0
  if (!ok) failed++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : ` (${findings.length})`}`)
  if (!ok && !summaryOnly) findings.slice(0, 15).forEach(f => console.log('        ' + f))
  if (!ok && !summaryOnly && findings.length > 15) console.log(`        …and ${findings.length - 15} more`)
})
console.log(`\n${results.length - failed} of ${results.length} checks pass`)
process.exitCode = failed ? 1 : 0
