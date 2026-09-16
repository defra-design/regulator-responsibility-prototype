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
  'Cancelled': 'govuk-tag--yellow'
}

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
      rows.push(schemeRow(scheme, submission))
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

// Direct producers scope by typeLabel, schemes by submission size.
function scopedRegistrations (producerType) {
  var SCHEME_PREFIX = 'compliance-scheme-'
  if (producerType.indexOf(SCHEME_PREFIX) === 0) {
    return loadSchemeSubmissions(producerType.slice(SCHEME_PREFIX.length))
  }

  var typeLabel = REGISTRATION_SUB_NAV[producerType]
  return loadRegistrations().filter(function (r) { return r.typeLabel === typeLabel })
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

// One row per PERSON's application, not per organisation: a producer can have
// several people waiting on a decision at once.
function loadApplications () {
  var apps = []
  allSubmissions.forEach(function (submission) {
    ;(submission.persons || []).forEach(function (person) {
      if (APPLICATION_TYPE_LABELS.indexOf(person.type) === -1) return
      var status = person.applicationStatus || 'Pending'
      var applicationDate = person.applicationDate || submission.date || ''
      apps.push({
        id: person.id,
        name: person.name,
        organisation: submission.orgName,
        submissionId: submission.orgId,
        applicationDate: applicationDate,
        applicationDateIso: toIsoDate(applicationDate),
        type: person.type,
        applicationType: person.type === 'Delegated person' ? 'delegated-person' : 'approved-person',
        applicationStatus: status,
        displayStatus: status,
        displayStatusClass: REVIEW_TAG_CLASSES[status] || 'govuk-tag--blue'
      })
    })
  })
  return apps
}

function registerCdpMigrationOption2Routes (router) {
  router.get(BASE + '/certificates-of-compliance/certificates', function (req, res) {
    var data = mainCoc.helpers.getSimplifiedTabsData(req)

    ;['pendingTab', 'acceptedTab', 'cancelledTab', 'notSubmittedTab'].forEach(function (key) {
      data[key] = Object.assign({}, data[key], { data: repointRows(data[key].data) })
    })
    data.searchResults = repointRows(data.searchResults)

    res.render(VIEW + '/certificates-of-compliance/certificates', data)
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
    var scoped = scopedRegistrations(producerType)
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
      searchResults: filterBy(scoped, searchTerm, ['orgName', 'orgId', 'refNumber']),
      version: version
    })
  })

  // ------------------------------------------
  // Approved and delegated people — Pending / Accepted / Rejected
  // ------------------------------------------
  router.get([BASE + '/approved-persons', BASE + '/approved-persons/index'], function (req, res) {
    var applicationType = req.query['application-type'] === 'delegated-person' ? 'delegated-person' : 'approved-person'
    var scoped = loadApplications().filter(function (a) { return a.applicationType === applicationType })
    var sort = newestFirst('applicationDateIso', 'organisation')

    function tabFor (status) {
      return buildTab(scoped.filter(function (a) {
        return a.applicationStatus === status
      }).sort(sort))
    }

    var searchTerm = String(req.query['reg-search'] || '').trim()

    res.render(VIEW + '/approved-persons/index', {
      activeTab: normaliseTab(req.query.tab, ['pending', 'accepted', 'rejected'], 'pending'),
      applicationType: applicationType,
      pendingTab: tabFor('Pending'),
      acceptedTab: tabFor('Accepted'),
      rejectedTab: tabFor('Rejected'),
      searchTerm: searchTerm,
      searchResults: filterBy(scoped, searchTerm, ['organisation', 'submissionId', 'name']),
      version: version
    })
  })

  // ------------------------------------------
  // Packaging data — Pending / Accepted / Rejected
  // ------------------------------------------
  router.get([BASE + '/packaging-data', BASE + '/packaging-data/index'], function (req, res) {
    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var scoped = loadPackagingData().filter(function (s) { return s.producerType === producerType })
    var sort = newestFirst('submissionDateIso', 'orgName')

    function tabFor (status) {
      return buildTab(scoped.filter(function (s) {
        return s.packagingStatus === status
      }).sort(sort))
    }

    var searchTerm = String(req.query['reg-search'] || '').trim()

    res.render(VIEW + '/packaging-data/index', {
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
}

module.exports = { registerCdpMigrationOption2Routes }
