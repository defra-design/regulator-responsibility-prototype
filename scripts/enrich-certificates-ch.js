#!/usr/bin/env node
// ============================================
// ENRICH CERTIFICATES WITH REAL CH OFFICERS
// ============================================
//
// Reads certificates.json, fetches real officer names
// from the Companies House API, and updates signer/contact
// data so the prototype matches what users see on CH.
//
// Prerequisites: COMPANIES_HOUSE_API_KEY in .env
// Usage: node scripts/enrich-certificates-ch.js
// ============================================

require('./production-shape/guard')('scripts/enrich-certificates-ch.js')

var fs = require('fs')
var path = require('path')

// Load .env
require('dotenv').config({ path: path.join(__dirname, '..', '.env') })

var CERTS_PATH = path.join(__dirname, '..', 'app', 'data', 'certificates.json')
var API_KEY = process.env.COMPANIES_HOUSE_API_KEY || ''
var BASE_URL = 'https://api.company-information.service.gov.uk'
var DELAY_MS = 150 // delay between API calls to stay well under rate limit

// ============================================
// VALIDATION
// ============================================

if (!API_KEY || API_KEY === 'your_api_key_here') {
  console.error('ERROR: No valid COMPANIES_HOUSE_API_KEY found in .env')
  console.error('Register at https://developer.company-information.service.gov.uk/')
  process.exit(1)
}

// ============================================
// API HELPERS
// ============================================

function buildHeaders () {
  var encoded = Buffer.from(API_KEY + ':').toString('base64')
  return { Authorization: 'Basic ' + encoded }
}

function sleep (ms) {
  return new Promise(function (resolve) { setTimeout(resolve, ms) })
}

async function fetchJson (endpoint, retries) {
  if (retries === undefined) retries = 1

  try {
    var controller = new AbortController()
    var timeoutId = setTimeout(function () { controller.abort() }, 8000)

    var response = await fetch(BASE_URL + endpoint, {
      headers: buildHeaders(),
      signal: controller.signal
    })
    clearTimeout(timeoutId)

    if (response.status === 429) {
      // Rate limited — wait and retry
      if (retries > 0) {
        console.log('  Rate limited, waiting 30s...')
        await sleep(30000)
        return fetchJson(endpoint, retries - 1)
      }
      return { error: 'rate_limited' }
    }

    if (response.status === 404) return { error: 'not_found' }
    if (!response.ok) return { error: 'status_' + response.status }

    var body = await response.json()
    return { data: body }
  } catch (err) {
    clearTimeout(timeoutId)
    if (retries > 0) {
      await sleep(2000)
      return fetchJson(endpoint, retries - 1)
    }
    return { error: err.message }
  }
}

// ============================================
// OFFICER SELECTION
// ============================================

/**
 * Format CH name from "SURNAME, Forename Middle" to "Forename Surname"
 */
function formatChName (rawName) {
  if (!rawName) return null

  // CH format: "SURNAME, Forename" or sometimes just "Forename Surname"
  if (rawName.indexOf(',') !== -1) {
    var parts = rawName.split(',')
    var surname = parts[0].trim()
    var forenames = (parts[1] || '').trim()

    // Title case each word in the surname (CH often stores as all-caps)
    surname = surname.split(/[\s]+/).map(function (word) {
      if (!word) return word
      var lower = word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
      // Handle hyphenated parts
      lower = lower.replace(/-([a-z])/g, function (m, c) { return '-' + c.toUpperCase() })
      // Handle Mc/Mac prefixes
      lower = lower.replace(/^(Mc|Mac)([a-z])/, function (m, prefix, c) { return prefix + c.toUpperCase() })
      // Handle O' prefixes
      lower = lower.replace(/^(O')([a-z])/, function (m, prefix, c) { return prefix + c.toUpperCase() })
      return lower
    }).join(' ')

    // Take first forename only
    var firstName = forenames.split(' ')[0]
    if (!firstName) return surname

    // Title case first name
    firstName = firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase()

    return firstName + ' ' + surname
  }

  // Already in "Forename Surname" format
  return rawName
}

/**
 * Map CH officer_role to display label
 */
function formatRole (officerRole) {
  var roleMap = {
    'director': 'Director',
    'secretary': 'Company Secretary',
    'corporate-director': 'Director',
    'corporate-secretary': 'Company Secretary',
    'corporate-nominee-director': 'Director',
    'corporate-nominee-secretary': 'Company Secretary',
    'judicial-factor': 'Judicial Factor',
    'nominee-director': 'Director',
    'nominee-secretary': 'Company Secretary',
    'corporate-managing-officer': 'Managing Director',
    'managing-officer': 'Managing Director',
    'llp-member': 'Member',
    'llp-designated-member': 'Designated Member'
  }
  return roleMap[officerRole] || 'Director'
}

/**
 * Pick the best officer from a list of active officers.
 * Prefers directors, then company secretary, then any.
 * Among directors, picks the longest-serving.
 */
function pickBestOfficer (officers) {
  if (!officers || officers.length === 0) return null

  // Filter to active (no resigned_on)
  var active = officers.filter(function (o) { return !o.resigned_on })
  if (active.length === 0) return null

  // Prefer directors
  var directors = active.filter(function (o) {
    return o.officer_role && o.officer_role.indexOf('director') !== -1
  })

  if (directors.length > 0) {
    // Pick longest-serving (earliest appointed_on)
    directors.sort(function (a, b) {
      return (a.appointed_on || '9999').localeCompare(b.appointed_on || '9999')
    })
    return directors[0]
  }

  // Fall back to secretary
  var secretaries = active.filter(function (o) {
    return o.officer_role && o.officer_role.indexOf('secretary') !== -1
  })

  if (secretaries.length > 0) return secretaries[0]

  // Fall back to any active officer
  return active[0]
}

// ============================================
// EMAIL GENERATION
// ============================================

function generateEmail (name, orgName) {
  var parts = name.toLowerCase().split(' ')
  if (parts.length < 2) return parts[0] + '@' + slugify(orgName) + '.co.uk'
  var initial = parts[0][0]
  var surname = parts[parts.length - 1]
  return initial + '.' + surname + '@' + slugify(orgName) + '.co.uk'
}

function slugify (orgName) {
  return orgName.toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-ltd$|-limited$|-plc$|-uk$/, '')
    .slice(0, 25)
}

// ============================================
// COMPANY SEARCH (for compliance schemes)
// ============================================

async function searchCompanyNumber (companyName) {
  // Clean up the name for search — remove agency suffixes like "(EA)", "(SEPA)"
  var searchName = companyName
    .replace(/\s*\(EA\)\s*/g, '')
    .replace(/\s*\(SEPA\)\s*/g, '')
    .replace(/\s*\(NIEA\)\s*/g, '')
    .replace(/\s*\(NRW\)\s*/g, '')
    .trim()

  var result = await fetchJson('/search/companies?q=' + encodeURIComponent(searchName) + '&items_per_page=5')

  if (result.error || !result.data || !result.data.items || result.data.items.length === 0) {
    return null
  }

  // Find best match — prefer active companies with similar name
  var items = result.data.items.filter(function (item) {
    return item.company_status === 'active'
  })

  if (items.length === 0) items = result.data.items

  // Return the first match's company number
  return {
    companyNumber: items[0].company_number,
    companyName: items[0].title
  }
}

// ============================================
// MAIN
// ============================================

async function main () {
  console.log('Loading certificates.json...')
  var raw = fs.readFileSync(CERTS_PATH, 'utf8')
  var data = JSON.parse(raw)
  var certs = data.certificates

  var orgIds = Object.keys(certs)
  console.log('Total certificates: ' + orgIds.length)

  var stats = { updated: 0, skipped: 0, errors: 0, csUpdated: 0 }

  for (var i = 0; i < orgIds.length; i++) {
    var cert = certs[orgIds[i]]

    // Progress log
    if ((i + 1) % 50 === 0 || i === 0) {
      console.log('\nProcessing ' + (i + 1) + ' / ' + orgIds.length + '...')
    }

    // --- Handle compliance scheme: look up real company number ---
    if (cert.type === 'compliance-scheme') {
      console.log('  CS: ' + cert.orgName + ' — searching CH...')
      var searchResult = await searchCompanyNumber(cert.orgName)
      await sleep(DELAY_MS)

      if (searchResult) {
        console.log('    Found: ' + searchResult.companyName + ' (' + searchResult.companyNumber + ')')
        cert.companyNumber = searchResult.companyNumber
        stats.csUpdated++
      } else {
        console.log('    WARNING: No CH match for "' + cert.orgName + '"')
        stats.skipped++
        continue
      }
    }

    // --- Skip blank/invalid company numbers ---
    var chNum = (cert.companyNumber || '').trim()
    if (!chNum) {
      stats.skipped++
      continue
    }

    // --- Fetch officers ---
    var result = await fetchJson('/company/' + encodeURIComponent(chNum) + '/officers')
    await sleep(DELAY_MS)

    if (result.error) {
      if (result.error === 'not_found') {
        // Company not on CH — skip silently for overseas entities
        stats.skipped++
      } else {
        console.log('  ERROR fetching officers for ' + cert.orgName + ' (' + chNum + '): ' + result.error)
        stats.errors++
      }
      continue
    }

    var allOfficers = (result.data && result.data.items) || []
    var bestOfficer = pickBestOfficer(allOfficers)

    if (!bestOfficer) {
      console.log('  WARNING: No active officers for ' + cert.orgName + ' (' + chNum + ')')
      stats.skipped++
      continue
    }

    // --- Update cert with real officer data ---
    var formattedName = formatChName(bestOfficer.name)
    var formattedRole = formatRole(bestOfficer.officer_role)

    if (!formattedName) {
      stats.skipped++
      continue
    }

    // Update signer
    cert.signer.name = formattedName
    cert.signer.role = formattedRole

    // Update contact
    cert.contact.name = formattedName
    cert.contact.role = formattedRole
    cert.contact.email = generateEmail(formattedName, cert.orgName)

    stats.updated++
  }

  // --- Write back ---
  console.log('\n\nWriting updated certificates.json...')
  var output = JSON.stringify(data, null, 2)
  fs.writeFileSync(CERTS_PATH, output, 'utf8')

  console.log('\n========================================')
  console.log('DONE')
  console.log('========================================')
  console.log('Updated:   ' + stats.updated)
  console.log('CS found:  ' + stats.csUpdated + ' / 17')
  console.log('Skipped:   ' + stats.skipped)
  console.log('Errors:    ' + stats.errors)
  console.log('File size: ' + (Buffer.byteLength(output) / 1024).toFixed(1) + ' KB')
}

main().catch(function (err) {
  console.error('Fatal error:', err)
  process.exit(1)
})
