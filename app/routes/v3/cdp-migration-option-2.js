// ============================================
// CDP MIGRATION — OPTION 2: CSoC TEMPLATE, NO ALLOCATION
// ============================================
//
// Option 2 moves each section onto the certificates and statements of
// compliance page template, without allocation. Its first page is the
// certificates list itself, copied from certificates-of-compliance/main/.
//
// The list reads the same data as main, through main's own helper, so the two
// cannot count differently. Only the links change: every row that would open a
// main/ page opens the option-2 page of the same name instead, so a walkthrough
// never drops out of the option.
//
// Load order: main's helper is filled in when registerMainCocRoutes runs, so
// this file must register after it in app/routes/v3/index.js (it does). The
// helper is only called at request time, by which point both have registered.
//
// Session: the list reads main's `mvp-coc-*` keys — accepting a certificate in
// main shows here. Option 2 has no actions of its own yet. When they are ported
// in, give them their own session prefix so the option stays isolated.
//
// Exports: registerCdpMigrationOption2Routes
// ============================================

var mainCoc = require('./main-coc')
var allSubmissions = require('../../data/submissions.json')

var version = 'v3'
var BASE = '/cdp-migration/option-2'
var VIEW = version + BASE

var MAIN_PAGES = '/certificates-of-compliance/main/'
var OPTION_PAGES = BASE + '/certificates-of-compliance/'

function repointRows (rows) {
  return (rows || []).map(function (row) {
    if (!row.viewUrl) return row
    return Object.assign({}, row, { viewUrl: row.viewUrl.replace(MAIN_PAGES, OPTION_PAGES) })
  })
}

// ============================================
// REGISTRATION / APPROVED PERSONS / PACKAGING DATA
// ============================================
//
// The other three sections on the certificates template. Same page shape as
// the certificates list — search, a type sub-navigation, status tabs — but
// each reads its own section's data and its own status vocabulary, and none
// of them carries allocation: no "Assigned to me" tab, no "Assigned to"
// column, no assign actions. That is what makes this option 2 rather than
// option 3.
//
// The pool and the row fields are the ones the allocation mirrors under
// app/views/v3/caseworking/ already established, minus the allocation stamp:
//   registration     submissions.json, keyed by refNumber
//   approved persons the persons[] on each record, keyed by person id
//   packaging data   submissions.json read through its packaging fields
//
// Read-only, so there is no session prefix here. When accept / reject
// actions are ported in, give them one (the certificates list above still
// reads main's `mvp-coc-*` keys).

// Registration and packaging data are both submitted by an organisation
// classified as a producer or a scheme. Records carrying a registration-stage
// org type ("Companies House Company", "Sole Trader") describe how the
// organisation was identified, not a producer classification.
var PRODUCER_TYPE_LABELS = ['Compliance scheme', 'Large producer', 'Small producer']

// Registration's sub-navigation splits BOTH producer types by size, so its
// four values no longer map straight onto typeLabel. Because the
// sub-navigation answers "what type is this", the list carries no
// Registration type column.
//
// Direct producers split on typeLabel. Compliance schemes split on the two
// submissions each scheme makes — see loadSchemeSubmissions.
//
// Registration only. Packaging data keeps the two-way split, so the two pages
// deliberately differ here.
var REGISTRATION_SUB_NAV = {
  'large-producer': 'Large producer',
  'small-producer': 'Small producer',
  'compliance-scheme-large': 'Compliance scheme',
  'compliance-scheme-small': 'Compliance scheme'
}

// Schemes had one sub-navigation value before the size split. An old link
// carrying it lands on the Large lane, rather than falling through to the
// 'large-producer' default — a direct producer is a different type altogether.
var LEGACY_SUB_NAV = {
  'compliance-scheme': 'compliance-scheme-large'
}

// Admin/Basic user person records are account roles the organisation sets up
// for itself, not applications a regulator decides.
var APPLICATION_TYPE_LABELS = ['Approved person', 'Delegated person']

// Registration statuses are Pending, Queried, Granted, Refused — distinct from
// the Pending / Accepted / Rejected the other two sections use.
var REGISTRATION_TAG_CLASSES = {
  'Pending': 'govuk-tag--blue',
  'Queried': 'govuk-tag--purple',
  'Granted': 'govuk-tag--green',
  'Refused': 'govuk-tag--red',
  'Cancelled': 'govuk-tag--yellow',
  // An organisation whose registration for this cycle has not arrived yet
  // — small producers before the 1 April window, and any scheme that has
  // not filed. No status tab matches it, so it only appears in a search
  // result. Grey, as "Not submitted" is everywhere else in the prototype.
  'Not submitted': 'govuk-tag--grey'
}

// The five the list has a tab for. "Not submitted" is deliberately absent —
// it is the absence of a submission, not a state one can be in.
var REGISTRATION_TAB_STATUSES = ['Pending', 'Queried', 'Granted', 'Refused', 'Cancelled']

var REVIEW_TAG_CLASSES = {
  'Pending': 'govuk-tag--blue',
  'Accepted': 'govuk-tag--teal',
  'Rejected': 'govuk-tag--red'
}

function toIsoDate (value) {
  if (!value) return ''
  var d = new Date(value)
  if (isNaN(d.getTime())) return ''
  var y = d.getFullYear()
  var m = String(d.getMonth() + 1).padStart(2, '0')
  var day = String(d.getDate()).padStart(2, '0')
  return y + '-' + m + '-' + day
}

function producerTypeFor (sub) {
  var t = Array.isArray(sub.type) ? sub.type[0] : sub.type
  return t === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
}

// Every tab sorts by date, newest first — the most recent submission is the one
// a regulator is most likely to be acting on, and it matches the certificates
// list, which has always opened newest-first.
//
// The date column's aria-sort="descending" must agree with this: MoJ's sortable
// table honours that attribute on init rather than re-sorting, so a mismatch
// would show a descending arrow over ascending rows.
//
// Ties on the same date fall back to organisation name, A to Z. A row with no
// date sorts last either way.
function newestFirst (isoKey, nameKey) {
  return function (a, b) {
    var dateA = a[isoKey] || ''
    var dateB = b[isoKey] || ''
    if (dateA !== dateB) return dateB.localeCompare(dateA)
    return String(a[nameKey] || '').localeCompare(String(b[nameKey] || ''))
  }
}

function buildTab (data) {
  return { data: data, count: data.length }
}

function normaliseTab (value, allowed, fallback) {
  return allowed.indexOf(value) !== -1 ? value : fallback
}

// Substring match on the fields the section's search results table shows.
function filterBy (records, searchTerm, fields) {
  if (!searchTerm) return []
  var q = searchTerm.toLowerCase()
  return records.filter(function (record) {
    return fields.some(function (field) {
      return String(record[field] || '').toLowerCase().indexOf(q) !== -1
    })
  })
}

function loadRegistrations () {
  return allSubmissions
    .filter(function (s) { return PRODUCER_TYPE_LABELS.indexOf(s.typeLabel) !== -1 })
    .map(function (s) {
      var status = s.registrationStatus || 'Pending'
      return Object.assign({}, s, {
        producerType: producerTypeFor(s),
        registrationStatus: status,
        displayStatus: status,
        displayStatusClass: REGISTRATION_TAG_CLASSES[status] || 'govuk-tag--blue',
        submissionDateIso: toIsoDate(s.date)
      })
    })
}

// A scheme registers twice — once covering its large producers, once its
// small — and the two are decided separately. The sub-navigation splits them,
// so one row is one scheme's submission for one size, read from
// largeProducerSubmissions / smallProducerSubmissions.
//
// A cancelled scheme is the exception. The cancellation is its own parent
// record: it repeats the live scheme's organisation, carries a -C reference,
// and holds the same two nested submissions as the live record. Expanding
// those would list the scheme twice under Pending. So a cancelled parent is
// rendered as itself, and only in the Large lane — its reference and
// re-submission status are what the Cancelled tab exists to show, and the
// cancellation applies to the scheme rather than to one of the two sizes.
function loadSchemeSubmissions (size) {
  var rows = []
  allSubmissions.forEach(function (scheme) {
    if (scheme.typeLabel !== 'Compliance scheme') return

    if (scheme.registrationStatus === 'Cancelled') {
      if (size === 'large') rows.push(schemeRow(scheme, scheme))
      return
    }

    var key = size === 'large' ? 'largeProducerSubmissions' : 'smallProducerSubmissions'
    ;(scheme[key] || []).forEach(function (submission) {
      rows.push(Object.assign(schemeRow(scheme, submission), { size: size }))
    })
  })
  return rows
}

// One scheme submission as a row, in the shape loadRegistrations produces.
// The nested submission carries its own reference, date and status; the
// organisation name comes from the scheme.
function schemeRow (scheme, submission) {
  var status = submission.registrationStatus || 'Pending'
  return Object.assign({}, submission, {
    orgName: scheme.orgName,
    producerType: 'compliance-scheme',
    registrationStatus: status,
    displayStatus: status,
    displayStatusClass: REGISTRATION_TAG_CLASSES[status] || 'govuk-tag--blue',
    submissionDateIso: toIsoDate(submission.date)
  })
}

// The sub-navigation's four lanes, by the label each one shows.
var SUB_NAV_LABELS = {
  'large-producer': 'Direct producers: Large',
  'small-producer': 'Direct producers: Small',
  'compliance-scheme-large': 'Compliance schemes: Large',
  'compliance-scheme-small': 'Compliance schemes: Small'
}

// Search runs across every lane, not only the one being viewed. A reference
// number is an exact identifier, so a search scoped to the current lane missed
// three times out of four and answered "check the spelling" — when the
// spelling was right and the submission was one lane over. Each row carries
// the lane it came from, because a result can sit outside the list on screen.
function allRegistrations () {
  var rows = []
  Object.keys(SUB_NAV_LABELS).forEach(function (lane) {
    scopedRegistrations(lane).forEach(function (row) {
      rows.push(Object.assign({}, row, { lane: lane, laneLabel: SUB_NAV_LABELS[lane] }))
    })
  })
  return rows
}

// Each field matches the way the reader means it, which a plain substring
// search over all three does not.
//
// An organisation ID is an exact value. Matched as a substring it pulled in
// every reference number that happened to carry the same run of digits: a
// search for 565758 returned four organisations, three of them only because
// R26EP5455565758 and R26EP5556575859 contain those digits.
//
// A reference matches on its start, not anywhere inside it, so a reference
// still finds its own cancellations — R25EP4567823456 brings back
// R25EP4567823456-C2, which is the row a reader wants beside it.
//
// An organisation name stays a substring: that is how anyone searches a name.
//
// filterBy is left alone — approved persons and packaging data share it, and
// neither carries a reference number for this to bite on.
function searchRegistrations (rows, searchTerm) {
  if (!searchTerm) return []
  var q = searchTerm.toLowerCase()
  return rows.filter(function (row) {
    return String(row.orgName || '').toLowerCase().indexOf(q) !== -1 ||
      String(row.orgId || '').toLowerCase() === q ||
      String(row.refNumber || '').toLowerCase().indexOf(q) === 0
  })
}

// Direct producers scope by typeLabel, schemes by submission size.
function scopedRegistrations (producerType) {
  var SCHEME_PREFIX = 'compliance-scheme-'
  if (producerType.indexOf(SCHEME_PREFIX) === 0) {
    return loadSchemeSubmissions(producerType.slice(SCHEME_PREFIX.length))
  }

  var typeLabel = REGISTRATION_SUB_NAV[producerType]
  return loadRegistrations().filter(function (r) { return r.typeLabel === typeLabel })
}

// ============================================
// REGISTRATION DETAILS AND DECISIONS
// ============================================
//
// Option 2 keeps its own session bag, so granting a registration here does
// not move a row in the allocation mirror (mr3-*) or anywhere else.
var REG_SESSION = {
  STATUS_OVERRIDES: 'o2r-status-overrides',
  GRANT_SUCCESS: 'o2r-grant-success',
  QUERY_SUCCESS: 'o2r-query-success',
  REFUSE_SUCCESS: 'o2r-refuse-success'
}

var REG_LIST_URL = '/' + version + BASE + '/registration/index'
var REG_DETAILS_BASE = '/' + version + BASE + '/registration'

// A row is either a top-level record (direct producer) or one of a scheme's
// two nested submissions. Look top level first: a cancelled scheme's parent
// holds the same nested references as the live record, and the top-level
// match is the row the list actually rendered.
function findRegistrationByRef (refNumber, size) {
  if (!refNumber) return null
  var match = null

  // A scheme's parent record and its large-producer submission can share a
  // reference, and the parent carries the whole year's fees. So when the row
  // came from a scheme lane, resolve that lane's submission first — otherwise
  // the page shows the year's total where one submission's fees belong.
  if (size === 'large' || size === 'small') {
    var key = size === 'large' ? 'largeProducerSubmissions' : 'smallProducerSubmissions'
    allSubmissions.forEach(function (scheme) {
      if (match || scheme.typeLabel !== 'Compliance scheme') return
      ;(scheme[key] || []).forEach(function (nested) {
        if (match || nested.refNumber !== refNumber) return
        match = {
          record: Object.assign({}, nested, { orgName: scheme.orgName }),
          typeLabel: scheme.typeLabel
        }
      })
    })
    if (match) return match
  }

  allSubmissions.forEach(function (record) {
    if (match || PRODUCER_TYPE_LABELS.indexOf(record.typeLabel) === -1) return
    if (record.refNumber === refNumber) match = { record: record, typeLabel: record.typeLabel }
  })
  if (match) return match

  allSubmissions.forEach(function (scheme) {
    if (match || scheme.typeLabel !== 'Compliance scheme') return
    ;['largeProducerSubmissions', 'smallProducerSubmissions'].forEach(function (key) {
      ;(scheme[key] || []).forEach(function (nested) {
        if (match || nested.refNumber !== refNumber) return
        match = {
          record: Object.assign({}, nested, { orgName: scheme.orgName }),
          typeLabel: scheme.typeLabel
        }
      })
    })
  })
  return match
}

function getStatusOverrides (req) {
  return req.session.data[REG_SESSION.STATUS_OVERRIDES] || {}
}

function applyStatusOverride (req, refNumber, status, reason) {
  var bag = getStatusOverrides(req)
  var user = req.session.data.currentUser || {}
  var now = new Date()
  bag[refNumber] = {
    status: status,
    reason: reason || null,
    actionedBy: user.name || user.roleLabel || 'You',
    stamp: now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) +
      ' at ' + now.toTimeString().slice(0, 5)
  }
  req.session.data[REG_SESSION.STATUS_OVERRIDES] = bag
}

// A decision taken on the details page has to move the row between tabs on
// the list, so both read the same bag.
function withStatusOverrides (rows, req) {
  var bag = getStatusOverrides(req)
  return rows.map(function (row) {
    var override = bag[row.refNumber]
    if (!override) return row
    return Object.assign({}, row, {
      registrationStatus: override.status,
      displayStatus: override.status,
      displayStatusClass: REGISTRATION_TAG_CLASSES[override.status] || 'govuk-tag--blue',
      actionedBy: override.actionedBy,
      actionVerb: override.status,
      actionStamp: override.stamp,
      actionReason: override.reason
    })
  })
}

function formatAmount (value) {
  return Number(value || 0).toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })
}

// Formats onto a copy. These records come straight from the required JSON,
// so formatting in place would leak into every other page in the process.
function withFormattedFees (submission) {
  var formatted = submission

  // The live service's grouped table, with units and a subsidiary group.
  if (submission.feeBreakdown) {
    var breakdown = JSON.parse(JSON.stringify(submission.feeBreakdown))
    ;(breakdown.groups || []).forEach(function (group) {
      ;(group.items || []).forEach(function (item) {
        item.formattedAmount = formatAmount(item.amount)
      })
    })
    breakdown.formattedSubTotal = formatAmount(breakdown.subTotal)
    breakdown.formattedTotalOutstanding = formatAmount(breakdown.totalOutstanding)
    formatted = Object.assign({}, formatted, { feeBreakdown: breakdown })
  }

  if (!submission.registrationFees) return formatted
  var fees = JSON.parse(JSON.stringify(submission.registrationFees))
  if (fees.applicationFee) {
    fees.applicationFee.formattedTotal = formatAmount(fees.applicationFee.total)
    ;(fees.applicationFee.breakdown || []).forEach(function (item) {
      item.formattedAmount = formatAmount(item.amount)
    })
  }
  if (fees.lateFees) fees.lateFees.formattedTotal = formatAmount(fees.lateFees.total)
  fees.formattedSubTotal = formatAmount(fees.subTotal)
  fees.formattedTotalOutstanding = formatAmount(fees.totalOutstanding)
  // Spread from `formatted`, not `submission` — the fee-breakdown formatting
  // above is on the copy, and spreading from the original would discard it.
  return Object.assign({}, formatted, { registrationFees: fees })
}

// No record holds an organisation details file, so the row points at the
// sample the repo already serves for that producer size — a name on the page
// that downloads something real, rather than a generated one that does not.
var ORG_DETAILS_FILES = {
  'Large producer': 'sample-registration.csv',
  'Small producer': 'sample-registration-small-producer.csv',
  'Compliance scheme': 'sample-registration.csv'
}

function loadPackagingData () {
  return allSubmissions
    .filter(function (s) { return PRODUCER_TYPE_LABELS.indexOf(s.typeLabel) !== -1 })
    .map(function (s) {
      // packagingStatus first, then the generic status field — the same
      // fallback the v1 packaging-data list uses.
      var status = s.packagingStatus || s.status || 'Pending'
      return Object.assign({}, s, {
        producerType: producerTypeFor(s),
        packagingStatus: status,
        displayStatus: status,
        displayStatusClass: REVIEW_TAG_CLASSES[status] || 'govuk-tag--blue',
        submissionDateIso: toIsoDate(s.date)
      })
    })
}

// ============================================
// PACKAGING DATA DETAILS AND DECISIONS
// ============================================
//
// Option 2 keeps its own session bag, so accepting a submission here does not
// move a row in the packaging data allocation mirror (pd3-*) or in v1.
var PD_SESSION = {
  STATUS_OVERRIDES: 'o2p-status-overrides',
  ACCEPT_SUCCESS: 'o2p-accept-success',
  REJECT_SUCCESS: 'o2p-reject-success'
}

var PD_LIST_URL = '/' + version + BASE + '/packaging-data/index'
var PD_DETAILS_BASE = '/' + version + BASE + '/packaging-data'

// Every packaging row carries its own reference and all 155 are distinct, so
// one query parameter identifies a submission — no lane hint needed, unlike
// registration, where a scheme's nested submissions share a reference.
function findPackagingByRef (refNumber) {
  if (!refNumber) return null
  var match = null
  loadPackagingData().forEach(function (row) {
    if (!match && row.refNumber === refNumber) match = row
  })
  return match
}

function getPackagingOverrides (req) {
  return req.session.data[PD_SESSION.STATUS_OVERRIDES] || {}
}

function applyPackagingOverride (req, refNumber, status, reason, resubmission) {
  var bag = getPackagingOverrides(req)
  var user = req.session.data.currentUser || {}
  var now = new Date()
  bag[refNumber] = {
    status: status,
    reason: reason || null,
    resubmissionRequired: resubmission || null,
    actionedBy: user.name || user.roleLabel || 'You',
    stamp: now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) +
      ' at ' + now.toTimeString().slice(0, 5)
  }
  req.session.data[PD_SESSION.STATUS_OVERRIDES] = bag
}

// A decision taken on the details page has to move the row between tabs on
// the list, so both read the same bag.
function withPackagingOverrides (rows, req) {
  var bag = getPackagingOverrides(req)
  return rows.map(function (row) {
    var override = bag[row.refNumber]
    if (!override) return row
    return Object.assign({}, row, {
      packagingStatus: override.status,
      displayStatus: override.status,
      displayStatusClass: REVIEW_TAG_CLASSES[override.status] || 'govuk-tag--blue',
      actionedBy: override.actionedBy,
      actionVerb: override.status,
      actionStamp: override.stamp,
      actionReason: override.reason,
      resubmissionRequired: override.resubmissionRequired
    })
  })
}

// No record holds a packaging data file, so Download serves the published
// example file for that producer size — a real CSV behind the name the page
// shows. Same approach as ORG_DETAILS_FILES on registration.
var PACKAGING_EXAMPLE_FILES = {
  'Large producer': 'example-2025-large-producer.csv',
  'Small producer': 'example-2025-small-producer.csv',
  'Compliance scheme': 'example-2025-compliance-scheme.csv'
}

var PACKAGING_SIZE_TOKENS = {
  'Large producer': 'large',
  'Small producer': 'small',
  'Compliance scheme': 'cs'
}

// The live service names the file two different ways, by organisation type:
//   direct producer    <orgId>-<year>_<size>_<half>_producer_POM.csv
//                      "170520-2026_large_H1_producer_POM.csv"
//   compliance scheme  POM_CS_<SCHEME>_<year>P<n>.csv
//                      "POM_CS_VALPAK_2024P1.csv"
// (screenshots, 15 and 18 September 2026.) The scheme token is the name with
// its company suffix and spaces dropped — VALPAK LIMITED becomes VALPAK.
//
// A full-year period has no half, and neither screenshot shows one, so "full"
// stands in on both shapes until someone can check a real file.
function packagingHalf (period) {
  if (period.indexOf('January to June') === 0) return 'H1'
  if (period.indexOf('July to December') === 0) return 'H2'
  return 'full'
}

function schemeToken (orgName) {
  return String(orgName || '')
    .toUpperCase()
    .replace(/\b(LIMITED|LTD|PLC)\b/g, '')
    .replace(/[^A-Z0-9]/g, '')
}

function packagingFileName (row) {
  var period = String(row.SubmissionPeriod || '')
  var yearMatch = period.match(/(20\d\d)/)
  var year = yearMatch ? yearMatch[1] : (row.year || '')
  var half = packagingHalf(period)

  if (row.typeLabel === 'Compliance scheme') {
    var part = half === 'H1' ? 'P1' : (half === 'H2' ? 'P2' : 'full')
    return 'POM_CS_' + schemeToken(row.orgName) + '_' + year + part + '.csv'
  }

  return row.orgId + '-' + year + '_' + (PACKAGING_SIZE_TOKENS[row.typeLabel] || 'large') +
    '_' + half + '_producer_POM.csv'
}

// The live service shows a 12-hour time — "9:44am on 09 July 2026" — where the
// data holds "10:55:51".
function formatSubmittedStamp (row) {
  if (!row.time || !row.date) return row.date || ''
  var parts = String(row.time).split(':')
  var hour24 = Number(parts[0])
  if (isNaN(hour24)) return row.date
  var hour12 = hour24 % 12 || 12
  var suffix = hour24 >= 12 ? 'pm' : 'am'
  return hour12 + ':' + (parts[1] || '00') + suffix + ' on ' + row.date
}

// ============================================
// APPROVED AND DELEGATED PEOPLE — DETAILS AND DECISIONS
// ============================================
//
// Option 2 keeps its own session bag, so accepting an application here does
// not move a row in the enrolment allocation mirror (ap3-*), in option 3
// (cdp-ap-*) or in v1.
var AP_SESSION = {
  STATUS_OVERRIDES: 'o2a-status-overrides',
  ACCEPT_SUCCESS: 'o2a-accept-success',
  REJECT_SUCCESS: 'o2a-reject-success'
}

var AP_LIST_URL = '/' + version + BASE + '/approved-persons/index'
var AP_DETAILS_BASE = '/' + version + BASE + '/approved-persons'

function getApplicationOverrides (req) {
  return req.session.data[AP_SESSION.STATUS_OVERRIDES] || {}
}

function applyApplicationOverride (req, personId, status, reason) {
  var bag = getApplicationOverrides(req)
  var user = req.session.data.currentUser || {}
  var now = new Date()
  bag[personId] = {
    status: status,
    reason: reason || null,
    actionedBy: user.name || user.roleLabel || 'You',
    stamp: now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) +
      ' at ' + now.toTimeString().slice(0, 5)
  }
  req.session.data[AP_SESSION.STATUS_OVERRIDES] = bag
}

// A person's application with this session's decision laid over it.
function withApplicationOverride (person, bag) {
  var override = bag[person.id]
  var status = (override && override.status) || person.applicationStatus || 'Pending'
  return Object.assign({}, person, {
    status: status,
    displayStatusClass: REVIEW_TAG_CLASSES[status] || 'govuk-tag--blue',
    actionedBy: override ? override.actionedBy : null,
    actionStamp: override ? override.stamp : null,
    actionReason: override ? override.reason : null
  })
}

// Approved person before delegated person, wherever people are listed.
function byApplicationType (a, b) {
  return APPLICATION_TYPE_LABELS.indexOf(a.type) - APPLICATION_TYPE_LABELS.indexOf(b.type)
}

// A request's status, from its people's. Anyone still waiting keeps the whole
// request Pending, so a request never leaves the queue half decided.
function requestStatus (people) {
  var statuses = people.map(function (p) { return p.status })
  if (statuses.indexOf('Pending') !== -1) return 'Pending'
  if (statuses.indexOf('Rejected') !== -1) return 'Rejected'
  return 'Accepted'
}

// One row per REQUEST, as on the live service: an organisation's enrolment
// request, holding an approved person, a delegated person, or both.
//
// The data holds people, not requests, so a request is rebuilt from them: an
// organisation's people who are still pending in the data make up its open
// request, and the ones already decided make up an earlier one. Decisions
// taken in this session are laid over afterwards and do not regroup anyone —
// accepting the approved person leaves them in the same request as the
// delegated person still waiting.
//
// Live records are read before cancelled ones, and a request whose people
// have already been seen is skipped. A cancelled registration repeats the live
// record's people under a -C reference, and two organisations are held on two
// records each, so without this the same people would be listed twice.
function loadRequests (req) {
  var bag = req ? getApplicationOverrides(req) : {}
  var records = allSubmissions.filter(function (r) { return r.registrationStatus !== 'Cancelled' })
    .concat(allSubmissions.filter(function (r) { return r.registrationStatus === 'Cancelled' }))
  var seen = {}
  var requests = []

  records.forEach(function (record) {
    var buckets = { open: [], decided: [] }
    ;(record.persons || []).forEach(function (person) {
      if (APPLICATION_TYPE_LABELS.indexOf(person.type) === -1) return
      if (seen[person.id]) return
      seen[person.id] = true
      var bucket = (person.applicationStatus || 'Pending') === 'Pending' ? 'open' : 'decided'
      buckets[bucket].push(person)
    })

    ;['open', 'decided'].forEach(function (bucket) {
      var people = buckets[bucket].slice().sort(byApplicationType).map(function (p) {
        return withApplicationOverride(p, bag)
      })
      if (!people.length) return

      // The request is dated by its most recent application.
      var latest = people.reduce(function (acc, p) {
        var iso = toIsoDate(p.applicationDate)
        return iso > acc.iso ? { iso: iso, text: p.applicationDate } : acc
      }, { iso: '', text: '' })
      var status = requestStatus(people)

      requests.push({
        id: people[0].id,
        organisation: record.orgName,
        submissionId: record.orgId,
        record: record,
        people: people,
        types: people.map(function (p) { return p.type }).filter(function (t, i, all) {
          return all.indexOf(t) === i
        }),
        personNames: people.map(function (p) { return p.name }).join(' '),
        // Sorting the Type column puts multiple applications together, then
        // single ones by type.
        typeSortValue: (people.length > 1 ? 'multiple ' : 'single ') +
          people.map(function (p) { return p.type }).filter(function (t, i, all) {
            return all.indexOf(t) === i
          }).join(', ').toLowerCase(),
        applicationDate: latest.text || record.date || '',
        applicationDateIso: latest.iso || toIsoDate(record.date),
        applicationStatus: status,
        displayStatus: status,
        displayStatusClass: REVIEW_TAG_CLASSES[status] || 'govuk-tag--blue'
      })
    })
  })
  return requests
}

// The request a person belongs to — any of its people opens it.
function findRequest (personId, req) {
  if (!personId) return null
  var match = null
  loadRequests(req).forEach(function (request) {
    if (match) return
    if (request.people.some(function (p) { return p.id === personId })) match = request
  })
  return match
}

// The record an application belongs to. A cancelled registration repeats the
// live record's persons under a -C reference, so the same person id can sit on
// two records; the live one is preferred, as it is the organisation as it now
// stands.
function findApplicationRecord (personId) {
  if (!personId) return null
  var match = null
  allSubmissions.forEach(function (record) {
    var holds = (record.persons || []).some(function (p) { return p.id === personId })
    if (!holds) return
    if (!match || (match.registrationStatus === 'Cancelled' && record.registrationStatus !== 'Cancelled')) {
      match = record
    }
  })
  return match
}

function findPerson (record, personId) {
  var found = null
  ;(record.persons || []).forEach(function (p) {
    if (!found && p.id === personId) found = p
  })
  return found
}

function registerCdpMigrationOption2Routes (router) {
  router.get(BASE + '/certificates-of-compliance/certificates', function (req, res) {
    var data = mainCoc.helpers.getSimplifiedTabsData(req)

    // The Cancelled tab, built by the same helper main uses — same rows, same
    // order, same display cap — so the two lists cannot describe a producer's
    // cancellations differently. Only the links differ, and repointRows below
    // swaps those onto this option's own pages.
    data.cancellationsTab = mainCoc.helpers.buildCancellationsTab(req, data.producerType)

    ;['pendingTab', 'acceptedTab', 'cancelledTab', 'notSubmittedTab', 'cancellationsTab'].forEach(function (key) {
      data[key] = Object.assign({}, data[key], { data: repointRows(data[key].data) })
    })
    data.searchResults = repointRows(data.searchResults)

    res.render(VIEW + '/certificates-of-compliance/certificates', data)
  })

  // ------------------------------------------
  // Certificate details, and the cancelled submission snapshot behind it
  // ------------------------------------------
  //
  // Both pages render main's own body template under this option's chrome, and
  // both read their data through main's own helpers — so a certificate reads
  // here exactly as it reads in main, and neither page can drift from the
  // signed-off design.
  //
  // Only the links change, the same swap repointRows makes on the list: the
  // Current year history points at this option's pages rather than main's.
  //
  // Accept, cancel and email-cancelled still link to main's action routes, and
  // Previous years still opens main's historical certificate page — this option
  // has no copy of either. That is the convention in CLAUDE.md: feature detail
  // pages link to the shared main action routes rather than copying them.
  var OPTION_LIST_PATH = '/' + version + BASE + '/certificates-of-compliance/certificates'
  var OPTION_DETAIL_PATH = '/' + version + BASE + '/certificates-of-compliance/certificate-details'

  function repointHistory (cert) {
    if (!cert || !cert.submissionHistory) return cert
    return Object.assign({}, cert, {
      submissionHistory: cert.submissionHistory.map(function (entry) {
        if (!entry.viewUrl) return entry
        return Object.assign({}, entry, {
          viewUrl: entry.viewUrl.replace(MAIN_PAGES, OPTION_PAGES)
        })
      })
    })
  }

  router.get(BASE + '/certificates-of-compliance/certificate-details', function (req, res) {
    var data = mainCoc.helpers.getCertificateDetailsData(req, res, {
      listPath: OPTION_LIST_PATH
    })
    if (!data) return

    data.cert = repointHistory(data.cert)
    res.render(VIEW + '/certificates-of-compliance/certificate-details', data)
  })

  router.get(BASE + '/certificates-of-compliance/cancelled-submission', function (req, res) {
    var data = mainCoc.helpers.getCancelledSubmissionData(req, res, {
      listPath: OPTION_LIST_PATH,
      detailPath: OPTION_DETAIL_PATH
    })
    if (!data) return

    data.cert = repointHistory(data.cert)
    res.render(VIEW + '/certificates-of-compliance/cancelled-submission', data)
  })

  // ------------------------------------------
  // Registration — Pending / Queried / Granted / Refused
  // ------------------------------------------
  //
  // Bound to BOTH the bare section path and its '/index' — the page is
  // index.njk, so the Prototype Kit auto-serves it at the bare path too, and
  // an auto-served render gets none of the data built here: empty tab counts
  // and no table. Registering both paths means either URL hits this handler.
  // The same applies to the two sections below.
  router.get([BASE + '/registration', BASE + '/registration/index'], function (req, res) {
    var requested = req.query['producer-type']
    var producerType = LEGACY_SUB_NAV[requested] ||
      (REGISTRATION_SUB_NAV[requested] ? requested : 'large-producer')
    // Decisions taken on the details page move the row between tabs.
    var scoped = withStatusOverrides(scopedRegistrations(producerType), req)
    var sort = newestFirst('submissionDateIso', 'orgName')

    function tabFor (status) {
      return buildTab(scoped.filter(function (r) {
        return r.registrationStatus === status
      }).sort(sort))
    }

    var searchTerm = String(req.query['reg-search'] || '').trim()

    res.render(VIEW + '/registration/index', {
      activeTab: normaliseTab(req.query.tab, ['pending', 'queried', 'granted', 'refused', 'cancelled'], 'pending'),
      producerType: producerType,
      pendingTab: tabFor('Pending'),
      queriedTab: tabFor('Queried'),
      grantedTab: tabFor('Granted'),
      refusedTab: tabFor('Refused'),
      // Cancelled registrations are historical records that leave a
      // re-submission in the pot — the same model CSoC uses. The panel carries
      // a Re-submission status column so a regulator can see who still owes one.
      cancelledTab: tabFor('Cancelled'),
      searchTerm: searchTerm,
      // Searched across every lane, not only this one — see allRegistrations.
      // Per-field matching rules — see searchRegistrations.
      searchResults: searchRegistrations(
        withStatusOverrides(allRegistrations(), req),
        searchTerm
      ),
      version: version
    })
  })

  // ------------------------------------------
  // GET /registration/export-all — the sub-navigation's whole lane
  // ------------------------------------------
  //
  // One file of every submission in the lane being read, whatever state each
  // one is in, so the reader filters the Status column rather than opening a
  // file per tab. The certificates list's Download report (CSV) works the same
  // way; this is registration's own, because main's export routes carry
  // certificate data — a different shape and a different status vocabulary.
  //
  // Built from the same scoped-and-overridden rows the list renders, so a
  // decision taken in option 2 reads the same in the file as on screen.
  function csvEscape (val) {
    return '"' + String(val === undefined || val === null ? '' : val).replace(/"/g, '""') + '"'
  }

  router.get(BASE + '/registration/export-all', function (req, res) {
    var requested = req.query['producer-type']
    var producerType = LEGACY_SUB_NAV[requested] ||
      (REGISTRATION_SUB_NAV[requested] ? requested : 'large-producer')

    // Every tab at once, and nothing the tabs do not hold: an organisation
    // that has not registered this cycle carries "Not submitted", which no
    // tab matches, so the file would otherwise list rows the page does not.
    var rows = withStatusOverrides(scopedRegistrations(producerType), req)
      .filter(function (r) { return REGISTRATION_TAB_STATUSES.indexOf(r.registrationStatus) !== -1 })
      .sort(newestFirst('submissionDateIso', 'orgName'))

    // The list's own columns, then the contact details a regulator chases a
    // submission on. Status is a column here and not on screen, because each
    // tab is a single status and this file is all of them at once.
    var columns = [
      { label: 'Organisation name', value: function (r) { return r.orgName } },
      { label: 'Organisation ID', value: function (r) { return r.orgId } },
      { label: 'Reference number', value: function (r) { return r.refNumber } },
      { label: 'Date submitted', value: function (r) { return r.date } },
      { label: 'Relevant year', value: function (r) { return r.year } },
      { label: 'Status', value: function (r) { return r.registrationStatus } },
      { label: 'Telephone', value: function (r) { return r.telephone } },
      { label: 'Email', value: function (r) { return r.email } }
    ]

    var downloadedOn = new Date()
    var titleDate = downloadedOn.toLocaleDateString('en-GB', {
      weekday: 'long', day: 'numeric', month: 'long'
    })

    // A title row above the header, so a file opened away from the service
    // still says which list it is and when it was taken.
    var lines = [csvEscape((REGISTRATION_SUB_NAV[producerType] || 'Large producer') +
      ' registration submissions, ' + titleDate)]
    lines.push(columns.map(function (col) { return csvEscape(col.label) }).join(','))
    rows.forEach(function (row) {
      lines.push(columns.map(function (col) { return csvEscape(col.value(row)) }).join(','))
    })

    var pad = function (n) { return String(n).padStart(2, '0') }
    var fileDate = pad(downloadedOn.getDate()) + '-' + pad(downloadedOn.getMonth() + 1) +
      '-' + downloadedOn.getFullYear()

    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="registration-' +
      producerType + '-all-' + fileDate + '.csv"')
    res.send(lines.join('\n'))
  })

  // ------------------------------------------
  // Registration details, and the grant / query / refuse journeys
  // ------------------------------------------
  //
  // Reached from the organisation name on the list. Decisions write to
  // option 2's own overrides bag, so the row moves tab on the way back.
  router.get(BASE + '/registration/registration-details', function (req, res) {
    var match = findRegistrationByRef(req.query.ref, req.query.size)
    if (!match) return res.redirect(REG_LIST_URL)

    // The submission a re-submission replaces was either refused, meaning it
    // was never accepted, or cancelled, meaning it was accepted and then had to
    // be withdrawn. Both are held in the data, so the page reads it rather than
    // deciding for itself.
    var status = match.record.registrationStatus || 'Pending'
    var fileName = ORG_DETAILS_FILES[match.typeLabel]
    var row = Object.assign({}, match.record, {
      typeLabel: match.typeLabel,
      registrationStatus: status,
      displayStatus: status,
      displayStatusClass: REGISTRATION_TAG_CLASSES[status] || 'govuk-tag--blue',
      organisationDetailsFile: fileName
    })

    var submission = withFormattedFees(withStatusOverrides([row], req)[0])
    var ref = submission.refNumber

    var grantSuccess = req.session.data[REG_SESSION.GRANT_SUCCESS] === ref
    var querySuccess = req.session.data[REG_SESSION.QUERY_SUCCESS] === ref
    var refuseSuccess = req.session.data[REG_SESSION.REFUSE_SUCCESS] === ref
    if (grantSuccess) delete req.session.data[REG_SESSION.GRANT_SUCCESS]
    if (querySuccess) delete req.session.data[REG_SESSION.QUERY_SUCCESS]
    if (refuseSuccess) delete req.session.data[REG_SESSION.REFUSE_SUCCESS]

    res.render(VIEW + '/registration/registration-details', {
      submission: submission,
      detailsBase: REG_DETAILS_BASE,
      listUrl: REG_LIST_URL,
      downloadUrl: '/public/submission-files/organisation-details/' + fileName,
      grantSuccess: grantSuccess,
      querySuccess: querySuccess,
      refuseSuccess: refuseSuccess,
      version: version
    })
  })

  function detailsUrlFor (refNumber) {
    return REG_DETAILS_BASE + '/registration-details?ref=' + encodeURIComponent(refNumber)
  }

  function renderDecision (res, page, match, errors) {
    res.render(VIEW + '/registration/' + page, {
      submission: match.record,
      ref: match.record.refNumber,
      detailsBase: REG_DETAILS_BASE,
      errors: errors,
      version: version
    })
  }

  // Grant — a yes/no confirmation, as in the allocation mirror.
  router.get(BASE + '/registration/grant-registration', function (req, res) {
    var match = findRegistrationByRef(req.query.ref)
    if (!match) return res.redirect(REG_LIST_URL)
    renderDecision(res, 'grant-registration', match)
  })

  router.post(BASE + '/registration/grant-registration', function (req, res) {
    var match = findRegistrationByRef(req.body.ref)
    if (!match) return res.redirect(REG_LIST_URL)
    var choice = req.body['confirm-grant']

    if (choice !== 'yes' && choice !== 'no') {
      var errText = 'Select yes or no'
      return renderDecision(res, 'grant-registration', match, {
        summary: [{ text: errText, href: '#confirm-grant' }],
        confirmGrant: { text: errText }
      })
    }
    if (choice === 'no') return res.redirect(detailsUrlFor(match.record.refNumber))

    applyStatusOverride(req, match.record.refNumber, 'Granted', null)
    req.session.data[REG_SESSION.GRANT_SUCCESS] = match.record.refNumber
    res.redirect(detailsUrlFor(match.record.refNumber))
  })

  // Query and refuse both take a reason.
  router.get(BASE + '/registration/query-registration', function (req, res) {
    var match = findRegistrationByRef(req.query.ref)
    if (!match) return res.redirect(REG_LIST_URL)
    renderDecision(res, 'query-registration', match)
  })

  router.post(BASE + '/registration/query-registration', function (req, res) {
    var match = findRegistrationByRef(req.body.ref)
    if (!match) return res.redirect(REG_LIST_URL)
    var reason = (req.body['query-reason'] || '').trim()

    if (!reason) {
      var errText = 'Enter why you are querying this registration'
      return renderDecision(res, 'query-registration', match, {
        summary: [{ text: errText, href: '#query-reason' }],
        queryReason: { text: errText }
      })
    }

    applyStatusOverride(req, match.record.refNumber, 'Queried', reason)
    req.session.data[REG_SESSION.QUERY_SUCCESS] = match.record.refNumber
    res.redirect(detailsUrlFor(match.record.refNumber))
  })

  router.get(BASE + '/registration/refuse-registration', function (req, res) {
    var match = findRegistrationByRef(req.query.ref)
    if (!match) return res.redirect(REG_LIST_URL)
    renderDecision(res, 'refuse-registration', match)
  })

  router.post(BASE + '/registration/refuse-registration', function (req, res) {
    var match = findRegistrationByRef(req.body.ref)
    if (!match) return res.redirect(REG_LIST_URL)
    var reason = (req.body['refuse-reason'] || '').trim()

    if (!reason) {
      var errText = 'Enter why you are refusing this registration'
      return renderDecision(res, 'refuse-registration', match, {
        summary: [{ text: errText, href: '#refuse-reason' }],
        refuseReason: { text: errText }
      })
    }

    applyStatusOverride(req, match.record.refNumber, 'Refused', reason)
    req.session.data[REG_SESSION.REFUSE_SUCCESS] = match.record.refNumber
    res.redirect(detailsUrlFor(match.record.refNumber))
  })

  // ------------------------------------------
  // Approved and delegated people — Pending / Accepted / Rejected
  // ------------------------------------------
  // One row per request, not per person. Newest first: regulators find a
  // request by when it arrived, not by type, so the list has no type filter.
  // The Type cell says instead whether a request holds one person or several.
  router.get([BASE + '/approved-persons', BASE + '/approved-persons/index'], function (req, res) {
    var requests = loadRequests(req)
    var sort = newestFirst('applicationDateIso', 'organisation')

    function tabFor (status) {
      return buildTab(requests.filter(function (r) {
        return r.applicationStatus === status
      }).sort(sort))
    }

    var searchTerm = String(req.query['reg-search'] || '').trim()

    res.render(VIEW + '/approved-persons/index', {
      activeTab: normaliseTab(req.query.tab, ['pending', 'accepted', 'rejected'], 'pending'),
      pendingTab: tabFor('Pending'),
      acceptedTab: tabFor('Accepted'),
      rejectedTab: tabFor('Rejected'),
      searchTerm: searchTerm,
      searchResults: filterBy(requests, searchTerm, ['organisation', 'submissionId', 'personNames']),
      version: version
    })
  })

  // ------------------------------------------
  // Application details, and the accept / reject journeys
  // ------------------------------------------
  //
  // Reached from the organisation name on the list. Ported from v1's
  // approved-person-details and reject-person-details, which are the closest
  // the repo has to the live page. Accept posts straight from the details page
  // with no confirmation, as in v1 and on the live service's two buttons.
  // A delegated person waits for the approved person on the same request.
  function heldBack (personId, req) {
    var request = findRequest(personId, req)
    if (!request) return false
    var person = request.people.filter(function (p) { return p.id === personId })[0]
    return !!person && person.type === 'Delegated person' && request.people.some(function (p) {
      return p.type === 'Approved person' && p.status === 'Pending'
    })
  }

  function apDetailsUrlFor (personId) {
    return AP_DETAILS_BASE + '/application-details?id=' + encodeURIComponent(personId)
  }

  router.get(BASE + '/approved-persons/application-details', function (req, res) {
    var request = findRequest(req.query.id, req)
    if (!request) return res.redirect(AP_LIST_URL)

    var acceptedId = req.session.data[AP_SESSION.ACCEPT_SUCCESS]
    var rejectedId = req.session.data[AP_SESSION.REJECT_SUCCESS]
    delete req.session.data[AP_SESSION.ACCEPT_SUCCESS]
    delete req.session.data[AP_SESSION.REJECT_SUCCESS]

    function inRequest (id) {
      var found = null
      request.people.forEach(function (p) { if (!found && p.id === id) found = p })
      return found
    }

    // The live page holds a delegated person back until the approved person
    // on the same request is decided.
    var approvedPending = request.people.some(function (p) {
      return p.type === 'Approved person' && p.status === 'Pending'
    })

    var groups = APPLICATION_TYPE_LABELS.map(function (type) {
      return {
        type: type,
        people: request.people.filter(function (p) { return p.type === type })
      }
    }).filter(function (group) { return group.people.length > 0 })

    res.render(VIEW + '/approved-persons/application-details', {
      organisation: request.record,
      applicationGroups: groups,
      approvedPending: approvedPending,
      detailsBase: AP_DETAILS_BASE,
      // Back to the tab the request now sits in.
      listUrl: AP_LIST_URL + '?tab=' + request.applicationStatus.toLowerCase(),
      acceptedPerson: acceptedId ? inRequest(acceptedId) : null,
      rejectedPerson: rejectedId ? inRequest(rejectedId) : null,
      version: version
    })
  })

  router.post(BASE + '/approved-persons/application-details', function (req, res) {
    var personId = req.body.id
    var record = findApplicationRecord(personId)
    if (!record) return res.redirect(AP_LIST_URL)

    // The page offers no Accept on a delegated person while the approved
    // person is pending, and the route holds to the same rule.
    if (heldBack(personId, req)) return res.redirect(apDetailsUrlFor(personId))

    applyApplicationOverride(req, personId, 'Accepted')
    req.session.data[AP_SESSION.ACCEPT_SUCCESS] = personId
    res.redirect(apDetailsUrlFor(personId))
  })

  router.get(BASE + '/approved-persons/reject-application', function (req, res) {
    var record = findApplicationRecord(req.query.id)
    if (!record) return res.redirect(AP_LIST_URL)

    var person = findPerson(record, req.query.id)
    if (!person) return res.redirect(AP_LIST_URL)
    if (heldBack(person.id, req)) return res.redirect(apDetailsUrlFor(person.id))

    res.render(VIEW + '/approved-persons/reject-application', {
      person: person,
      organisation: record,
      detailsBase: AP_DETAILS_BASE,
      version: version
    })
  })

  // No validation, as in v1: an empty reason still rejects.
  router.post(BASE + '/approved-persons/reject-application', function (req, res) {
    var personId = req.body.id
    var record = findApplicationRecord(personId)
    if (!record) return res.redirect(AP_LIST_URL)

    if (heldBack(personId, req)) return res.redirect(apDetailsUrlFor(personId))

    var reason = String(req.body['rejection-reason'] || '').trim()
    applyApplicationOverride(req, personId, 'Rejected', reason)
    req.session.data[AP_SESSION.REJECT_SUCCESS] = personId
    res.redirect(apDetailsUrlFor(personId))
  })

  // ------------------------------------------
  // Packaging data — Pending / Accepted / Rejected
  // ------------------------------------------
  router.get([BASE + '/packaging-data', BASE + '/packaging-data/index'], function (req, res) {
    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    // Overrides first, so a submission accepted on the details page has already
    // moved tab by the time the tabs are counted.
    var scoped = withPackagingOverrides(
      loadPackagingData().filter(function (s) { return s.producerType === producerType }),
      req
    )
    var sort = newestFirst('submissionDateIso', 'orgName')

    function tabFor (status) {
      return buildTab(scoped.filter(function (s) {
        return s.packagingStatus === status
      }).sort(sort))
    }

    var searchTerm = String(req.query['reg-search'] || '').trim()

    // A decision returns here, not to the submission, so the banner is read
    // and cleared on this page. The details page still holds the decision
    // rows — who decided it, when, and the reason.
    var acceptedRef = req.session.data[PD_SESSION.ACCEPT_SUCCESS]
    var rejectedRef = req.session.data[PD_SESSION.REJECT_SUCCESS]
    if (acceptedRef) delete req.session.data[PD_SESSION.ACCEPT_SUCCESS]
    if (rejectedRef) delete req.session.data[PD_SESSION.REJECT_SUCCESS]

    var decidedRow = findPackagingByRef(acceptedRef || rejectedRef)
    var decision = decidedRow
      ? { orgName: decidedRow.orgName, action: acceptedRef ? 'accepted' : 'rejected' }
      : null

    res.render(VIEW + '/packaging-data/index', {
      decision: decision,
      activeTab: normaliseTab(req.query.tab, ['pending', 'accepted', 'rejected'], 'pending'),
      producerType: producerType,
      pendingTab: tabFor('Pending'),
      acceptedTab: tabFor('Accepted'),
      rejectedTab: tabFor('Rejected'),
      searchTerm: searchTerm,
      searchResults: filterBy(scoped, searchTerm, ['orgName', 'orgId', 'refNumber']),
      version: version
    })
  })

  // ------------------------------------------
  // GET /packaging-data/export-all — the sub-navigation's whole lane
  // ------------------------------------------
  //
  // The current service carries an Export in this page's filter panel and none
  // on registration; option 2 had it the other way round. Built the same way as
  // registration's, so the two lists behave alike: one file of every submission
  // in the lane being read, whatever state each one is in, from the same
  // overridden rows the list renders — so a decision taken in option 2 reads
  // the same in the file as on screen.
  var PACKAGING_SUB_NAV = {
    'direct-producer': 'Direct producers',
    'compliance-scheme': 'Compliance schemes'
  }

  var PACKAGING_TAB_STATUSES = ['Pending', 'Accepted', 'Rejected']

  router.get(BASE + '/packaging-data/export-all', function (req, res) {
    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'

    var rows = withPackagingOverrides(
      loadPackagingData().filter(function (s) { return s.producerType === producerType }),
      req
    )
      .filter(function (s) { return PACKAGING_TAB_STATUSES.indexOf(s.packagingStatus) !== -1 })
      .sort(newestFirst('submissionDateIso', 'orgName'))

    // The list's own columns, then the contact details a regulator chases a
    // submission on. Status is a column here and not on screen, because each
    // tab is a single status and this file is all of them at once. Organisation
    // type is in the file on both lanes, though the schemes lane hides it on
    // screen — every row there holds the same value.
    var columns = [
      { label: 'Organisation name', value: function (r) { return r.orgName } },
      { label: 'Organisation ID', value: function (r) { return r.orgId } },
      { label: 'Organisation type', value: function (r) { return r.typeLabel } },
      { label: 'Date submitted', value: function (r) { return r.date } },
      { label: 'Submission period', value: function (r) { return r.SubmissionPeriod } },
      { label: 'Status', value: function (r) { return r.packagingStatus } },
      { label: 'Telephone', value: function (r) { return r.telephone } },
      { label: 'Email', value: function (r) { return r.email } }
    ]

    var downloadedOn = new Date()
    var titleDate = downloadedOn.toLocaleDateString('en-GB', {
      weekday: 'long', day: 'numeric', month: 'long'
    })

    // A title row above the header, so a file opened away from the service
    // still says which list it is and when it was taken.
    var lines = [csvEscape((PACKAGING_SUB_NAV[producerType] || 'Direct producers') +
      ' packaging data submissions, ' + titleDate)]
    lines.push(columns.map(function (col) { return csvEscape(col.label) }).join(','))
    rows.forEach(function (row) {
      lines.push(columns.map(function (col) { return csvEscape(col.value(row)) }).join(','))
    })

    var pad = function (n) { return String(n).padStart(2, '0') }
    var fileDate = pad(downloadedOn.getDate()) + '-' + pad(downloadedOn.getMonth() + 1) +
      '-' + downloadedOn.getFullYear()

    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="packaging-data-' +
      producerType + '-all-' + fileDate + '.csv"')
    res.send(lines.join('\n'))
  })

  // ------------------------------------------
  // Packaging data details, and the accept / reject journeys
  // ------------------------------------------
  //
  // Reached from the organisation name on the list. Decisions write to option
  // 2's own overrides bag, so the row moves tab on the way back.
  //
  // The accept and reject pages are ported from v1's packaging-data-accept and
  // packaging-data-reject, which carry no validation: submitting the accept
  // page without choosing returns to the details page unchanged, as it does in
  // v1. No error states have been invented here.
  function pdDetailsUrlFor (refNumber) {
    return PD_DETAILS_BASE + '/submission-details?ref=' + encodeURIComponent(refNumber)
  }

  // Back to the lane and tab the row now sits in, not the one it came from.
  function pdListUrlFor (submission) {
    return PD_LIST_URL + '?producer-type=' + submission.producerType +
      '&tab=' + String(submission.displayStatus || 'Pending').toLowerCase()
  }

  router.get(BASE + '/packaging-data/submission-details', function (req, res) {
    var row = findPackagingByRef(req.query.ref)
    if (!row) return res.redirect(PD_LIST_URL)

    var submission = withPackagingOverrides([row], req)[0]
    submission = Object.assign({}, submission, {
      submittedStamp: formatSubmittedStamp(submission),
      packagingDataFile: packagingFileName(submission)
    })
    var ref = submission.refNumber

    var acceptSuccess = req.session.data[PD_SESSION.ACCEPT_SUCCESS] === ref
    var rejectSuccess = req.session.data[PD_SESSION.REJECT_SUCCESS] === ref
    if (acceptSuccess) delete req.session.data[PD_SESSION.ACCEPT_SUCCESS]
    if (rejectSuccess) delete req.session.data[PD_SESSION.REJECT_SUCCESS]

    res.render(VIEW + '/packaging-data/submission-details', {
      submission: submission,
      detailsBase: PD_DETAILS_BASE,
      listUrl: pdListUrlFor(submission),
      downloadUrl: '/public/submission-files/packaging-data/' +
        (PACKAGING_EXAMPLE_FILES[submission.typeLabel] || PACKAGING_EXAMPLE_FILES['Large producer']),
      acceptSuccess: acceptSuccess,
      rejectSuccess: rejectSuccess,
      version: version
    })
  })

  router.get(BASE + '/packaging-data/accept-submission', function (req, res) {
    var row = findPackagingByRef(req.query.ref)
    if (!row) return res.redirect(PD_LIST_URL)

    res.render(VIEW + '/packaging-data/accept-submission', {
      submission: row,
      ref: row.refNumber,
      detailsBase: PD_DETAILS_BASE,
      version: version
    })
  })

  router.post(BASE + '/packaging-data/accept-submission', function (req, res) {
    var row = findPackagingByRef(req.body.ref)
    if (!row) return res.redirect(PD_LIST_URL)

    // The live service errors on an empty form. Choosing "No" is an answer,
    // not an error, and returns to the submission the decision started from.
    // The error wording is a placeholder until the live messages are known.
    //
    // Rendering the form again from the POST, rather than redirecting with the
    // errors held in session, is deliberate: it is what renderDecision() does
    // for the registration grant, query and refuse journeys in this file, so
    // all four decision journeys behave alike. It departs from the "never
    // render directly from POST" line in CLAUDE-REFERENCE.md, which is a known
    // trade-off rather than an oversight. The reject handler below matches.
    var choice = req.body['confirm-accept']
    if (!choice) {
      var acceptError = '[Select whether to accept this submission]'
      return res.render(VIEW + '/packaging-data/accept-submission', {
        submission: row,
        ref: row.refNumber,
        detailsBase: PD_DETAILS_BASE,
        errors: { confirmAccept: { text: acceptError } },
        errorList: [{ text: acceptError, href: '#confirm-accept' }],
        version: version
      })
    }

    if (choice !== 'yes') return res.redirect(pdDetailsUrlFor(row.refNumber))

    applyPackagingOverride(req, row.refNumber, 'Accepted')
    req.session.data[PD_SESSION.ACCEPT_SUCCESS] = row.refNumber
    // The live service returns to the list, not the submission, and shows the
    // decision in a banner there.
    res.redirect(pdListUrlFor(Object.assign({}, row, { displayStatus: 'Accepted' })))
  })

  router.get(BASE + '/packaging-data/reject-submission', function (req, res) {
    var row = findPackagingByRef(req.query.ref)
    if (!row) return res.redirect(PD_LIST_URL)

    res.render(VIEW + '/packaging-data/reject-submission', {
      submission: row,
      ref: row.refNumber,
      detailsBase: PD_DETAILS_BASE,
      version: version
    })
  })

  router.post(BASE + '/packaging-data/reject-submission', function (req, res) {
    var row = findPackagingByRef(req.body.ref)
    if (!row) return res.redirect(PD_LIST_URL)

    var reason = String(req.body['rejection-reason'] || '').trim()
    var resubmission = req.body['require-resubmission']

    // The live service errors when the form is submitted empty. Both fields
    // are required there; the wording below is a placeholder until the live
    // messages are known.
    var errors = {}
    var errorList = []
    if (!reason) {
      var reasonError = '[Enter why you are rejecting this submission]'
      errors.rejectionReason = { text: reasonError }
      errorList.push({ text: reasonError, href: '#rejection-reason' })
    }
    if (!resubmission) {
      var resubError = '[Select whether you require a resubmission]'
      errors.requireResubmission = { text: resubError }
      errorList.push({ text: resubError, href: '#require-resubmission' })
    }

    if (errorList.length) {
      return res.render(VIEW + '/packaging-data/reject-submission', {
        submission: row,
        ref: row.refNumber,
        detailsBase: PD_DETAILS_BASE,
        errors: errors,
        errorList: errorList,
        version: version
      })
    }

    applyPackagingOverride(req, row.refNumber, 'Rejected', reason, resubmission)
    req.session.data[PD_SESSION.REJECT_SUCCESS] = row.refNumber
    res.redirect(pdListUrlFor(Object.assign({}, row, { displayStatus: 'Rejected' })))
  })
}

module.exports = { registerCdpMigrationOption2Routes }
