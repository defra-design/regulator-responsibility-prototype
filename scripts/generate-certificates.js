#!/usr/bin/env node
// ============================================
// GENERATE REALISTIC CERTIFICATES.JSON
// ============================================
//
// Reads the public register CSV and generates
// certificates.json with real org names for
// the v3 MVP CoC prototype.
//
// Usage: node scripts/generate-certificates.js
// ============================================

require('./production-shape/guard')('scripts/generate-certificates.js')

var fs = require('fs')
var path = require('path')

// ============================================
// CONFIG
// ============================================

var CSV_PATH = path.join(__dirname, '..', 'app', 'assets', 'Public_Register_Producers_23_March_2026.csv')
var OUTPUT_PATH = path.join(__dirname, '..', 'app', 'data', 'certificates.json')

var REVIEW_COUNT = 161
var COMPLETED_ACCEPTED = 49
var COMPLETED_CANCELLED = 19
var COMPLETED_COUNT = COMPLETED_ACCEPTED + COMPLETED_CANCELLED
var ACTIVE_COUNT = REVIEW_COUNT + COMPLETED_COUNT // 229
var CS_IN_ACTIVE = 14 // ~6% of active, proportional to 17/1665
var TARGET_CS_COUNT = 17
var TARGET_TOTAL = 1665

// Seed for deterministic "random" — simple LCG
var seed = 42
function seededRandom () {
  seed = (seed * 1664525 + 1013904223) & 0x7fffffff
  return seed / 0x7fffffff
}

function randomInt (min, max) {
  return Math.floor(seededRandom() * (max - min + 1)) + min
}

function pick (arr) {
  return arr[Math.floor(seededRandom() * arr.length)]
}

function shuffle (arr) {
  var a = arr.slice()
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(seededRandom() * (i + 1))
    var tmp = a[i]
    a[i] = a[j]
    a[j] = tmp
  }
  return a
}

// ============================================
// PARSE CSV
// ============================================

function parseCSV () {
  var raw = fs.readFileSync(CSV_PATH, 'utf8')
  var lines = raw.split('\n')

  // Lines 1-3 are metadata, line 4 is headers, data starts line 5
  var rows = []
  for (var i = 4; i < lines.length; i++) {
    var line = lines[i].trim()
    if (!line) continue

    // Simple CSV parse (handles quoted fields with commas)
    var fields = []
    var current = ''
    var inQuotes = false
    for (var j = 0; j < line.length; j++) {
      var ch = line[j]
      if (ch === '"') {
        inQuotes = !inQuotes
      } else if (ch === ',' && !inQuotes) {
        fields.push(current.trim())
        current = ''
      } else {
        current += ch
      }
    }
    fields.push(current.trim())

    rows.push({
      orgName: fields[0] || '',
      companiesHouseNumber: fields[1] || '',
      orgId: fields[3] || '',
      subsidiaryId: fields[4] || '',
      complianceScheme: fields[5] || '',
      size: fields[6] || '',
      country: fields[11] || '',
      subjectToObligations: (fields[13] || '').toLowerCase().indexOf('yes') !== -1,
      cancellationDate: fields[15] || ''
    })
  }

  return rows
}

// ============================================
// EXTRACT UNIQUE ORGS
// ============================================

function extractOrgs (rows) {
  // Get unique compliance scheme names
  var schemeNames = {}
  rows.forEach(function (r) {
    if (r.complianceScheme) {
      if (!schemeNames[r.complianceScheme]) {
        schemeNames[r.complianceScheme] = 0
      }
      schemeNames[r.complianceScheme]++
    }
  })

  // Sort by member count descending, take top 17
  var schemeList = Object.keys(schemeNames)
    .map(function (name) { return { name: name, count: schemeNames[name] } })
    .sort(function (a, b) { return b.count - a.count })
    .slice(0, TARGET_CS_COUNT)

  // Build CS operator records — use scheme name as org name, generate orgId
  var csOrgs = schemeList.map(function (s, idx) {
    return {
      orgName: s.name,
      orgId: String(900000 + idx),
      companyNumber: String(10000000 + randomInt(0, 9999999)).slice(0, 8),
      type: 'compliance-scheme',
      typeLabel: 'Compliance scheme',
      memberCount: s.count
    }
  })

  // Build set of CS operator orgIds to exclude from direct producers
  var csOrgIds = {}
  csOrgs.forEach(function (cs) { csOrgIds[cs.orgId] = true })

  // Build pool of unique eligible orgs (no subsidiary, not cancelled, not a CS operator)
  var eligible = {}
  rows.forEach(function (r) {
    if (r.subsidiaryId || r.cancellationDate || !r.orgName) return
    if (csOrgIds[r.orgId] || eligible[r.orgId]) return
    eligible[r.orgId] = {
      orgName: r.orgName,
      orgId: r.orgId,
      companyNumber: r.companiesHouseNumber,
      type: 'direct-producer',
      typeLabel: 'Direct producer',
      hasObligations: r.subjectToObligations
    }
  })

  // Split into obligations-first, then the rest
  var directProducers = []
  var noObligations = []
  Object.keys(eligible).forEach(function (id) {
    if (eligible[id].hasObligations) {
      directProducers.push(eligible[id])
    } else {
      noObligations.push(eligible[id])
    }
  })
  directProducers = directProducers.concat(noObligations)

  return { csOrgs: csOrgs, directProducers: directProducers }
}

// ============================================
// GENERATE MATERIALS
// ============================================

var MATERIAL_DEFS = {
  paper: { material: 'Paper / Card', minObl: 500, maxObl: 5000 },
  glass: { material: 'Glass', minObl: 200, maxObl: 3000 },
  aluminium: { material: 'Aluminium', minObl: 50, maxObl: 800 },
  steel: { material: 'Steel', minObl: 50, maxObl: 500 },
  plastic: { material: 'Plastic', minObl: 100, maxObl: 2000 },
  wood: { material: 'Wood', minObl: 20, maxObl: 300 }
}

var MATERIAL_KEYS = Object.keys(MATERIAL_DEFS)

function generateMaterials (opts) {
  var obligationMet = opts.obligationMet // true = all met, false = some not met, null = partial random
  var isCS = opts.isCS // compliance schemes have higher tonnages

  // Pick 3-6 materials
  var count = randomInt(3, 6)
  var keys = shuffle(MATERIAL_KEYS).slice(0, count)
  // Always include paper and plastic
  if (keys.indexOf('paper') === -1) keys[0] = 'paper'
  if (keys.indexOf('plastic') === -1) keys[1] = 'plastic'

  var materials = {}
  keys.forEach(function (key) {
    var def = MATERIAL_DEFS[key]
    var multiplier = isCS ? 3 : 1
    var obligation = randomInt(def.minObl * multiplier, def.maxObl * multiplier)
    // Round to nearest 5
    obligation = Math.round(obligation / 5) * 5

    var acquired
    if (obligationMet === true) {
      // Met: acquired >= obligation (slight surplus sometimes)
      acquired = obligation + randomInt(0, Math.floor(obligation * 0.05))
    } else if (obligationMet === false) {
      // Not met: at least one material short
      if (seededRandom() < 0.4) {
        // This material is short
        acquired = randomInt(Math.floor(obligation * 0.5), obligation - 1)
      } else {
        acquired = obligation
      }
    } else {
      // Partial — for not-submitted, random acquisition level
      var pct = opts.acquiredPercent !== undefined ? opts.acquiredPercent : randomInt(0, 100)
      acquired = Math.round(obligation * pct / 100)
    }

    // Round acquired to nearest 5
    acquired = Math.round(acquired / 5) * 5

    materials[key] = {
      material: def.material,
      obligationTonnes: obligation,
      acquiredTonnes: acquired
    }
  })

  return materials
}

// ============================================
// GENERATE CONTACT / SIGNER DATA
// ============================================

var FIRST_NAMES = ['James', 'Sarah', 'Michael', 'Emma', 'David', 'Rachel', 'Robert', 'Claire', 'Andrew', 'Helen', 'Peter', 'Fiona', 'Mark', 'Laura', 'Simon', 'Katherine', 'Thomas', 'Louise', 'Richard', 'Catherine', 'Daniel', 'Victoria', 'Paul', 'Jennifer', 'Christopher', 'Elizabeth', 'Jonathan', 'Rebecca', 'Matthew', 'Alexandra']
var LAST_NAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Taylor', 'Davies', 'Wilson', 'Evans', 'Thomas', 'Roberts', 'Walker', 'Wright', 'Robinson', 'Thompson', 'White', 'Hall', 'Clarke', 'Green', 'Lewis', 'Harris', 'Martin', 'Jackson', 'Wood', 'Turner', 'Scott', 'Cooper', 'Morris', 'Ward', 'Moore']
var ROLES = ['Director', 'Chief Executive', 'Compliance Manager', 'Environmental Manager', 'Managing Director', 'Operations Director', 'Head of Compliance', 'Company Secretary']
var AREA_CODES = ['020', '0121', '0131', '0141', '0151', '0161', '0113', '0117', '0118', '01onal']

function generateName () {
  return pick(FIRST_NAMES) + ' ' + pick(LAST_NAMES)
}

function generateEmail (name, orgName) {
  var parts = name.toLowerCase().split(' ')
  var initial = parts[0][0]
  var surname = parts[1]
  // Simplified domain from org name
  var domain = orgName.toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-ltd$|-limited$|-plc$|-uk$/, '')
    .slice(0, 25)
  return initial + '.' + surname + '@' + domain + '.co.uk'
}

function generatePhone () {
  var area = pick(AREA_CODES)
  if (area === '01onal') area = '01onal'.replace('onal', String(randomInt(200, 999)))
  return area + ' ' + String(randomInt(100, 999)) + ' ' + String(randomInt(1000, 9999))
}

function generateContact (orgName) {
  var name = generateName()
  return {
    name: name,
    role: pick(ROLES),
    email: generateEmail(name, orgName),
    phone: generatePhone()
  }
}

// ============================================
// DATE HELPERS
// ============================================

var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

function formatDate (d) {
  return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear()
}

function randomDate (startStr, endStr) {
  var start = new Date(startStr).getTime()
  var end = new Date(endStr).getTime()
  var t = start + seededRandom() * (end - start)
  return new Date(t)
}

function addDays (d, days) {
  var result = new Date(d.getTime())
  result.setDate(result.getDate() + days)
  return result
}

// ============================================
// REVIEWER NAMES
// ============================================

var REVIEWERS = ['Sarah Sheridan', 'James Walker', 'Emily Chen', 'David Wilson', 'Rachel Thompson', 'Mark Anderson']

// ============================================
// GENERATE CERTIFICATE RECORDS
// ============================================

function generateActiveCert (org, status) {
  var isCS = org.type === 'compliance-scheme'
  var isAccepted = status === 'accepted'
  var isCancelled = status === 'cancelled'
  var isReview = status === 'review'

  // Prototype opens 7 Dec 2026 — all submissions must be on or before that date
  // Spread submissions across mid-Oct to early Dec (realistic early-bird window)
  var submissionDate
  if (isAccepted || isCancelled) {
    // Completed certs were submitted earlier (mid-Oct to mid-Nov) to allow review time
    submissionDate = randomDate('2026-10-15', '2026-11-20')
  } else {
    // Review certs submitted more recently (mid-Nov to 7 Dec)
    submissionDate = randomDate('2026-11-15', '2026-12-07')
  }
  var signedDate = addDays(submissionDate, -randomInt(1, 3))

  var obligationMet
  if (isAccepted) {
    obligationMet = seededRandom() < 0.7 ? true : false // 70% met for accepted
  } else if (isCancelled) {
    obligationMet = seededRandom() < 0.3 ? true : false // 30% met for cancelled
  } else {
    // Review — mix
    obligationMet = seededRandom() < 0.55 ? true : false
  }

  var materials = generateMaterials({ obligationMet: obligationMet, isCS: isCS })
  var contact = generateContact(org.orgName)
  var signerName = seededRandom() < 0.6 ? contact.name : generateName()

  var cert = {
    orgId: org.orgId,
    orgName: org.orgName,
    type: org.type,
    typeLabel: org.typeLabel,
    companyNumber: org.companyNumber,
    complianceYear: '2026',
    submissionStatus: 'Submitted',
    submissionDate: formatDate(submissionDate),
    reviewStatus: isAccepted ? 'Accepted' : isCancelled ? 'Cancelled' : 'Pending',
    reviewDate: null,
    reviewedBy: null,
    assignedTo: null,
    signer: {
      name: signerName,
      personType: seededRandom() < 0.75 ? 'Approved person' : 'Delegated person',
      role: pick(ROLES),
      signedDate: formatDate(signedDate)
    },
    materials: materials,
    history: [{
      year: '2025',
      outcome: seededRandom() < 0.8 ? 'Met' : 'Not met',
      dateReviewed: formatDate(randomDate('2026-02-15', '2026-03-30')),
      reviewerName: pick(REVIEWERS)
    }],
    contact: contact
  }

  if (isAccepted || isCancelled) {
    // Review happened after submission but before 7 Dec 2026
    var reviewDate = addDays(submissionDate, randomInt(5, 15))
    // Cap at 6 Dec 2026
    var maxReview = new Date('2026-12-06')
    if (reviewDate > maxReview) reviewDate = maxReview
    cert.reviewDate = formatDate(reviewDate)
    cert.reviewedBy = pick(REVIEWERS)
  }

  return cert
}

function generateNotSubmittedCert (org) {
  var isCS = org.type === 'compliance-scheme'

  // Random acquisition level for obligation % spread
  // Weight towards lower values — most haven't submitted because they're behind
  var pctRoll = seededRandom()
  var acquiredPercent
  if (pctRoll < 0.25) {
    acquiredPercent = 0 // 25% at 0%
  } else if (pctRoll < 0.5) {
    acquiredPercent = randomInt(1, 30) // 25% at 1-30%
  } else if (pctRoll < 0.75) {
    acquiredPercent = randomInt(31, 70) // 25% at 31-70%
  } else if (pctRoll < 0.9) {
    acquiredPercent = randomInt(71, 95) // 15% at 71-95%
  } else {
    acquiredPercent = 100 // 10% at 100% (have PRNs but haven't submitted CoC)
  }

  var materials = generateMaterials({
    obligationMet: null,
    isCS: isCS,
    acquiredPercent: acquiredPercent
  })

  var contact = generateContact(org.orgName)

  return {
    orgId: org.orgId,
    orgName: org.orgName,
    type: org.type,
    typeLabel: org.typeLabel,
    companyNumber: org.companyNumber,
    complianceYear: '2026',
    submissionStatus: 'Not submitted',
    submissionDate: null,
    reviewStatus: 'Not submitted',
    reviewDate: null,
    reviewedBy: null,
    assignedTo: null,
    signer: {
      name: contact.name,
      personType: seededRandom() < 0.75 ? 'Approved person' : 'Delegated person',
      role: contact.role
    },
    materials: materials,
    contact: contact
  }
}



// ============================================
// MAIN
// ============================================

function main () {
  console.log('Parsing CSV...')
  var rows = parseCSV()
  console.log('  ' + rows.length + ' rows parsed')

  console.log('Extracting unique organisations...')
  var result = extractOrgs(rows)
  console.log('  ' + result.csOrgs.length + ' compliance scheme operators')
  console.log('  ' + result.directProducers.length + ' direct producers')

  // Shuffle direct producers for random assignment
  var shuffledDP = shuffle(result.directProducers)
  var shuffledCS = shuffle(result.csOrgs)

  // Assign orgs to tabs
  // Active: CS_IN_ACTIVE compliance schemes + rest direct producers
  var activeCS = shuffledCS.splice(0, CS_IN_ACTIVE)
  var activeDP = shuffledDP.splice(0, ACTIVE_COUNT - CS_IN_ACTIVE)
  var activeOrgs = shuffle(activeCS.concat(activeDP))

  // Remaining go to not-submitted — cap at target total
  var notSubmittedTarget = TARGET_TOTAL - ACTIVE_COUNT
  var notSubmittedOrgs = shuffle(shuffledCS.concat(shuffledDP)).slice(0, notSubmittedTarget)

  console.log('\nTab distribution:')
  console.log('  Active (review + completed): ' + activeOrgs.length)
  console.log('  Not submitted: ' + notSubmittedOrgs.length)
  console.log('  Total: ' + (activeOrgs.length + notSubmittedOrgs.length))

  // Generate certificates
  var certificates = {}

  // Active: first COMPLETED_ACCEPTED are accepted, next COMPLETED_CANCELLED are cancelled, rest are review
  for (var i = 0; i < activeOrgs.length; i++) {
    var status
    if (i < COMPLETED_ACCEPTED) {
      status = 'accepted'
    } else if (i < COMPLETED_COUNT) {
      status = 'cancelled'
    } else {
      status = 'review'
    }
    var cert = generateActiveCert(activeOrgs[i], status)
    certificates[cert.orgId] = cert
  }

  // Not submitted
  notSubmittedOrgs.forEach(function (org) {
    var cert = generateNotSubmittedCert(org)
    certificates[cert.orgId] = cert
  })

  // Count verification
  var allCerts = Object.values(certificates)
  var reviewCerts = allCerts.filter(function (c) { return c.reviewStatus === 'Pending' })
  var completedCerts = allCerts.filter(function (c) { return c.reviewStatus === 'Accepted' || c.reviewStatus === 'Cancelled' })
  var notSubmittedCerts = allCerts.filter(function (c) { return c.submissionStatus === 'Not submitted' })
  var csCerts = allCerts.filter(function (c) { return c.type === 'compliance-scheme' })
  var dpCerts = allCerts.filter(function (c) { return c.type === 'direct-producer' })

  console.log('\nGenerated certificates:')
  console.log('  Total: ' + allCerts.length)
  console.log('  Awaiting review: ' + reviewCerts.length)
  console.log('  Completed: ' + completedCerts.length + ' (' + completedCerts.filter(function (c) { return c.reviewStatus === 'Accepted' }).length + ' accepted, ' + completedCerts.filter(function (c) { return c.reviewStatus === 'Cancelled' }).length + ' cancelled)')
  console.log('  Not submitted: ' + notSubmittedCerts.length)
  console.log('  Compliance schemes: ' + csCerts.length)
  console.log('  Direct producers: ' + dpCerts.length)

  // Write output
  var output = JSON.stringify({ certificates: certificates }, null, 2)
  fs.writeFileSync(OUTPUT_PATH, output, 'utf8')
  console.log('\nWritten to ' + OUTPUT_PATH)
  console.log('File size: ' + (Buffer.byteLength(output) / 1024).toFixed(1) + ' KB')
}

main()
