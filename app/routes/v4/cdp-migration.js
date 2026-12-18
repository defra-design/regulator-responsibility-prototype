// ============================================
// V4 — CDP MIGRATION, EVERY SECTION WITH ALLOCATION
// ============================================
//
// v4's routes: the regulator index, registration, packaging data, approved
// and delegated people, organisation details, manage account and manage
// organisation. Started as Option 2.1, a copy of v3's Option 2
// (app/routes/v3/cdp-migration.js) with allocation added. v4 is now the
// source of truth for the CDP migration and no longer follows Option 2.
//
// Everything allocation adds comes from app/lib/v4/allocation-layer.js, the
// same for every section:
//   - a persona switch for every v4 page (?persona=admin-user|basic-user)
//   - the allocation stamp, panel, "Assigned to me" and own-work tabs
//   - the assign / assign to me / unassign / assign by count / distribute routes
//
// Allocation session keys are a21*-. Decisions are shared with v3 through
// app/lib/state/. Certificates and statements of compliance run on
// createCsocAllocation in ./certificates-of-compliance.js.
//
// See app/views/v4/VERSION.md.
//
// Exports: registerCdpMigrationRoutes
// ============================================

var allSubmissions = require('../../lib/data/current-shape').submissions
var accountUsers = require('../../data/account-users.json')
var allOrganisations = require('../../lib/data/current-shape').organisations
var allocationLayer = require('../../lib/v4/allocation-layer')
var featureFlags = require('../../lib/v4/feature-flags')
var serverListLib = require('../../lib/v4/server-list')
var serverList = serverListLib.serverList
var allocationWorkflows = require('../../lib/v4/allocation-workflows')
var csocAllocation = require('./certificates-of-compliance')

var version = 'v4'
var BASE = ''
var VIEW = version + BASE

// ============================================
// REGISTRATION / APPROVED PERSONS / PACKAGING DATA
// ============================================
//
// The other three sections on the certificates template. Same page shape as
// the certificates list — search, a type sub-navigation, status tabs — but
// each reads its own section's data and its own status vocabulary. In option
// 2 none of them carries allocation; in 2.1 each gains it from the allocation
// layer — see the createAllocation calls below.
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
var applications = require('../../lib/data/applications')
var registrations = require('../../lib/data/registrations')
var packagingRows = require('../../lib/data/packaging')
var pdSubmissions = require('../../lib/v4/packaging-submissions')
var decisions = require('../../lib/state/decisions')
var enrichCertificates = require('../../lib/data/certificates').enrichCertificates
// Each regulator's pools hold only the producers in its own nation.
var inRegulatorPool = require('../../lib/v4/regulator-nation').inRegulatorPool
var regulatorNation = require('../../lib/v4/regulator-nation')
var submissionHistory = require('../../lib/v4/submission-history')
var generatedSubmissions = require('../../lib/generated-submissions')
var searchTermRules = require('../../lib/v4/search-term')
// Words come from words files, read when used, so an edit shows on the next
// page load. Words that are kept in the session, compared, sorted on or
// written to a file are read with load(), so they carry no edit marks; words
// a page shows straight away with pageContent().
var pageContent = require('../../lib/page-content')

// Registration statuses are Pending, Queried, Granted, Refused — distinct from
// the Pending / Accepted / Rejected the other two sections use.
var REGISTRATION_TAG_CLASSES = {
  'Pending': '',
  'Queried': 'govuk-tag--purple',
  'Granted': 'govuk-tag--green',
  'Refused': 'govuk-tag--red',
  // A re-submission's decisions, coloured as Granted and Refused are.
  'Accepted': 'govuk-tag--green',
  'Rejected': 'govuk-tag--red',
  'Cancelled': 'govuk-tag--yellow',
  // An organisation whose registration for this cycle has not arrived yet
  // — small producers before the 1 April window, and any scheme that has
  // not filed. No tab or search result shows it until the status is scoped
  // (15 Oct 2026). Grey, as "Not submitted" is everywhere else in the prototype.
  'Not submitted': 'govuk-tag--grey'
}

// The five the list has a tab for. "Not submitted" is deliberately absent —
// it is the absence of a submission, not a state one can be in.
var REGISTRATION_TAB_STATUSES = ['Pending', 'Queried', 'Granted', 'Refused', 'Cancelled']

var REVIEW_TAG_CLASSES = {
  'Pending': '',
  'Accepted': 'govuk-tag--green',
  'Rejected': 'govuk-tag--red'
}

// Packaging data has no obligations status to share green with, so Accepted
// is green, as Granted is on registration.
var PACKAGING_TAG_CLASSES = {
  'Pending': '',
  'Queried': 'govuk-tag--purple',
  'Accepted': 'govuk-tag--green',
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

// Date and time as one sortable value, as the live service sorts certificates
// on a created timestamp. The day alone where the record has no time.
function toIsoDateTime (date, time) {
  var day = toIsoDate(date)
  return day && time ? day + 'T' + time : day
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
function newestFirst (isoKey, nameKey, oldest) {
  return function (a, b) {
    var dateA = a[isoKey] || ''
    var dateB = b[isoKey] || ''
    if (dateA !== dateB) return oldest ? dateA.localeCompare(dateB) : dateB.localeCompare(dateA)
    return String(a[nameKey] || '').localeCompare(String(b[nameKey] || ''))
  }
}

function buildTab (data) {
  return { data: data, count: data.length }
}

// 2.1: what allocation adds to a list's locals — the allocation stamp has
// already been applied to `rows`. The admin user's tab ids, or the basic
// user's own-work ones, decide which tab can open.
function allocationListLocals (allocation, req, rows, laneValue, sort, oldestSort) {
  var locals = allocation.listLocals(req, rows, laneValue)
  // Every work tab opens oldest first, so the oldest work is assigned and
  // worked first (user need CWM-13; team decision 3 Nov 2026). Completed is a
  // record, newest first.
  ;['unassignedTab', 'teamTab', 'mineTab', 'toActionTab'].forEach(function (key) {
    locals[key] = buildTab(locals[key].data.slice().sort(oldestSort))
  })
  var isAdmin = allocationLayer.isAdmin(req)
  // The admin's Completed only ever grows, so it keeps the last 12 months
  // (decision, 3 Nov 2026); older work is found by search. Rows carry no
  // decision date, so the window runs on the date submitted. The basic
  // user's own Completed is not capped, for now.
  var cutoff = new Date()
  cutoff.setFullYear(cutoff.getFullYear() - 1)
  cutoff = toIsoDate(cutoff)
  var completed = locals.completedTab.data.filter(function (r) {
    return !isAdmin || (r.submissionDateIso || r.applicationDateIso || '') >= cutoff
  })
  locals.completedTab = buildTab(completed.slice().sort(sort))
  // The tabs this persona sees, from the one shared definition, each with
  // its rows: the templates loop over them, so order and copy live there.
  var tabSpecs = isAdmin ? allocationWorkflows.adminTabs(allocation.noun) : allocationWorkflows.ownWorkTabs(allocation.noun)
  if (isAdmin) tabSpecs = tabSpecs.filter(function (spec) { return allocation.adminOmitTabs.indexOf(spec.id) === -1 })
  var OWN_DATA = { 'to-action': 'toActionTab', completed: 'completedTab' }
  locals.allocTabs = tabSpecs.map(function (spec) {
    return Object.assign({}, spec, {
      kind: isAdmin ? spec.kind : 'own',
      tab: locals[isAdmin ? spec.dataKey : OWN_DATA[spec.id]]
    })
  })
  locals.activeTab = normaliseTab(req.query.tab,
    tabSpecs.map(function (spec) { return spec.id }),
    tabSpecs[0].id)
  return locals
}

// The defra-internal-frontend package's tabs, sorting and pagination: each tab
// is its own page, and the server sorts and pages the one tab on screen
// (app/lib/v4/server-list.js). `query` is what the list's own links carry
// before the tab, e.g. 'producer-type=large-producer&'.
function serverTab (locals, req, columns, nameOf, query) {
  var activeSpec = locals.allocTabs.filter(function (t) { return t.id === locals.activeTab })[0]
  // The search stays on screen when the reader changes tab, sorts or pages.
  var tabQuery = (query || '') + (req.query['reg-search'] ? 'reg-search=' + encodeURIComponent(String(req.query['reg-search'])) + '&' : '')
  var list = serverList(activeSpec.tab.data, req.query, {
    columns: columns,
    nameOf: nameOf,
    // The order allocationListLocals gave the tab: work tabs oldest first,
    // Completed newest first.
    defaultSort: { column: 'dateSubmitted', direction: activeSpec.id === 'completed' ? 'desc' : 'asc' },
    baseUrl: '?' + tabQuery + 'tab=' + encodeURIComponent(locals.activeTab)
  })
  return { activeSpec: activeSpec, tabQuery: tabQuery, listRows: list.rows, listSort: list.sort, listPagination: list.pagination }
}

// The columns every allocation list shares after its own: the type column,
// status and who holds or decided it.
var ALLOCATION_SORT_COLUMNS = {
  status: function (r) { return r.displayStatus || r.registrationStatus || r.packagingStatus || '' },
  assignedTo: function (r) { return r.allocatedToName ? '1-' + r.allocatedToName : '0' }
}

// A basic user's search finds only their own cases, those they hold or
// decided, as on certificates (team decision, 3 Nov 2026).
function ownSearch (req, rows) {
  if (allocationLayer.isAdmin(req)) return rows
  var user = req.session.data.currentUser || {}
  return rows.filter(function (r) { return r.allocatedTo === user.id || r.actionedBy === user.name })
}

// Previous submissions under each re-submission (brief
// 2026-11-11-v4-resubmission-tree-rows), behind the home page grid's tree view
// row, per workflow: off by default, so the lists keep their Submission type
// column. ?resubmissions=tree and =column still switch it
// (app/lib/v4/feature-flags.js).
function resubmissionTree (req, wf) {
  return featureFlags.isOn(req.session.data, 'tree-view', wf)
}

// Filtering submissions by area (brief 2026-11-19-allocation-by-region): a
// home page feature flag, off by default, for every user on registration
// and packaging data only. The chosen area is held in the session (the kit
// stores the form's a21-area), so it stays across tabs, sort, pages, lanes
// and both lists until All areas is chosen. Rows always carry their `area`;
// the templates show it only when the flag is on.
// The flag is the grid's area filter row, per workflow; the chosen area is
// one key both workflows share (S33).
var AREA_KEY = 'a21-area'
function areaFilterOn (req, wf) {
  return featureFlags.isOn(req.session.data, 'area-filter', wf)
}
function chosenArea (req, wf) {
  var value = req.session.data[AREA_KEY]
  return areaFilterOn(req, wf) && regulatorNation.AREA_NAMES.indexOf(value) !== -1 ? value : ''
}
function withArea (rows) {
  return rows.map(function (r) { return Object.assign({}, r, { area: regulatorNation.areaOf(r.orgId) }) })
}
// Only the chosen area's rows, or every row when none is chosen.
function inChosenArea (req, rows, wf) {
  var area = chosenArea(req, wf)
  return area ? rows.filter(function (r) { return regulatorNation.areaOf(r.orgId) === area }) : rows
}
function areaLocals (req, wf) {
  return { areaFilter: areaFilterOn(req, wf), areaChosen: chosenArea(req, wf), areaNames: regulatorNation.AREA_NAMES }
}

// Each re-submission's previous submissions: the earlier submissions in its
// family (the original and any re-submissions before it), newest first, each
// with its own status now. familyRows are all the process's rows with this
// session's decisions applied, taken before any tab, 12-month, basic user or
// search filter, so a previous submission shows wherever it now sits.
function withPreviousSubmissions (rows, familyRows, hrefFor) {
  var byFamily = {}
  familyRows.forEach(function (r) {
    var key = r.originalRef || r.refNumber
    ;(byFamily[key] = byFamily[key] || []).push(r)
  })
  return rows.map(function (row) {
    if (!row.isResubmission) return row
    var seen = {}
    var previous = (byFamily[row.originalRef] || [])
      .filter(function (r) {
        if (seen[r.refNumber] || (r.submittedAt || '') >= (row.submittedAt || '')) return false
        seen[r.refNumber] = true
        return true
      })
      .sort(function (a, b) { return (b.submittedAt || '').localeCompare(a.submittedAt || '') })
      .map(function (r) {
        return {
          refNumber: r.refNumber,
          date: r.date,
          year: r.year,
          area: regulatorNation.areaOf(r.orgId),
          SubmissionPeriod: r.SubmissionPeriod,
          displayStatus: r.displayStatus,
          displayStatusClass: r.displayStatusClass,
          href: hrefFor(r)
        }
      })
    return previous.length ? Object.assign({}, row, { previousSubmissions: previous }) : row
  })
}

function registrationHref (row) {
  return '/' + version + BASE + '/registration/registration-details?ref=' + encodeURIComponent(row.refNumber) + (row.size ? '&size=' + row.size : '')
}

function packagingHref (row) {
  return '/' + version + BASE + '/packaging-data/submission-details?ref=' + encodeURIComponent(row.refNumber)
}

function normaliseTab (value, allowed, fallback) {
  return allowed.indexOf(value) !== -1 ? value : fallback
}

// Packaging data search: a name is a part match, an organisation ID exact.
// No reference number: references are registration's (team decision 3 Nov 2026).
// Part-matching the ID found 778899 for "9001" through its reference.
function searchPackaging (rows, searchTerm) {
  if (!searchTerm) return []
  var q = searchTerm.toLowerCase()
  return rows.filter(function (row) {
    return String(row.orgName || '').toLowerCase().indexOf(q) !== -1 ||
      String(row.orgId || '').toLowerCase() === q
  })
}

// Approved people search: part of the name or of the ID, as on certificates
// (coc-utils filterBySearch).
function searchApplications (rows, searchTerm) {
  if (!searchTerm) return []
  var q = searchTerm.toLowerCase()
  return rows.filter(function (row) {
    return String(row.organisation || '').toLowerCase().indexOf(q) !== -1 ||
      String(row.submissionId || '').toLowerCase().indexOf(q) !== -1
  })
}

function loadRegistrations () {
  // Each record followed by its re-submissions (lib/data/registrations.js).
  return registrations.topLevelRows()
    .filter(function (s) { return PRODUCER_TYPE_LABELS.indexOf(s.typeLabel) !== -1 })
    .map(function (s) {
      var status = s.registrationStatus || 'Pending'
      return Object.assign({}, s, {
        producerType: producerTypeFor(s),
        // An Accepted or Rejected re-submission sits in the Granted or
        // Refused tab; its tag says Accepted or Rejected.
        registrationStatus: registrations.tabStatusFor(status),
        displayStatus: status,
        displayStatusClass: REGISTRATION_TAG_CLASSES[status] || '',
        submissionDateIso: toIsoDate(s.date),
        submittedAt: toIsoDateTime(s.date, s.time)
      })
    })
}

// "July to December 2025" → "2025-07-12": start year, start month, end month,
// so periods sort by date, not alphabetically (January 2026 after July 2025).
var MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july',
  'august', 'september', 'october', 'november', 'december']
function periodSortKey (period) {
  var m = /^(\w+) to (\w+) (\d{4})$/.exec(String(period || '').trim())
  if (!m) return ''
  var pad = function (name) { return String(MONTHS.indexOf(name.toLowerCase()) + 1).padStart(2, '0') }
  return m[3] + '-' + pad(m[1]) + '-' + pad(m[2])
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
// A scheme's submissions for one size come from lib/data/registrations.js,
// the same rows caseworking allocation lists; this adds option 2's display.
function loadSchemeSubmissions (size) {
  return registrations.schemeSubmissions(size).map(function (row) {
    var status = row.registrationStatus || 'Pending'
    return Object.assign({}, row, {
      producerType: 'compliance-scheme',
      registrationStatus: status,
      displayStatus: status,
      displayStatusClass: REGISTRATION_TAG_CLASSES[status] || '',
      submissionDateIso: toIsoDate(row.date),
      submittedAt: toIsoDateTime(row.date, row.time)
    })
  })
}

// The sub-navigation's four lanes, each with the key of the label it shows
// in the registration list's words (producerTypeNav).
var SUB_NAV_WORDS = {
  'large-producer': 'large',
  'small-producer': 'small',
  'compliance-scheme-large': 'schemeLarge',
  'compliance-scheme-small': 'schemeSmall'
}
function subNavLabel (lane) {
  return pageContent.lookup('v4/registration/index', 'producerTypeNav', SUB_NAV_WORDS[lane])
}

// Packaging data's lanes: registration's direct producer lanes, by size, and
// one compliance scheme lane, since a scheme's packaging data is one
// submission, not a large and a small (decision, 3 Nov 2026). The size is in
// the sub-navigation, so the list has no Organisation type column. Each with
// the key of its label in the packaging data list's words (producerTypeNav).
var PD_LANES = {
  'large-producer': 'large',
  'small-producer': 'small',
  'compliance-scheme': 'scheme'
}
// read: pageContent.load for the label written into the report.
function pdLaneLabel (lane, read) {
  return pageContent.lookup('v4/packaging-data/index', 'producerTypeNav', PD_LANES[lane], read)
}

// The lane a packaging data row sits in.
function pdLaneOf (row) {
  if (row.typeLabel === 'Large producer') return 'large-producer'
  if (row.typeLabel === 'Small producer') return 'small-producer'
  return 'compliance-scheme'
}

// A sub-navigation value, or an old link's: direct-producer was the one
// direct producer lane before the size split.
function pdLane (value) {
  if (value === 'direct-producer') return 'large-producer'
  return PD_LANES[value] ? value : 'large-producer'
}

// Search runs across every lane, not only the one being viewed. A reference
// number is an exact identifier, so a search scoped to the current lane missed
// three times out of four and answered "check the spelling" — when the
// spelling was right and the submission was one lane over. Each row carries
// the lane it came from, because a result can sit outside the list on screen.
function allRegistrations () {
  var rows = []
  Object.keys(SUB_NAV_WORDS).forEach(function (lane) {
    var laneLabel = subNavLabel(lane)
    scopedRegistrations(lane).forEach(function (row) {
      rows.push(Object.assign({}, row, { lane: lane, laneLabel: laneLabel }))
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
function searchRegistrations (rows, searchTerm) {
  if (!searchTerm) return []
  var q = searchTerm.toLowerCase()
  return rows.filter(function (row) {
    return String(row.orgName || '').toLowerCase().indexOf(q) !== -1 ||
      String(row.orgId || '').toLowerCase() === q ||
      String(row.refNumber || '').toLowerCase().indexOf(q) === 0
  })
}

// ============================================
// REGISTRATION FILTERS — index--moj-filter and index--moj-filter-side design variants
// ============================================
//
// Producer type and size are the sub-navigation in both. Neither has status
// tabs: submission status is a filter, and with submission type it finds
// re-submissions by their status (a pending re-submission is Submission
// status Pending + Submission type Re-submission).

var REG_FILTER_KEYS = {
  submissionStatus: 'a21r-filter-submission-status',
  year: 'a21r-filter-year',
  submissionType: 'a21r-filter-submission-type'
}

var REG_SUBMISSION_TYPES = ['original', 'resubmission']

// The filter variants list only registrations that have been submitted.
// "Not submitted" is left out, as in the tabbed list: every organisation that
// has not registered yet would otherwise sit in the list all year. A lane
// with no submissions — small direct producers and small scheme submissions
// in this data — shows 0.
var REG_FILTER_STATUSES = REGISTRATION_TAB_STATUSES

// A checkbox group arrives as a string, an array, or not at all, and the kit's
// auto-store adds an '_unchecked' sentinel to it.
function queryList (value, allowed) {
  var list = (Array.isArray(value) ? value : [value]).filter(function (v) {
    return v && v !== '_unchecked'
  })
  return allowed ? list.filter(function (v) { return allowed.indexOf(v) !== -1 }) : list
}

function registrationFilterOptions () {
  var years = {}
  allRegistrations().forEach(function (r) { if (r.year) years[r.year] = true })
  return {
    years: Object.keys(years).sort(),
    submissionStatuses: REG_FILTER_STATUSES,
    submissionTypes: REG_SUBMISSION_TYPES
  }
}

function readRegistrationFilters (query) {
  var options = registrationFilterOptions()
  return {
    submissionStatus: queryList(query[REG_FILTER_KEYS.submissionStatus], REG_FILTER_STATUSES),
    year: queryList(query[REG_FILTER_KEYS.year], options.years),
    submissionType: queryList(query[REG_FILTER_KEYS.submissionType], REG_SUBMISSION_TYPES)
  }
}

// Within a group the values are OR'd; across groups, AND'd.
function applyRegistrationFilters (rows, filters) {
  return rows.filter(function (r) {
    // A re-submission's own status is a submission status too, so a row
    // matches on either column: Pending finds a pending re-submission sitting
    // under its Granted original.
    if (filters.submissionStatus.length &&
      filters.submissionStatus.indexOf(r.shownStatus || r.registrationStatus) === -1 &&
      filters.submissionStatus.indexOf(r.shownResubmissionStatus) === -1) return false
    if (filters.year.length && filters.year.indexOf(String(r.year)) === -1) return false
    if (filters.submissionType.length &&
      filters.submissionType.indexOf(r.shownResubmissionStatus ? 'resubmission' : 'original') === -1) return false
    return true
  })
}

// The two statuses a filter variant's list shows for a row.
//
// A re-submission's row shows its original's status as the Submission status
// and its own as the Re-submission status. Since 16 Oct 2026 a re-submission
// is its own submission, nested under the original it follows
// (lib/data/registrations.js), which sets originalStatus on its row. It
// follows a Granted or Refused original and is itself Pending, Queried,
// Accepted or Rejected; nothing follows a Cancelled registration (CLAUDE.md,
// "Status vocabularies").
//
// Any other row, an original included, shows its own status and no
// re-submission status.
function withShownStatuses (row) {
  var shown = { shownStatus: row.registrationStatus, shownStatusClass: row.displayStatusClass }
  if (row.originalStatus) {
    shown.shownStatus = row.originalStatus
    shown.shownStatusClass = REGISTRATION_TAG_CLASSES[row.originalStatus] || ''
    if (row.registrationStatus !== 'Not submitted') {
      shown.shownResubmissionStatus = row.registrationStatus
      shown.shownResubmissionStatusClass = row.displayStatusClass
    }
  }
  return Object.assign({}, row, shown)
}

// The filters as a query-string suffix, so the sub-navigation and the search
// form carry them across.
function registrationFilterQuery (filters) {
  var parts = []
  Object.keys(REG_FILTER_KEYS).forEach(function (key) {
    filters[key].forEach(function (v) {
      parts.push(encodeURIComponent(REG_FILTER_KEYS[key]) + '=' + encodeURIComponent(v))
    })
  })
  return parts.length ? '&' + parts.join('&') : ''
}

// The data mojFilter's selectedFilters wants: one category per filter in use,
// each tag linking to the page without that one value. Labels are text; the
// template renders them.
function selectedRegistrationFilters (filters, query, path, activeTab, producerType) {
  // No tab on the side variant, which has none.
  var base = path + '?' + (activeTab ? 'tab=' + activeTab + '&' : '') + 'producer-type=' + producerType +
    (query['reg-search'] ? '&reg-search=' + encodeURIComponent(query['reg-search']) : '')
  var categories = []
  Object.keys(REG_FILTER_KEYS).forEach(function (key) {
    if (!filters[key].length) return
    categories.push({
      key: key,
      items: filters[key].map(function (value) {
        var without = Object.assign({}, filters)
        without[key] = filters[key].filter(function (v) { return v !== value })
        return { value: value, href: base + registrationFilterQuery(without) }
      })
    })
  })
  return categories.length ? { categories: categories, clearHref: base } : null
}

// Direct producers scope by typeLabel, schemes by submission size.
function scopedRegistrations (producerType) {
  var SCHEME_PREFIX = 'compliance-scheme-'
  if (producerType.indexOf(SCHEME_PREFIX) === 0) {
    return loadSchemeSubmissions(producerType.slice(SCHEME_PREFIX.length))
      .filter(function (r) { return inRegulatorPool(r.orgId) })
  }

  var typeLabel = REGISTRATION_SUB_NAV[producerType]
  return loadRegistrations().filter(function (r) { return r.typeLabel === typeLabel && inRegulatorPool(r.orgId) })
}

// ============================================
// REGISTRATION DETAILS AND DECISIONS
// ============================================
//
// Decisions are shared (lib/state/decisions.js): granting a registration here
// moves the row in caseworking registration allocation too.
var REG_SESSION = {
  // Shared with caseworking registration allocation and registration details.
  STATUS_OVERRIDES: decisions.STORES.registration,
  GRANT_SUCCESS: 'a21r-grant-success',
  QUERY_SUCCESS: 'a21r-query-success',
  REFUSE_SUCCESS: 'a21r-refuse-success',
  CANCEL_SUCCESS: 'a21r-cancel-success',
  ALLOCATION_EVENTS: 'a21r-allocation-events',
  // The list tab last open, so the details page's Back returns to it, as on certificates.
  LIST_TAB: 'a21r-list-tab'
}

// One assign or unassign on a registration or packaging data case's history,
// kept in the session (brief 2026-12-11-record-assign-and-unassign). Dated as
// a decision is (app/lib/state/decisions.js), so the two sort together; seq
// orders events and decisions that share a minute (S12).
function recordCaseAllocation (req, storeKey, overrides, ref, byName, toName) {
  var bag = req.session.data[storeKey] || {}
  var list = bag[ref] = bag[ref] || []
  var now = new Date()
  var decided = ((overrides[ref] || {}).historyEntries || []).length
  list.push({
    type: toName ? 'assigned' : 'unassigned',
    to: toName || '',
    by: byName || pageContent.load('v4/includes/allocation/activity').unknownUser,
    date: now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    time: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    seq: 2 * decided + list.length / 1000
  })
  req.session.data[storeKey] = bag
}

var REG_LIST_URL = '/' + version + BASE + '/registration/index'
var REG_DETAILS_BASE = '/' + version + BASE + '/registration'

var ADMIN_USER_ID = allocationLayer.PERSONAS['admin-user'].id

// A list's words for allocation, read on each use: its Team workload columns,
// caption and headline in v4/includes/allocation/panel.content.md, and the
// assign page's column headings in assign-to-basic-user.content.md, each in
// the list's own group. createAllocation copies the caption and the headings
// into its wf when it is called, so listWordsOnWf makes them getters there.
function workloadColumn (list, key, status) {
  return {
    key: key,
    status: status,
    get label () { return pageContent.lookup('v4/includes/allocation/panel', list + '.workloadColumns', key) }
  }
}
function listHeadline (list) {
  return pageContent.lookup('v4/includes/allocation/panel', list, 'headlineHeading')
}
function listWordsOnWf (allocation, list) {
  Object.defineProperties(allocation.wf, {
    idLabel: { enumerable: true, get: function () { return pageContent.lookup('v4/includes/allocation/assign-to-basic-user', 'lists.' + list, 'id') } },
    nameLabel: { enumerable: true, get: function () { return pageContent.lookup('v4/includes/allocation/assign-to-basic-user', 'lists.' + list, 'name') } },
    workloadCaption: { enumerable: true, get: function () { return pageContent.lookup('v4/includes/allocation/panel', list, 'workloadCaption') } }
  })
}

// Allocation for registration. A case is one submission, by reference, in
// whichever of the four lanes it sits. Cancelled registrations are historical
// records, so they are neither allocated nor counted.
var regAllocation = allocationLayer.createAllocation({
  key: 'registration',
  grid: true,
  urlBase: '/' + version + BASE + '/registration',
  listPage: 'index',
  idField: 'refNumber',
  rowLabelField: 'orgName',
  // idLabel, nameLabel and workloadCaption: listWordsOnWf, below.
  statusField: 'registrationStatus',
  oldestFirst: newestFirst('submittedAt', 'orgName', true),
  poolStatus: 'Pending',
  activeStatuses: ['Pending', 'Queried'],
  workloadColumns: [
    workloadColumn('registration', 'queried', 'Queried'),
    workloadColumn('registration', 'pending', 'Pending'),
    workloadColumn('registration', 'granted', 'Granted'),
    workloadColumn('registration', 'refused', 'Refused')
  ],
  get headlineHeading () { return listHeadline('registration') },
  subNavParam: 'producer-type',
  normaliseSubNav: function (value) {
    return LEGACY_SUB_NAV[value] || (REGISTRATION_SUB_NAV[value] ? value : 'large-producer')
  },
  allRows: function (req) { return withStatusOverrides(allRegistrations(), req) },
  rowsFor: function (req, lane) { return withStatusOverrides(scopedRegistrations(lane), req) },
  // Bulk assign draws only from the chosen area (brief S7).
  poolFilter: function (req, rows) { return inChosenArea(req, rows, 'registration') },
  // Allocated by producer: a query or re-submission stays with whoever holds
  // the producer. Cancellations are records, not work, so they stay out.
  familyKeyOf: function (row) { return row.registrationStatus === 'Cancelled' ? null : row.orgId },
  // Sample data: Bowland Foods and Imperial Polythene are held by nobody, so
  // their re-submissions arrive Unassigned (user, 12 Nov 2026).
  seedUnassignedFamilies: ['272829', '686970'],
  // Sample data: the admin user holds Amberdale and Jason Plastics, so their
  // re-submissions show in Assigned to me (user, 12 Nov 2026).
  seedFamilyHolders: { 171819: ADMIN_USER_ID, 717273: ADMIN_USER_ID },
  // The producer's packaging data goes with its registration.
  afterSave: function (req, owners) { pdAllocation.assignFamilies(req, owners) },
  onAllocate: function (req, ref, byName, toName) {
    recordCaseAllocation(req, REG_SESSION.ALLOCATION_EVENTS, getStatusOverrides(req), ref, byName, toName)
  },
  // Completed offers only a case that can be cancelled, and a held decided
  // case stays there (brief 2026-12-09-reopen-closed-case, P1, P2).
  takeable: function (req, row) { return cancellable(req, { record: row }) },
  decidedStayInCompleted: true
})
listWordsOnWf(regAllocation, 'registration')

// Cancel — a granted original only, as on the live service: one reason
// page, then cancelled. A re-submission is never cancelled, only rejected.
// Not while a re-submission is open: a re-submission only follows a Granted
// or Refused original, so it is decided first.
function cancellable (req, match) {
  if (!match || match.record.isResubmission) return false
  var row = withStatusOverrides([match.record], req)[0]
  if ((row.displayStatus || row.registrationStatus) !== 'Granted') return false
  return !withStatusOverrides(registrations.resubmissionRowsOf(match.record.refNumber), req).some(regAllocation.isActive)
}

// Allocation for packaging data, approved and delegated people, and
// organisation details: one case per submission (or request), Pending is the
// pool, and the workload counts the three status tabs. Wording from the
// packaging data and enrolment allocation explorations.
function reviewWorkload (list) {
  return [
    workloadColumn(list, 'pending', 'Pending'),
    workloadColumn(list, 'accepted', 'Accepted'),
    workloadColumn(list, 'rejected', 'Rejected')
  ]
}
var PD_WORKLOAD = reviewWorkload('packagingData')

var pdAllocation = allocationLayer.createAllocation({
  key: 'packaging-data',
  grid: true,
  urlBase: '/' + version + BASE + '/packaging-data',
  listPage: 'index',
  idField: 'refNumber',
  rowLabelField: 'orgName',
  idColumnField: 'orgId',
  // idLabel, nameLabel and workloadCaption: listWordsOnWf, below.
  statusField: 'packagingStatus',
  oldestFirst: newestFirst('submittedAt', 'orgName', true),
  poolStatus: 'Pending',
  // A queried submission stays work, with whoever queried it.
  activeStatuses: ['Pending', 'Queried'],
  workloadColumns: [PD_WORKLOAD[0], workloadColumn('packagingData', 'queried', 'Queried'), PD_WORKLOAD[1], PD_WORKLOAD[2]],
  get headlineHeading () { return listHeadline('packagingData') },
  subNavParam: 'producer-type',
  normaliseSubNav: pdLane,
  allRows: function (req) { return withPackagingOverrides(loadPackagingData(), req) },
  rowsFor: function (req, lane) {
    return withPackagingOverrides(loadPackagingData().filter(function (s) { return s.lane === lane }), req)
  },
  // Bulk assign draws only from the chosen area (brief S7).
  poolFilter: function (req, rows) { return inChosenArea(req, rows, 'packaging-data') },
  // Allocated by producer. January to June (H1) goes to whoever holds the
  // registration, so the basic user has both in their queue. July to
  // December (H2) is assigned on its own, so its producer key is separate
  // and registration never moves it (team decision, 3 Nov 2026).
  familyKeyOf: function (row) { return /^July/.test(row.SubmissionPeriod || '') ? row.orgId + '-H2' : row.orgId },
  // A query answered by a re-submission is done: it moves to Completed, still
  // tagged Queried (user, 11 Nov 2026; see markAnsweredQueries).
  isActive: function (row) { return ['Pending', 'Queried'].indexOf(row.packagingStatus) !== -1 && !row.answeredByResubmission },
  familyOwners: function (req) { return regAllocation.ownersByFamily(req) },
  // As registration's: these producers' re-submissions arrive Unassigned.
  seedUnassignedFamilies: ['272829', '686970'],
  // As registration's: Sun Europa and Euro Packaging for Assigned to me.
  seedFamilyHolders: { 900117: ADMIN_USER_ID, 565758: ADMIN_USER_ID },
  onAllocate: function (req, ref, byName, toName) {
    recordCaseAllocation(req, PD_SESSION.ALLOCATION_EVENTS, getPackagingOverrides(req), ref, byName, toName)
  }
})
listWordsOnWf(pdAllocation, 'packagingData')

var apAllocation = allocationLayer.createAllocation({
  key: 'approved-persons',
  grid: true,
  urlBase: '/' + version + BASE + '/approved-persons',
  listPage: 'index',
  idField: 'id',
  rowLabelField: 'organisation',
  idColumnField: 'submissionId',
  // idLabel, nameLabel and workloadCaption: listWordsOnWf, below.
  statusField: 'applicationStatus',
  poolStatus: 'Pending',
  activeStatuses: ['Pending'],
  workloadColumns: reviewWorkload('approvedPersons'),
  get headlineHeading () { return listHeadline('approvedPersons') },
  // Read raw (load), as templates capitalise it.
  get noun () {
    var apListWords = pageContent.load('v4/approved-persons/index')
    return apListWords.noun
  },
  // The admin user's Completed is back (brief 2026-12-03): auto-approved
  // applications sit there, with a tag that shows they were verified.
  adminOmitTabs: [],
  // Every pending application is already with someone, in batches of 10.
  // One roster for every section (brief 2026-11-17-v4-people-picker).
  seedBatch: 10,
  oldestFirst: newestFirst('applicationAt', 'organisation', true),
  // 30 waiting in Unassigned (user, 3 Dec 2026): every new application that
  // needs review (none is assigned yet), then 24 more. The team keeps its 25.
  seedUnassignedRow: function (r) { return !!(r.check && r.check.isNew) },
  // After assigning to the team, back on Unassigned to carry on (user, 4 Dec 2026).
  afterAssignTab: 'unassigned',
  seedUnassigned: 24,
  subNavParam: null,
  // Page 1 holds new applications only (briefs/2026-12-07-approved-people-three-pages.md).
  allRows: function (req) { return loadRequests(req, false, 'new') },
  rowsFor: function (req) { return loadRequests(req, false, 'new') },
  // On the organisation's history, which apHistoryFor reads (brief
  // 2026-12-11-record-assign-and-unassign). seq orders it against a decision
  // in the same minute (S12).
  onAllocate: function (req, id, byName, toName) {
    var row = loadRequests(req, false, 'new').filter(function (r) { return r.id === id })[0]
    if (!row) return
    var orgId = row.record.orgId
    var now = new Date()
    var date = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    var time = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
    var decided = ((getApplicationOverrides(req)[id] || {}).historyEntries || []).length
    var earlier = ((req.session.data[AP_SESSION.HISTORY] || {})[orgId] || []).length
    recordApEvent(req, orgId, {
      event: toName ? 'assigned' : 'unassigned',
      to: toName || '',
      by: byName || undefined,
      sortKey: toIsoDateTime(date, time),
      seq: 2 * decided + earlier / 1000
    })
  }
})
listWordsOnWf(apAllocation, 'approvedPersons')

var findRegistrationByRef = registrations.findByRef

function getStatusOverrides (req) {
  return req.session.data[REG_SESSION.STATUS_OVERRIDES] || {}
}

function applyStatusOverride (req, refNumber, status, reason) {
  // Granting or refusing a re-submission records Accepted or Rejected.
  decisions.decide(req, 'registration', refNumber, { status: registrations.decisionStatusFor(refNumber, status), reason: reason }, REG_SESSION.STATUS_OVERRIDES)
}

// A decision taken on the details page has to move the row between tabs on
// the list, so both read the same bag.
// Who decided a registration the data already holds as decided, and when.
// The data carries no decider, so one is seeded on the reference: a basic
// user, a few days after it was submitted. Activity records actions, never
// who merely holds the case, so this is not the holder.
var REG_DECIDED_STATUSES = ['Queried', 'Granted', 'Refused', 'Accepted', 'Rejected', 'Cancelled']
var PD_DECIDED_STATUSES = ['Queried', 'Accepted', 'Rejected']
var PD_TAB_STATUSES = ['Pending', 'Queried', 'Accepted', 'Rejected']
var seedHash = require('../../lib/data/certificates').previousYearsHash
var SEED_MONTHS = require('../../lib/data/certificates').MONTH_NAMES

// status: the row's own status, the registration status when not given.
// Sample data: the basic user decided these re-submissions, so her own
// Completed tab has some (user, 12 Nov 2026). Valpak's is the producer she holds.
var SEEDED_DECIDERS = {
  'R25EP1122334455-R1': allocationLayer.PERSONAS['basic-user'].name,
  'R25EP3210987654-R1': allocationLayer.PERSONAS['basic-user'].name,
  'R25EP3210987654-R2': allocationLayer.PERSONAS['basic-user'].name
}

function seededDecision (row, status) {
  status = status || row.registrationStatus
  if (REG_DECIDED_STATUSES.indexOf(status) === -1) return null
  var submitted = new Date(row.date)
  if (isNaN(submitted)) return null
  var people = allocationLayer.basicUsers()
  var h = seedHash(String(row.refNumber) + '-decided')
  var at = new Date(submitted.getFullYear(), submitted.getMonth(), submitted.getDate() + 2 + h % 9)
  var hh = 9 + h % 8
  var mm = h % 60
  var date = at.getDate() + ' ' + SEED_MONTHS[at.getMonth()] + ' ' + at.getFullYear()
  var time = (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm
  // Compared with the signed-in user's name, so read raw (load).
  var activityWords = pageContent.load('v4/includes/allocation/activity')
  return {
    action: status,
    by: SEEDED_DECIDERS[row.refNumber] || (people.length ? people[h % people.length].name : activityWords.unknownUser),
    date: date,
    time: time,
    stamp: date + ' at ' + time
  }
}

function withStatusOverrides (rows, req) {
  var bag = getStatusOverrides(req)
  return registrations.withResubmissionStatus(rows.map(function (row) {
    var override = bag[row.refNumber]
    if (!override) {
      var seeded = row.actionedBy ? null : seededDecision(row)
      return seeded
        ? Object.assign({}, row, { actionedBy: seeded.by, actionVerb: seeded.action, actionStamp: seeded.stamp })
        : row
    }
    return Object.assign({}, row, {
      // The status before this session's decisions, for the history (S25).
      dataStatus: row.dataStatus || row.registrationStatus,
      registrationStatus: registrations.tabStatusFor(override.status),
      displayStatus: override.status,
      displayStatusClass: REGISTRATION_TAG_CLASSES[override.status] || '',
      actionedBy: override.actionedBy,
      actionVerb: override.status,
      actionStamp: override.stamp,
      actionReason: override.reason
    })
  }))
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

// The file name the page shows for each producer size. Download serves the
// producer's own generated file under that name (lib/generated-submissions.js);
// a record that is not a producer gets this sample itself.
var ORG_DETAILS_FILES = {
  'Large producer': 'sample-registration.csv',
  'Small producer': 'sample-registration-small-producer.csv',
  'Compliance scheme': 'sample-registration.csv'
}

// Rows from lib/data/packaging.js, the same caseworking allocation lists.
// v4's own packaging submissions: separate from registration, with queries
// and re-submissions (lib/v4/packaging-submissions.js).
function loadPackagingData () {
  return pdSubmissions.build(packagingRows.rows()
    .filter(function (s) { return inRegulatorPool(s.orgId) }))
    .map(function (s) {
      var status = packagingRows.statusOf(s)
      return Object.assign({}, s, {
        producerType: producerTypeFor(s),
        lane: pdLaneOf(s),
        packagingStatus: status,
        displayStatus: status,
        displayStatusClass: PACKAGING_TAG_CLASSES[status] || '',
        submissionDateIso: toIsoDate(s.date),
        submittedAt: toIsoDateTime(s.date, s.time),
        periodSortKey: periodSortKey(s.SubmissionPeriod)
      })
    })
}

// ============================================
// PACKAGING DATA DETAILS AND DECISIONS
// ============================================
//
// Decisions are shared (lib/state/decisions.js): accepting a submission here
// moves the row in caseworking packaging data allocation too.
var PD_SESSION = {
  // Shared with option 2 and caseworking allocation (decided 16 Oct 2026).
  STATUS_OVERRIDES: decisions.STORES.packaging,
  ACCEPT_SUCCESS: 'a21p-accept-success',
  REJECT_SUCCESS: 'a21p-reject-success',
  QUERY_SUCCESS: 'a21p-query-success',
  ALLOCATION_EVENTS: 'a21p-allocation-events',
  // The list tab last open, so the details page's Back returns to it, as on certificates.
  LIST_TAB: 'a21p-list-tab'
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
  decisions.decide(req, 'packaging', refNumber, { status: status, reason: reason, resubmissionRequired: resubmission }, PD_SESSION.STATUS_OVERRIDES)
}

// A decision taken on the details page has to move the row between tabs on
// the list, so both read the same bag.
function withPackagingOverrides (rows, req) {
  var bag = getPackagingOverrides(req)
  return markAnsweredQueries(rows.map(function (row) {
    var override = bag[row.refNumber]
    if (!override) {
      // Decisions already in the data get a seeded decider, as registration's do.
      var seeded = row.actionedBy || PD_DECIDED_STATUSES.indexOf(row.packagingStatus) === -1 ? null : seededDecision(row, row.packagingStatus)
      return seeded
        ? Object.assign({}, row, {
          actionedBy: seeded.by,
          actionVerb: seeded.action,
          actionStamp: seeded.stamp,
          actionReason: row.queryReason || row.actionReason,
          // A rejection in the data recorded no answer; most ask for one.
          resubmissionRequired: row.resubmissionRequired || (seeded.action === 'Rejected' ? 'yes' : null)
        })
        : row
    }
    return Object.assign({}, row, {
      packagingStatus: override.status,
      displayStatus: override.status,
      displayStatusClass: PACKAGING_TAG_CLASSES[override.status] || '',
      actionedBy: override.actionedBy,
      actionVerb: override.status,
      actionStamp: override.stamp,
      actionReason: override.reason,
      resubmissionRequired: override.resubmissionRequired
    })
  }))
}

// A query is answered by re-submitting (3 Nov 2026), so a queried submission
// with a newer submission in its family is no longer work (user, 11 Nov
// 2026). It keeps its own status, Queried.
function markAnsweredQueries (rows) {
  var newest = {}
  rows.forEach(function (r) {
    var key = r.originalRef || r.refNumber
    if ((r.submittedAt || '') > (newest[key] || '')) newest[key] = r.submittedAt
  })
  return rows.map(function (r) {
    var answered = r.packagingStatus === 'Queried' && (newest[r.originalRef || r.refNumber] || '') > (r.submittedAt || '')
    return answered ? Object.assign({}, r, { answeredByResubmission: true }) : r
  })
}

// The published example file for each producer size: the fallback for a row
// with no generated file (lib/generated-submissions.js builds each producer's own).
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
// Decisions are shared (lib/state/decisions.js): accepting an application here
// moves the row in caseworking enrolment allocation too.
var AP_SESSION = {
  // Shared with option 2 and caseworking allocation (decided 16 Oct 2026).
  STATUS_OVERRIDES: decisions.STORES.application,
  ACCEPT_SUCCESS: 'a21a-accept-success',
  REJECT_SUCCESS: 'a21a-reject-success',
  TRANSFERS: 'a21a-transfers',
  TRANSFER_SUCCESS: 'a21a-transfer-success',
  // Brief 2026-12-03: organisations whose delegated people became basic users,
  // history events (removed, notified) and case notes, per organisation.
  DEMOTED_ORGS: 'a21a-demoted-orgs',
  HISTORY: 'a21a-ap-history',
  NOTES: 'a21a-ap-notes',
  NOTE_ERROR: 'a21a-ap-note-error',
  REMOVE_REASON: 'a21a-remove-reason',
  // The reason chosen on the reject page, per application, until it is
  // confirmed on the check page (brief 2026-12-09-reject-application-check-answers, Q2).
  REJECT_REASONS: 'a21a-reject-reasons',
  // The regulator and reason chosen on the transfer page, per application,
  // until they are confirmed on its check page (user, 11 Dec 2026).
  TRANSFER_ANSWERS: 'a21a-transfer-answers',
  // The list tab last open, so the organisation page's Back returns to it, as on certificates.
  LIST_TAB: 'a21a-list-tab'
}

// The regulators an application can be transferred to, from the signed-in
// Environment Agency user. Wording from the live service's transfer page, in
// approved-persons/transfer-organisation.content.md: `label` is the radio,
// `name` is how the success banner names it — the live service says
// "Northern Ireland Environment (NIEA)" on the radio and "Northern Ireland
// Environment Agency (NIEA)" in the banner. The banner's name is kept in the
// session, so it is read raw (load); the radio's is shown straight away.
function transferRegulators () {
  var transferWords = pageContent.pageContent('v4/approved-persons/transfer-organisation')
  var transferRawWords = pageContent.load('v4/approved-persons/transfer-organisation')
  return Object.keys(transferRawWords.regulators).map(function (value) {
    return { value: value, label: transferWords.regulators[value].label, name: transferRawWords.regulators[value].name }
  })
}

// 7 of the EA Enrolment Tracker's 8 rejection reasons, word for word (its
// Reference tab), then Other with the regulator's own words (user, 3 Dec 2026).
// In approved-persons/reject-application.content.md. read: pageContent.load
// for the reason kept with the decision.
function rejectionReasons (read) {
  var reasons = (read || pageContent.pageContent)('v4/approved-persons/reject-application').reasons
  return Object.keys(reasons).map(function (value) { return { value: value, text: reasons[value] } })
}

var AP_LIST_URL = '/' + version + BASE + '/approved-persons/index'
var AP_DETAILS_BASE = '/' + version + BASE + '/approved-persons'

function getApplicationOverrides (req) {
  return req.session.data[AP_SESSION.STATUS_OVERRIDES] || {}
}

function applyApplicationOverride (req, personId, status, reason) {
  decisions.decide(req, 'application', personId, { status: status, reason: reason }, AP_SESSION.STATUS_OVERRIDES)
}

// A person's application with this session's decision laid over it.
function withApplicationOverride (person, bag) {
  var override = bag[person.id]
  var status = (override && override.status) || person.applicationStatus || 'Pending'
  // A decision in the data carries who, when and why, as a session one does.
  var seeded = person.decision || {}
  return Object.assign({}, person, {
    status: status,
    displayStatusClass: REVIEW_TAG_CLASSES[status] || '',
    actionedBy: override ? override.actionedBy : (seeded.by || null),
    actionStamp: override ? override.stamp : (seeded.date ? seeded.date + ' at ' + seeded.time : null),
    actionReason: override ? override.reason : (seeded.reason || null)
  })
}

// One row per APPLICATION, not per request (brief
// 2026-12-03-approved-people-companies-house-verification, "split is
// important"): an organisation's approved person and delegated person are two
// rows, each allocated and decided on its own. A row keeps `people` (just the
// one person) so the code that reads a request still works.
//
// Live records are read before cancelled ones, and a person already seen is
// skipped (lib/data/applications.js). An organisation transferred to another
// regulator this session leaves the list altogether, and so do delegated
// people changed to basic users when the approved person went (Q5).
var AP_PENDING_LIMIT = 55

// New approved person applications and their Companies House check, made once
// at submission. Any other approved person application is a change.
var chChecks = require('../../data/v4-companies-house-checks.json').new
// The organisation's company type, from its record.
function organisationTypeFor (record) {
  return (record && record.organisationType) || null
}
// The organisation types that have a Companies House number (user, 17 Dec 2026).
var COMPANIES_HOUSE_TYPES = ['UK limited company', 'Limited liability partnership', 'Limited partnership', 'Overseas organisation registered with Companies House']

// One approved person per organisation (user, 3 Dec 2026). Under the V1
// change process the old approved person is removed before the new one comes
// in for approval, so where the data holds an accepted approved person and a
// pending one, the accepted one is already gone in v4: off the organisation
// page and out of the lists. v3 reads the same data and is untouched.
//
// A rejected one with a newer application pending is earlier, not gone: off
// the organisation page only, still in Completed (brief
// 2026-12-18-iteration-links, Q3 and Q6).
function earlierApIds (withLater) {
  var byOrg = {}
  applications.getApplicants(null, { withEnrolments: true, withLater: withLater, recentPending: true }).forEach(function (a) {
    if (a.person.type !== 'Approved person') return
    ;(byOrg[a.record.orgId] = byOrg[a.record.orgId] || []).push(a.person)
  })
  var ids = { replaced: {}, rejected: {} }
  Object.keys(byOrg).forEach(function (orgId) {
    var aps = byOrg[orgId]
    function has (status) { return aps.some(function (p) { return (p.applicationStatus || 'Pending') === status }) }
    // A later application, pending or already rejected, means the old one was removed first.
    if (!has('Pending') && !has('Rejected')) return
    aps.forEach(function (p) {
      if (p.applicationStatus === 'Accepted') ids.replaced[p.id] = true
      if (p.applicationStatus === 'Rejected' && has('Pending')) ids.rejected[p.id] = true
    })
  })
  return ids
}
var EARLIER_AP_IDS = earlierApIds(false)
var EARLIER_AP_IDS_WITH_LATER = earlierApIds(true)
var REPLACED_AP_IDS = EARLIER_AP_IDS.replaced

// An organisation's later application is in the data only for the Historical
// submissions flag (user, 18 Dec 2026): off, each has one approved person.
function laterApplicationsOn (req) {
  return !!req && featureFlags.isOn(req.session.data, 'historical-submissions', 'approved-persons')
}

function earlierAps (req) {
  return laterApplicationsOn(req) ? EARLIER_AP_IDS_WITH_LATER : EARLIER_AP_IDS
}

// Decided before this session, from the data: approved people removed after
// acceptance (person.removal), and organisations left with no approved person,
// whose delegated people are basic users now (Q5).
var SEEDED_REMOVED_IDS = []
var SEEDED_DEMOTED_ORGS = []
applications.getApplicants(null, { withEnrolments: true, recentPending: true }).forEach(function (a) {
  if (a.person.type !== 'Approved person' || REPLACED_AP_IDS[a.person.id]) return
  if (a.person.removal) SEEDED_REMOVED_IDS.push(a.person.id)
  if ((a.person.removal || a.person.applicationStatus === 'Rejected') && SEEDED_DEMOTED_ORGS.indexOf(a.record.orgId) === -1) SEEDED_DEMOTED_ORGS.push(a.record.orgId)
})

// Wording for the check column: placeholders until content design gives it
// (brief section 4). Tag colours: green verified, orange needs a closer look.
// Tag wording from the user, 3 Dec 2026: "Verified is on companies house,
// Unverfied is entered manually"; changes and delegated people (no check)
// are Unverified too. A "no match" can't happen: the front end only offers
// names that are on Companies House (user, 3 Dec 2026).
// The tags' words are in approved-persons/includes/applications-tabs.content.md
// (checkTags), read once per list by the caller and passed to chCheckFor.
var CH_CHECK_TAGS = {
  verified: { classes: 'govuk-tag--green', sortValue: '3' },
  'not-on-companies-house': { classes: 'govuk-tag--orange', sortValue: '1' },
  'entered-by-hand': { classes: 'govuk-tag--orange', sortValue: '2' },
  review: { classes: 'govuk-tag--orange', sortValue: '2' }
}
function chCheckWords () {
  var words = {}
  Object.keys(CH_CHECK_TAGS).forEach(function (key) {
    words[key] = pageContent.lookup('v4/approved-persons/includes/applications-tabs', 'checkTags', key)
  })
  return words
}
// History: the approved people workflow's labels, then the events this brief
// adds, as placeholders. A function, so the words are read on each use.
function apActivityLabels () {
  var activityWords = pageContent.pageContent('v4/includes/allocation/activity')
  return Object.assign({}, allocationWorkflows.approvedPersonsActivityLabels(), {
    autoApproved: activityWords.autoAcceptFlag.autoApproved,
    companiesHouseVerified: activityWords.approvedPeopleEvents.companiesHouseVerified,
    removed: activityWords.approvedPeopleEvents.removed,
    transferred: activityWords.approvedPeopleEvents.transferred
  })
}

// Auto-accept is iteration 2 (Confluence v26 BR-13), behind a home page flag,
// off by default, so iteration 1 is what a developer sees (brief
// 2026-12-16-approved-people-auto-accept-flag).
function autoAcceptOn (req) {
  return !!req && featureFlags.isOn(req.session.data, 'auto-accept', 'approved-persons')
}

// A verified new approved person as the flag has them. Off: the 20 marked
// pendingWhenAutoAcceptOff wait in Unassigned, dated like any pending
// application, and the other verified ones were accepted by a caseworker. On:
// as the data, auto accepted. One of the 20 that a person decided this
// session stays a person's decision either way (S2, S3).
function apPersonForFlag (person, record, flagOn, bag) {
  var entry = person.type === 'Approved person' ? chChecks[person.id] : null
  if (!entry || entry.check !== 'verified') return person
  if (entry.pendingWhenAutoAcceptOff && (!flagOn || bag[person.id])) {
    return applications.recentPending(Object.assign({}, person, { applicationStatus: 'Pending', decision: null }), new Date())
  }
  if (!flagOn && person.applicationStatus === 'Accepted' && !person.decision) {
    return Object.assign({}, person, { decision: seededDecision({ refNumber: person.id, date: person.applicationDate || record.date }, 'Accepted') })
  }
  return person
}

// The check result for one application: a new approved person's from the
// data, otherwise "needs review" (changes and delegated people, always).
// tagWords: chCheckWords().
function chCheckFor (person, record, tagWords) {
  var entry = person.type === 'Approved person' ? chChecks[person.id] : null
  var key = entry ? entry.check : 'review'
  var tag = CH_CHECK_TAGS[key]
  return {
    key: key,
    isNew: !!entry,
    tagText: tagWords[key],
    tagClasses: tag.classes,
    sortValue: tag.sortValue,
    // The record's organisationType, as the live enrolment request shows it
    // (epr-regulator-service Views/Applications/EnrolmentRequests.cshtml:66-67).
    organisationType: organisationTypeFor(record),
    // Checked once, at submission (Q3).
    checkedOn: entry && key !== 'entered-by-hand' ? (person.applicationDate || record.date || '') : null
  }
}

// Organisations whose approved person was rejected or removed this session:
// their delegated people are now basic users (user, 3 Dec 2026, Q5).
function demotedOrgIds (req) {
  return (req ? (req.session.data[AP_SESSION.DEMOTED_ORGS] || []) : []).concat(SEEDED_DEMOTED_ORGS)
}

// uncapped: every application, for the organisation page and the hold-back
// rule, so an organisation's rows are never split by the list's cap.
// scope: 'new' (page 1, new approved person applications), 'change' (the
// current service's page: changes of approved person and delegated people,
// never capped), 'history' (with the approved people since replaced, as
// Removed) or 'all', the default (briefs/2026-12-07-approved-people-three-pages.md).
function loadRequests (req, uncapped, scope) {
  var bag = req ? getApplicationOverrides(req) : {}
  var transfers = req ? (req.session.data[AP_SESSION.TRANSFERS] || {}) : {}
  var demoted = demotedOrgIds(req)
  var removedIds = removedPersonIds(req)
  var flagOn = autoAcceptOn(req)
  var replaced = earlierAps(req).replaced
  var rows = []
  var tagWords = chCheckWords()
  // Another nation's producers are never this regulator's, as a transfer.
  applications.getApplicants(function (orgId) { return !!transfers[orgId] || !inRegulatorPool(orgId) }, { withEnrolments: true, withLater: laterApplicationsOn(req), recentPending: true }).forEach(function (a) {
    var record = a.record
    if (replaced[a.person.id] && scope !== 'history') return
    // A delegated person changed to a basic user leaves the queue; one
    // already decided stays on record in Completed. The history keeps every one.
    if (scope !== 'history' && a.person.type === 'Delegated person' && demoted.indexOf(record.orgId) !== -1 &&
      (a.person.applicationStatus || 'Pending') === 'Pending') return
    var person = withApplicationOverride(apPersonForFlag(a.person, record, flagOn, bag), bag)
    var check = chCheckFor(a.person, record, tagWords)
    // Only with the flag on, and never one a person decided this session.
    var autoApproved = flagOn && check.key === 'verified' && person.status === 'Accepted' && !bag[person.id]
    var status = person.status
    // Removed after the decision: flagged in the status column (user, 3 Dec 2026).
    // Wording and grey tag from v3 producer-view/version-2 section-approved-persons.njk:30.
    // Removed while still pending (current service, S5): no longer open work.
    if (status === 'Pending' && removedIds.indexOf(person.id) !== -1) status = 'Removed'
    var removedAfter = !!replaced[person.id] || ((status === 'Accepted' || status === 'Removed') && removedIds.indexOf(person.id) !== -1)
    rows.push({
      id: person.id,
      organisation: record.orgName,
      submissionId: record.orgId,
      record: record,
      person: person,
      people: [person],
      types: [person.type],
      personNames: person.name,
      // New for a new approved person. Everything else is a Change: a change
      // of approved person, or a delegated person (a permissions change in
      // the front end; user, 3 Dec 2026).
      requestType: check.isNew ? 'New' : 'Change',
      typeSortValue: person.type.toLowerCase(),
      check: check,
      autoApproved: autoApproved,
      applicationDate: person.applicationDate || record.date || '',
      applicationDateIso: toIsoDate(person.applicationDate || record.date),
      applicationAt: toIsoDateTime(person.applicationDate || record.date, person.applicationTime || record.time),
      applicationStatus: status,
      // Auto accepted in place of Accepted when the system decided it; a
      // person's acceptance stays Accepted (user, 3 Dec 2026).
      displayStatus: removedAfter ? 'Removed' : (autoApproved ? 'Auto accepted' : status),
      displayStatusClass: removedAfter ? 'govuk-tag--grey' : (REVIEW_TAG_CLASSES[status] || ''),
      // Who decided it, for Completed. Never a person for an auto-approval
      // (a decision the system made, S19).
      // No person decided an auto-approval: Actioned by says Not applicable
      // (user, 3 Dec 2026).
      actionedByNotApplicable: autoApproved,
      actionedBy: autoApproved ? null : (person.actionedBy ||
        ((seededDecision({ refNumber: person.id, date: person.applicationDate || record.date }, status) || {}).by || null))
    })
  })
  // The enrolment team is small: only the newest 55 open rows are kept (30
  // unassigned and 25 with the team, user 3 Dec 2026), not the whole backlog. Decided on the data's own
  // status, so accepting one does not pull another in. Counts rows (Q4).
  // New applications are few (about 120 a year), so every pending one is kept;
  // changes fill the rest, newest first.
  if (scope === 'new' || scope === 'change') {
    // A removed person is not a submission: left off the lists, kept on the
    // organisation page (user, 9 Dec 2026).
    rows = rows.filter(function (r) { return (r.requestType === 'New') === (scope === 'new') && r.displayStatus !== 'Removed' })
  }
  if (scope === 'change') return rows
  var pending = rows.filter(function (r) { return (r.person.applicationStatus || 'Pending') === 'Pending' })
  var keep = pending.filter(function (r) { return r.check.isNew }).map(function (r) { return r.id })
  pending.filter(function (r) { return !r.check.isNew })
    // Chosen on the date in the data, so the same rows are kept whatever today is.
    .sort(function (a, b) { return toIsoDate(a.person.originalApplicationDate) < toIsoDate(b.person.originalApplicationDate) ? 1 : -1 })
    .slice(0, AP_PENDING_LIMIT - keep.length)
    .forEach(function (r) { keep.push(r.id) })
  if (uncapped) return rows
  return rows.filter(function (r) {
    return (r.person.applicationStatus || 'Pending') !== 'Pending' || keep.indexOf(r.id) !== -1
  })
}

// A delegated person waits while the organisation's approved person is still
// pending — looked for across the organisation's rows, now that they are
// separate (S2).
function apHeldBack (row, rows) {
  return !!row && row.person.type === 'Delegated person' && row.person.status === 'Pending' && rows.some(function (r) {
    return r.submissionId === row.submissionId && r.person.type === 'Approved person' && r.person.status === 'Pending'
  })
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
var findApplicationRecord = applications.findApplicationRecord

function findPerson (record, personId) {
  var found = null
  ;(record.persons || []).forEach(function (p) {
    if (!found && p.id === personId) found = p
  })
  return found
}

// ============================================
// MANAGE YOUR ACCOUNT — TEAM LIST AND INVITATIONS
// ============================================
//
// Three linear question pages, a team list and a remove confirmation.
// Nothing stored backs this journey, so the rows come from a mock
// account-users.json: 20 active members and 2 unaccepted invitations.
// team-config.json is NOT this data — it holds regulator allocation
// teams, caseworkers and team leads used for assigning work.
//
// The data file is read-only, so the two things a session can change are
// held beside it: invitations sent (appended) and members removed (a list
// of ids filtered out). That keeps the JSON untouched between sessions.
var ACC_SESSION = {
  EMAIL: 'a21acc-email',
  USER_TYPE: 'a21acc-user-type',
  INVITATIONS: 'a21acc-invitations',
  REMOVED: 'a21acc-removed',
  INVITE_SUCCESS: 'a21acc-invite-success',
  REMOVE_SUCCESS: 'a21acc-remove-success'
}

var ACC_LIST_URL = '/' + version + BASE + '/manage-account/index'
var ACC_SECTION_BASE = '/' + version + BASE + '/manage-account'

// The radios post "basic" or "admin"; the table shows the label, from
// manage-account/check-details.content.md. read: pageContent.load for the
// label an invitation keeps.
function userTypeLabel (value, read) {
  var types = (read || pageContent.pageContent)('v4/manage-account/check-details').userTypes
  return types[value] || types.basic
}

// The live page sorts invitations above members, each group alphabetically
// — invitations by the only thing they show, members by name.
function byEmail (a, b) {
  return String(a.email || '').localeCompare(String(b.email || ''))
}

function byName (a, b) {
  return String(a.name || '').localeCompare(String(b.name || ''))
}

function removedIds (req) {
  return req.session.data[ACC_SESSION.REMOVED] || []
}

function sessionInvitations (req) {
  return req.session.data[ACC_SESSION.INVITATIONS] || []
}

// Seeded invitations plus any sent this session.
function loadInvitations (req) {
  var seeded = accountUsers.filter(function (user) { return user.status === 'pending' })
  return seeded.concat(sessionInvitations(req)).sort(byEmail)
}

// Active members, less anyone removed this session.
function loadMembers (req) {
  var removed = removedIds(req)
  return accountUsers.filter(function (user) {
    return user.status === 'active' && removed.indexOf(user.id) === -1
  }).sort(byName)
}

// Remove is only ever offered on an active member, so the lookup is
// scoped to them — a pending invitation id can never resolve here.
function findMember (req, id) {
  if (!id) return null
  var match = null
  loadMembers(req).forEach(function (member) {
    if (!match && member.id === id) match = member
  })
  return match
}

// ============================================
// MANAGE ORGANISATION AND THEIR APPROVED PERSON
// ============================================
//
// The one section of option 2 that is not a work queue. It starts from a
// search for a named organisation, so it keeps the live service's own search
// and results screens rather than the certificates list template.
//
// Two datasets, joined on orgId:
//   organisations.json  the organisation itself — name, ID, Companies House
//                       number, registered address and type. All 198 join to
//                       a submissions.json record, so every search result can
//                       open a populated organisation page.
//   submissions.json    persons[], typed Approved person, Delegated person,
//                       Admin user and Basic user — exactly the 4 tabs the
//                       live organisation page shows.
//
// Session prefix a21org-*, so removing an approved person here leaves v1 and
// the other options untouched. The input `name` attributes carry the prefix
// too, because the Prototype Kit stores every field under its own name.
// The live service shows Organisation type as "Direct producer" for everything
// that is not a compliance scheme. organisations.json stores a finer split —
// Large producer (98), Companies House Company (47), Small producer (29),
// Compliance scheme (22), Sole Trader (2) — and two of those are legal-entity
// types rather than producer types.
//
// Mapped for display only, and only on the two pages that mirror the live
// screens. The stored typeLabel is untouched, so registration's Large / Small
// lanes and the packaging data file names still work off it.
// The words are in manage-organisation/search-results.content.md, read raw
// (load), as the organisation view exploration compares them.
function liveOrgType (org) {
  if (!org) return ''
  var orgTypeWords = pageContent.load('v4/manage-organisation/search-results')
  return org.typeLabel === 'Compliance scheme' ? orgTypeWords.organisationTypes.complianceScheme : orgTypeWords.organisationTypes.directProducer
}

function withLiveType (org) {
  if (!org) return org
  return Object.assign({}, org, { displayType: liveOrgType(org) })
}

var ORG_SESSION = {
  SEARCH: 'a21org-search',
  SELECTED_ORG_ID: 'a21org-selected-org-id',
  SELECTED_ORG_NAME: 'a21org-selected-org-name',
  SELECTED_PERSON_ID: 'a21org-selected-person-id',
  SELECTED_PERSON_NAME: 'a21org-selected-person-name',
  NOMINATED: 'a21org-nominated-new-ap',
  SELECTION: 'a21org-new-ap-selection',
  FIRST_NAME: 'a21org-new-ap-first-name',
  LAST_NAME: 'a21org-new-ap-last-name',
  EMAIL: 'a21org-new-ap-email',
  // Set by a check page, read once by the organisation page, then cleared.
  REMOVED: 'a21org-removed',
  // The people removed in this session. submissions.json is static, so
  // without this the approved person would still be on the page the banner
  // has just said they were removed from.
  REMOVED_PERSON_IDS: 'a21org-removed-person-ids',
  // Set by a Change link on a check page, so the answer returns there
  // instead of carrying on through the journey.
  CHANGE: 'a21org-change',
  // 'nominate' when the journey started from the organisation page's own
  // nominate link rather than from removing someone.
  MODE: 'a21org-mode',
  // Nominations made this session, keyed by orgId. They show on the
  // organisation page as a pending approved person.
  NOMINATIONS: 'a21org-nominations',
  // Set by a nominate-only check page, read once by the organisation page.
  NOMINATED_NAME: 'a21org-nominated-name'
}

// Router paths, and the absolute base every link and redirect is built from.
// A redirect without the version prefix would not resolve — res.redirect is
// absolute and does not prepend the mount point.
var MO_PAGES = BASE + '/manage-organisation'
var MO_BASE = '/' + version + BASE + '/manage-organisation'
var MO_INDEX_URL = MO_BASE + '/index'

// The 4 tabs on the organisation page, in the order the live service shows
// them, keyed by the person type each one holds.
var ORG_PERSON_TYPES = {
  approved: 'Approved person',
  delegated: 'Delegated person',
  admin: 'Admin user',
  basic: 'Basic user'
}

// organisations.json is keyed by organisation ID rather than being a list.
function organisationList () {
  var bag = allOrganisations.organisations || {}
  return Object.keys(bag).map(function (orgId) { return bag[orgId] })
}

function findOrganisation (orgId) {
  var bag = allOrganisations.organisations || {}
  // Own keys only, so ?id=constructor finds nothing rather than Object.
  return orgId && Object.prototype.hasOwnProperty.call(bag, orgId) ? bag[orgId] : null
}

// The page asks for "the name or ID", so both match as substrings — that is
// how the live service's one box is described, and how v1 searched it. The
// registration list's stricter per-field rules are that list's own decision;
// they are not carried here.
// Only the signed-in regulator's own nation, as every v4 pool.
function searchOrganisations (searchTerm) {
  if (!searchTerm) return []
  var q = String(searchTerm).toLowerCase()
  return organisationList().filter(function (org) {
    if (!inRegulatorPool(org.orgId)) return false
    return String(org.orgName || '').toLowerCase().indexOf(q) !== -1 ||
      String(org.orgId || '').indexOf(q) !== -1
  })
}

// The live page prints the registered address over several lines, where the
// data holds one comma-separated string. Split in the route, so the template
// only renders.
function addressLinesFor (address) {
  if (!address) return []
  return String(address).split(',').map(function (part) {
    return part.trim()
  }).filter(function (part) {
    return part.length > 0
  })
}

// The submissions record an organisation's people sit on. A cancelled
// registration repeats the live record's people under a -C reference, so the
// live record is preferred — it is the organisation as it now stands.
// req: with the Historical submissions flag on, its later application too.
function recordForOrganisation (orgId, req) {
  if (!orgId) return null
  var match = null
  allSubmissions.forEach(function (record) {
    if (record.orgId !== orgId) return
    if (!match || (match.registrationStatus === 'Cancelled' && record.registrationStatus !== 'Cancelled')) {
      match = record
    }
  })
  // An organisation that has enrolled but not submitted: its enrolment.
  return match || applications.enrolmentRecords(laterApplicationsOn(req)).filter(function (e) { return e.orgId === orgId })[0] || null
}

// The organisation as it now stands, for the organisation view's summary:
// its most recent submission that is not a cancellation (S12).
// recordForOrganisation, above, keeps its first-found rule for the pages
// that already use it.
function currentRecordFor (orgId) {
  var match = null
  allSubmissions.forEach(function (record) {
    if (record.orgId !== orgId || record.registrationStatus === 'Cancelled') return
    if (!match || new Date(record.date) > new Date(match.date)) match = record
  })
  return match || recordForOrganisation(orgId)
}

function removedPersonIds (req) {
  var session = (req && req.session.data[ORG_SESSION.REMOVED_PERSON_IDS]) || []
  return session.concat(SEEDED_REMOVED_IDS.filter(function (id) { return session.indexOf(id) === -1 }))
}

// An organisation's people, grouped into the 4 tabs. Anyone removed in this
// session is left out, so the organisation page agrees with the banner above it.
function peopleFor (orgId, req) {
  var record = recordForOrganisation(orgId, req)
  var earlier = earlierAps(req)
  var removed = removedPersonIds(req)
  var grouped = {}

  // Delegated people whose approved person was rejected or removed this
  // session are basic users now (Q5).
  var demoted = demotedOrgIds(req).indexOf(orgId) !== -1
  function typeOf (person) {
    return demoted && person.type === ORG_PERSON_TYPES.delegated ? ORG_PERSON_TYPES.basic : person.type
  }
  Object.keys(ORG_PERSON_TYPES).forEach(function (key) {
    grouped[key] = ((record && record.persons) || []).filter(function (person) {
      return typeOf(person) === ORG_PERSON_TYPES[key] && removed.indexOf(person.id) === -1 &&
        !earlier.replaced[person.id] && !earlier.rejected[person.id]
    })
  })
  return grouped
}

function approvedPersonFor (orgId, req) {
  return peopleFor(orgId, req).approved[0] || null
}

// Everyone still on the account, whatever their type — the pool the
// replacement is chosen from.
function membersFor (orgId, req) {
  var grouped = peopleFor(orgId, req)
  return Object.keys(ORG_PERSON_TYPES).reduce(function (all, key) {
    return all.concat(grouped[key])
  }, [])
}

function findPersonOnRecord (record, personId) {
  var found = null
  ;((record && record.persons) || []).forEach(function (person) {
    if (!found && person.id === personId) found = person
  })
  return found
}

// The organisation's own members, then "Someone new" last — the live
// service's list. The captured organisation has no eligible members, so
// "Someone new" is its only option there; an organisation that has members
// shows them.
function nominationItems (orgId, req) {
  var removedId = req.session.data[ORG_SESSION.SELECTED_PERSON_ID]
  var removedName = req.session.data[ORG_SESSION.SELECTED_PERSON_NAME]
  var chosen = req.session.data[ORG_SESSION.SELECTION]
  var items = []

  // One person can hold two records against the same organisation — an
  // approved person who is also a delegated person, as Clare Belcher is on
  // 101112 (app-1018 and del-5097). That caused two faults here, so the list
  // is built by person rather than by record:
  //
  //   Excluded by name as well as by id, because excluding the removed id
  //   alone left the person's other record in the pool, and the page offered
  //   the person being removed as their own replacement.
  //
  //   De-duplicated by name, because a person holding two records was
  //   otherwise listed twice — two radios, same name, different values, with
  //   nothing on screen to tell them apart. The first record wins, and the
  //   four tabs are read approved, delegated, admin, basic, so the most
  //   senior record is the one offered.
  //   A rejected applicant never got the role, so is not offered as the
  //   replacement either.
  var seenNames = {}
  var overrides = getApplicationOverrides(req)
  membersFor(orgId, req).forEach(function (person) {
    if (person.id === removedId) return
    if (removedName && person.name === removedName) return
    if (withApplicationOverride(person, overrides).status === 'Rejected') return
    if (seenNames[person.name]) return
    seenNames[person.name] = true
    items.push({
      value: person.id,
      text: person.name,
      checked: chosen === person.id
    })
  })

  var selectWords = pageContent.pageContent('v4/manage-organisation/select-new-ap')
  items.push({
    value: 'someone-new',
    text: selectWords.someoneNew,
    checked: chosen === 'someone-new'
  })
  return items
}

// Both check pages end here: no confirmation page, just back to the
// organisation page with a one-time banner. The removal is recorded against
// the session so the person drops off the page they were removed from.
function completeRemoval (req) {
  var orgId = req.session.data[ORG_SESSION.SELECTED_ORG_ID]
  var personId = req.session.data[ORG_SESSION.SELECTED_PERSON_ID]
  var removed = removedPersonIds(req)

  // On record in the organisation's history. An auto-approved person's
  // removal carries the reason asked for and notifies them (Q7). Delegated
  // people become basic users, as the confirm page says (Q5).
  if (personId && removed.indexOf(personId) === -1) {
    var reason = req.session.data[AP_SESSION.REMOVE_REASON] || null
    var name = req.session.data[ORG_SESSION.SELECTED_PERSON_NAME] || ''
    recordApEvent(req, orgId, { event: 'removed', detail: name, reason: reason })
    demoteDelegates(req, orgId)
  }
  delete req.session.data[AP_SESSION.REMOVE_REASON]

  if (personId && removed.indexOf(personId) === -1) removed.push(personId)
  req.session.data[ORG_SESSION.REMOVED_PERSON_IDS] = removed
  // Kept in the session, so read raw (load).
  var orgPageWords = pageContent.load('v4/manage-organisation/organisation-details')
  req.session.data[ORG_SESSION.REMOVED] = req.session.data[ORG_SESSION.SELECTED_PERSON_NAME] || orgPageWords.banners.removed.unknownName

  recordNomination(req, orgId)
  clearAnswers(req)
  return orgUrlFor(orgId)
}

// One event in an organisation's application history, stamped now.
function recordApEvent (req, orgId, event) {
  var bag = req.session.data[AP_SESSION.HISTORY] || {}
  var user = req.session.data.currentUser || {}
  var now = new Date()
  // Kept in the session, so read raw (load).
  var activityWords = pageContent.load('v4/includes/allocation/activity')
  if (event.by === undefined) delete event.by
  ;(bag[orgId] = bag[orgId] || []).push(Object.assign({
    kind: 'system',
    by: user.name || user.roleLabel || activityWords.currentUser,
    dateText: now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    timeText: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
    sortKey: now.toISOString()
  }, event))
  req.session.data[AP_SESSION.HISTORY] = bag
}

function hasAcceptedApprovedPerson (req, orgId) {
  var removed = removedPersonIds(req)
  return loadRequests(req, true).some(function (r) {
    return r.submissionId === orgId && r.person.type === 'Approved person' &&
      r.person.status === 'Accepted' && removed.indexOf(r.id) === -1
  })
}

function demoteDelegates (req, orgId) {
  var orgs = demotedOrgIds(req)
  if (orgs.indexOf(orgId) === -1) orgs.push(orgId)
  req.session.data[AP_SESSION.DEMOTED_ORGS] = orgs
}

// An organisation's application history, newest first: each application's
// submission, Companies House check and decision (from the data, then this
// session), removals, notifications and case notes (S23).
function apHistoryFor (req, orgId) {
  var bag = getApplicationOverrides(req)
  var items = []
  function sortKey (date, time) { return toIsoDateTime(date, time) || '' }
  var tagWords = chCheckWords()
  var flagOn = autoAcceptOn(req)
  applications.getApplicants(function (o) { return String(o) !== String(orgId) }, { withEnrolments: true, withLater: laterApplicationsOn(req), recentPending: true }).forEach(function (a) {
    var p = apPersonForFlag(a.person, a.record, flagOn, bag)
    var date = p.applicationDate || a.record.date
    var check = chCheckFor(p, a.record, tagWords)
    items.push({ kind: 'system', event: 'submitted', detail: p.name, dateText: date, timeText: p.applicationTime, sortKey: sortKey(date, p.applicationTime) })
    // The Companies House outcome from submission, whoever decides it
    // (Confluence v26 BR-03; brings back the row dropped on 3 Dec 2026).
    if (check.key === 'verified') {
      items.push({ kind: 'system', event: 'companiesHouseVerified', detail: p.name, dateText: date, sortKey: sortKey(date, p.applicationTime) + 'a' })
    }
    // notified: the producer was told, on the decision row (FR-22 to FR-24,
    // user 16 Dec 2026). Every notification shows as sent.
    if (flagOn && check.key === 'verified' && p.applicationStatus === 'Accepted') {
      items.push({ kind: 'system', event: 'autoApproved', detail: p.name, notified: true, dateText: date, sortKey: sortKey(date, p.applicationTime) + 'b' })
    } else if (p.applicationStatus === 'Accepted' || p.applicationStatus === 'Rejected') {
      var seeded = p.decision || seededDecision({ refNumber: p.id, date: date }, p.applicationStatus)
      if (seeded) items.push({ kind: 'system', event: p.applicationStatus.toLowerCase(), detail: p.name, by: seeded.by, reason: seeded.reason, notified: true, dateText: seeded.date, timeText: seeded.time, sortKey: sortKey(seeded.date, seeded.time) })
    }
    // Removed after acceptance, from the data: on record as a session removal is.
    if (p.removal) {
      items.push({ kind: 'system', event: 'removed', detail: p.name, by: p.removal.by, reason: p.removal.reason, dateText: p.removal.date, timeText: p.removal.time, sortKey: sortKey(p.removal.date, p.removal.time) })
    }
    ;((bag[p.id] || {}).historyEntries || []).forEach(function (entry, i) {
      var event = String(entry.action).toLowerCase()
      items.push({ kind: 'system', event: event, detail: p.name, by: entry.by, reason: entry.reason, notified: event === 'accepted' || event === 'rejected', dateText: entry.date, timeText: entry.time, sortKey: sortKey(entry.date, entry.time), seq: 2 * i + 1 })
    })
  })
  // No separate notified row: it repeated the decision or removal (user, 16 Dec 2026).
  // Filtered, as current-service.js and older sessions still record one.
  ;((req.session.data[AP_SESSION.HISTORY] || {})[orgId] || []).forEach(function (e) { if (e.event !== 'notified') items.push(e) })
  ;((req.session.data[AP_SESSION.NOTES] || {})[orgId] || []).forEach(function (n) {
    items.push({ kind: 'note', author: n.author, text: n.text, timestamp: n.timestamp, sortKey: n.timestamp })
  })
  return items.sort(function (a, b) { return a.sortKey < b.sortKey ? 1 : (a.sortKey > b.sortKey ? -1 : sameMinute(a, b)) })
}

// The application history page's rows (brief 2026-12-18-iteration-links):
// every application, newest first, with who decided it and when.
function applicationRowsFor (req, orgId) {
  return loadRequests(req, true, 'history').filter(function (r) { return r.submissionId === orgId }).map(function (r) {
    var seeded = seededDecision({ refNumber: r.id, date: r.applicationDate }, r.person.status) || {}
    return Object.assign({}, r, {
      applicationTime: r.person.applicationTime || r.record.time,
      // An auto accepted application was decided as it arrived, as on the timeline.
      decidedOn: r.autoApproved ? r.applicationDate : (r.person.actionStamp || seeded.stamp || null)
    })
  }).sort(newestFirst('applicationAt', 'personNames'))
}

// Who can act for the organisation now: accepted and not removed, the
// approved person first. Once an approved person is rejected or removed, the
// delegated people are basic users (Q5), as on the organisation page.
function activePeople (rows, req, orgId) {
  var demoted = demotedOrgIds(req).indexOf(orgId) !== -1
  function are (type) {
    return rows.filter(function (r) { return r.person.type === type && r.person.status === 'Accepted' && r.displayStatus !== 'Removed' })
  }
  return are(ORG_PERSON_TYPES.approved).concat(demoted ? [] : are(ORG_PERSON_TYPES.delegated))
}

// Two history rows in the same minute: the later of an assign or unassign
// and a decision first, when both carry seq (S12).
function sameMinute (a, b) {
  return a.seq != null && b.seq != null ? b.seq - a.seq : 0
}

// Nominating without removing anyone: the nominee joins the page as a pending
// approved person, and the banner names them.
function completeNomination (req) {
  var orgId = req.session.data[ORG_SESSION.SELECTED_ORG_ID]
  var nomination = recordNomination(req, orgId)
  if (nomination) req.session.data[ORG_SESSION.NOMINATED_NAME] = nomination.name
  clearAnswers(req)
  return orgUrlFor(orgId)
}

function recordNomination (req, orgId) {
  if (req.session.data[ORG_SESSION.NOMINATED] !== 'yes') return null
  var name = [req.session.data[ORG_SESSION.FIRST_NAME], req.session.data[ORG_SESSION.LAST_NAME]]
    .map(function (part) { return String(part || '').trim() }).filter(Boolean).join(' ')
  if (!name) return null
  var nominations = req.session.data[ORG_SESSION.NOMINATIONS] || {}
  nominations[orgId] = { name: name, email: req.session.data[ORG_SESSION.EMAIL] || '' }
  req.session.data[ORG_SESSION.NOMINATIONS] = nominations
  return nominations[orgId]
}

// The answers are done with. Clearing them means a second run through the
// journey starts empty rather than pre-filled from the first.
function clearAnswers (req) {
  ;[
    ORG_SESSION.NOMINATED,
    ORG_SESSION.SELECTION,
    ORG_SESSION.FIRST_NAME,
    ORG_SESSION.LAST_NAME,
    ORG_SESSION.EMAIL,
    ORG_SESSION.CHANGE,
    ORG_SESSION.MODE
  ].forEach(function (key) {
    delete req.session.data[key]
  })
}

function nominateOnly (req) {
  return req.session.data[ORG_SESSION.MODE] === 'nominate'
}

function orgUrlFor (orgId) {
  return MO_BASE + '/organisation-details?id=' + encodeURIComponent(orgId || '')
}

function confirmRemoveUrlFor (orgId, personId) {
  return MO_BASE + '/confirm-remove?id=' + encodeURIComponent(orgId || '') +
    '&personId=' + encodeURIComponent(personId || '')
}

// Every page's own render context. moBase builds the links; backHref is the
// page before it in the journey, so no page falls back to history.back().
function moView (page, backHref, extra) {
  return Object.assign({
    moBase: MO_BASE,
    backHref: backHref,
    version: version
  }, extra || {})
}

// The basic user's own work on the regulator index task dashboard: a queue
// per submission type, each split into still to do and completed. Rows are
// each list's own, with its decisions and allocation stamp; `kind` tells the
// template which list's columns to show. Split by producer type, as the
// lists are, but only direct producers for now: compliance schemes are
// worked by a different team, so one person rarely holds both.
function basicUserQueues (req, csoc) {
  var userId = (req.session.data.currentUser || {}).id
  if (!userId) return []
  function byNewest (a, b) {
    return String(b.dateIso || '').localeCompare(String(a.dateIso || ''))
  }
  function group (heading, items) {
    items = items.slice().sort(byNewest)
    return {
      heading: heading,
      toAction: items.filter(function (i) { return i.active }),
      completed: items.filter(function (i) { return !i.active })
    }
  }
  // To do: everything the user holds, a decided case taken to cancel it
  // included. Completed: what they actioned, as the lists' Completed tab, since
  // a decision leaves a case held by no one (user, 2 Dec 2026).
  var userName = (req.session.data.currentUser || {}).name
  function mine (allocation, rows, statusField, activeStatuses) {
    var out = []
    allocation.stamp(req, rows).forEach(function (r) {
      var dateIso = r.submissionDateIso || r.applicationDateIso
      var decided = activeStatuses.indexOf(r[statusField]) === -1
      if (r.allocatedTo === userId) out.push(Object.assign({}, r, { active: true, dateIso: dateIso }))
      if (decided && r.actionedBy === userName) out.push(Object.assign({}, r, { active: false, dateIso: dateIso }))
    })
    return out
  }
  function queue (key, label, groups) {
    return {
      key: key,
      label: label,
      count: groups.reduce(function (n, g) { return n + g.toAction.length }, 0),
      groups: groups
    }
  }
  // The explorations dashboard's words, shown straight away.
  var dashboardWords = pageContent.pageContent('v4/explorations/regulator-index/dashboard')
  var DIRECT = dashboardWords.directProducers
  var directRegistrations = scopedRegistrations('large-producer').concat(scopedRegistrations('small-producer'))
  return [
    queue('registration', dashboardWords.queues.registration, [group(DIRECT,
      mine(regAllocation, withStatusOverrides(directRegistrations, req), 'registrationStatus', ['Pending', 'Queried']))]),
    queue('packaging', dashboardWords.queues.packaging, [group(DIRECT,
      mine(pdAllocation, withPackagingOverrides(loadPackagingData().filter(function (r) { return r.producerType === 'direct-producer' }), req), 'packagingStatus', ['Pending', 'Queried']))]),
    queue('certificates', dashboardWords.queues.certificates, [group(DIRECT,
      csoc.getCaseworkerItems(req, userId, version).filter(function (c) { return c.type === 'direct-producer' }))]),
    queue('people', dashboardWords.queues.people, [group(null,
      mine(apAllocation, loadRequests(req, false, 'new'), 'applicationStatus', ['Pending']))])
  ]
}

function registerCdpMigrationRoutes (router) {
  // Every page in the folder runs as the admin user or the basic user.
  router.use(allocationLayer.personaMiddleware('/' + version))
  // Registration, packaging data and approved people's exploration addresses,
  // served from the first release routes below
  router.use(require('../../lib/v4/exploration-areas').explorationAreas(version))

  // Certificates and statements of compliance: 2.1's own instance of the CSoC
  // allocation journey — the same code and templates, under this folder's URLs,
  // with its own session keys. Only the admin user and basic user journeys and
  // the bulk distribute screens; the scenario pages, regulator index, panel
  // variant and the other operating models stay with the CSoC journey.
  // Mounted twice, on one session state (briefs/2026-12-09-v4-csoc-all-users.md):
  // first release as all-users, and the future admin user and basic user as an
  // exploration. Both render the templates in certificates-of-compliance/.
  function csocMount (routeRoot, admin, folders, personaFor, stable) {
    // A stable iteration has no bulk assign, so not the journey root's distribute screens
    var pattern = new RegExp('^' + routeRoot + '/(' + folders + (stable ? '' : '|distribute-settings|distribute-review') + ')(/|$)')
    return csocAllocation.createCsocAllocation({
      stable: stable,
      routeRoot: routeRoot,
      viewRoot: BASE + '/certificates-of-compliance',
      admin: admin,
      keyPrefix: 'a21-csoc-',
      // Accept and cancel decisions are main's, shared (decided 16 Oct 2026).
      statusOverridesKey: 'mvp-coc-status-overrides',
      onPersona: function (req, key) { req.session.data['a21-persona'] = personaFor(key) },
      routeFilter: function (path) {
        if (/\/(scenario|regulator-index)$/.test(path)) return false
        return pattern.test(path)
      }
    })
  }

  // Old addresses, from before the move: the admin user's were first release,
  // so they open all-users; the basic user's open the exploration. A form
  // posted to one is sent on (308), so the decision is not lost.
  router.all(/^\/certificates-of-compliance\/(admin-user|basic-user)(\/.*)?$/, function (req, res) {
    var to = req.params[0] === 'admin-user' ? '/certificates-of-compliance/all-users' : '/explorations/certificates-of-compliance/basic-user'
    var q = req.originalUrl.indexOf('?')
    res.redirect(req.method === 'GET' || req.method === 'HEAD' ? 301 : 308,
      '/' + version + to + (req.params[1] || '') + (q === -1 ? '' : req.originalUrl.slice(q)))
  })

  var csoc = csocMount(BASE + '/certificates-of-compliance', 'all-users', 'all-users', function () { return 'all-users' })
  csoc.register(router)
  var csocExplore = csocMount(BASE + '/explorations/certificates-of-compliance', 'admin-user', 'admin-user|basic-user',
    function (key) { return key === 'team-lead' ? 'admin-user' : 'basic-user' })
  csocExplore.register(router)
  // CSoC Iteration 2, the stable version for build: all users, assign to self
  // only, no Previous years, no feature flags (briefs/2026-12-14-stable-iterations.md).
  // Registered after all users, whose root guards it relies on.
  csocMount(BASE + '/certificates-of-compliance', 'iteration-2', 'iteration-2', function () { return 'all-users' }, true).register(router)

  // Design explorations live under /v4/explorations/, apart from release
  // work (briefs/2026-11-13-v4-explorations-folder.md). Their old paths
  // redirect, keeping the query string.
  function urlQuery (req) {
    var q = req.originalUrl.indexOf('?')
    return q === -1 ? '' : req.originalUrl.slice(q)
  }
  router.get(/^\/regulator-index--(service-list|cards|search-cards|dashboard)$/, function (req, res) {
    res.redirect(301, '/' + version + '/explorations/regulator-index/' + req.params[0] + urlQuery(req))
  })
  router.get(/^\/organisation-view(\/.*)?$/, function (req, res) {
    res.redirect(301, '/' + version + '/explorations/organisation-view' + (req.params[0] || '') + urlQuery(req))
  })

  // Exploration: the organisation view, everything about one organisation on
  // one page (briefs/2026-11-12-organisation-view.md). Its rows, allocations
  // and people are this file's, so it cannot disagree with the lists.
  require('./explorations/organisation-view').registerOrganisationViewRoutes(router, {
    version: version,
    findOrganisation: findOrganisation,
    searchOrganisations: searchOrganisations,
    withLiveType: withLiveType,
    addressLinesFor: addressLinesFor,
    inRegulatorPool: inRegulatorPool,
    peopleFor: peopleFor,
    currentRecordFor: currentRecordFor,
    regAllocation: regAllocation,
    pdAllocation: pdAllocation,
    apAllocation: apAllocation,
    csocAlloc: csoc.alloc,
    registrationRows: function (req) { return withStatusOverrides(allRegistrations(), req) },
    packagingRows: function (req) { return withPackagingOverrides(loadPackagingData(), req) },
    applicationRows: function (req) { return loadRequests(req) },
    certificateRows: function (req) { return enrichCertificates(req.session.data['mvp-coc-status-overrides'] || {}) },
    regTagClasses: REGISTRATION_TAG_CLASSES,
    pdTagClasses: PACKAGING_TAG_CLASSES,
    registrationFileFor: function (typeLabel) { return '/public/submission-files/organisation-details/' + (ORG_DETAILS_FILES[typeLabel] || ORG_DETAILS_FILES['Large producer']) },
    packagingFileFor: function (typeLabel) { return '/public/submission-files/packaging-data/' + (PACKAGING_EXAMPLE_FILES[typeLabel] || PACKAGING_EXAMPLE_FILES['Large producer']) }
  })

  // Pages 2 and 3 of the first CDP release: the current service's approved
  // people pages (briefs/2026-12-07-approved-people-three-pages.md). Their
  // state is this file's, passed in (C8), so the three pages agree.
  require('./current-service').registerCurrentServiceRoutes(router, {
    version: version,
    AP_SESSION: AP_SESSION,
    ORG_SESSION: ORG_SESSION,
    loadRequests: loadRequests,
    apHeldBack: apHeldBack,
    findOrganisation: findOrganisation,
    searchOrganisations: searchOrganisations,
    withLiveType: withLiveType,
    addressLinesFor: addressLinesFor,
    inRegulatorPool: inRegulatorPool,
    recordForOrganisation: recordForOrganisation,
    peopleFor: peopleFor,
    recordApEvent: recordApEvent,
    hasAcceptedApprovedPerson: hasAcceptedApprovedPerson,
    demoteDelegates: demoteDelegates,
    decide: function (req, personId, status, reason) { applyApplicationOverride(req, personId, status, reason) },
    // Removed on the current service: off the organisation, any page 1
    // allocation released (S5), and delegated people become basic users (Q5).
    // A nomination made there is withdrawn instead.
    removeApprovedPerson: function (req, orgId, person) {
      if (person.id === 'nominee') {
        var nominations = req.session.data[ORG_SESSION.NOMINATIONS] || {}
        delete nominations[orgId]
        req.session.data[ORG_SESSION.NOMINATIONS] = nominations
        return
      }
      var removed = req.session.data[ORG_SESSION.REMOVED_PERSON_IDS] || []
      if (removed.indexOf(person.id) === -1) removed.push(person.id)
      req.session.data[ORG_SESSION.REMOVED_PERSON_IDS] = removed
      recordApEvent(req, orgId, { event: 'removed', detail: person.name })
      apAllocation.release(req, person.id)
      demoteDelegates(req, orgId)
    }
  })

  // The admin lists remember ?view=future (the allocation panel, the future
  // option) in the session. Coming in through the regulator index is the
  // first-release journey, so it starts from the first-release view, unless
  // the link asks for the future iteration (?view=future, home page card).
  router.get(BASE + '/regulator-index', function (req, res, next) {
    delete req.session.data[allocationLayer.LIST_VIEW_KEY]
    allocationLayer.futureView(req)
    next()
  })

  // The feature flag grid on the home page's Caseworking in CDP card: every
  // cell and page width (app/lib/v4/feature-flags.js). Back to the card,
  // outside v4, so no version in the redirect.
  router.post(BASE + '/feature-flags', function (req, res) {
    featureFlags.save(req.session.data, req.body)
    res.redirect('/?tab=caseworking&section=cdp-migration')
  })

  // An iteration link on the home page: approved people start clean, then the
  // iteration's flags, then the regulator index (briefs/2026-12-18-iteration-links.md).
  // The redirect carries no flag keys, so a bookmark or Copy link never clears work.
  router.get(BASE + '/approved-persons/iteration/:id', function (req, res, next) {
    var data = req.session.data
    if (!featureFlags.applyIteration(data, 'approved-persons', req.params.id)) return next()
    ;[AP_SESSION, ORG_SESSION].forEach(function (keys) {
      Object.keys(keys).forEach(function (name) { delete data[keys[name]] })
    })
    // Their allocation, and the current service's pages (current-service.js).
    Object.keys(data).forEach(function (key) { if (/^(a21-approved-persons|lcs)-/.test(key)) delete data[key] })
    res.redirect('/' + version + BASE + '/regulator-index?persona=all-users')
  })

  regAllocation.register(router, BASE + '/registration')
  pdAllocation.register(router, BASE + '/packaging-data')
  apAllocation.register(router, BASE + '/approved-persons')

  // Exploration: regulator index design option D (task dashboard), how many
  // of each submission service's cases are pending, from the same rows and
  // shared decisions the lists use. Kept here because it reads this file's
  // loaders (briefs/2026-11-13-v4-explorations-folder.md, option A).
  // Option F (summary) shows the same counts as tiles, option H (task-list)
  // as task list statuses.
  router.get([BASE + '/explorations/regulator-index/dashboard', BASE + '/explorations/regulator-index/summary', BASE + '/explorations/regulator-index/task-list'], function (req, res) {
    var layout = req.path.split('/').pop()
    function pending (rows, field) {
      return rows.filter(function (r) { return r[field] === 'Pending' }).length
    }
    var certs = enrichCertificates(req.session.data['mvp-coc-status-overrides'] || {})
      .filter(function (c) { return inRegulatorPool(c.orgId) })
    res.render(VIEW + '/explorations/regulator-index/' + layout, {
      queues: allocationLayer.isAdmin(req) ? null : basicUserQueues(req, csocExplore),
      taskCounts: {
        registration: pending(withStatusOverrides(allRegistrations(), req), 'registrationStatus'),
        packaging: pending(withPackagingOverrides(loadPackagingData(), req), 'packagingStatus'),
        people: pending(loadRequests(req, false, 'new'), 'applicationStatus'),
        certificates: certs.filter(function (c) {
          return c.reviewStatus === 'Pending' && c.submissionStatus !== 'Not submitted' && c.submissionStatus !== 'Late'
        }).length
      }
    })
  })

  // Exploration: regulator index option G (grouped), design d shows each
  // review queue's Unassigned and assigned counts, as on the list tabs: every
  // lane together, all areas. The admin user only: a basic user never sees
  // team counts. The other designs ignore them.
  router.get(BASE + '/explorations/regulator-index/grouped', function (req, res) {
    var holderCounts = null
    if (allocationLayer.isAdmin(req)) {
      var me = (req.session.data.currentUser || {}).id
      var counts = function (allocation, rows) {
        var stamped = allocation.stamp(req, rows)
        // Held work, as the list's tabs: active, or decided but assigned to cancel.
        var held = allocation.byHolder(stamped.filter(function (r) { return allocation.isActive(r) || !!r.allocatedTo }), me)
        return { unassigned: held.unassigned.length, assigned: held.team.length + held.mine.length }
      }
      var registrations = []
      Object.keys(REGISTRATION_SUB_NAV).forEach(function (lane) {
        registrations = registrations.concat(withStatusOverrides(scopedRegistrations(lane), req))
      })
      holderCounts = {
        registration: counts(regAllocation, registrations.filter(function (r) {
          return REGISTRATION_TAB_STATUSES.indexOf(r.registrationStatus) !== -1
        })),
        packaging: counts(pdAllocation, withPackagingOverrides(loadPackagingData(), req)),
        people: counts(apAllocation, loadRequests(req, false, 'new')),
        certificates: csocExplore.adminHolderCounts(req)
      }
    }
    res.render(VIEW + '/explorations/regulator-index/grouped', { holderCounts: holderCounts })
  })

  // ------------------------------------------
  // Manage account details — the team list
  // ------------------------------------------
  //
  // Bound to BOTH the bare section path and its '/index', for the reason
  // the registration list is: the page is index.njk, so the Prototype Kit
  // auto-serves it at the bare path too, and an auto-served render would
  // get no rows at all.
  //
  // Both banners are read and cleared here, so each shows once and does
  // not survive a refresh.
  router.get([BASE + '/manage-account', BASE + '/manage-account/index'], function (req, res) {
    var inviteSentEmail = req.session.data[ACC_SESSION.INVITE_SUCCESS]
    var removedName = req.session.data[ACC_SESSION.REMOVE_SUCCESS]
    if (inviteSentEmail) delete req.session.data[ACC_SESSION.INVITE_SUCCESS]
    if (removedName) delete req.session.data[ACC_SESSION.REMOVE_SUCCESS]

    res.render(VIEW + '/manage-account/index', {
      invitations: loadInvitations(req),
      members: loadMembers(req),
      inviteSentEmail: inviteSentEmail,
      removedName: removedName,
      version: version
    })
  })

  // ------------------------------------------
  // Add a team member — email → user type → check → send
  // ------------------------------------------
  //
  // Ported from v1's three POST handlers. No validation, as in v1: an
  // empty email still continues. The field names carry the a21acc- prefix,
  // so the Prototype Kit stores them under this option's own keys.
  router.post(BASE + '/manage-account/add-team-member', function (req, res) {
    res.redirect(ACC_SECTION_BASE + '/add-account-type')
  })

  router.post(BASE + '/manage-account/add-account-type', function (req, res) {
    res.redirect(ACC_SECTION_BASE + '/check-details')
  })

  // The check page needs the user type as its label, not as the "admin" /
  // "basic" value the radios posted, so it is resolved here rather than
  // mapped in the template.
  router.get(BASE + '/manage-account/check-details', function (req, res) {
    res.render(VIEW + '/manage-account/check-details', {
      email: req.session.data[ACC_SESSION.EMAIL],
      userType: userTypeLabel(req.session.data[ACC_SESSION.USER_TYPE]),
      version: version
    })
  })

  // Send Invite. The new invitation joins the seeded two, so it appears in
  // the invitations table straight away, sorted into place by email.
  router.post(BASE + '/manage-account/check-details', function (req, res) {
    var email = req.session.data[ACC_SESSION.EMAIL]
    var userType = req.session.data[ACC_SESSION.USER_TYPE]
    var invitations = sessionInvitations(req)

    invitations.push({
      id: 'a21acc-invite-' + (invitations.length + 1),
      email: email,
      // Kept with the invitation in the session, so read raw (load).
      userType: userTypeLabel(userType, pageContent.load),
      status: 'pending'
    })

    req.session.data[ACC_SESSION.INVITATIONS] = invitations
    req.session.data[ACC_SESSION.INVITE_SUCCESS] = email

    // The answers are cleared so the next invitation starts empty rather
    // than pre-filled with the last one.
    delete req.session.data[ACC_SESSION.EMAIL]
    delete req.session.data[ACC_SESSION.USER_TYPE]

    res.redirect(ACC_LIST_URL)
  })

  // ------------------------------------------
  // Remove a team member
  // ------------------------------------------
  //
  // Written fresh — v1 has no remove journey to port. A member already
  // removed no longer resolves, so a re-submitted form or a stale link
  // falls back to the list rather than confirming a second removal.
  router.get(BASE + '/manage-account/remove-team-member', function (req, res) {
    var member = findMember(req, req.query.id)
    if (!member) return res.redirect(ACC_LIST_URL)

    res.render(VIEW + '/manage-account/remove-team-member', {
      member: member,
      version: version
    })
  })

  router.post(BASE + '/manage-account/remove-team-member', function (req, res) {
    var member = findMember(req, req.body.id)
    if (!member) return res.redirect(ACC_LIST_URL)

    var removed = removedIds(req)
    removed.push(member.id)
    req.session.data[ACC_SESSION.REMOVED] = removed
    req.session.data[ACC_SESSION.REMOVE_SUCCESS] = member.name

    res.redirect(ACC_LIST_URL)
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
  //
  // What each sortable column of the registration list sorts by: the values
  // the table's data-sort-value attributes held when the browser sorted it.
  var REG_SORT_COLUMNS = Object.assign({
    organisation: function (r) { return String(r.orgName || '').toLowerCase() },
    organisationId: function (r) { return String(r.orgId || '') },
    reference: function (r) { return String(r.refNumber || '') },
    dateSubmitted: function (r) { return r.submittedAt || '' },
    year: function (r) { return String(r.year || '') },
    resubmissionStatus: function (r) { return r.resubmissionStatus || 'zzz' },
    // The words the Type column shows, read raw (load) as they are sorted on.
    type: function (r) {
      var regTabsWords = pageContent.load('v4/registration/includes/submissions-tabs')
      return r.isResubmission ? regTabsWords.submissionType.resubmission : regTabsWords.submissionType.firstSubmission
    },
    area: function (r) { return r.area || '' }
  }, ALLOCATION_SORT_COLUMNS)

  router.get([BASE + '/registration', BASE + '/registration/index'], function (req, res) {
    var producerType = LEGACY_SUB_NAV[req.query['producer-type']] ||
      (REGISTRATION_SUB_NAV[req.query['producer-type']] ? req.query['producer-type'] : 'large-producer')
    // Decisions taken on the details page move the row between tabs; the
    // allocation stamp says who holds each one.
    // Filtered to the chosen area before the tabs are counted (brief S3, S4).
    var scoped = withArea(inChosenArea(req, regAllocation.stamp(req, withStatusOverrides(scopedRegistrations(producerType), req)), 'registration'))
    var sort = newestFirst('submittedAt', 'orgName')
    var searchTerm = String(req.query['reg-search'] || '').trim()
    var tree = resubmissionTree(req, 'registration')
    var everyRegistration = withStatusOverrides(allRegistrations(), req)
    if (tree) scoped = withPreviousSubmissions(scoped, everyRegistration, registrationHref)

    // The admin user's tabs are option 2's with "Assigned to me" in front; the
    // basic user sees their own caseload only.
    // Only the statuses the list has always shown: an organisation that has
    // not registered ("Not submitted") is not work, nor completed.
    var alloc = allocationListLocals(regAllocation, req, scoped.filter(function (r) {
      return REGISTRATION_TAB_STATUSES.indexOf(r.registrationStatus) !== -1
    }), producerType, sort, newestFirst('submittedAt', 'orgName', true))
    req.session.data[REG_SESSION.LIST_TAB] = alloc.activeTab

    res.render(VIEW + '/registration/index', Object.assign(alloc,
      serverTab(alloc, req, REG_SORT_COLUMNS, function (r) { return r.orgName }, 'producer-type=' + encodeURIComponent(producerType) + '&'), {
      // The report follows the sort on screen (registration/export-all).
      exportSort: serverListLib.parseSort(req.query.sort, REG_SORT_COLUMNS) ? req.query.sort : null,
      producerType: producerType,
      searchTerm: searchTerm,
      searchError: searchTermRules.tooShort(searchTerm) ? searchTermRules.minLengthText : null,
      // Searched across every lane, not only this one — see allRegistrations.
      // Per-field matching rules — see searchRegistrations.
      // An organisation that has not registered carries "Not submitted". It is
      // left out of search, as it is from the tabs, until that status is scoped.
      // Stamped, so the admin user sees who holds each result, as on CSoC.
      searchResults: (function (results) {
        return tree ? withPreviousSubmissions(results, everyRegistration, registrationHref) : results
      })(ownSearch(req, withArea(regAllocation.stamp(req, searchRegistrations(
        everyRegistration.filter(function (r) {
          return REGISTRATION_TAB_STATUSES.indexOf(r.registrationStatus) !== -1
        }),
        searchTerm
      ))))),
      resubmissionTree: tree,
      version: version
    }, areaLocals(req, 'registration')))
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
      .sort(newestFirst('submittedAt', 'orgName'))
    // A column the reader sorted the list by sorts the file the same way.
    rows = serverListLib.sortBy(withArea(regAllocation.stamp(req, rows)), req.query.sort, REG_SORT_COLUMNS, function (r) { return r.orgName })

    // The list's own columns, then the contact details a regulator chases a
    // submission on. The file holds every tab at once, so each row carries its
    // own status: a re-submission's reads Accepted or Rejected, as its tag does.
    // The words are the list's (registration/index.content.md), read raw
    // (load), as they are written to a file.
    var regReportWords = pageContent.load('v4/registration/index')
    var columns = [
      { label: regReportWords.report.columns.orgName, value: function (r) { return r.orgName } },
      { label: regReportWords.report.columns.orgId, value: function (r) { return r.orgId } },
      { label: regReportWords.report.columns.reference, value: function (r) { return r.refNumber } },
      { label: regReportWords.report.columns.dateSubmitted, value: function (r) { return r.date } },
      { label: regReportWords.report.columns.year, value: function (r) { return r.year } },
      { label: regReportWords.report.columns.submissionStatus, value: function (r) { return r.displayStatus || r.registrationStatus } },
      { label: regReportWords.report.columns.telephone, value: function (r) { return r.telephone } },
      { label: regReportWords.report.columns.email, value: function (r) { return r.email } }
    ]
    // Every area is in the file, each row with its own (brief S17).
    if (areaFilterOn(req, 'registration')) columns.splice(5, 0, { label: regReportWords.areaFlag.reportArea, value: function (r) { return r.area } })

    var downloadedOn = new Date()
    var titleDate = downloadedOn.toLocaleDateString('en-GB', {
      weekday: 'long', day: 'numeric', month: 'long'
    })

    // A title row above the header, so a file opened away from the service
    // still says which list it is and when it was taken.
    // {type} is the producer type value from the data.
    var lines = [csvEscape(pageContent.fill(regReportWords.report.title, {
      type: REGISTRATION_SUB_NAV[producerType] || 'Large producer',
      date: titleDate
    }))]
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
  // The registration at ?ref (and ?size) with this session's decisions, and
  // the family its history lists. Shared by the details page and its
  // Submission history page; null when there is no such submission.
  function registrationCase (req) {
    var match = findRegistrationByRef(req.query.ref, req.query.size)
    if (!match) return null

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
      displayStatusClass: REGISTRATION_TAG_CLASSES[status] || '',
      organisationDetailsFile: fileName
    })

    // Its re-submissions ride along so an original can show the latest one's
    // status, with this session's decisions laid over both.
    var family = [row].concat(registrations.resubmissionRowsOf(row.refNumber).map(function (r) {
      return Object.assign({}, r, { displayStatus: r.registrationStatus })
    }))
    var decided = withStatusOverrides(family, req)
    var submission = withFormattedFees(decided[0])

    // History lists the whole family, so a re-submission's page shows its
    // original too.
    var originalRef = match.record.originalRef
    var historyFamily = originalRef
      ? withStatusOverrides([findRegistrationByRef(originalRef, req.query.size).record]
        .concat(registrations.resubmissionRowsOf(originalRef))
        .map(function (r) { return Object.assign({}, r, { displayStatus: r.registrationStatus }) }), req)
      : decided
    return {
      match: match,
      submission: submission,
      historyFamily: historyFamily,
      // The producer's own file, saved under the name the page shows.
      downloadUrl: generatedSubmissions.fileUrl('registration', submission.orgId,
        submission.year + (req.query.size ? '-' + String(req.query.size).charAt(0).toUpperCase() : '') +
        (historyFamily.length > 1 && !originalRef ? '-v1' : ''), fileName),
      history: submissionHistory.registrationHistory(historyFamily, submission.refNumber, REGISTRATION_TAG_CLASSES)
    }
  }

  // ?size goes along, as a reference can repeat across sizes.
  function regCaseQuery (req, ref) {
    return '?ref=' + encodeURIComponent(ref) + (req.query.size ? '&size=' + encodeURIComponent(req.query.size) : '')
  }

  // Assign to me and Unassign in the details page's Assigned to row (brief
  // 2026-12-09-assign-to-me-on-details-pages). Another nation's case is refused.
  regAllocation.registerDetailRoutes(router, BASE + '/registration', function (req) {
    var match = findRegistrationByRef(req.query.ref, req.query.size)
    if (!match || !inRegulatorPool(match.record.orgId)) return null
    var ref = match.record.refNumber
    // A granted original can still be cancelled, so it can be taken (user, 14 Dec 2026).
    // A held one can always be let go (S1): assigning a held case changes nothing.
    var row = withStatusOverrides([match.record], req)[0]
    var held = !!regAllocation.stamp(req, [row])[0].allocatedTo
    return { id: ref, row: row, takeable: held || cancellable(req, match), back: REG_DETAILS_BASE + '/registration-details' + regCaseQuery(req, ref) }
  }, REG_LIST_URL)

  router.get(BASE + '/registration/registration-details', function (req, res) {
    var c = registrationCase(req)
    if (!c) return res.redirect(REG_LIST_URL)
    var match = c.match
    var submission = c.submission
    var historyFamily = c.historyFamily
    var ref = submission.refNumber

    var grantSuccess = req.session.data[REG_SESSION.GRANT_SUCCESS] === ref
    var querySuccess = req.session.data[REG_SESSION.QUERY_SUCCESS] === ref
    var refuseSuccess = req.session.data[REG_SESSION.REFUSE_SUCCESS] === ref
    var cancelSuccess = req.session.data[REG_SESSION.CANCEL_SUCCESS] === ref
    if (cancelSuccess) delete req.session.data[REG_SESSION.CANCEL_SUCCESS]
    if (grantSuccess) delete req.session.data[REG_SESSION.GRANT_SUCCESS]
    if (querySuccess) delete req.session.data[REG_SESSION.QUERY_SUCCESS]
    if (refuseSuccess) delete req.session.data[REG_SESSION.REFUSE_SUCCESS]

    var allocation = regAllocation.detailLocals(req, ref)
    var isOpen = decidable(req, match)
    // A granted original that can be cancelled works as an open case here.
    var takeable = isOpen || cancellable(req, match)

    res.render(VIEW + '/registration/registration-details', {
      submission: submission,
      allocation: allocation,
      // The Assigned to row: admin user, own nation, open case or a granted
      // original that can be cancelled, with Assign to me and Unassign, as
      // certificates (user, 14 Dec 2026). Any other decided case: only while
      // someone holds it, with Unassign, as it has no checkbox in Completed (S1).
      showAssignedTo: allocationLayer.isAdmin(req) && (takeable || !!allocation.allocatedToName) && inRegulatorPool(submission.orgId),
      assignToMeUrl: takeable ? REG_DETAILS_BASE + '/assign-case-to-me' + regCaseQuery(req, ref) : null,
      unassignUrl: takeable || allocation.allocatedToName ? REG_DETAILS_BASE + '/unassign-case' + regCaseQuery(req, ref) : null,
      detailsBase: REG_DETAILS_BASE,
      listUrl: regListUrlFor(req, submission, match.typeLabel),
      decidable: isOpen,
      cancellable: cancellable(req, match),
      // Held by you, decided, and it can no longer be cancelled (S1).
      heldNoAction: allocation.isMine && !takeable,
      downloadUrl: c.downloadUrl,
      historyUrl: REG_DETAILS_BASE + '/historical-submissions' + regCaseQuery(req, ref),
      grantSuccess: grantSuccess,
      querySuccess: querySuccess,
      refuseSuccess: refuseSuccess,
      cancelSuccess: cancelSuccess,
      activity: registrationActivity(req, historyFamily, submission.refNumber, {
        notesKey: registrationNotesKey(submission.refNumber),
        events: req.session.data[REG_SESSION.ALLOCATION_EVENTS]
      }),
      addCommentUrl: REG_DETAILS_BASE + '/add-note',
      commentError: takeCaseNoteError(req, registrationNotesKey(submission.refNumber)),
      activityLabels: registrationActivityLabels(),
      // The Area row, from the organisation's address as the lists use (brief S11).
      area: areaFilterOn(req, 'registration') ? regulatorNation.areaOf(submission.orgId) : null,
      version: version
    })
  })

  // Submission history: the submission's earlier and later submissions on a
  // page of their own, opened in a new tab from the details page.
  router.get(BASE + '/registration/historical-submissions', function (req, res) {
    var c = registrationCase(req)
    if (!c) return res.redirect(REG_LIST_URL)
    res.render(VIEW + '/submission-history/historical-submissions', {
      submission: c.submission,
      section: 'registration',
      backLinkHref: REG_DETAILS_BASE + '/registration-details' + regCaseQuery(req, c.submission.refNumber),
      downloadUrl: c.downloadUrl,
      history: c.history,
      version: version
    })
  })

  // The Activity of an original and its re-submissions, on either page:
  // when each arrived, then each decision with who took it, newest first.
  // Events from another submission link to it, as CSoC's do; deciding stays
  // on each submission's own page. Assignment is not an action, so it is
  // left out; the query reason is how a note passes between people.
  // opts (packaging data): overrides, statusOf, urlFor in place of
  // registration's.
  // Case notes, as on CSoC: one append-only list per case, shared by an
  // original and its re-submissions. Key: 'registration:<original ref>' or
  // 'packaging:<ref>'.
  var CASE_NOTES = 'a21-case-notes'
  var CASE_NOTE_ERROR = 'a21-case-note-error'

  function addCaseNote (req, key, text) {
    var user = req.session.data.currentUser || {}
    var bag = req.session.data[CASE_NOTES] || {}
    // Kept in the session, so read raw (load).
    var activityWords = pageContent.load('v4/includes/allocation/activity')
    bag[key] = (bag[key] || []).concat([{ author: user.name || activityWords.unknownUser, text: text, timestamp: new Date().toISOString() }])
    req.session.data[CASE_NOTES] = bag
  }

  function caseNoteItems (req, key) {
    return ((req.session.data[CASE_NOTES] || {})[key] || []).map(function (n) {
      var d = new Date(n.timestamp)
      var date = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' })
      var time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Europe/London' })
      return { kind: 'note', author: n.author, text: n.text, timestamp: n.timestamp, dateText: date, timeText: displayTime(time), sortTime: d.getTime() }
    })
  }

  // Read-and-clear the one-time "empty note" flag for this case.
  function takeCaseNoteError (req, key) {
    var hit = req.session.data[CASE_NOTE_ERROR] === key
    if (hit) delete req.session.data[CASE_NOTE_ERROR]
    return hit
  }

  // POST a note, then back to the page it was added on.
  function noteRoute (path, keyFor, urlFor) {
    router.post(BASE + path, function (req, res) {
      var ref = req.body.ref
      var text = String(req.body['comment-text'] || '').trim()
      var key = keyFor(ref)
      if (!key) return res.redirect(REG_LIST_URL)
      if (!text) {
        req.session.data[CASE_NOTE_ERROR] = key
        // To the top, where the error summary takes focus and links to the note.
        return res.redirect(urlFor(ref))
      }
      addCaseNote(req, key, text)
      res.redirect(urlFor(ref) + '#case-notes')
    })
  }

  function registrationNotesKey (ref) {
    var match = findRegistrationByRef(ref)
    return match ? 'registration:' + (match.record.originalRef || match.record.refNumber) : null
  }

  noteRoute('/registration/add-note', registrationNotesKey, function (ref) { return detailsUrlFor(ref) })
  noteRoute('/packaging-data/add-note', function (ref) { return findPackagingByRef(ref) ? 'packaging:' + ref : null }, function (ref) {
    return '/' + version + BASE + '/packaging-data/submission-details?ref=' + encodeURIComponent(ref)
  })

  function registrationActivity (req, rows, currentRef, opts) {
    opts = opts || {}
    var overrides = opts.overrides || getStatusOverrides(req)
    var urlFor = opts.urlFor || detailsUrlFor
    var items = []
    var viewUrl = null
    function add (event, e, extra) {
      items.push(Object.assign({
        viewUrl: viewUrl,
        kind: 'system',
        event: event,
        by: e.by || '',
        reason: e.reason || '',
        dateText: e.date || '',
        timeText: displayTime(e.time),
        sortTime: new Date((e.date || '') + ' ' + (e.time || '')).getTime() || 0
      }, extra))
    }
    rows.forEach(function (row) {
      viewUrl = row.refNumber === currentRef ? null : urlFor(row.refNumber)
      var prefix = row.isResubmission ? 'resubmission-' : ''
      add(prefix + 'submitted', { date: row.date, time: row.time })
      var override = overrides[row.refNumber]
      var entries = (override && override.historyEntries) || []
      if (entries.length) {
        // A registration decided in the data, then again here (a granted one
        // cancelled, say), keeps its first decision (brief
        // 2026-12-09-reopen-closed-case, S25). Only registration rows carry
        // dataStatus, so packaging data is as before.
        var first = row.dataStatus && seededDecision(row, row.dataStatus)
        if (first) add(prefix + first.action.toLowerCase(), first)
        entries.forEach(function (e, i) { add(prefix + String(e.action).toLowerCase(), e, { seq: 2 * i + 1 }) })
      } else {
        var seeded = seededDecision(row, opts.statusOf ? opts.statusOf(row) : null)
        if (seeded) add(prefix + seeded.action.toLowerCase(), seeded)
      }
      // Assigns and unassigns in this session, never in historyEntries (S14).
      ;((opts.events || {})[row.refNumber] || []).forEach(function (e) {
        add(e.type, e, { viewUrl: null, to: e.to, seq: e.seq })
      })
    })
    if (opts.notesKey) items = items.concat(caseNoteItems(req, opts.notesKey))
    return items.sort(function (a, b) { return (b.sortTime - a.sortTime) || sameMinute(a, b) })
  }

  // "13:20:54" as GOV.UK time: 1:20pm, or 9am on the hour.
  function displayTime (value) {
    var m = String(value || '').match(/^(\d{1,2}):(\d{2})/)
    if (!m) return ''
    var h = parseInt(m[1], 10)
    var min = parseInt(m[2], 10)
    var h12 = h % 12 || 12
    return h12 + (min ? ':' + (min < 10 ? '0' : '') + min : '') + (h < 12 ? 'am' : 'pm')
  }

  // The bold lead for each event in the Submission history section, from
  // the details page's words, read on each use.
  function registrationActivityLabels () {
    var regDetailsWords = pageContent.pageContent('v4/registration/registration-details')
    return regDetailsWords.historyFlag.activityEvents
  }

  function detailsUrlFor (refNumber) {
    return REG_DETAILS_BASE + '/registration-details?ref=' + encodeURIComponent(refNumber)
  }

  // Back to the lane and tab the row now sits in for this user.
  function regListUrlFor (req, row, typeLabel) {
    var lane = typeLabel === 'Compliance scheme'
      ? 'compliance-scheme-' + (req.query.size === 'small' ? 'small' : 'large')
      : (typeLabel === 'Small producer' ? 'small-producer' : 'large-producer')
    return REG_LIST_URL + '?producer-type=' + lane + '&tab=' + (req.session.data[REG_SESSION.LIST_TAB] || regAllocation.tabFor(req, row))
  }

  // Grant, query and refuse only while the submission is work: Pending or
  // Queried. A decision is final; what follows it is a new submission.
  function decidable (req, match) {
    return regAllocation.isActive(withStatusOverrides([match.record], req)[0])
  }

  // Only the person a submission is assigned to can action it (user, 2 Dec
  // 2026). Checked on every decision page and post, so a stale page or a
  // typed address cannot decide it; the details page says why.
  function regMayDecide (req, res, match) {
    if (regAllocation.holds(req, match.record.refNumber)) return true
    regAllocation.refuse(req, match.record.refNumber)
    res.redirect(detailsUrlFor(match.record.refNumber))
    return false
  }

  function renderDecision (res, page, match, errors, extra) {
    res.render(VIEW + '/registration/' + page, Object.assign({
      submission: match.record,
      ref: match.record.refNumber,
      detailsBase: REG_DETAILS_BASE,
      errors: errors,
      version: version
    }, extra))
  }

  // Grant — a yes/no confirmation, as in the allocation mirror.
  router.get(BASE + '/registration/grant-registration', function (req, res) {
    var match = findRegistrationByRef(req.query.ref)
    if (!match) return res.redirect(REG_LIST_URL)
    if (!decidable(req, match)) return res.redirect(detailsUrlFor(match.record.refNumber))
    if (!regMayDecide(req, res, match)) return
    renderDecision(res, 'grant-registration', match)
  })

  router.post(BASE + '/registration/grant-registration', function (req, res) {
    var match = findRegistrationByRef(req.body.ref)
    if (!match) return res.redirect(REG_LIST_URL)
    if (!decidable(req, match)) return res.redirect(detailsUrlFor(match.record.refNumber))
    if (!regMayDecide(req, res, match)) return
    var choice = req.body['confirm-grant']

    if (choice !== 'yes' && choice !== 'no') {
      var grantWords = pageContent.pageContent('v4/registration/grant-registration')
      var errText = grantWords.error
      return renderDecision(res, 'grant-registration', match, {
        summary: [{ text: errText, href: '#confirm-grant' }],
        confirmGrant: { text: errText }
      })
    }
    if (choice === 'no') return res.redirect(detailsUrlFor(match.record.refNumber))

    applyStatusOverride(req, match.record.refNumber, 'Granted', null)
    // A final decision: the submission is held by no one from now on.
    regAllocation.release(req, match.record.refNumber)
    req.session.data[REG_SESSION.GRANT_SUCCESS] = match.record.refNumber
    res.redirect(detailsUrlFor(match.record.refNumber))
  })

  // Query and refuse both take a reason.
  router.get(BASE + '/registration/query-registration', function (req, res) {
    var match = findRegistrationByRef(req.query.ref)
    if (!match) return res.redirect(REG_LIST_URL)
    if (!decidable(req, match)) return res.redirect(detailsUrlFor(match.record.refNumber))
    if (!regMayDecide(req, res, match)) return
    renderDecision(res, 'query-registration', match)
  })

  router.post(BASE + '/registration/query-registration', function (req, res) {
    var match = findRegistrationByRef(req.body.ref)
    if (!match) return res.redirect(REG_LIST_URL)
    if (!decidable(req, match)) return res.redirect(detailsUrlFor(match.record.refNumber))
    if (!regMayDecide(req, res, match)) return
    var reason = (req.body['query-reason'] || '').trim()

    if (!reason) {
      var regQueryWords = pageContent.pageContent('v4/registration/query-registration')
      var errText = regQueryWords.error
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
    if (!decidable(req, match)) return res.redirect(detailsUrlFor(match.record.refNumber))
    if (!regMayDecide(req, res, match)) return
    renderDecision(res, 'refuse-registration', match)
  })

  router.post(BASE + '/registration/refuse-registration', function (req, res) {
    var match = findRegistrationByRef(req.body.ref)
    if (!match) return res.redirect(REG_LIST_URL)
    if (!decidable(req, match)) return res.redirect(detailsUrlFor(match.record.refNumber))
    if (!regMayDecide(req, res, match)) return
    var reason = (req.body['refuse-reason'] || '').trim()

    if (!reason) {
      var refuseWords = pageContent.pageContent('v4/registration/refuse-registration')
      var errText = match.record.isResubmission ? refuseWords.error.resubmission : refuseWords.error.original
      return renderDecision(res, 'refuse-registration', match, {
        summary: [{ text: errText, href: '#refuse-reason' }],
        refuseReason: { text: errText }
      })
    }

    // Writing the reason is the confirmation, so no yes/no page follows
    // (4 Nov 2026: the same for every refuse and reject in v4).
    applyStatusOverride(req, match.record.refNumber, 'Refused', reason)
    // A final decision: the submission is held by no one from now on.
    regAllocation.release(req, match.record.refNumber)
    req.session.data[REG_SESSION.REFUSE_SUCCESS] = match.record.refNumber
    res.redirect(detailsUrlFor(match.record.refNumber))
  })

  // Cancel — a granted original only (cancellable, after regAllocation).
  router.get(BASE + '/registration/cancel-registration', function (req, res) {
    var match = findRegistrationByRef(req.query.ref)
    if (!match) return res.redirect(REG_LIST_URL)
    if (!cancellable(req, match)) return res.redirect(detailsUrlFor(match.record.refNumber))
    if (!regMayDecide(req, res, match)) return
    renderDecision(res, 'cancel-registration', match, null, { listUrl: REG_LIST_URL })
  })

  router.post(BASE + '/registration/cancel-registration', function (req, res) {
    var match = findRegistrationByRef(req.body.ref)
    if (!match) return res.redirect(REG_LIST_URL)
    if (!cancellable(req, match)) return res.redirect(detailsUrlFor(match.record.refNumber))
    if (!regMayDecide(req, res, match)) return
    var reason = (req.body['cancel-reason'] || '').trim()

    if (!reason) {
      var regCancelWords = pageContent.pageContent('v4/registration/cancel-registration')
      var errText = regCancelWords.error
      return renderDecision(res, 'cancel-registration', match, {
        summary: [{ text: errText, href: '#cancel-reason' }],
        cancelReason: { text: errText }
      }, { listUrl: REG_LIST_URL })
    }

    applyStatusOverride(req, match.record.refNumber, 'Cancelled', reason)
    // A final decision: the submission is held by no one from now on.
    regAllocation.release(req, match.record.refNumber)
    req.session.data[REG_SESSION.CANCEL_SUCCESS] = match.record.refNumber
    res.redirect(detailsUrlFor(match.record.refNumber))
  })

  // ------------------------------------------
  // Approved and delegated people — Pending / Accepted / Rejected
  // ------------------------------------------
  // What each sortable column of the list sorts by: the values the table's
  // data-sort-value attributes held when the browser did the sorting.
  var AP_SORT_COLUMNS = Object.assign({
    organisation: function (r) { return String(r.organisation || '').toLowerCase() },
    organisationId: function (r) { return String(r.submissionId || '') },
    organisationType: function (r) { return String(r.check.organisationType || '').toLowerCase() },
    dateSubmitted: function (r) { return r.applicationAt || '' },
    companiesHouseCheck: function (r) { return r.check.sortValue }
  }, ALLOCATION_SORT_COLUMNS)

  // One row per request, not per person. Newest first: regulators find a
  // request by when it arrived, not by type, so the list has no type filter.
  // The Type cell says instead whether a request holds one person or several.
  router.get([BASE + '/approved-persons', BASE + '/approved-persons/index'], function (req, res) {
    var requests = releaseAutoAccepted(req, apAllocation.stamp(req, loadRequests(req, false, 'new')))
    var sort = newestFirst('applicationAt', 'organisation')

    // Shown once, straight after a transfer.
    var transferred = req.session.data[AP_SESSION.TRANSFER_SUCCESS] || null
    delete req.session.data[AP_SESSION.TRANSFER_SUCCESS]

    var locals = allocationListLocals(apAllocation, req, requests, null, sort, newestFirst('applicationAt', 'organisation', true))
    req.session.data[AP_SESSION.LIST_TAB] = locals.activeTab
    // Nobody decided an auto-approved application, so it is in no one's own
    // Completed: the basic user sees them there too (user, 3 Dec 2026, Q2).
    // Mutated in place: the persona's tabs already point at this object.
    if (!allocationLayer.isAdmin(req)) {
      var own = locals.completedTab
      requests.forEach(function (r) {
        if (r.autoApproved && own.data.indexOf(r) === -1) own.data.push(r)
      })
      own.data.sort(sort)
      own.count = own.data.length
    }

    // Search, as on certificates: empty is an error too, once Search is
    // pressed. A basic user finds what their own tabs hold.
    var searchTerm = String(req.query['reg-search'] || '').trim()
    var searchError = null
    if (searchTermRules.tooShort(searchTerm)) searchError = searchTermRules.minLengthText
    else if (req.query['reg-search'] !== undefined && !searchTerm) {
      var apListWords = pageContent.pageContent('v4/approved-persons/index')
      searchError = apListWords.search.error
    }
    var ownRequests = ownSearch(req, requests)

    res.render(VIEW + '/approved-persons/index', Object.assign(locals,
      serverTab(locals, req, AP_SORT_COLUMNS, function (r) { return r.organisation }), {
      transferred: transferred,
      searchTerm: searchTerm,
      searchError: searchError,
      searchResults: searchApplications(requests.filter(function (r) {
        return r.autoApproved || ownRequests.indexOf(r) !== -1
      }), searchTerm).sort(sort),
      version: version
    }))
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
  // The page and the routes share one rule for who may decide: only the
  // person the request is assigned to (user, 2 Dec 2026). A refusal is
  // explained on the details page.
  function cannotDecide (personId, req) {
    var request = findRequest(personId, req)
    if (!request) return true
    if (apAllocation.holds(req, request.id)) return false
    apAllocation.refuse(req, request.id)
    return true
  }

  // With the flag on, one of the 20 someone held is auto accepted: a decided
  // case is held by no one, so its holder goes (S11, S12). rows: stamped.
  function releaseAutoAccepted (req, rows) {
    return rows.map(function (r) {
      if (!r.autoApproved || !r.allocatedTo) return r
      apAllocation.release(req, r.id)
      return Object.assign({}, r, { allocatedTo: null, allocatedToName: null })
    })
  }

  // Who may transfer: any user, on any new approved person application, and
  // only behind the a21-transfer flag, as transfer is a future release (user,
  // 15 Dec 2026; replaces the 11 Dec holder-only rule).
  function canTransfer (request, req) {
    return featureFlags.isOn(req.session.data, 'transfer', 'approved-persons') && request.requestType === 'New'
  }

  // Once no one on the request is pending, it is decided: held by no one.
  function releaseIfDecided (personId, req) {
    var request = findRequest(personId, req)
    if (request && !apAllocation.isActive(request)) apAllocation.release(req, request.id)
  }

  function heldBack (personId, req) {
    var rows = loadRequests(req, true)
    return apHeldBack(rows.filter(function (r) { return r.id === personId })[0], rows)
  }

  function apDetailsUrlFor (personId) {
    return AP_DETAILS_BASE + '/application-details?id=' + encodeURIComponent(personId)
  }

  // Applications are decided on the organisation page now, so the old details
  // URL — still the target of the accept, reject and transfer pages — opens it.
  // The accept and reject banners are read there.
  router.get(BASE + '/approved-persons/application-details', function (req, res) {
    var request = findRequest(req.query.id, req)
    if (!request) return res.redirect(AP_LIST_URL)
    // A new application is page 1's: back to its view of the organisation.
    res.redirect(orgUrlFor(request.submissionId) + (request.requestType === 'New' ? '&view=new' : ''))
  })

  // Assign to me and Unassign in the organisation page's Assigned to row, as
  // certificate details has (brief 2026-12-09-assign-to-me-on-details-pages).
  apAllocation.registerDetailRoutes(router, BASE + '/approved-persons', function (req) {
    var request = findRequest(req.query.id, req)
    if (!request || !inRegulatorPool(request.submissionId)) return null
    return { id: request.id, row: request, back: apDetailsUrlFor(request.id) }
  }, AP_LIST_URL)

  // Accept asks yes or no first, as every v4 accept and grant does
  // (4 Nov 2026). Reject needs no such page: its written reason confirms it.
  function renderAccept (res, person, record, extra) {
    res.render(VIEW + '/approved-persons/accept-application', Object.assign({
      person: person,
      organisation: record,
      detailsBase: AP_DETAILS_BASE,
      version: version
    }, extra || {}))
  }

  router.get(BASE + '/approved-persons/accept-application', function (req, res) {
    var record = findApplicationRecord(req.query.id)
    if (!record) return res.redirect(AP_LIST_URL)
    var person = findPerson(record, req.query.id)
    if (!person) return res.redirect(AP_LIST_URL)
    if (heldBack(person.id, req) || cannotDecide(person.id, req)) return res.redirect(apDetailsUrlFor(person.id))
    renderAccept(res, person, record)
  })

  router.post(BASE + '/approved-persons/accept-application', function (req, res) {
    var personId = req.body.id
    var record = findApplicationRecord(personId)
    if (!record) return res.redirect(AP_LIST_URL)
    var person = findPerson(record, personId)
    if (!person) return res.redirect(AP_LIST_URL)

    // The page offers no Accept on a delegated person while the approved
    // person is pending, and the route holds to the same rule.
    if (heldBack(personId, req) || cannotDecide(personId, req)) return res.redirect(apDetailsUrlFor(personId))

    var choice = req.body['confirm-accept']
    if (choice !== 'yes' && choice !== 'no') {
      // The same message as the other v4 accept and grant pages.
      var apAcceptWords = pageContent.pageContent('v4/approved-persons/accept-application')
      var errText = apAcceptWords.error
      return renderAccept(res, person, record, {
        errors: { confirmAccept: { text: errText } },
        errorList: [{ text: errText, href: '#confirm-accept' }]
      })
    }
    if (choice === 'no') return res.redirect(apDetailsUrlFor(personId))

    applyApplicationOverride(req, personId, 'Accepted')
    releaseIfDecided(personId, req)
    req.session.data[AP_SESSION.ACCEPT_SUCCESS] = personId
    res.redirect(apDetailsUrlFor(personId))
  })

  router.get(BASE + '/approved-persons/reject-application', function (req, res) {
    var record = findApplicationRecord(req.query.id)
    if (!record) return res.redirect(AP_LIST_URL)

    var person = findPerson(record, req.query.id)
    if (!person) return res.redirect(AP_LIST_URL)
    if (heldBack(person.id, req) || cannotDecide(person.id, req)) return res.redirect(apDetailsUrlFor(person.id))

    // From the check page (Change or Back) the choice is kept; opened afresh,
    // the page starts empty (S8, S13).
    var store = rejectReasons(req)
    var stored = store[person.id]
    if (!req.query.change) delete store[person.id]
    renderReject(res, person, record, req.query.change && stored ? { chosen: stored.choice, otherText: stored.other } : null)
  })

  function rejectReasons (req) {
    req.session.data[AP_SESSION.REJECT_REASONS] = req.session.data[AP_SESSION.REJECT_REASONS] || {}
    return req.session.data[AP_SESSION.REJECT_REASONS]
  }

  // The stored reason's text, read from the fixed list (never from the form),
  // or the regulator's own words for Other. Null when it is not valid (S11).
  function storedReasonText (stored, read) {
    if (!stored) return null
    if (stored.choice === 'other') return stored.other || null
    var fixed = rejectionReasons(read).filter(function (r) { return r.value === stored.choice })[0]
    return fixed ? fixed.text : null
  }

  function rejectUrlFor (personId, change) {
    return AP_DETAILS_BASE + '/reject-application?id=' + encodeURIComponent(personId) + (change ? '&change=true' : '')
  }

  function renderReject (res, person, record, extra) {
    res.render(VIEW + '/approved-persons/reject-application', Object.assign({
      person: person,
      organisation: record,
      reasons: rejectionReasons(),
      detailsBase: AP_DETAILS_BASE,
      version: version
    }, extra || {}))
  }

  // A reason is required: one of the fixed reasons, or Other with its own
  // words (user, 3 Dec 2026). The reason is kept as its text, so the card and
  // the history show it as written.
  router.post(BASE + '/approved-persons/reject-application', function (req, res) {
    var personId = req.body.id
    var record = findApplicationRecord(personId)
    if (!record) return res.redirect(AP_LIST_URL)
    var person = findPerson(record, personId)
    if (!person) return res.redirect(AP_LIST_URL)

    if (heldBack(personId, req) || cannotDecide(personId, req)) return res.redirect(apDetailsUrlFor(personId))

    var choice = String(req.body['rejection-reason'] || '')
    var otherText = String(req.body['rejection-reason-other'] || '').trim()
    // The reason is kept with the decision, so read raw (load).
    var fixed = rejectionReasons(pageContent.load).filter(function (r) { return r.value === choice })[0]
    var apRejectWords = pageContent.pageContent('v4/approved-persons/reject-application')
    if (!fixed && choice !== 'other') {
      return renderReject(res, person, record, {
        errors: { reason: { text: apRejectWords.errors.noReason } },
        errorList: [{ text: apRejectWords.errors.noReason, href: '#rejection-reason' }]
      })
    }
    if (choice === 'other' && !otherText) {
      return renderReject(res, person, record, {
        chosen: 'other',
        errors: { other: { text: apRejectWords.errors.noOther } },
        errorList: [{ text: apRejectWords.errors.noOther, href: '#rejection-reason-other' }]
      })
    }

    // Continue: nothing is decided yet. The reason waits for the check page.
    rejectReasons(req)[personId] = { choice: choice, other: choice === 'other' ? otherText : '' }
    res.redirect(AP_DETAILS_BASE + '/reject-application-check?id=' + encodeURIComponent(personId))
  })

  // Check the reason before rejecting, as the CSoC cancel journey does
  // (brief 2026-12-09-reject-application-check-answers). The same guards as
  // the reason page; no stored reason sends the regulator back to choose one (S6, S7).
  router.get(BASE + '/approved-persons/reject-application-check', function (req, res) {
    var record = findApplicationRecord(req.query.id)
    if (!record) return res.redirect(AP_LIST_URL)
    var person = findPerson(record, req.query.id)
    if (!person) return res.redirect(AP_LIST_URL)
    if (heldBack(person.id, req) || cannotDecide(person.id, req)) return res.redirect(apDetailsUrlFor(person.id))

    var reasonText = storedReasonText(rejectReasons(req)[person.id])
    if (!reasonText) return res.redirect(rejectUrlFor(person.id))

    res.render(VIEW + '/approved-persons/reject-application-check', {
      person: person,
      organisation: record,
      reasonText: reasonText,
      changeHref: rejectUrlFor(person.id, true),
      cancelHref: apDetailsUrlFor(person.id),
      version: version
    })
  })

  // Confirm: the decision itself, unchanged from the old reject POST.
  router.post(BASE + '/approved-persons/reject-application-confirm', function (req, res) {
    var personId = req.body.id
    var record = findApplicationRecord(personId)
    if (!record) return res.redirect(AP_LIST_URL)
    var person = findPerson(record, personId)
    if (!person) return res.redirect(AP_LIST_URL)

    // No stored reason: already confirmed (Back, double click), so open the
    // organisation page without a refusal message (gotcha 1).
    var store = rejectReasons(req)
    if (!store[personId]) return res.redirect(apDetailsUrlFor(personId))
    if (heldBack(personId, req) || cannotDecide(personId, req)) {
      delete store[personId]
      return res.redirect(apDetailsUrlFor(personId))
    }
    // The reason is kept with the decision, so read raw (load).
    var reasonText = storedReasonText(store[personId], pageContent.load)
    if (!reasonText) return res.redirect(rejectUrlFor(personId))
    delete store[personId]

    applyApplicationOverride(req, personId, 'Rejected', reasonText)
    // Rejecting the approved person leaves the organisation with none unless
    // an accepted one stays (a rejected change): only then do the delegated
    // people become basic users (Q5).
    if (person.type === 'Approved person' && !hasAcceptedApprovedPerson(req, record.orgId)) demoteDelegates(req, record.orgId)
    releaseIfDecided(personId, req)
    req.session.data[AP_SESSION.REJECT_SUCCESS] = personId
    res.redirect(apDetailsUrlFor(personId))
  })

  // Transfer an organisation's applications to another environmental
  // regulator. Built from the live service's screens: pick a regulator, give a
  // reason, check both (as reject does; user, 11 Dec 2026), then land back on
  // the list with a success banner. The reason sits under each radio, so each
  // regulator has its own field.
  function transferAnswers (req) {
    req.session.data[AP_SESSION.TRANSFER_ANSWERS] = req.session.data[AP_SESSION.TRANSFER_ANSWERS] || {}
    return req.session.data[AP_SESSION.TRANSFER_ANSWERS]
  }

  function transferUrlFor (personId, change) {
    return AP_DETAILS_BASE + '/transfer-organisation?id=' + encodeURIComponent(personId) + (change ? '&change=true' : '')
  }

  function regulatorFor (value) {
    return transferRegulators().filter(function (r) { return r.value === value })[0]
  }

  // The request to transfer, or null once it has redirected: to the list when
  // there is none (already transferred), to the organisation page when this
  // user may not transfer it.
  function transferRequest (personId, req, res) {
    var request = findRequest(personId, req)
    if (!request) {
      res.redirect(AP_LIST_URL)
      return null
    }
    if (!canTransfer(request, req)) {
      apAllocation.refuse(req, request.id)
      res.redirect(apDetailsUrlFor(personId))
      return null
    }
    return request
  }

  function renderTransfer (res, personId, request, extra) {
    res.render(VIEW + '/approved-persons/transfer-organisation', Object.assign({
      personId: personId,
      organisation: request.record,
      regulators: transferRegulators(),
      detailsBase: AP_DETAILS_BASE,
      version: version
    }, extra || {}))
  }

  router.get(BASE + '/approved-persons/transfer-organisation', function (req, res) {
    var request = transferRequest(req.query.id, req, res)
    if (!request) return

    // From the check page (Change or Back) the answers are kept; opened
    // afresh, the page starts empty, as reject's does.
    var store = transferAnswers(req)
    var stored = store[request.id]
    if (!req.query.change) delete store[request.id]
    var extra = null
    if (req.query.change && stored) {
      extra = { selectedRegulator: stored.regulator, reasons: {} }
      extra.reasons['transfer-reason-' + stored.regulator] = stored.reason
    }
    renderTransfer(res, request.id, request, extra)
  })

  // A regulator and a reason are both required. The live service's error
  // messages are not known, so these follow the GOV.UK pattern.
  router.post(BASE + '/approved-persons/transfer-organisation', function (req, res) {
    var personId = req.body.id
    var request = transferRequest(personId, req, res)
    if (!request) return

    var regulator = regulatorFor(req.body['transfer-regulator'])
    var reason = regulator ? String(req.body['transfer-reason-' + regulator.value] || '').trim() : ''

    if (!regulator || !reason) {
      var transferErrorWords = pageContent.pageContent('v4/approved-persons/transfer-organisation')
      var errors = {}
      var errorList = []
      if (!regulator) {
        errors.regulator = { text: transferErrorWords.errors.regulator }
        errorList.push({ text: errors.regulator.text, href: '#transfer-regulator' })
      } else {
        errors.reason = { text: transferErrorWords.errors.reason }
        errorList.push({ text: errors.reason.text, href: '#transfer-reason-' + regulator.value })
      }
      return renderTransfer(res, personId, request, {
        errors: errors,
        errorList: errorList,
        selectedRegulator: regulator ? regulator.value : null,
        reasons: req.body
      })
    }

    // Continue: nothing is transferred yet. The answers wait for the check page.
    transferAnswers(req)[request.id] = { regulator: regulator.value, reason: reason }
    res.redirect(AP_DETAILS_BASE + '/transfer-organisation-check?id=' + encodeURIComponent(request.id))
  })

  router.get(BASE + '/approved-persons/transfer-organisation-check', function (req, res) {
    var request = transferRequest(req.query.id, req, res)
    if (!request) return
    var stored = transferAnswers(req)[request.id]
    if (!stored) return res.redirect(transferUrlFor(request.id))

    res.render(VIEW + '/approved-persons/transfer-organisation-check', {
      personId: request.id,
      organisation: request.record,
      regulatorLabel: regulatorFor(stored.regulator).label,
      reasonText: stored.reason,
      changeHref: transferUrlFor(request.id, true),
      cancelHref: apDetailsUrlFor(request.id),
      version: version
    })
  })

  // Confirm: the transfer itself. Sent twice, the organisation has already
  // left the lists, so transferRequest opens the list.
  router.post(BASE + '/approved-persons/transfer-organisation-confirm', function (req, res) {
    var request = transferRequest(req.body.id, req, res)
    if (!request) return
    var stored = transferAnswers(req)[request.id]
    if (!stored) return res.redirect(transferUrlFor(request.id))
    delete transferAnswers(req)[request.id]
    recordApEvent(req, request.record.orgId, { event: 'transferred', detail: regulatorFor(stored.regulator).name, reason: stored.reason })

    var transfers = req.session.data[AP_SESSION.TRANSFERS] || {}
    transfers[request.record.orgId] = stored
    req.session.data[AP_SESSION.TRANSFERS] = transfers
    req.session.data[AP_SESSION.TRANSFER_SUCCESS] = {
      orgName: request.record.orgName,
      regulatorName: regulatorFor(stored.regulator).name
    }
    res.redirect(AP_LIST_URL)
  })

  // ------------------------------------------
  // Packaging data — Pending / Accepted / Rejected
  // ------------------------------------------
  // What each sortable column of the packaging data list sorts by.
  var PD_SORT_COLUMNS = Object.assign({
    organisation: function (r) { return String(r.orgName || '').toLowerCase() },
    organisationId: function (r) { return String(r.orgId || '') },
    dateSubmitted: function (r) { return r.submittedAt || '' },
    period: function (r) { return r.periodSortKey || '' },
    // The words the Type column shows, read raw (load) as they are sorted on.
    type: function (r) {
      var pdTabsWords = pageContent.load('v4/packaging-data/includes/submissions-tabs')
      return r.isResubmission ? pdTabsWords.submissionType.resubmission : pdTabsWords.submissionType.firstSubmission
    },
    area: function (r) { return r.area || '' }
  }, ALLOCATION_SORT_COLUMNS)

  router.get([BASE + '/packaging-data', BASE + '/packaging-data/index'], function (req, res) {
    var producerType = pdLane(req.query['producer-type'])
    // Overrides first, so a submission accepted on the details page has already
    // moved tab by the time the tabs are counted.
    // Filtered to the chosen area before the tabs are counted (brief S3, S4).
    var scoped = withArea(inChosenArea(req, pdAllocation.stamp(req, withPackagingOverrides(
      loadPackagingData().filter(function (s) { return s.lane === producerType }),
      req
    )), 'packaging-data'))
    var sort = newestFirst('submittedAt', 'orgName')
    var tree = resubmissionTree(req, 'packaging-data')
    var everyPackaging = withPackagingOverrides(loadPackagingData(), req)
    if (tree) scoped = withPreviousSubmissions(scoped, everyPackaging, packagingHref)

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

    var pdLocals = allocationListLocals(pdAllocation, req, scoped.filter(function (r) { return PD_TAB_STATUSES.indexOf(r.packagingStatus) !== -1 }), producerType, sort, newestFirst('submittedAt', 'orgName', true))
    req.session.data[PD_SESSION.LIST_TAB] = pdLocals.activeTab
    res.render(VIEW + '/packaging-data/index', Object.assign(pdLocals,
      serverTab(pdLocals, req, PD_SORT_COLUMNS, function (r) { return r.orgName }, 'producer-type=' + encodeURIComponent(producerType) + '&'), {
      // The report follows the sort on screen (packaging-data/export-all).
      exportSort: serverListLib.parseSort(req.query.sort, PD_SORT_COLUMNS) ? req.query.sort : null,
      decision: decision,
      producerType: producerType,
      pdSubNav: Object.keys(PD_LANES).map(function (lane) { return { value: lane, label: pdLaneLabel(lane) } }),
      searchTerm: searchTerm,
      searchError: searchTermRules.tooShort(searchTerm) ? searchTermRules.minLengthText : null,
      // Across both producer types, as registration's search covers all its
      // lanes, stamped so the admin user sees who holds each result.
      searchResults: (function (results) {
        return tree ? withPreviousSubmissions(results, everyPackaging, packagingHref) : results
      })(withArea(ownSearch(req, pdAllocation.stamp(req, searchPackaging(everyPackaging, searchTerm))))
        .map(function (s) { return Object.assign({}, s, { laneLabel: pdLaneLabel(s.lane) }) })),
      resubmissionTree: tree,
      version: version
    }, areaLocals(req, 'packaging-data')))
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
  var PACKAGING_TAB_STATUSES = PD_TAB_STATUSES

  router.get(BASE + '/packaging-data/export-all', function (req, res) {
    var producerType = pdLane(req.query['producer-type'])

    var rows = withPackagingOverrides(
      loadPackagingData().filter(function (s) { return s.lane === producerType }),
      req
    )
      .filter(function (s) { return PACKAGING_TAB_STATUSES.indexOf(s.packagingStatus) !== -1 })
      .sort(newestFirst('submittedAt', 'orgName'))
    // A column the reader sorted the list by sorts the file the same way.
    rows = serverListLib.sortBy(withArea(pdAllocation.stamp(req, rows)), req.query.sort, PD_SORT_COLUMNS, function (r) { return r.orgName })

    // The list's own columns, then the contact details a regulator chases a
    // submission on. Status is a column here and not on screen, because each
    // tab is a single status and this file is all of them at once. Organisation
    // type is in the file on both lanes, though the schemes lane hides it on
    // screen — every row there holds the same value.
    // The words are the list's (packaging-data/index.content.md), read raw
    // (load), as they are written to a file.
    var pdReportWords = pageContent.load('v4/packaging-data/index')
    var columns = [
      { label: pdReportWords.report.columns.orgName, value: function (r) { return r.orgName } },
      { label: pdReportWords.report.columns.orgId, value: function (r) { return r.orgId } },
      { label: pdReportWords.report.columns.organisationType, value: function (r) { return r.typeLabel } },
      { label: pdReportWords.report.columns.dateSubmitted, value: function (r) { return r.date } },
      { label: pdReportWords.report.columns.submissionPeriod, value: function (r) { return r.SubmissionPeriod } },
      { label: pdReportWords.report.columns.submissionStatus, value: function (r) { return r.packagingStatus } },
      { label: pdReportWords.report.columns.telephone, value: function (r) { return r.telephone } },
      { label: pdReportWords.report.columns.email, value: function (r) { return r.email } }
    ]
    // Every area is in the file, each row with its own (brief S17).
    if (areaFilterOn(req, 'packaging-data')) columns.splice(5, 0, { label: pdReportWords.areaFlag.reportArea, value: function (r) { return r.area } })

    var downloadedOn = new Date()
    var titleDate = downloadedOn.toLocaleDateString('en-GB', {
      weekday: 'long', day: 'numeric', month: 'long'
    })

    // A title row above the header, so a file opened away from the service
    // still says which list it is and when it was taken.
    var lines = [csvEscape(pageContent.fill(pdReportWords.report.title, {
      type: pdLaneLabel(producerType, pageContent.load),
      date: titleDate
    }))]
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

  // Back to the lane and tab the row now sits in for this user, not the one
  // it came from.
  function pdListUrlFor (req, submission) {
    return PD_LIST_URL + '?producer-type=' + (submission.lane || pdLaneOf(submission)) +
      '&tab=' + pdAllocation.tabFor(req, submission)
  }

  // The row as the list sees it: decisions applied, and a query that a
  // re-submission has answered marked done.
  function pdRowFor (req, row) {
    return withPackagingOverrides(pdSubmissions.family(loadPackagingData(), row), req)
      .filter(function (r) { return r.refNumber === row.refNumber })[0]
  }

  // Accept, query and reject only while the submission is work.
  function pdDecidable (req, row) {
    return pdAllocation.isActive(pdRowFor(req, row))
  }

  // Only the person a submission is assigned to can action it (user, 2 Dec
  // 2026), as on registration: a refusal goes back to the details page.
  function pdMayDecide (req, res, row) {
    if (pdAllocation.holds(req, row.refNumber)) return true
    pdAllocation.refuse(req, row.refNumber)
    res.redirect(pdDetailsUrlFor(row.refNumber))
    return false
  }

  // The bold lead for each event in the Submission history section, from
  // the details page's words, read on each use.
  function packagingActivityLabels () {
    var pdDetailsWords = pageContent.pageContent('v4/packaging-data/submission-details')
    return pdDetailsWords.historyFlag.activityEvents
  }

  // The packaging data submission at ?ref with this session's decisions, and
  // its history. Shared by the details page and its Submission history page;
  // null when there is no such submission.
  function packagingCase (req) {
    var row = findPackagingByRef(req.query.ref)
    if (!row) return null
    var submission = pdRowFor(req, row)
    submission = Object.assign({}, submission, {
      submittedStamp: formatSubmittedStamp(submission),
      packagingDataFile: packagingFileName(submission)
    })
    // The original and its re-submissions, decisions applied.
    var family = withPackagingOverrides(pdSubmissions.family(loadPackagingData(), row), req)
    return {
      submission: submission,
      // The producer's own file, saved under the name the page shows.
      downloadUrl: generatedSubmissions.fileUrl('packaging', submission.orgId,
        ((String(submission.SubmissionPeriod).match(/(20\d\d)/) || [])[1] || (parseInt(submission.year, 10) - 1)) +
        '-' + generatedSubmissions.halfOf(submission.SubmissionPeriod), submission.packagingDataFile),
      history: submissionHistory.packagingHistory(submission, PACKAGING_TAG_CLASSES, family)
    }
  }

  // Assign to me and Unassign in the details page's Assigned to row, as on
  // registration. An H1 case moves alone, as on the list (user, 9 Dec 2026).
  pdAllocation.registerDetailRoutes(router, BASE + '/packaging-data', function (req) {
    var row = findPackagingByRef(req.query.ref)
    if (!row || !inRegulatorPool(row.orgId)) return null
    return { id: row.refNumber, row: pdRowFor(req, row), back: pdDetailsUrlFor(row.refNumber) }
  }, PD_LIST_URL)

  router.get(BASE + '/packaging-data/submission-details', function (req, res) {
    var c = packagingCase(req)
    if (!c) return res.redirect(PD_LIST_URL)
    var submission = c.submission
    var ref = submission.refNumber

    var acceptSuccess = req.session.data[PD_SESSION.ACCEPT_SUCCESS] === ref
    var rejectSuccess = req.session.data[PD_SESSION.REJECT_SUCCESS] === ref
    var querySuccess = req.session.data[PD_SESSION.QUERY_SUCCESS] === ref
    if (acceptSuccess) delete req.session.data[PD_SESSION.ACCEPT_SUCCESS]
    if (rejectSuccess) delete req.session.data[PD_SESSION.REJECT_SUCCESS]
    if (querySuccess) delete req.session.data[PD_SESSION.QUERY_SUCCESS]

    res.render(VIEW + '/packaging-data/submission-details', {
      submission: submission,
      allocation: pdAllocation.detailLocals(req, ref),
      // The Assigned to row: admin user, open case (a query answered by a
      // re-submission is not), own nation.
      showAssignedTo: allocationLayer.isAdmin(req) && pdAllocation.isActive(submission) && inRegulatorPool(submission.orgId),
      assignToMeUrl: PD_DETAILS_BASE + '/assign-case-to-me?ref=' + encodeURIComponent(ref),
      unassignUrl: PD_DETAILS_BASE + '/unassign-case?ref=' + encodeURIComponent(ref),
      detailsBase: PD_DETAILS_BASE,
      // Back returns to the tab last open; the decision redirects still use the case's own tab.
      listUrl: PD_LIST_URL + '?producer-type=' + (submission.lane || pdLaneOf(submission)) + '&tab=' + (req.session.data[PD_SESSION.LIST_TAB] || pdAllocation.tabFor(req, submission)),
      downloadUrl: c.downloadUrl,
      historyUrl: PD_DETAILS_BASE + '/historical-submissions?ref=' + encodeURIComponent(ref),
      // Who took each action and when, as on registration.
      activity: registrationActivity(req, [submission], ref, {
        overrides: getPackagingOverrides(req),
        statusOf: function (r) { return r.packagingStatus },
        urlFor: pdDetailsUrlFor,
        notesKey: 'packaging:' + ref,
        events: req.session.data[PD_SESSION.ALLOCATION_EVENTS]
      }),
      addCommentUrl: PD_DETAILS_BASE + '/add-note',
      commentError: takeCaseNoteError(req, 'packaging:' + ref),
      activityLabels: packagingActivityLabels(),
      acceptSuccess: acceptSuccess,
      rejectSuccess: rejectSuccess,
      querySuccess: querySuccess,
      // The Area row, from the organisation's address as the lists use (brief S11).
      area: areaFilterOn(req, 'packaging-data') ? regulatorNation.areaOf(submission.orgId) : null,
      version: version
    })
  })

  // Submission history, as for registration.
  router.get(BASE + '/packaging-data/historical-submissions', function (req, res) {
    var c = packagingCase(req)
    if (!c) return res.redirect(PD_LIST_URL)
    res.render(VIEW + '/submission-history/historical-submissions', {
      submission: c.submission,
      section: 'packaging-data',
      backLinkHref: pdDetailsUrlFor(c.submission.refNumber),
      downloadUrl: c.downloadUrl,
      history: c.history,
      version: version
    })
  })

  // Query: a reason, then back to the submission. A queried submission stays
  // work, with whoever queried it; the producer answers by re-submitting.
  router.get(BASE + '/packaging-data/query-submission', function (req, res) {
    var row = findPackagingByRef(req.query.ref)
    if (!row) return res.redirect(PD_LIST_URL)
    if (!pdDecidable(req, row)) return res.redirect(pdDetailsUrlFor(row.refNumber))
    if (!pdMayDecide(req, res, row)) return
    res.render(VIEW + '/packaging-data/query-submission', {
      submission: row, ref: row.refNumber, detailsBase: PD_DETAILS_BASE, version: version
    })
  })

  router.post(BASE + '/packaging-data/query-submission', function (req, res) {
    var row = findPackagingByRef(req.body.ref)
    if (!row) return res.redirect(PD_LIST_URL)
    if (!pdDecidable(req, row)) return res.redirect(pdDetailsUrlFor(row.refNumber))
    if (!pdMayDecide(req, res, row)) return
    var reason = String(req.body['query-reason'] || '').trim()
    if (!reason) {
      var pdQueryWords = pageContent.pageContent('v4/packaging-data/query-submission')
      var errText = pdQueryWords.error
      return res.render(VIEW + '/packaging-data/query-submission', {
        submission: row,
        ref: row.refNumber,
        detailsBase: PD_DETAILS_BASE,
        errors: { summary: [{ text: errText, href: '#query-reason' }], queryReason: { text: errText } },
        version: version
      })
    }
    applyPackagingOverride(req, row.refNumber, 'Queried', reason)
    req.session.data[PD_SESSION.QUERY_SUCCESS] = row.refNumber
    res.redirect(pdDetailsUrlFor(row.refNumber))
  })

  router.get(BASE + '/packaging-data/accept-submission', function (req, res) {
    var row = findPackagingByRef(req.query.ref)
    if (!row) return res.redirect(PD_LIST_URL)
    if (!pdDecidable(req, row)) return res.redirect(pdDetailsUrlFor(row.refNumber))
    if (!pdMayDecide(req, res, row)) return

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
    if (!pdDecidable(req, row)) return res.redirect(pdDetailsUrlFor(row.refNumber))
    if (!pdMayDecide(req, res, row)) return

    // The live service errors on an empty form. Choosing "No" is an answer,
    // not an error, and returns to the submission the decision started from.
    // The error wording is ported, not invented — see the comment on it below.
    //
    // Rendering the form again from the POST, rather than redirecting with the
    // errors held in session, is deliberate: it is what renderDecision() does
    // for the registration grant, query and refuse journeys in this file, so
    // all four decision journeys behave alike. It departs from the "never
    // render directly from POST" line in CLAUDE-REFERENCE.md, which is a known
    // trade-off rather than an oversight. The reject handler below matches.
    var choice = req.body['confirm-accept']
    if (!choice) {
      // Carried verbatim from the CDP packaging data route, which asks the
      // same question (option 3's cdp-packaging-data.js, accept action, since deleted).
      var pdAcceptWords = pageContent.pageContent('v4/packaging-data/accept-submission')
      var acceptError = pdAcceptWords.error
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
    // A final decision: the submission is held by no one from now on.
    pdAllocation.release(req, row.refNumber)
    req.session.data[PD_SESSION.ACCEPT_SUCCESS] = row.refNumber
    // The live service returns to the list, not the submission, and shows the
    // decision in a banner there.
    res.redirect(pdListUrlFor(req, Object.assign({}, row, { packagingStatus: 'Accepted' })))
  })

  router.get(BASE + '/packaging-data/reject-submission', function (req, res) {
    var row = findPackagingByRef(req.query.ref)
    if (!row) return res.redirect(PD_LIST_URL)
    if (!pdDecidable(req, row)) return res.redirect(pdDetailsUrlFor(row.refNumber))
    if (!pdMayDecide(req, res, row)) return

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
    if (!pdDecidable(req, row)) return res.redirect(pdDetailsUrlFor(row.refNumber))
    if (!pdMayDecide(req, res, row)) return

    var reason = String(req.body['rejection-reason'] || '').trim()
    var resubmission = req.body['require-resubmission']

    // The live service errors when the form is submitted empty. Both fields
    // are required there. Both messages are ported, not invented — see the
    // comments on them below.
    var pdRejectWords = pageContent.pageContent('v4/packaging-data/reject-submission')
    var errors = {}
    var errorList = []
    if (!reason) {
      // Carried verbatim from the CDP packaging data route, which rejects the
      // same thing (option 3's cdp-packaging-data.js, reject action, since deleted).
      var reasonError = pdRejectWords.errors.reason
      errors.rejectionReason = { text: reasonError }
      errorList.push({ text: reasonError, href: '#rejection-reason' })
    }
    if (!resubmission) {
      // Verbatim from org-single-view-poc.js, which asks this same question.
      var resubError = pdRejectWords.errors.resubmission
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
    // A final decision: the submission is held by no one from now on.
    pdAllocation.release(req, row.refNumber)
    req.session.data[PD_SESSION.REJECT_SUCCESS] = row.refNumber
    res.redirect(pdListUrlFor(req, Object.assign({}, row, { packagingStatus: 'Rejected' })))
  })

  // ------------------------------------------
  // Manage organisation and their approved person
  // ------------------------------------------
  //
  // 10 screens: search, results, the organisation with its 4 tabs, then the
  // remove-and-replace flow. The flow branches on whether a new approved
  // person has been nominated —
  //
  //   No   check-answers-not-nominated            (one answer, Confirm)
  //   Yes  select-new-ap → name → email → check-answers
  //                                             (three answers, Continue)
  //
  // and both branches end by returning to the organisation page, which shows
  // the success banner. There is no confirmation page, so v1's
  // confirmation.njk is not ported.
  //
  // The two check pages are separate templates rather than one page with a
  // variable summary list: the live service gives them different headings and
  // different buttons.

  // Bound to both the bare section path and its '/index', as the three
  // sections above are — the page is index.njk, so the Prototype Kit
  // auto-serves it at the bare path too, and an auto-served render would get
  // none of the context built here.
  router.get([MO_PAGES, MO_PAGES + '/index'], function (req, res) {
    res.render(VIEW + '/manage-organisation/index',
      moView('index', '/' + version + BASE + '/regulator-index'))
  })

  router.post(MO_PAGES + '/index', function (req, res) {
    var searchTerm = String(req.session.data[ORG_SESSION.SEARCH] || '').trim()

    // Rendering the form again from the POST, rather than redirecting with
    // the errors held in session, is what the registration and packaging data
    // journeys in this file already do. Error wording carried from v1 — the
    // live service's error states are not captured.
    if (!searchTerm || searchTermRules.tooShort(searchTerm)) {
      var moSearchWords = pageContent.pageContent('v4/manage-organisation/index')
      var errText = searchTerm ? searchTermRules.minLengthText : moSearchWords.error
      return res.render(VIEW + '/manage-organisation/index',
        moView('index', '/' + version + BASE + '/regulator-index', {
          errors: { 'a21org-search': { text: errText } },
          errorSummary: [{ text: errText, href: '#a21org-search' }]
        }))
    }

    res.redirect(MO_BASE + '/search-results')
  })

  router.get(MO_PAGES + '/search-results', function (req, res) {
    var searchTerm = String(req.session.data[ORG_SESSION.SEARCH] || '').trim()

    res.render(VIEW + '/manage-organisation/search-results',
      moView('search-results', MO_INDEX_URL, {
        results: searchOrganisations(searchTerm).map(withLiveType)
      }))
  })

  // The organisation, its 4 tabs, and the banner both check pages return to.
  router.get(MO_PAGES + '/organisation-details', function (req, res) {
    var organisation = findOrganisation(req.query.id)
    // Another nation's organisation is another regulator's, as in search.
    if (!organisation || !inRegulatorPool(organisation.orgId)) return res.redirect(MO_INDEX_URL)

    // Held for the rest of the journey — the pages after this one are reached
    // without an id in the URL.
    req.session.data[ORG_SESSION.SELECTED_ORG_ID] = organisation.orgId
    req.session.data[ORG_SESSION.SELECTED_ORG_NAME] = organisation.orgName

    var removed = req.session.data[ORG_SESSION.REMOVED]
    var nominatedName = req.session.data[ORG_SESSION.NOMINATED_NAME]
    var acceptedId = req.session.data[AP_SESSION.ACCEPT_SUCCESS]
    var rejectedId = req.session.data[AP_SESSION.REJECT_SUCCESS]
    ;[ORG_SESSION.REMOVED, ORG_SESSION.NOMINATED_NAME, AP_SESSION.ACCEPT_SUCCESS, AP_SESSION.REJECT_SUCCESS].forEach(function (key) {
      delete req.session.data[key]
    })

    // Each applicant's application, with whether this user can decide it
    // (allocation) and whether it waits on the request's approved person.
    var requests = loadRequests(req, true).filter(function (r) { return r.submissionId === organisation.orgId })
    releaseAutoAccepted(req, apAllocation.stamp(req, requests))
    // The first new application: transfer moves the whole organisation.
    var transferable = requests.filter(function (r) { return canTransfer(r, req) })[0]
    var applicationsById = {}
    var decisionRefused = false
    var assignSuccess = false
    var unassignSuccess = false
    requests.forEach(function (request) {
      var holder = apAllocation.detailLocals(req, request.id)
      if (holder.decisionRefused) decisionRefused = true
      if (holder.assignSuccess) assignSuccess = true
      if (holder.unassignSuccess) unassignSuccess = true
      applicationsById[request.id] = Object.assign({}, request.person, {
        canDecide: holder.canDecide,
        holder: holder,
        heldBack: apHeldBack(request, requests),
        check: request.check,
        autoApproved: request.autoApproved,
        // The Submitted on row, with the list's fallback to the record's date.
        submittedDate: request.applicationDate,
        submittedTime: request.person.applicationTime || request.record.time
      })
    })
    var noteError = !!req.session.data[AP_SESSION.NOTE_ERROR]
    delete req.session.data[AP_SESSION.NOTE_ERROR]
    var orgPageWords = pageContent.pageContent('v4/manage-organisation/organisation-details')

    // Page 1's view (?view=new, briefs/2026-12-07-approved-people-three-pages.md
    // S16): new applications only. A pending change or delegated person is the
    // current service's work, and removing and nominating are there too.
    var newOnly = req.query.view === 'new'
    var people = peopleFor(organisation.orgId, req)
    Object.keys(people).forEach(function (key) {
      people[key] = people[key].map(function (person) {
        return Object.assign({}, person, { application: applicationsById[person.id] || null })
      }).filter(function (person) {
        var row = requests.filter(function (r) { return r.id === person.id })[0]
        return !newOnly || !row || row.requestType === 'New' || row.person.status !== 'Pending'
      })
    })

    // Nominate is offered while nobody holds, or is applying for, the role.
    var nomination = (req.session.data[ORG_SESSION.NOMINATIONS] || {})[organisation.orgId] || null
    var hasApprovedPerson = people.approved.some(function (p) {
      return !p.application || p.application.status !== 'Rejected'
    })
    var record = recordForOrganisation(organisation.orgId, req)

    res.render(VIEW + '/manage-organisation/organisation-details',
      moView('organisation-details', AP_LIST_URL + (req.session.data[AP_SESSION.LIST_TAB] ? '?tab=' + encodeURIComponent(req.session.data[AP_SESSION.LIST_TAB]) : ''), {
        organisation: withLiveType(organisation),
        registeredNation: (record && record.registeredNation) || null,
        // The record's organisationType (Companies House Company, Sole
        // Trader), as the live enrolment request page shows it (user, 3 Dec 2026).
        organisationType: organisationTypeFor(record),
        // Only a Companies House type has a Companies House number (user, 3 Dec 2026).
        showCompaniesHouse: !organisationTypeFor(record) || COMPANIES_HOUSE_TYPES.indexOf(organisationTypeFor(record)) !== -1,
        decisionRefused: decisionRefused,
        // Once, after Assign to me or Unassign in the Assigned to row.
        assignSuccess: assignSuccess,
        unassignSuccess: unassignSuccess,
        transferId: transferable ? transferable.id : null,
        addressLines: addressLinesFor(organisation.registeredAddress),
        people: people,
        nomination: nomination,
        canNominate: !hasApprovedPerson && !nomination,
        newOnly: newOnly,
        historyUrl: MO_BASE + '/application-history?id=' + encodeURIComponent(organisation.orgId) + (newOnly ? '&view=new' : ''),
        detailsBase: AP_DETAILS_BASE,
        removed: removed || null,
        nominatedName: nominatedName || null,
        acceptedPerson: acceptedId ? applicationsById[acceptedId] || null : null,
        rejectedPerson: rejectedId ? applicationsById[rejectedId] || null : null,
        // Application history and case notes, as certificates have (S23).
        activity: apHistoryFor(req, organisation.orgId),
        activityLabels: apActivityLabels(),
        // Heading as the enrolment workflow's (allocation-workflows.js).
        wf: { activityHeading: orgPageWords.activityHeading, idParam: 'id' },
        addCommentUrl: MO_BASE + '/add-note' + (newOnly ? '?view=new' : ''),
        recordId: organisation.orgId,
        commentError: noteError
      }))
  })

  // Every application the organisation has made, after the people who can act
  // for it now. Opens by URL whatever the flag, as registration's does.
  router.get(MO_PAGES + '/application-history', function (req, res) {
    var organisation = findOrganisation(req.query.id)
    // Another nation's, or transferred this session: another regulator's, as in search.
    if (!organisation || !inRegulatorPool(organisation.orgId) ||
      (req.session.data[AP_SESSION.TRANSFERS] || {})[organisation.orgId]) return res.redirect(MO_INDEX_URL)
    var rows = applicationRowsFor(req, organisation.orgId)
    res.render(VIEW + '/manage-organisation/application-history',
      moView('application-history', orgUrlFor(organisation.orgId) + (req.query.view === 'new' ? '&view=new' : ''), {
        organisation: organisation,
        activePeople: activePeople(rows, req, organisation.orgId),
        applicationRows: rows
      }))
  })

  // A case note on the organisation's applications. Empty: back to the page
  // with the error, as certificates do.
  router.post(MO_PAGES + '/add-note', function (req, res) {
    var orgId = String(req.body.id || '')
    var organisation = findOrganisation(orgId)
    if (!organisation) return res.redirect(MO_INDEX_URL)
    var text = String(req.body['comment-text'] || '').trim()
    if (!text) {
      req.session.data[AP_SESSION.NOTE_ERROR] = true
      return res.redirect(orgUrlFor(orgId) + (req.query.view === 'new' ? '&view=new' : ''))
    }
    var user = req.session.data.currentUser || {}
    var bag = req.session.data[AP_SESSION.NOTES] || {}
    // Kept in the session, so read raw (load).
    var activityWords = pageContent.load('v4/includes/allocation/activity')
    ;(bag[orgId] = bag[orgId] || []).push({ author: user.name || activityWords.unknownUser, text: text, timestamp: new Date().toISOString() })
    req.session.data[AP_SESSION.NOTES] = bag
    res.redirect(orgUrlFor(orgId) + (req.query.view === 'new' ? '&view=new' : '') + '#case-notes')
  })

  // Confirm remove — the page that states what removing the approved person
  // means for the organisation, which is why the nomination question follows.
  router.get(MO_PAGES + '/confirm-remove', function (req, res) {
    var organisation = findOrganisation(req.query.id)
    if (!organisation) return res.redirect(MO_INDEX_URL)

    // By id where the link carried one, otherwise the organisation's approved
    // person — the same fallback v1 uses.
    var record = recordForOrganisation(organisation.orgId, req)
    var person = findPersonOnRecord(record, req.query.personId) ||
      approvedPersonFor(organisation.orgId, req)
    if (!person) return res.redirect(orgUrlFor(organisation.orgId))

    req.session.data[ORG_SESSION.SELECTED_ORG_ID] = organisation.orgId
    req.session.data[ORG_SESSION.SELECTED_ORG_NAME] = organisation.orgName
    req.session.data[ORG_SESSION.SELECTED_PERSON_ID] = person.id
    req.session.data[ORG_SESSION.SELECTED_PERSON_NAME] = person.name
    delete req.session.data[ORG_SESSION.MODE]

    renderConfirmRemove(req, res, organisation, person)
  })

  // An auto-approved person: nobody decided them, so removing them asks why
  // and notifies them (user, 3 Dec 2026, Q7).
  function isAutoApproved (personId, req) {
    return loadRequests(req, true).some(function (r) { return r.id === personId && r.autoApproved })
  }

  function renderConfirmRemove (req, res, organisation, person, extra) {
    res.render(VIEW + '/manage-organisation/confirm-remove',
      moView('confirm-remove', orgUrlFor(organisation.orgId), Object.assign({
        organisation: organisation,
        person: person,
        askReason: isAutoApproved(person.id, req)
      }, extra || {})))
  }

  router.post(MO_PAGES + '/confirm-remove', function (req, res) {
    var personId = req.session.data[ORG_SESSION.SELECTED_PERSON_ID]
    delete req.session.data[AP_SESSION.REMOVE_REASON]
    if (personId && isAutoApproved(personId, req)) {
      var reason = String(req.body['remove-reason'] || '').trim()
      if (!reason) {
        var organisation = findOrganisation(req.session.data[ORG_SESSION.SELECTED_ORG_ID])
        var person = findPersonOnRecord(recordForOrganisation(organisation.orgId, req), personId)
        var confirmRemoveWords = pageContent.pageContent('v4/manage-organisation/confirm-remove')
        var errText = confirmRemoveWords.reason.error
        return renderConfirmRemove(req, res, organisation, person, {
          errors: { reason: { text: errText } },
          errorList: [{ text: errText, href: '#remove-reason' }]
        })
      }
      req.session.data[AP_SESSION.REMOVE_REASON] = reason
    }
    res.redirect(MO_BASE + '/nominated-new-ap')
  })

  // The branch point.
  function nominatedBackHref (req) {
    return confirmRemoveUrlFor(
      req.session.data[ORG_SESSION.SELECTED_ORG_ID],
      req.session.data[ORG_SESSION.SELECTED_PERSON_ID]
    )
  }

  router.get(MO_PAGES + '/nominated-new-ap', function (req, res) {
    res.render(VIEW + '/manage-organisation/nominated-new-ap',
      moView('nominated-new-ap', nominatedBackHref(req)))
  })

  router.post(MO_PAGES + '/nominated-new-ap', function (req, res) {
    var answer = req.session.data[ORG_SESSION.NOMINATED]

    if (!answer) {
      var nominatedWords = pageContent.pageContent('v4/manage-organisation/nominated-new-ap')
      var errText = nominatedWords.error
      return res.render(VIEW + '/manage-organisation/nominated-new-ap',
        moView('nominated-new-ap', nominatedBackHref(req), {
          errors: { 'a21org-nominated-new-ap': { text: errText } },
          errorSummary: [{ text: errText, href: '#a21org-nominated-new-ap' }]
        }))
    }

    // Answered from a Change link on a check page, this question still
    // branches rather than returning straight there — changing it changes
    // which of the two check pages applies.
    delete req.session.data[ORG_SESSION.CHANGE]

    if (answer === 'yes') return res.redirect(MO_BASE + '/select-new-ap')
    res.redirect(MO_BASE + '/check-answers-not-nominated')
  })

  // Nominate without removing anyone, from the organisation page. The answer
  // to "has the organisation nominated" is already yes, so the journey starts
  // at who.
  router.get(MO_PAGES + '/nominate', function (req, res) {
    var organisation = findOrganisation(req.query.id)
    if (!organisation) return res.redirect(AP_LIST_URL)

    clearAnswers(req)
    delete req.session.data[ORG_SESSION.SELECTED_PERSON_ID]
    delete req.session.data[ORG_SESSION.SELECTED_PERSON_NAME]
    req.session.data[ORG_SESSION.SELECTED_ORG_ID] = organisation.orgId
    req.session.data[ORG_SESSION.SELECTED_ORG_NAME] = organisation.orgName
    req.session.data[ORG_SESSION.MODE] = 'nominate'
    req.session.data[ORG_SESSION.NOMINATED] = 'yes'
    res.redirect(MO_BASE + '/select-new-ap')
  })

  function selectBackHref (req) {
    return nominateOnly(req)
      ? orgUrlFor(req.session.data[ORG_SESSION.SELECTED_ORG_ID])
      : MO_BASE + '/nominated-new-ap'
  }

  // Yes — who has been nominated.
  router.get(MO_PAGES + '/select-new-ap', function (req, res) {
    var orgId = req.session.data[ORG_SESSION.SELECTED_ORG_ID]

    res.render(VIEW + '/manage-organisation/select-new-ap',
      moView('select-new-ap', selectBackHref(req), {
        radioItems: nominationItems(orgId, req)
      }))
  })

  router.post(MO_PAGES + '/select-new-ap', function (req, res) {
    var orgId = req.session.data[ORG_SESSION.SELECTED_ORG_ID]
    var selection = req.session.data[ORG_SESSION.SELECTION]

    if (!selection) {
      var selectWords = pageContent.pageContent('v4/manage-organisation/select-new-ap')
      var errText = selectWords.error
      return res.render(VIEW + '/manage-organisation/select-new-ap',
        moView('select-new-ap', selectBackHref(req), {
          radioItems: nominationItems(orgId, req),
          errors: { 'a21org-new-ap-selection': { text: errText } },
          errorSummary: [{ text: errText, href: '#a21org-new-ap-selection' }]
        }))
    }

    if (selection === 'someone-new') return res.redirect(MO_BASE + '/new-ap-name')

    // An existing member is already known to the service, so their name and
    // email fill themselves in and the journey goes straight to the check
    // page — as it does in v1.
    var person = findPersonOnRecord(recordForOrganisation(orgId, req), selection)
    if (person) {
      var nameParts = String(person.name || '').split(' ')
      req.session.data[ORG_SESSION.FIRST_NAME] = nameParts[0] || ''
      req.session.data[ORG_SESSION.LAST_NAME] = nameParts.slice(1).join(' ') || ''
      req.session.data[ORG_SESSION.EMAIL] = person.email || ''
    }

    res.redirect(MO_BASE + '/check-answers')
  })

  // A Change link on the check page returns there rather than carrying on.
  function afterAnswer (req, nextUrl) {
    if (req.session.data[ORG_SESSION.CHANGE] === 'true') {
      delete req.session.data[ORG_SESSION.CHANGE]
      return MO_BASE + '/check-answers'
    }
    return nextUrl
  }

  router.get(MO_PAGES + '/new-ap-name', function (req, res) {
    res.render(VIEW + '/manage-organisation/new-ap-name',
      moView('new-ap-name', MO_BASE + '/select-new-ap'))
  })

  router.post(MO_PAGES + '/new-ap-name', function (req, res) {
    var firstName = String(req.session.data[ORG_SESSION.FIRST_NAME] || '').trim()
    var lastName = String(req.session.data[ORG_SESSION.LAST_NAME] || '').trim()

    var nameWords = pageContent.pageContent('v4/manage-organisation/new-ap-name')
    var errors = {}
    var errorSummary = []

    if (!firstName) {
      errors['a21org-new-ap-first-name'] = { text: nameWords.errors.firstName }
      errorSummary.push({ text: nameWords.errors.firstName, href: '#a21org-new-ap-first-name' })
    }
    if (!lastName) {
      errors['a21org-new-ap-last-name'] = { text: nameWords.errors.lastName }
      errorSummary.push({ text: nameWords.errors.lastName, href: '#a21org-new-ap-last-name' })
    }

    if (errorSummary.length) {
      return res.render(VIEW + '/manage-organisation/new-ap-name',
        moView('new-ap-name', MO_BASE + '/select-new-ap', {
          errors: errors,
          errorSummary: errorSummary
        }))
    }

    res.redirect(afterAnswer(req, MO_BASE + '/new-ap-email'))
  })

  router.get(MO_PAGES + '/new-ap-email', function (req, res) {
    res.render(VIEW + '/manage-organisation/new-ap-email',
      moView('new-ap-email', MO_BASE + '/new-ap-name'))
  })

  router.post(MO_PAGES + '/new-ap-email', function (req, res) {
    var email = String(req.session.data[ORG_SESSION.EMAIL] || '').trim()
    var errText = null

    var emailWords = pageContent.pageContent('v4/manage-organisation/new-ap-email')
    if (!email) {
      errText = emailWords.errors.empty
    } else if (email.indexOf('@') === -1 || email.indexOf('.') === -1) {
      errText = emailWords.errors.format
    }

    if (errText) {
      return res.render(VIEW + '/manage-organisation/new-ap-email',
        moView('new-ap-email', MO_BASE + '/new-ap-name', {
          errors: { 'a21org-new-ap-email': { text: errText } },
          errorSummary: [{ text: errText, href: '#a21org-new-ap-email' }]
        }))
    }

    // Both paths out of here are the check page, so the change flag only
    // needs clearing.
    delete req.session.data[ORG_SESSION.CHANGE]
    res.redirect(MO_BASE + '/check-answers')
  })

  // The two check pages. Both end the journey on the organisation page.
  router.get(MO_PAGES + '/check-answers', function (req, res) {
    res.render(VIEW + '/manage-organisation/check-answers',
      moView('check-answers', MO_BASE + '/new-ap-email', { nominateOnly: nominateOnly(req) }))
  })

  router.post(MO_PAGES + '/check-answers', function (req, res) {
    res.redirect(nominateOnly(req) ? completeNomination(req) : completeRemoval(req))
  })

  router.get(MO_PAGES + '/check-answers-not-nominated', function (req, res) {
    res.render(VIEW + '/manage-organisation/check-answers-not-nominated',
      moView('check-answers-not-nominated', MO_BASE + '/nominated-new-ap'))
  })

  router.post(MO_PAGES + '/check-answers-not-nominated', function (req, res) {
    res.redirect(completeRemoval(req))
  })

  // Clears the journey, including the people removed in this session, so the
  // section can be demonstrated again from a clean start.
  router.get(MO_PAGES + '/clear', function (req, res) {
    Object.keys(ORG_SESSION).forEach(function (key) {
      delete req.session.data[ORG_SESSION[key]]
    })
    res.redirect(MO_INDEX_URL)
  })
}

module.exports = {
  registerCdpMigrationRoutes,
  newestFirst,
  toIsoDateTime,
  loadRequests,
  searchApplications,
  apHeldBack,
  apHistoryFor,
  applicationRowsFor,
  activePeople,
  peopleFor,
  // A getter, so the words are read when asked for, not when the file loads.
  get REJECTION_REASONS () { return rejectionReasons(pageContent.load) },
  REPLACED_AP_IDS,
  COMPANIES_HOUSE_TYPES
}
