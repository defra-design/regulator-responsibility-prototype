// ============================================
// GENERATED SUBMISSIONS — every producer's registration and packaging data
// ============================================
// Brief: briefs/2026-11-19-generated-submission-files.md
//
// One seeded model per producer in app/data/submissions.json (large producers,
// small producers and compliance schemes): which years it registered, the
// organisation details and packaging data files behind each submission,
// re-submissions, and planted deviations a regulator's checks would find.
// Nothing is stored: every figure comes from a hash of the orgId, so it is the
// same on every run and a new producer in submissions.json gets files with no
// extra step.
//
// Readers:
//   lib/v4/submission-history.js   which previous years a producer has
//   routes.js                      /generated-submission-files/... CSV download
//   lib/data-comparison-engine.js  comparison() — the one place kilograms
//                                  become tonnes and £m becomes £
//   lib/submission-files.js        the in-browser viewer
//
// File columns come from the example files in app/assets/submission-files/.
// Period codes: GOV.UK "Report packaging data: create your reporting file"
// (read 19 Nov 2026) for 2024 onward. 2023-P1 is an assumption (user agreed,
// 19 Nov 2026); 2023-P3 is from example-2023-2024.csv.
// ============================================

const fs = require('fs')
const path = require('path')
const submissions = require('./data/current-shape').submissions
const hash = require('./data/certificates').previousYearsHash

const FILES_DIR = path.join(__dirname, '../assets/submission-files')
const REGISTER = path.join(__dirname, '../assets/Public_Register_Producers_23_March_2026.csv')
const POC = path.join(__dirname, '../data/data-comparison-poc.json')

const PRODUCER_TYPES = ['Compliance scheme', 'Large producer', 'Small producer']
// Hand-set comparison figures other docs, a change record and a test rely on.
// Their files are made from those figures, not generated.
const PINNED = ['123456', '000114', '552103']
// The latest data year whose July to December report is in (due 1 April 2026).
const CURRENT_DATA_YEAR = 2025
// First registration year: large and schemes 2024, small 2025 (user, 19 Nov 2026).
const FIRST_YEAR = { L: 2024, S: 2025 }

const MATERIALS = { PC: 'Paper/card', PL: 'Plastic', GL: 'Glass', AL: 'Aluminium', ST: 'Steel', WD: 'Wood', FC: 'Fibre-based composite', OT: 'Other' }
const HOUSEHOLD_TYPES = ['HH', 'PB', 'HDC']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function header (file) {
  return fs.readFileSync(path.join(FILES_DIR, file), 'utf8').replace(/^﻿/, '').split(/\r?\n/)[0].split(',')
}
const PACKAGING_HEADER = header('packaging-data/example-2025-large-producer.csv')
const REGISTRATION_HEADER = header('organisation-details/sample-registration.csv')

// Seeded random numbers (mulberry32, as scripts/generate-data-comparison-poc.js).
function rng (seed) {
  let s = hash(seed) || 1
  return function () {
    s |= 0; s = (s + 0x6D2B79F5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function between (r, lo, hi) { return lo + r() * (hi - lo) }
function shortDate (d) { return ('0' + d.getDate()).slice(-2) + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear() }
function seededDay (seed, from, to) {
  const days = Math.max(0, Math.round((to - from) / 86400000))
  return new Date(from.getFullYear(), from.getMonth(), from.getDate() + hash(seed) % (days + 1))
}

// ------------------------------------------
// Producers
// ------------------------------------------

let _index = null
function index () {
  if (!_index) {
    _index = {}
    submissions.forEach(function (r) {
      if (PRODUCER_TYPES.indexOf(r.typeLabel) === -1) return
      ;(_index[r.orgId] = _index[r.orgId] || []).push(r)
    })
  }
  return _index
}
// Basis: distinct orgIds on top-level producer records.
function producerIds () { return Object.keys(index()) }

// The record a producer's latest registration hangs off: real rows win.
function currentRecord (orgId) {
  // Latest year first; an original before a re-submission (some records are only a re-submission).
  const rows = (index()[orgId] || []).filter(function (r) { return !/-C\d+$/.test(r.refNumber) })
  return rows.sort(function (a, b) { return (parseInt(b.year, 10) - parseInt(a.year, 10)) || ((a.isResubmission ? 1 : 0) - (b.isResubmission ? 1 : 0)) })[0] || null
}

// ------------------------------------------
// Which years and periods a producer has
// ------------------------------------------

function scenario (orgId, typeLabel) {
  if (PINNED.indexOf(String(orgId)) !== -1) return {}
  const n = hash(orgId + '-scenario') % 40
  return {
    newRegistrant: n < 2,
    gapYear: n === 2,
    sizeChange: (n === 3 || n === 4) && typeLabel !== 'Compliance scheme',
    holding: n >= 5 && n <= 7 && typeLabel === 'Large producer'
  }
}

// Size in a registration year. A producer that changed size was the other size
// in every year before its latest.
function sizeIn (orgId, typeLabel, year, latest) {
  const now = typeLabel === 'Small producer' ? 'S' : 'L'
  if (scenario(orgId, typeLabel).sizeChange && year < latest) return now === 'S' ? 'L' : 'S'
  return now
}

// Registration years up to and including `latest`, oldest first.
function registrationYears (orgId, typeLabel, latest) {
  const sc = scenario(orgId, typeLabel)
  const years = []
  for (let y = sc.newRegistrant ? latest : FIRST_YEAR.L; y <= latest; y++) {
    if (y < FIRST_YEAR[sizeIn(orgId, typeLabel, y, latest)]) continue
    if (sc.gapYear && y === latest - 1 && y > FIRST_YEAR.L) continue
    years.push(y)
  }
  return years
}

function halvesFor (size, dataYear) {
  if (size === 'S') return ['P0']
  return dataYear <= CURRENT_DATA_YEAR ? ['H1', 'H2'] : ['H1']
}
function periodLabel (dataYear, half) {
  return (half === 'H1' ? 'January to June ' : half === 'H2' ? 'July to December ' : 'January to December ') + dataYear
}
function periodCode (dataYear, half) {
  if (half === 'P0') return dataYear + '-P0'
  if (dataYear >= 2025) return dataYear + '-' + half
  if (half === 'H1') return dataYear + '-P1'
  return dataYear + (dataYear === 2024 ? '-P4' : '-P3')
}

function typeLabelOf (orgId) {
  const rec = currentRecord(String(orgId))
  return rec ? rec.typeLabel : 'Large producer'
}

// For v4 history: the registration years before `year`, newest first.
function previousRegistrationYears (orgId, typeLabel, year) {
  return registrationYears(orgId, typeLabel, year).filter(function (y) { return y < year }).reverse()
}
// For v4 history: the packaging periods of data years before `dataYear`, newest first.
function previousPackagingPeriods (orgId, typeLabel, dataYear) {
  return previousRegistrationYears(orgId, typeLabel, dataYear + 1).map(function (y) {
    return {
      year: y - 1,
      periods: halvesFor(sizeIn(orgId, typeLabel, y, dataYear + 1), y - 1).map(function (h) { return periodLabel(y - 1, h) })
    }
  })
}

function registrationRef (orgId, year) {
  return 'R' + ((year - 1) % 100) + 'EP' + (hash(orgId + '-reg-ref-' + year) % 9000000000 + 1000000000)
}
function packagingRef (orgId, dataYear, half) {
  return 'P' + (dataYear % 100) + 'EP' + (hash(orgId + '-pd-ref-' + dataYear + half) % 9000000000 + 1000000000)
}
// Every other previous registration year also has an accepted re-submission.
function hasRegistrationResubmission (orgId, year) {
  return hash(orgId + '-reg-resub-' + year) % 2 === 0
}
// Roughly one organisation in three amended last year's packaging data.
function hasOlderYearResubmission (orgId, process) {
  return hash(orgId + '-' + process + '-older-year') % 3 === 0
}

// ------------------------------------------
// Scheme members, from the public register
// ------------------------------------------

let _pools = null
function pools () {
  if (_pools) return _pools
  _pools = {}
  const taken = {}
  submissions.forEach(function (r) { taken[r.orgId] = true })
  // The header is on row 4; no field in the file is quoted.
  fs.readFileSync(REGISTER, 'utf8').split(/\r?\n/).slice(4).forEach(function (line) {
    const f = line.split(',')
    // No subsidiaries, no cancelled members, and never a producer that submits itself.
    if (!f[5] || f[4] || f[15] || !/^\d{6}$/.test(f[3]) || taken[f[3]]) return
    taken[f[3]] = true
    ;(_pools[f[5]] = _pools[f[5]] || []).push({ id: f[3], name: f[0], companyNumber: f[1], line1: f[7], city: f[9], postcode: f[12] })
  })
  return _pools
}
function firstWord (name) { return String(name).toUpperCase().replace(/[^A-Z0-9 ]/g, '').split(' ')[0] }

let _schemePool = null
function schemePools () {
  if (_schemePool) return _schemePool
  _schemePool = {}
  const names = Object.keys(pools()).sort()
  const share = {}
  producerIds().sort().forEach(function (orgId) {
    const rec = currentRecord(orgId)
    if (!rec || rec.typeLabel !== 'Compliance scheme') return
    const match = names.filter(function (n) { return firstWord(n) === firstWord(rec.orgName) })
    // A scheme the register does not name borrows from one of its large schemes.
    const large = names.filter(function (n) { return pools()[n].length >= 400 })
    const name = match[0] || large[hash(orgId) % large.length]
    // Schemes that share a register name take separate blocks, so no member is in two.
    const block = share[name] = (share[name] === undefined ? 0 : share[name] + 1)
    const count = 20 + hash(orgId + '-members') % 21
    const pool = pools()[name]
    const slice = pool.slice(block * 40, block * 40 + count)
    _schemePool[orgId] = slice.length ? slice : pool.slice(0, count)
  })
  return _schemePool
}

// ------------------------------------------
// Reporting units: the producer, its subsidiaries, or a scheme's members
// ------------------------------------------

function postcodeNation (postcode) {
  const area = (String(postcode || '').toUpperCase().match(/^[A-Z]+/) || [''])[0]
  if (area === 'BT') return 'NI'
  if (['AB', 'DD', 'DG', 'EH', 'FK', 'G', 'HS', 'IV', 'KA', 'KW', 'KY', 'ML', 'PA', 'PH', 'TD', 'ZE'].indexOf(area) !== -1) return 'SC'
  if (['CF', 'LD', 'LL', 'NP', 'SA'].indexOf(area) !== -1) return 'WS'
  return 'EN'
}

function unitsFor (rec, latest) {
  const orgId = String(rec.orgId)
  const sc = scenario(orgId, rec.typeLabel)
  if (rec.typeLabel === 'Compliance scheme') {
    return (schemePools()[orgId] || []).map(function (m) {
      const n = hash(m.id + '-membership') % 25
      return Object.assign({}, m, {
        sub: '',
        fixedSize: hash(m.id + '-size') % 4 === 0 ? 'S' : 'L',
        // ST13: a few members join after the first year, a few leave in the latest.
        joined: n < 3 ? Math.min(latest, FIRST_YEAR.L + 1 + n % 2) : 0,
        left: n === 3 || n === 4 ? latest : 0
      })
    })
  }
  const address = String(rec.registeredAddress || '').split(', ')
  const own = {
    id: orgId,
    sub: '',
    name: rec.orgName,
    companyNumber: rec.companyNumber || '',
    line1: address[0] || '',
    city: address.length > 2 ? address[address.length - 2] : '',
    postcode: address[address.length - 1] || '',
    record: rec,
    subType: sc.holding ? 'HCY' : ''
  }
  if (!sc.holding) return [own]
  // ST12: a holding company and two or three subsidiaries.
  const stem = String(rec.orgName).replace(/\s+(LIMITED|LTD|PLC)\.?$/i, '')
  const subs = ['TRADING', 'RETAIL', 'LOGISTICS'].slice(0, 2 + hash(orgId + '-subs') % 2).map(function (word, i) {
    return Object.assign({}, own, {
      sub: String(300000 + hash(orgId + '-sub-' + i) % 600000),
      name: stem + ' ' + word + ' LIMITED',
      companyNumber: String(10000000 + hash(orgId + '-sub-ch-' + i) % 6000000),
      record: null,
      subType: 'SUB'
    })
  })
  return [own].concat(subs)
}

// A unit's packaging lines and turnover for one size. opts: { near, primaryOnly }.
function profile (unit, size, opts) {
  const key = size + (opts.near ? 'n' : '') + (opts.primaryOnly ? 'p' : '')
  unit._profiles = unit._profiles || {}
  if (unit._profiles[key]) return unit._profiles[key]
  const r = rng(unit.id + unit.sub + '-profile-' + size)
  const acts = ['SO', 'SO', 'SO', 'PF', 'PF', 'IM', 'SE']
  const primary = acts[Math.floor(r() * acts.length)]
  let secondary = r() < 0.4 ? acts[Math.floor(r() * acts.length)] : null
  if (secondary === primary) secondary = null
  const codes = Object.keys(MATERIALS).map(function (m) { return [r(), m] }).sort(function (a, b) { return a[0] - b[0] }).map(function (p) { return p[1] })
  const mats = codes.slice(0, 3 + Math.floor(r() * 4))
  const lines = []
  mats.forEach(function (m) {
    if (size === 'S') {
      lines.push({ a: primary, t: 'SP', c: 'P1', m: m })
      if (r() < 0.4) lines.push({ a: primary, t: 'SP', c: 'P3', m: m })
      return
    }
    lines.push({ a: primary, t: 'HH', c: 'P1', m: m })
    if (r() < 0.85 && !opts.primaryOnly) lines.push({ a: secondary && r() < 0.3 ? secondary : primary, t: 'NH', c: ['P2', 'P3', 'P4', 'P4'][Math.floor(r() * 4)], m: m })
    if (r() < 0.2 && !opts.primaryOnly) lines.push({ a: primary, t: 'HH', c: 'P3', m: m })
    if (r() < 0.12) lines.push({ a: primary, t: 'PB', c: 'B1', m: m })
    if (r() < 0.12 && ['GL', 'AL', 'PL', 'ST'].indexOf(m) !== -1) lines.push({ a: primary, t: 'HDC', c: '', m: m })
  })
  // Kilograms: per half for large, per year for small (25 to 50 tonnes).
  const total = size === 'S' ? between(r, 26000, 48000)
    : opts.near ? between(r, 27000, 45000)
      : unit.fixedSize ? Math.exp(between(r, Math.log(30000), Math.log(300000)))
        : Math.exp(between(r, Math.log(40000), Math.log(3000000)))
  const weights = lines.map(function () { return 0.2 + r() })
  const sum = weights.reduce(function (a, b) { return a + b }, 0)
  lines.forEach(function (l, i) {
    l.base = total * weights[i] / sum
    l.subtype = l.m === 'PL' && size === 'L' ? (r() < 0.5 ? 'Rigid' : 'Flexible') : ''
    // Likely ratings only: the checklist lists flexible plastic, wood and other as unlikely green.
    l.ram = (l.m === 'WD' || l.m === 'OT' || l.subtype === 'Flexible') ? 'R' : ['A', 'G', 'G'][Math.floor(r() * 3)]
  })
  const p = {
    primary: primary,
    secondary: secondary,
    lines: lines,
    turnover: size === 'S' ? between(r, 1.02, 1.98) : Math.exp(between(r, Math.log(2.2), Math.log(180))),
    sic: ['10890', '46390', '47110', '20420', '22220', '46900', '11070', '47910'][Math.floor(r() * 8)]
  }
  unit._profiles[key] = p
  return p
}

// Earlier years sit a little below later ones: fairly similar, never identical.
function yearFactor (seed, dataYear) {
  let f = 1
  for (let y = dataYear + 1; y <= CURRENT_DATA_YEAR + 1; y++) f /= 1 + (hash(seed + '-growth-' + y) % 130 - 40) / 1000
  return f
}

function packagingRows (unit, size, opts, dataYear, half) {
  const seed = unit.id + unit.sub
  const halfFactor = half === 'H2' ? 0.92 + (hash(seed + '-h2-' + dataYear) % 230) / 1000 : 1
  return profile(unit, size, opts).lines.map(function (l, i) {
    const noise = 0.95 + (hash(seed + '-noise-' + i + '-' + dataYear + half) % 100) / 1000
    const kg = Math.max(1, Math.round(l.base * yearFactor(seed, dataYear) * halfFactor * noise))
    const household = HOUSEHOLD_TYPES.indexOf(l.t) !== -1
    return {
      organisation_id: unit.id,
      subsidiary_id: unit.sub,
      organisation_size: size,
      submission_period: periodCode(dataYear, half),
      packaging_activity: l.a,
      packaging_type: l.t,
      packaging_class: l.c,
      packaging_material: l.m,
      packaging_material_subtype: l.subtype,
      from_country: '',
      to_country: '',
      packaging_material_weight: kg,
      // Drinks containers need units as well as weight: about 30 g each.
      packaging_material_units: l.t === 'HDC' ? Math.round(kg / 0.03) : '',
      transitional_packaging_units: '',
      // Recyclability ratings started with 2025 data, large producers only.
      ram_rag_rating: dataYear >= 2025 && size === 'L' && household ? l.ram : ''
    }
  })
}

function tonnes (rows) {
  return rows.reduce(function (a, r) { return a + Number(r.packaging_material_weight) }, 0) / 1000
}

function registrationRow (unit, size, opts, year, annualTonnes, registrationType) {
  const p = profile(unit, size, opts)
  const seed = unit.id + unit.sub
  const role = function (code) { return p.primary === code ? 'Primary' : (p.secondary === code ? 'Secondary' : 'No') }
  const people = (unit.record && unit.record.persons) || []
  const person = function (type) {
    const found = people.filter(function (x) { return x.type === type })[0] || {}
    const names = String(found.name || '').split(' ')
    return { first: names[0] || '', last: names.slice(1).join(' '), phone: found.telephone || '', email: found.email || '', job: found.role || '' }
  }
  const approved = person('Approved person')
  const delegated = person('Delegated person')
  const nation = postcodeNation(unit.postcode)
  const turnover = p.turnover * (1 + (hash(seed + '-turnover-' + year) % 120 - 60) / 1000)
  return {
    organisation_id: unit.id,
    subsidiary_id: unit.sub,
    organisation_name: unit.name,
    companies_house_number: unit.companyNumber,
    home_nation_code: nation,
    main_activity_sic: p.sic,
    organisation_type_code: /\bPLC\b/i.test(unit.name) ? 'PLC' : (/\bLLP\b/i.test(unit.name) ? 'LLP' : 'LTD'),
    organisation_sub_type_code: unit.subType || '',
    packaging_activity_so: role('SO'),
    packaging_activity_pf: role('PF'),
    packaging_activity_im: role('IM'),
    packaging_activity_se: role('SE'),
    packaging_activity_hl: 'No',
    packaging_activity_om: 'No',
    packaging_activity_sl: 'No',
    registration_type_code: registrationType,
    turnover: (size === 'S' ? Math.min(1.99, Math.max(1, turnover)) : Math.max(2.05, turnover)).toFixed(2),
    // Declared from the year before the data, so it is close to the file but never equal.
    total_tonnage: Math.max(1, Math.round(annualTonnes * (0.9 + (hash(seed + '-declared-' + year) % 180) / 1000))),
    produce_blank_packaging_flag: 'No',
    liable_for_disposal_costs_flag: size === 'L' && p.lines.some(function (l) { return HOUSEHOLD_TYPES.indexOf(l.t) !== -1 }) ? 'Yes' : 'No',
    meet_reporting_requirements_flag: 'Yes',
    registered_addr_line1: unit.line1,
    registered_city: unit.city,
    registered_addr_postcode: unit.postcode,
    registered_addr_country: nation,
    registered_addr_phone_number: (unit.record && unit.record.telephone) || '',
    audit_addr_line1: unit.line1,
    audit_addr_city: unit.city,
    audit_addr_postcode: unit.postcode,
    audit_addr_country: nation,
    approved_person_first_name: approved.first,
    approved_person_last_name: approved.last,
    approved_person_phone_number: approved.phone,
    approved_person_email: approved.email,
    approved_person_job_title: approved.job,
    delegated_person_first_name: delegated.first,
    delegated_person_last_name: delegated.last,
    delegated_person_phone_number: delegated.phone,
    delegated_person_email: delegated.email,
    delegated_person_job_title: delegated.job,
    primary_contact_person_first_name: approved.first,
    primary_contact_person_last_name: approved.last,
    primary_contact_person_phone_number: approved.phone,
    primary_contact_person_email: approved.email,
    primary_contact_person_job_title: approved.job,
    organisation_size: size
  }
}

function clone (rows) { return rows.map(function (r) { return Object.assign({}, r) }) }

// ------------------------------------------
// Deviations (brief section 2b). `ref` is the checklist question; `band` is
// small (under 20% or one explainable field) or large.
// ------------------------------------------

// One rule deviation per producer, on its latest registration or latest data year.
// Each returns true when it applied; the next one is tried when it did not.
const RULES = [
  { id: 'D1', ref: 'REG Thresholds q2', band: 'large', plant: function (m, reg) { if (m.size !== 'L' || m.holding) return false; reg.rows[0].turnover = '1.80'; return true } },
  { id: 'D2', ref: 'REG Thresholds q3', band: 'large', plant: function (m, reg) { if (m.size !== 'L') return false; reg.rows[0].total_tonnage = 46; reg.rows[0].packaging_activity_se = 'No'; return true } },
  { id: 'D3', ref: 'Small q7', band: 'large', plant: function (m, reg) { if (m.size !== 'S') return false; reg.rows[0].total_tonnage = 58; return true } },
  { id: 'D6', ref: 'REG General information q1', band: 'small', plant: function (m, reg) { const n = reg.rows[0].organisation_name; const next = /LIMITED$/i.test(n) ? n.replace(/\s*LIMITED$/i, ' LTD') : n.toLowerCase(); if (next === n) return false; reg.rows[0].organisation_name = next; return true } },
  { id: 'D7', ref: 'Small q3', band: 'small', plant: function (m, reg) { const p = reg.rows[0].registered_addr_postcode; if (p.indexOf(' ') === -1) return false; reg.rows[0].registered_addr_postcode = p.replace(/ /g, ''); return true } },
  { id: 'D9', ref: 'REG General information q5', band: 'large', plant: function (m, reg) { reg.rows[0].main_activity_sic = ''; return true } },
  { id: 'D11', ref: 'Small q2', band: 'small', plant: function (m, reg) { const f = reg.rows[0].approved_person_first_name; if (f.length < 5) return false; reg.rows[0].approved_person_first_name = f.slice(0, 3); return true } },
  { id: 'D12', ref: 'REG Packaging functions q3', band: 'large', plant: function (m, reg) { const now = reg.rows[0].liable_for_disposal_costs_flag; if (m.size === 'L' && now !== 'Yes') return false; reg.rows[0].liable_for_disposal_costs_flag = m.size === 'L' ? 'No' : 'Yes'; return true } },
  { id: 'D13', ref: 'REG General information q13', band: 'small', plant: function (m, reg) { reg.rows[0].packaging_activity_om = 'Secondary'; return true } },
  { id: 'D15', ref: 'Small q11', band: 'small', plant: function (m, reg, latest) { reg.rows[0].total_tonnage = Math.round(latest.reduce(function (a, s) { return a + tonnes(s.rows) }, 0)); return true } },
  { id: 'D16', ref: 'POM H1 Activities q1', band: 'large', plant: function (m, reg) { if (reg.rows[0].packaging_activity_im !== 'No') return false; reg.rows[0].packaging_activity_im = 'Secondary'; return true } },
  { id: 'D19', ref: 'POM H1 Activities q4', band: 'small', profile: 'primaryOnly', plant: function (m) { return m.size === 'L' && !m.holding } },
  { id: 'D21', ref: 'POM H1 Packaging data q1', band: 'large', plant: function (m, reg, latest) { let n = 0; latest.forEach(function (s) { s.rows.filter(function (r) { return r.ram_rag_rating }).forEach(function (r, i) { if (i % 2) { r.ram_rag_rating = ''; n++ } }) }); return n > 0 } },
  { id: 'D22', ref: 'POM H1 Packaging data q2', band: 'large', plant: function (m, reg, latest) { let n = 0; latest.forEach(function (s) { s.rows.forEach(function (r) { if (r.ram_rag_rating && (r.packaging_material === 'WD' || r.packaging_material === 'OT' || r.packaging_material_subtype === 'Flexible')) { r.ram_rag_rating = 'G'; n++ } }) }); return n > 0 } },
  { id: 'D23', ref: 'POM H1 Packaging data q3', band: 'small', plant: function (m, reg, latest) { let n = 0; latest.forEach(function (s) { const r = s.rows.filter(function (x) { return x.packaging_material === 'OT' })[0]; if (r) { r.packaging_material_subtype = 'HDPE'; n++ } }); return n > 0 } },
  { id: 'D25', ref: 'POM H1 General data checks q1', band: 'large', plant: function (m, reg, latest) { let n = 0; latest.forEach(function (s) { s.rows.forEach(function (r) { if (r.packaging_type === 'HDC') { r.packaging_material_units = ''; n++ } }) }); return n > 0 } },
  { id: 'D26', ref: 'POM H1 General data checks q3', band: 'small', plant: function (m, reg, latest) { latest.forEach(function (s) { s.rows.forEach(function (r) { r.packaging_material_weight = Math.max(1000, Math.round(r.packaging_material_weight / 1000) * 1000) }) }); return true } },
  { id: 'D27', ref: 'POM H1 Review your packaging obligations q1', band: 'small', plant: function (m, reg, latest) { let n = 0; latest.forEach(function (s) { const hh = s.rows.filter(function (r) { return r.packaging_type === 'HH' || r.packaging_type === 'SP' }); hh.slice(1, 3).forEach(function (r) { r.packaging_material_weight = hh[0].packaging_material_weight; n++ }) }); return n > 0 } }
]

// Year on year, on the latest data year against the one before. The largest
// material is set from last year's figure, so the band is exact.
const YOY = [
  { key: 'under20', band: 'small', lo: 1.12, hi: 1.18 },
  { key: '20to25', band: 'small', lo: 1.21, hi: 1.24 },
  { key: 'over25', band: 'large', lo: 1.3, hi: 1.45 },
  { key: 'over25', band: 'large', lo: 0.6, hi: 0.72 },
  { key: 'over50', band: 'large', lo: 1.6, hi: 2.1 },
  { key: 'householdDrop', band: 'large', lo: 0.6, hi: 0.72 },
  { key: 'removed', band: 'large' },
  { key: 'added', band: 'large' }
]

function plantYearOnYear (m) {
  const years = m.packaging.map(function (s) { return s.year }).filter(function (y, i, a) { return a.indexOf(y) === i }).sort()
  const year = years[years.length - 1]
  const prev = years[years.length - 2]
  const now = m.packaging.filter(function (s) { return s.year === year })
  const before = m.packaging.filter(function (s) { return s.year === prev })
  // Needs the same periods in both years: not a new registrant or a size change.
  if (prev !== year - 1 || !now.every(function (s) { return before.some(function (b) { return b.half === s.half }) })) return
  const y = YOY[hash(m.orgId + '-yoy') % YOY.length]
  const byMaterial = {}
  now[0].rows.forEach(function (r) { byMaterial[r.packaging_material] = (byMaterial[r.packaging_material] || 0) + r.packaging_material_weight })
  const ranked = Object.keys(byMaterial).sort(function (a, b) { return byMaterial[b] - byMaterial[a] })
  const material = (y.key === 'removed' || y.key === 'added') ? (ranked[1] || ranked[0]) : ranked[0]
  const f = y.lo ? Number(between(rng(m.orgId + '-yoy-factor'), y.lo, y.hi).toFixed(3)) : null
  // A small producer's materials sit under the 10 tonne floor, so its move is on the total.
  const wholeFile = m.size === 'S' && f
  if (y.key === 'added') {
    m.packaging.filter(function (s) { return s.year < year }).forEach(function (s) { s.rows = s.rows.filter(function (r) { return r.packaging_material !== material }) })
  }
  now.forEach(function (s) {
    if (y.key === 'removed') { s.rows = s.rows.filter(function (r) { return r.packaging_material !== material }); return }
    if (!f) return
    // Scale this year's rows so the total for the material is last year's times the factor,
    // whatever else changed (members joining, a subsidiary missing).
    const hit = function (r) {
      return wholeFile || (y.key === 'householdDrop' ? HOUSEHOLD_TYPES.indexOf(r.packaging_type) !== -1 : r.packaging_material === material)
    }
    const sum = function (rows) { return rows.filter(hit).reduce(function (a, r) { return a + r.packaging_material_weight }, 0) }
    const last = sum(before.filter(function (b) { return b.half === s.half })[0].rows)
    const current = sum(s.rows)
    if (!last || !current) return
    s.rows.filter(hit).forEach(function (r) {
      r.packaging_material_weight = Math.max(1, Math.round(r.packaging_material_weight * last * f / current))
      if (r.packaging_material_units !== '') r.packaging_material_units = Math.round(r.packaging_material_weight / 0.03)
    })
  })
  m.deviations.push({ id: 'D29', ref: 'POM H1 Packaging data q4', band: y.band, yearOnYear: y.key, factor: f, material: wholeFile || y.key === 'householdDrop' ? null : material, year: year })
}

// ------------------------------------------
// The model: one per producer
// ------------------------------------------

const _models = {}
function build (orgId) {
  orgId = String(orgId)
  if (_models[orgId] !== undefined) return _models[orgId]
  const rec = currentRecord(orgId)
  if (PINNED.indexOf(orgId) !== -1) return (_models[orgId] = buildPinned(orgId, rec))
  if (!rec) return (_models[orgId] = null)

  const typeLabel = rec.typeLabel
  const isScheme = typeLabel === 'Compliance scheme'
  const sc = scenario(orgId, typeLabel)
  let latest = parseInt(rec.year, 10)
  // ST14: no final submission means no file for that year.
  const notSubmitted = rec.registrationStatus === 'Not submitted'
  const years = registrationYears(orgId, typeLabel, latest).filter(function (y) { return !(notSubmitted && y === latest) })
  const ruleStart = hash(orgId + '-rule') % RULES.length
  const m = {
    orgId: orgId,
    orgName: rec.orgName,
    companyNumber: rec.companyNumber || '',
    typeLabel: typeLabel,
    registeredAddress: rec.registeredAddress || '',
    size: typeLabel === 'Small producer' ? 'S' : 'L',
    holding: !!sc.holding,
    scenario: sc,
    registrations: [],
    packaging: [],
    deviations: []
  }
  const units = unitsFor(rec, latest)
  // A producer that changed size sat close to the 50 tonne line. D19 is in the profile itself.
  const opts = { near: !!sc.sizeChange, primaryOnly: !isScheme && RULES[ruleStart].profile === 'primaryOnly' && RULES[ruleStart].plant(m) }

  years.forEach(function (y) {
    const dataYear = y - 1
    const isLatest = y === parseInt(rec.year, 10)
    const active = units.filter(function (u) { return !isScheme || (y >= u.joined && (!u.left || y <= u.left)) })
    const sizeOf = function (u) { return u.fixedSize || sizeIn(orgId, typeLabel, y, latest) }
    const halves = isScheme ? halvesFor('L', dataYear) : halvesFor(sizeOf(units[0]), dataYear)
    const annual = {}
    halves.forEach(function (half) {
      let rows = []
      active.forEach(function (u) {
        const size = sizeOf(u)
        // A scheme's small members report the whole year in the file due 1 April.
        const unitHalves = size === 'S' ? (isScheme ? (half === 'H2' && dataYear >= 2024 ? ['P0'] : []) : ['P0']) : [half]
        unitHalves.forEach(function (h) {
          const unitRows = packagingRows(u, size, opts, dataYear, h)
          annual[u.id + u.sub] = (annual[u.id + u.sub] || 0) + tonnes(unitRows)
          rows = rows.concat(unitRows)
        })
      })
      const h1 = half !== 'H2'
      const from = half === 'H1' ? new Date(dataYear, 6, 1) : new Date(dataYear + 1, 0, 1)
      const to = half === 'H1' ? new Date(dataYear, 8, 30) : new Date(dataYear + 1, 2, 31)
      m.packaging.push({
        year: dataYear,
        half: half,
        code: periodCode(dataYear, half),
        label: periodLabel(dataYear, half),
        // Real rows win: the current submission keeps its reference, date and status.
        ref: isLatest && h1 ? rec.refNumber : packagingRef(orgId, dataYear, half),
        status: isLatest && h1 ? (rec.packagingStatus || rec.status || 'Pending') : 'Accepted',
        submitted: isLatest && h1 && rec.date ? rec.date : shortDate(seededDay(orgId + '-pd-' + dataYear + half, from, to)),
        due: half === 'H1' ? '01 Oct ' + dataYear : '01 Apr ' + (dataYear + 1),
        rows: rows,
        original: null
      })
    })
    const registrationType = sc.holding ? 'GR' : 'IN'
    const rows = active.map(function (u) {
      const size = sizeOf(u)
      // A large producer with only the first half in has declared about twice that.
      const tonnesDeclared = (annual[u.id + u.sub] || 0) * (size === 'L' && halves.length === 1 ? 2 : 1)
      const row = registrationRow(u, size, opts, y, tonnesDeclared, registrationType)
      if (u.joined === y) row.joiner_date = '01/01/' + y
      // Leaver code '01' is an assumption: the GOV.UK organisation details page was not available.
      if (u.left === y) { row.leaver_code = '01'; row.leaver_date = '30/06/' + y }
      return row
    })
    const resubmitted = isLatest
      ? (index()[orgId] || []).some(function (r) { return r.isResubmission || (r.resubmissions && r.resubmissions.length) })
      : hasRegistrationResubmission(orgId, y)
    const reg = {
      year: y,
      ref: isLatest ? rec.refNumber : registrationRef(orgId, y),
      status: isLatest ? (rec.registrationStatus || 'Pending') : 'Granted',
      submitted: isLatest && rec.date ? rec.date : shortDate(seededDay(orgId + '-reg-' + y, new Date(y, 0, 5), new Date(y, 2, 28))),
      rows: rows,
      original: null
    }
    // ST7: the first file is kept beside the re-submission; the declared tonnage was corrected.
    if (resubmitted && rows.length) {
      reg.original = clone(rows)
      reg.original[0].total_tonnage = Math.max(1, Math.round(rows[0].total_tonnage * 0.88))
      reg.originalSubmitted = shortDate(seededDay(orgId + '-reg-first-' + y, new Date(y, 0, 5), new Date(y, 1, 20)))
    }
    m.registrations.push(reg)
  })
  if (!m.registrations.length) return (_models[orgId] = m)

  const lastReg = m.registrations[m.registrations.length - 1]
  const lastYear = m.packaging[m.packaging.length - 1].year
  const lastPackaging = m.packaging.filter(function (s) { return s.year === lastYear })

  if (isScheme) {
    // D33 / D14: a member listed twice, or a leaver still in the packaging file.
    const s = lastPackaging[0]
    const member = s.rows[0].organisation_id
    if (hash(orgId + '-scheme-rule') % 2 === 0) {
      s.rows = s.rows.concat(clone(s.rows.filter(function (r) { return r.organisation_id === member })))
      m.deviations.push({ id: 'D33', ref: 'Schemes member checker', band: 'large', member: member })
    } else {
      const row = lastReg.rows.filter(function (r) { return r.organisation_id === member })[0]
      if (row && !row.leaver_code) { row.leaver_code = '01'; row.leaver_date = '31/03/' + lastReg.year }
      m.deviations.push({ id: 'D14', ref: 'REG Packaging functions q4', band: 'large', member: member })
    }
  } else {
    // D32: a subsidiary in the registration with no packaging data.
    if (sc.holding && hash(orgId + '-missing-sub') % 2 === 0) {
      const sub = units[units.length - 1].sub
      lastPackaging.forEach(function (s) { s.rows = s.rows.filter(function (r) { return r.subsidiary_id !== sub }) })
      m.deviations.push({ id: 'D32', ref: 'POM H1 Packaging data q4', band: 'large', subsidiary: sub })
    }
    for (let i = 0; i < RULES.length; i++) {
      const rule = RULES[(ruleStart + i) % RULES.length]
      if (rule.profile ? (i === 0 && opts.primaryOnly) : rule.plant(m, lastReg, lastPackaging)) {
        m.deviations.push({ id: rule.id, ref: rule.ref, band: rule.band })
        break
      }
    }
  }

  // D28: last year's July to December figures repeat January to June exactly.
  const earlier = m.packaging.filter(function (s) { return s.year === lastYear - 1 })
  if (!isScheme && earlier.length === 2 && hash(orgId + '-same-halves') % 9 === 0) {
    earlier[1].rows = clone(earlier[0].rows).map(function (r) { return Object.assign(r, { submission_period: earlier[1].code }) })
    m.deviations.push({ id: 'D28', ref: 'POM H1 Packaging data q4', band: 'small', year: lastYear - 1 })
  }

  // D31: last year's data was re-submitted, moving household weight to non-household.
  const amended = earlier[earlier.length - 1]
  if (amended && hasOlderYearResubmission(orgId, 'pd')) {
    const hh = amended.rows.filter(function (r) { return r.packaging_type === 'HH' })[0]
    if (hh) {
      amended.original = clone(amended.rows)
      const moved = Math.round(hh.packaging_material_weight * 0.3)
      hh.packaging_material_weight -= moved
      amended.rows.push(Object.assign({}, hh, { packaging_type: 'NH', packaging_material_weight: moved, ram_rag_rating: '' }))
      amended.originalSubmitted = amended.submitted
      amended.submitted = shortDate(seededDay(orgId + '-pd-amended', new Date(amended.year + 1, 3, 10), new Date(amended.year + 1, 8, 30)))
      m.deviations.push({ id: 'D31', ref: 'POM H2 Packaging data q5', band: 'large', year: amended.year, period: amended.half })
    }
  }

  // Last, so nothing above moves the year on year figure it sets.
  plantYearOnYear(m)

  return (_models[orgId] = m)
}

// ------------------------------------------
// Hand-set producers: files made from the comparison figures, so the file and
// the comparison always agree.
// ------------------------------------------

let _poc = null
function poc () {
  if (!_poc) _poc = JSON.parse(fs.readFileSync(POC, 'utf8'))
  return _poc
}
function pinnedComparison (orgId) {
  return poc().producers.filter(function (p) { return p.orgId === orgId })[0] || null
}

function buildPinned (orgId, rec) {
  const p = pinnedComparison(orgId)
  if (!p) return null
  const isScheme = !!rec && rec.typeLabel === 'Compliance scheme'
  const size = p.organisationSize === 'Small' ? 'S' : 'L'
  let units = rec ? unitsFor(rec, parseInt(rec.year, 10)) : []
  if (isScheme) units = units.filter(function (u) { return u.fixedSize === 'L' })
  if (!units.length) {
    const address = String(p.registeredAddress || '').split(', ')
    units = [{ id: orgId, sub: '', name: p.orgName, companyNumber: p.companyNumber || '', line1: address[0] || '', city: '', postcode: address[address.length - 1] || '', record: rec }]
  }
  const code = {}
  Object.keys(MATERIALS).forEach(function (c) { code[MATERIALS[c]] = c })
  const shares = units.map(function (u) { return 0.2 + (hash(u.id + '-share') % 1000) / 1000 })
  const shareSum = shares.reduce(function (a, b) { return a + b }, 0)
  function rowsFrom (summary, year, half) {
    let rows = []
    summary.filter(function (r) { return r.tonnage > 0 }).forEach(function (r) {
      let left = Math.round(r.tonnage * 1000)
      units.forEach(function (u, i) {
        // The last unit takes the remainder, so the file adds up to the comparison figure exactly.
        const kg = i === units.length - 1 ? left : Math.round(r.tonnage * 1000 * shares[i] / shareSum)
        left -= kg
        if (kg <= 0) return
        const hh = r.packagingType === 'Household'
        rows.push({ organisation_id: u.id, subsidiary_id: '', organisation_size: size, submission_period: periodCode(year, half), packaging_activity: 'SO', packaging_type: hh ? 'HH' : 'NH', packaging_class: hh ? 'P1' : 'P4', packaging_material: code[r.material] || 'OT', packaging_material_subtype: '', from_country: '', to_country: '', packaging_material_weight: kg, packaging_material_units: '', transitional_packaging_units: '', ram_rag_rating: '' })
      })
    })
    return rows
  }
  const yes = function (f, label) { return f[label] && f[label].value === 'Yes' }
  function regRows (fields, year) {
    return units.map(function (u, i) {
      const row = registrationRow(u, size, {}, year, fields['Total tonnage declared'].value * shares[i] / shareSum, 'IN')
      row.total_tonnage = Math.round(fields['Total tonnage declared'].value * shares[i] / shareSum)
      if (!isScheme) {
        row.turnover = (fields['Annual turnover'].value / 1e6).toFixed(2)
        row.packaging_activity_so = yes(fields, 'Sells under own brand') ? 'Primary' : 'No'
        row.packaging_activity_pf = yes(fields, 'Packer / filler') ? 'Secondary' : 'No'
        row.packaging_activity_im = yes(fields, 'Importer') ? 'Secondary' : 'No'
        row.packaging_activity_se = yes(fields, 'Distributor / seller') ? 'Secondary' : 'No'
        row.packaging_activity_om = yes(fields, 'Online marketplace') ? 'Secondary' : 'No'
      }
      return row
    })
  }
  return {
    orgId: orgId,
    orgName: p.orgName,
    companyNumber: p.companyNumber || '',
    typeLabel: rec ? rec.typeLabel : p.typeLabel,
    size: size,
    pinned: true,
    deviations: [],
    packaging: p.packaging.map(function (s) {
      const year = parseInt(s.year, 10)
      return { year: year, half: s.period, code: periodCode(year, s.period), label: s.periodLabel, ref: s.ref, status: s.status, submitted: s.submittedDate, rows: rowsFrom(s.rows, year, s.period), original: s.resubmission ? rowsFrom(s.resubmission.originalRows, year, s.period) : null }
    }),
    registrations: p.registration.map(function (s) {
      const year = parseInt(s.year, 10)
      return { year: year, ref: s.ref, status: s.status, submitted: s.submittedDate, rows: regRows(s.fields, year), original: s.resubmission ? regRows(s.resubmission.originalFields, year) : null }
    })
  }
}

// ------------------------------------------
// Files
// ------------------------------------------

function table (headers, rows) {
  return rows.map(function (r) { return headers.map(function (h) { return r[h] === undefined ? '' : String(r[h]) }) })
}

// version 1 is the first file of a re-submitted submission; anything else is the file as it stands.
function pick (submission, version) {
  return version === 1 && submission.original ? submission.original : submission.rows
}

// opts: { size: 'L' | 'S' (a scheme's two registrations), version, name }
function registrationFile (orgId, year, opts) {
  opts = opts || {}
  const m = build(orgId)
  if (!m || !m.registrations.length) return null
  year = parseInt(year, 10)
  // A hand-set producer's comparison data stops a year short; its latest file stands in.
  const reg = m.registrations.filter(function (s) { return s.year === year })[0] || (m.pinned ? m.registrations[m.registrations.length - 1] : null)
  if (!reg) return null
  const rows = pick(reg, opts.version).filter(function (r) { return !opts.size || r.organisation_size === opts.size })
  return { name: opts.name || ('organisation-details-' + orgId + '-' + reg.year + '.csv'), headers: REGISTRATION_HEADER, rows: table(REGISTRATION_HEADER, rows), rowCount: rows.length }
}

function packagingFile (orgId, dataYear, half, opts) {
  opts = opts || {}
  const m = build(orgId)
  if (!m) return null
  dataYear = parseInt(dataYear, 10)
  const sub = m.packaging.filter(function (s) { return s.year === dataYear && (!half || s.half === half) })[0]
  if (!sub) return null
  const rows = pick(sub, opts.version)
  return { name: opts.name || (orgId + '-' + dataYear + '_' + (m.size === 'S' ? 'small' : 'large') + '_' + sub.half + '_producer_POM.csv'), headers: PACKAGING_HEADER, rows: table(PACKAGING_HEADER, rows), rowCount: rows.length }
}

// The half a "January to June 2025" label names.
function halfOf (label) {
  const s = String(label || '')
  return s.indexOf('January to June') === 0 ? 'H1' : (s.indexOf('July to December') === 0 ? 'H2' : 'P0')
}

// key: registration "<year>[-L|-S][-v1]"; packaging "<dataYear>-<H1|H2|P0>[-v1]".
function fileByKey (kind, orgId, key, name) {
  // A link made without a name saves under the file's own name.
  if (name === kind + '.csv') name = null
  const parts = String(key || '').split('-')
  const version = parts[parts.length - 1] === 'v1' ? 1 : 0
  if (kind === 'registration') {
    return registrationFile(orgId, parts[0], { size: parts[1] === 'L' || parts[1] === 'S' ? parts[1] : null, version: version, name: name })
  }
  if (kind === 'packaging') {
    // A small producer's row can carry a half-year label; it has one file, for the whole year.
    return packagingFile(orgId, parts[0], parts[1], { version: version, name: name }) ||
      packagingFile(orgId, parts[0], 'P0', { version: version, name: name })
  }
  return null
}

function fileUrl (kind, orgId, key, name) {
  return '/generated-submission-files/' + kind + '/' + encodeURIComponent(orgId) + '/' + encodeURIComponent(key) + '/' + encodeURIComponent(name || (kind + '.csv'))
}

function toCsv (file) {
  const cell = function (v) { return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v }
  return [file.headers].concat(file.rows).map(function (r) { return r.map(cell).join(',') }).join('\n') + '\n'
}

// ------------------------------------------
// Comparison data: the one place kilograms become tonnes and £m becomes £
// ------------------------------------------

function summary (rows) {
  const out = {}
  rows.forEach(function (r) {
    const type = r.packaging_type === 'SP' ? '' : (HOUSEHOLD_TYPES.indexOf(r.packaging_type) !== -1 ? 'Household' : 'Non-household')
    const key = r.packaging_material + '|' + type
    out[key] = out[key] || { material: MATERIALS[r.packaging_material], packagingType: type, kg: 0 }
    out[key].kg += Number(r.packaging_material_weight)
  })
  return Object.keys(out).map(function (k) { return { material: out[k].material, packagingType: out[k].packagingType, tonnage: Math.round(out[k].kg / 100) / 10 } })
}

const STATUS = { Pending: 'Awaiting review', Granted: 'Accepted', Accepted: 'Accepted', Refused: 'Rejected', Rejected: 'Rejected', Queried: 'Queried', Cancelled: 'Cancelled' }

function fields (rows, m) {
  const head = rows[0]
  const any = function (col) { return rows.some(function (r) { return r[col] && r[col] !== 'No' }) ? 'Yes' : 'No' }
  return {
    'Annual turnover': { value: Math.round(parseFloat(head.turnover) * 1e6), unit: '£' },
    'Total tonnage declared': { value: rows.reduce(function (a, r) { return a + Number(r.total_tonnage) }, 0), unit: 't' },
    'Registration type': { value: m.typeLabel === 'Compliance scheme' ? 'Compliance scheme' : 'Individual producer', unit: null },
    'Organisation size': { value: head.organisation_size === 'S' ? 'Small' : 'Large', unit: null },
    'Sells under own brand': { value: any('packaging_activity_so'), unit: null },
    'Packer / filler': { value: any('packaging_activity_pf'), unit: null },
    'Importer': { value: any('packaging_activity_im'), unit: null },
    'Distributor / seller': { value: any('packaging_activity_se'), unit: null },
    'Online marketplace': { value: any('packaging_activity_om'), unit: null }
  }
}

// A producer in the shape lib/data-comparison-engine.js reads.
function comparison (orgId) {
  orgId = String(orgId)
  if (PINNED.indexOf(orgId) !== -1) return pinnedComparison(orgId)
  const m = build(orgId)
  if (!m || !m.registrations.length || !m.packaging.length) return null
  return {
    orgId: m.orgId,
    orgName: m.orgName,
    companyNumber: m.companyNumber,
    typeLabel: m.typeLabel,
    homeNation: { EN: 'England', NI: 'Northern Ireland', SC: 'Scotland', WS: 'Wales' }[postcodeNation(String(m.registeredAddress).split(', ').pop())],
    registeredAddress: m.registeredAddress,
    organisationSize: m.size === 'S' ? 'Small' : 'Large',
    packaging: m.packaging.map(function (s) {
      const rows = summary(s.rows)
      return {
        year: String(s.year),
        period: s.half,
        periodLabel: s.label,
        rows: rows,
        ref: s.ref,
        totalTonnage: Math.round(rows.reduce(function (a, r) { return a + r.tonnage }, 0) * 10) / 10,
        submittedDate: s.submitted,
        dueDate: s.due,
        status: STATUS[s.status] || 'Awaiting review',
        resubmission: s.original ? { originalSubmittedDate: s.originalSubmitted, originalRows: summary(s.original), rows: [] } : null
      }
    }),
    registration: m.registrations.map(function (s) {
      return {
        ref: s.ref,
        year: String(s.year),
        dataYear: String(s.year - 1),
        submittedDate: s.submitted,
        status: STATUS[s.status] || 'Awaiting review',
        fields: fields(s.rows, m),
        resubmission: s.original ? { originalSubmittedDate: s.originalSubmitted, originalFields: fields(s.original, m) } : null
      }
    })
  }
}

// Download links for both sides of a comparison, by the submission's reference.
function downloadFor (orgId, type, ref, version) {
  const m = build(orgId)
  if (!m) return null
  const v = version === 1 ? '-v1' : ''
  if (type === 'registration') {
    const reg = m.registrations.filter(function (s) { return s.ref === ref })[0]
    return reg ? fileUrl('registration', orgId, reg.year + v, registrationFile(orgId, reg.year).name) : null
  }
  const sub = m.packaging.filter(function (s) { return s.ref === ref })[0]
  return sub ? fileUrl('packaging', orgId, sub.year + '-' + sub.half + v, packagingFile(orgId, sub.year, sub.half).name) : null
}

module.exports = {
  PINNED: PINNED,
  PACKAGING_HEADER: PACKAGING_HEADER,
  REGISTRATION_HEADER: REGISTRATION_HEADER,
  producerIds: producerIds,
  typeLabelOf: typeLabelOf,
  build: build,
  comparison: comparison,
  registrationFile: registrationFile,
  packagingFile: packagingFile,
  fileByKey: fileByKey,
  fileUrl: fileUrl,
  downloadFor: downloadFor,
  halfOf: halfOf,
  toCsv: toCsv,
  registrationRef: registrationRef,
  hasRegistrationResubmission: hasRegistrationResubmission,
  hasOlderYearResubmission: hasOlderYearResubmission,
  previousRegistrationYears: previousRegistrationYears,
  previousPackagingPeriods: previousPackagingPeriods
}
