#!/usr/bin/env node

// ============================================
// SYNC COMPANIES HOUSE
// ============================================
// Brief: briefs/2026-12-16-companies-house-data-consistency.md
//
//   node scripts/sync-companies-house.js fetch
//     Fetches every organisation's Companies House profile and officers
//     (needs COMPANIES_HOUSE_API_KEY in .env) into app/data/companies-house.json.
//     Keeps only what the prototype uses: no dates of birth, addresses,
//     nationality or occupation.
//
//   node scripts/sync-companies-house.js rewrite [--write]
//     Gives every accepted approved person at a Companies House company the
//     name and role of a current officer from app/data/companies-house.json.
//     Also renames them in certificates.json and notes.json, and sets every
//     organisation name to its Companies House name. Dry run unless
//     --write. No network.
// ============================================

require('dotenv').config({ quiet: true })
const fs = require('fs')
const path = require('path')
const view = require('../app/lib/data/current-shape.js')

const OUT = path.join(__dirname, '../app/data/companies-house.json')
const BASE = 'https://api.company-information.service.gov.uk'
const KEY = process.env.COMPANIES_HOUSE_API_KEY
const PAUSE_MS = 550 // Companies House allows 600 requests in 5 minutes

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

async function get (endpoint) {
  for (let attempt = 0; attempt < 3; attempt++) {
    await sleep(PAUSE_MS)
    const res = await fetch(BASE + endpoint, { headers: { Authorization: 'Basic ' + Buffer.from(KEY + ':').toString('base64') } })
    if (res.status === 404) return null
    if (res.ok) return res.json()
    if (res.status === 429) { await sleep(60000); continue }
    throw new Error(endpoint + ': ' + res.status)
  }
  throw new Error(endpoint + ': rate limited three times')
}

async function fetchAll () {
  if (!KEY) throw new Error('COMPANIES_HOUSE_API_KEY is not set')
  const orgs = view.fresh('organisations').organisations
  const numbers = [...new Set(Object.values(orgs).map(o => o.companyNumber).filter(Boolean))].sort()
  const existing = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')).companies : {}
  const companies = {}
  for (const [i, number] of numbers.entries()) {
    if (existing[number]) { companies[number] = existing[number]; continue } // resume after a failure
    const p = await get('/company/' + encodeURIComponent(number))
    const o = p && await get('/company/' + encodeURIComponent(number) + '/officers?items_per_page=100')
    companies[number] = p
      ? {
          profile: {
            company_name: p.company_name,
            company_number: p.company_number,
            company_status: p.company_status,
            type: p.type,
            date_of_creation: p.date_of_creation,
            ...(p.date_of_cessation && { date_of_cessation: p.date_of_cessation }),
            registered_office_address: p.registered_office_address
          },
          officers: ((o && o.items) || []).map(x => ({
            name: x.name,
            officer_role: x.officer_role,
            appointed_on: x.appointed_on,
            ...(x.resigned_on && { resigned_on: x.resigned_on })
          }))
        }
      : { notFound: true }
    if (i % 25 === 0) { console.log(i + 1 + ' / ' + numbers.length); write(companies) }
  }
  write(companies)
  console.log('Fetched ' + numbers.length + ' companies.')
}

function write (companies) {
  fs.writeFileSync(OUT, JSON.stringify({
    _comment: 'Companies House profile and officers for every organisation number in organisations.json, fetched from the live API by scripts/sync-companies-house.js. Names, roles and dates only. The Companies House mock (app/data/mock/companies-house-mock.js) reads this first, and the accepted approved people in submissions.json and enrolments.json are current officers from here (brief 2026-12-16-companies-house-data-consistency). notFound: the number is not on Companies House.',
    _source: 'Companies House public data API, ' + new Date().toISOString().slice(0, 10),
    companies
  }, null, 2) + '\n')
}

// ---------- rewrite ----------

// Officer roles that can be an approved person (3 Dec 2026 rule: Director,
// Company secretary, Partner or Member). corporate-* officers are companies.
const ROLE_LABEL = {
  director: 'Director',
  secretary: 'Company Secretary', // the spelling the data already uses
  'llp-member': 'Member',
  'llp-designated-member': 'Member',
  'general-partner-in-a-limited-partnership': 'Partner'
}
const TITLES = ['mr', 'mrs', 'ms', 'miss', 'dr', 'prof', 'sir', 'dame', 'lord', 'lady', 'rev']
const cap = s => s.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (m, a, b) => a + b.toUpperCase())

// "PORTER, Alan John" -> "Alan Porter"; the validator compares first forename and surname only.
function personName (chName) {
  const [surname, forenames = ''] = chName.split(',')
  const forename = forenames.trim().split(/\s+/).find(t => !TITLES.includes(t.toLowerCase().replace('.', ''))) || ''
  return cap(forename) + ' ' + cap(surname.trim().replace(/\s+/g, ' '))
}

// Keeps the old email's pattern (first.last, f.last, first) and domain.
function newEmail (oldEmail, oldName, name) {
  if (!oldEmail || !oldEmail.includes('@')) return oldEmail
  const [local, domain] = oldEmail.split('@')
  const parts = n => n.toLowerCase().replace(/[^a-z\s-]/g, '').trim().split(/\s+/)
  const [of, ol] = [parts(oldName)[0], parts(oldName).slice(-1)[0]]
  const [nf, nl] = [parts(name)[0], parts(name).slice(-1)[0]]
  if (local === of[0] + '.' + ol) return nf[0] + '.' + nl + '@' + domain
  if (local === of) return nf + '@' + domain
  return nf + '.' + nl + '@' + domain
}

// Only officers whose name the validator can match once written as "Forename Surname":
// it compares first forename and last word, so "VAN DANZIG, Paul" cannot match.
const currentOfficers = company => company.officers
  .filter(o => !o.resigned_on && ROLE_LABEL[o.officer_role] && require('../app/lib/person-validator').namesMatch(personName(o.name), o.name))
  .sort((a, b) => (a.appointed_on || '').localeCompare(b.appointed_on || '') || a.name.localeCompare(b.name))

// Every person or contact object with the old name, and every string equal to it, in a record.
function renameIn (record, from, to) {
  (function walk (o) {
    if (!o || typeof o !== 'object') return
    for (const k of Object.keys(o)) {
      const v = o[k]
      if (v === from.name) o[k] = to.name
      else if (from.email && v === from.email) o[k] = newEmail(from.email, from.name, to.name)
      else if (v && typeof v === 'object') {
        if (v.type === 'Admin user' || v.type === 'Basic user' || v.type === 'Delegated person') continue // out of scope
        if (v.name === from.name) {
          if (v.email) v.email = newEmail(v.email, from.name, to.name)
          if ('role' in v) v.role = to.role
        }
        walk(v)
      }
    }
  })(record)
}

const normName = s => s.toUpperCase().replace(/\bLTD\b/g, 'LIMITED').replace(/\bPLC\b/g, 'PUBLIC LIMITED COMPANY').replace(/[^A-Z0-9]/g, '')
const sameName = (a, b) => normName(a) === normName(b)

function rewrite (write) {
  const ch = JSON.parse(fs.readFileSync(OUT, 'utf8')).companies
  const { namesMatch } = require('../app/lib/person-validator')
  const now = { certificates: view.fresh('certificates'), organisations: view.fresh('organisations'), submissions: view.fresh('submissions') }
  const enrolFile = path.join(__dirname, '../app/data/enrolments.json')
  const enrol = JSON.parse(fs.readFileSync(enrolFile, 'utf8'))
  const records = now.submissions.concat(enrol.enrolments)
  const report = { companyNotActive: [], noAllowedOfficer: [], nameDiffers: [], renamed: 0, roleOnly: 0, alreadyRight: 0 }

  // Organisation names become the Companies House name (user, 16 Dec 2026: "use CH name for all"),
  // in every record of the organisation, including a scheme's own producer submissions.
  const comparisonFile = path.join(__dirname, '../app/data/data-comparison-poc.json')
  const comparison = JSON.parse(fs.readFileSync(comparisonFile, 'utf8'))
  const replaceString = (record, from, to) => (function walk (o) {
    if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (o[k] === from) o[k] = to; else walk(o[k]) })
  })(record)
  Object.values(now.organisations.organisations).forEach(o => {
    const c = ch[o.companyNumber]
    // Case, punctuation and Ltd/Limited are not a different name: only real differences change.
    if (!c || !c.profile || sameName(c.profile.company_name, o.orgName)) return
    const from = o.orgName
    const to = c.profile.company_name
    report.nameDiffers.push(o.orgId + ' ' + from + ' -> ' + to)
    o.orgName = to
    records.filter(s => s.orgId === o.orgId).forEach(s => replaceString(s, from, to))
    if (now.certificates.certificates[o.orgId]) replaceString(now.certificates.certificates[o.orgId], from, to)
    comparison.producers.filter(p => String(p.orgId) === o.orgId).forEach(p => { p.orgName = to })
  })

  // One decision per organisation and old name, so a person in several submissions changes once, the same way.
  const decided = {}
  records.forEach(s => (s.persons || []).forEach(p => {
    if (p.type !== 'Approved person' || p.applicationStatus !== 'Accepted' || !s.companiesHouseNumber) return
    const key = s.orgId + '|' + p.name
    if (decided[key] !== undefined) return
    const c = ch[s.companiesHouseNumber]
    if (!c || c.notFound || !['active', 'open'].includes(c.profile.company_status)) {
      decided[key] = null
      report.companyNotActive.push(p.id + ' ' + s.orgId + ' ' + s.orgName + ' ' + s.companiesHouseNumber + ' ' + (c && c.profile ? c.profile.company_status : 'not found'))
      return
    }
    const officers = currentOfficers(c)
    if (!officers.length) {
      decided[key] = null
      report.noAllowedOfficer.push(p.id + ' ' + s.orgId + ' ' + s.orgName + ' ' + s.companiesHouseNumber)
      return
    }
    // The validator reads the first entry in Companies House order, so the role comes from that entry.
    const firstEntry = name => c.officers.find(x => !x.resigned_on && namesMatch(name, x.name))
    const match = officers.find(o => namesMatch(p.name, o.name))
    if (match) {
      const role = ROLE_LABEL[firstEntry(p.name).officer_role] || ROLE_LABEL[match.officer_role]
      const name = p.name.trim().replace(/\s+/g, ' ')
      decided[key] = p.role === role && p.name === name ? false : { name, role }
      if (decided[key]) report.roleOnly++; else report.alreadyRight++
      return
    }
    // Next officer not yet given to another person at this organisation.
    const taken = Object.keys(decided).filter(k => k.startsWith(s.orgId + '|') && decided[k]).map(k => decided[k].name)
    const o = officers.find(x => !taken.includes(personName(x.name))) || officers[0]
    decided[key] = { name: personName(o.name), role: ROLE_LABEL[firstEntry(personName(o.name)).officer_role] || ROLE_LABEL[o.officer_role] }
    report.renamed++
  }))

  // Apply to every record of the organisation: submissions, enrolments, certificates, notes.
  const notesFile = path.join(__dirname, '../app/data/notes.json')
  const notes = JSON.parse(fs.readFileSync(notesFile, 'utf8'))
  Object.entries(decided).forEach(([key, to]) => {
    if (!to) return
    const [orgId, oldName] = key.split('|')
    const sample = records.find(s => s.orgId === orgId && (s.persons || []).some(p => p.name === oldName))
    const from = { name: oldName, email: sample.persons.find(p => p.name === oldName).email }
    records.filter(s => s.orgId === orgId).forEach(s => renameIn(s, from, to))
    if (now.certificates.certificates[orgId]) renameIn(now.certificates.certificates[orgId], from, to)
    ;(notes[orgId] || []).forEach(n => { n.body = n.body.split(oldName).join(to.name) })
  })

  console.log(JSON.stringify(report, null, 2))
  if (!write) return console.log('Dry run: nothing written. Run with --write to write.')
  const { convertAll, sameAsToday } = require('./production-shape/convert')
  const out = convertAll(now)
  Object.keys(out).forEach(name => sameAsToday(name, view.build[name](JSON.parse(JSON.stringify(out[name]))), now[name]))
  Object.keys(out).forEach(name => fs.writeFileSync(view.FILES[name], JSON.stringify(out[name], null, 2) + '\n'))
  fs.writeFileSync(enrolFile, JSON.stringify(enrol, null, 2) + '\n')
  fs.writeFileSync(notesFile, JSON.stringify(notes, null, 2) + '\n')
  fs.writeFileSync(comparisonFile, JSON.stringify(comparison, null, 2) + '\n')
  console.log('Written.')
}

const cmd = process.argv[2]
if (cmd === 'fetch') fetchAll().catch(e => { console.error(e.message); process.exit(1) })
else if (cmd === 'rewrite') rewrite(process.argv.includes('--write'))
else if (require.main === module) console.log('Usage: node scripts/sync-companies-house.js fetch|rewrite [--write]')

module.exports = { sameName, personName }
