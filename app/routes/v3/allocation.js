// ============================================
// V3 ALLOCATION ROUTES — iteration 2
// ============================================
//
// Two persona journeys: team-lead (oversight + bulk distribute/assign)
// and caseworker (self-assign + review). Both rendered against the EA
// compliance-schemes team, with a producer-type sub-nav splitting direct
// producers from compliance schemes.
//
// Exports: registerM3AllocationRoutes
// ============================================

var certificatesData = require('../../data/certificates.json')
var allSubmissions = require('../../data/submissions.json')
var cocUtils = require('../../lib/coc-utils')
var cocReport = require('../../lib/coc-report')
var reportWorkbook = require('../../lib/report-workbook')
var teamConfig = require('../../data/team-config.json')
var formatDisplayDate = require('../../utils/date-utils').formatDisplayDate
var getObligationStatus = cocUtils.getObligationStatus
var getMaterialBreakdown = cocUtils.getMaterialBreakdown
var getObligationPercent = cocUtils.getObligationPercent
var filterBySearch = cocUtils.filterBySearch
var version = 'v3'

// Shared allocation view layer — the same components, column set and tab shape
// the registration, packaging data and approved persons lists render. What is
// particular to certificates is declared in allocation-workflows.js, not in a
// copy of the page. See app/views/v3/includes/allocation/.
var workflows = require('../../lib/allocation-workflows')
var workloadLib = require('../../lib/allocation-workload')
var listView = require('../../lib/allocation-list-view')
var WF = workflows.certificates
// The relevant year the list page is scoped to ("2026 relevant year" in the
// caption). Used to name export files.
var COMPLIANCE_YEAR = '2026'

var SESSION_KEYS = {
  ALLOCATIONS: 'm3-allocations',
  DN_ALLOCATIONS: 'm3-dn-allocations',
  PA_ALLOCATIONS: 'm3-pa-allocations',
  PA_ASSIGN_TO: 'm3-pa-assign-to',
  PA_ASSIGN_SELECTION: 'm3-pa-assign-selection',
  PA_ASSIGN_CONFIRMATION: 'm3-pa-assign-confirmation',
  PROPOSED: 'm3-proposed-allocations',
  SUCCESS_BANNER: 'm3-allocation-success',
  ASSIGN_ERROR: 'm3-assign-error',
  COMMENT_ERROR: 'm3-comment-error',
  STATUS_OVERRIDES: 'mvp-coc-status-overrides',
  COMMENTS: 'm3-case-comments',
  UNASSIGN_EVENTS: 'm3-unassign-events',
  ACCEPT_SUCCESS: 'm3-accept-success',
  CANCEL_SUCCESS: 'm3-cancel-success',
  CANCEL_REASON: 'm3-cancel-reason'
}

// A deduped list of searchable producers (by orgId) drawn from the raw
// submissions data — enough to resolve a search to the single producer view.
// Mirrors the basic-user homepage producer search.
function loadSearchableOrgs () {
  var byId = {}
  allSubmissions.forEach(function (s) {
    if (!s.orgId || byId[s.orgId]) return
    byId[s.orgId] = { orgName: s.orgName, orgId: String(s.orgId), refNumber: s.refNumber || '' }
  })
  return Object.keys(byId).map(function (id) { return byId[id] })
}

// Read ?org-search= and return the term plus matching orgs (name / ID /
// reference substring), rendered inline beneath the search box.
function buildProducerSearch (req) {
  var searchTerm = String(req.query['org-search'] || '').trim()
  var searchResults = []
  if (searchTerm) {
    var q = searchTerm.toLowerCase()
    searchResults = loadSearchableOrgs().filter(function (o) {
      return String(o.orgName || '').toLowerCase().indexOf(q) !== -1 ||
             String(o.orgId || '').toLowerCase().indexOf(q) !== -1 ||
             String(o.refNumber || '').toLowerCase().indexOf(q) !== -1
    }).sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })
  }
  return { searchTerm: searchTerm, searchResults: searchResults }
}

// ============================================
// Cancel reason templates
// ============================================
//
// Duplicated from mvp-coc.js so the allocation accept/cancel journey can
// run independently. Keep semantically aligned — the underlying state
// (STATUS_OVERRIDES) is shared, so a cancel from the allocation page must
// produce the same data shape as a cancel from the main page.

// Cancellation email content — kept in sync with mvp-coc.js
// CANCEL_REASON_TEMPLATES (mvp is the source of truth). If you edit
// either copy, edit both.
// Reason templates can embed {{ cert.<path> }} tokens (e.g. the signer name).
// The view prints these strings verbatim, so fill the tokens with live values
// here — otherwise the unresolved braces show literally in the email.
function fillReasonTokens (str, cert) {
  if (!str) return str
  return str.replace(/\{\{\s*cert\.([\w.]+)\s*\}\}/g, function (match, path) {
    var val = path.split('.').reduce(function (obj, key) { return obj == null ? undefined : obj[key] }, cert)
    return val == null ? '' : String(val)
  })
}

var CANCEL_REASON_TEMPLATES = {
  'incorrect-signer': {
    label: 'Not signed by correct person',
    note: 'The name you typed into the certificate of compliance declaration does not match the name on your account.',
    note2: 'Resubmit your certificate of compliance before 31 January 2027 making sure that the name you type into the declaration exactly matches: {{ cert.signer.name }}'
  },
  'obligations-changed': {
    label: 'Recycling obligations changed',
    note: 'Your recycling obligations have changed since you submitted your certificate of compliance.',
    note2: 'Meet your new recyling obligations and resubmit your certificate of compliance before 31 January 2027.'
  },
  'submitted-early': {
    label: 'Producer can meet recycling obligations',
    note: 'You have time to buy enough packaging recycling notes (PRNs) or packaging export recycling notes (PERNs) to meet your recycling obligations.',
    note2: 'Buy enough PRNs or PERNs to meet the recycling obligations detailed in the report packaging data service and resubmit your certificate of compliance before 31 January 2027.'
  },
  'producer-request': {
    label: 'Producer requested to cancel',
    note: 'You have asked us to cancel your certificate of compliance.',
    note2: 'Resubmit your certificate of compliance before 31 January 2027.'
  }
}

// ============================================
// HELPERS: Accept / Cancel state mutations
// ============================================
//
// Used by the caseworker accept/cancel routes. Writes into the same
// STATUS_OVERRIDES bag the main routes use, so the underlying state
// stays consistent across all entry points.

function _findCertRaw (orgId) {
  if (!orgId) return null
  return certificatesData.certificates && certificatesData.certificates[orgId] ? certificatesData.certificates[orgId] : null
}

function applyAcceptOverride (req, orgId) {
  var cert = _findCertRaw(orgId)
  if (!cert) return false
  var currentUser = req.session.data['currentUser'] || {}
  if (!req.session.data[SESSION_KEYS.STATUS_OVERRIDES]) {
    req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = {}
  }
  var existingOverride = req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId]
  var now = new Date()
  var actionDateDisplay = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  var actionTimeDisplay = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  var userName = currentUser.name || 'Current user'
  var existingHistory = (existingOverride && existingOverride.historyEntries) || []
  existingHistory = existingHistory.concat([{
    action: 'Accepted',
    date: actionDateDisplay,
    time: actionTimeDisplay,
    by: userName
  }])
  req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId] = {
    reviewStatus: 'Accepted',
    reviewedBy: userName,
    actionDate: now.toISOString(),
    actionTime: actionTimeDisplay,
    resubmission: (existingOverride && existingOverride.resubmission) || false,
    historyEntries: existingHistory
  }
  return true
}

function applyCancelOverride (req, orgId, reasonKey) {
  var cert = _findCertRaw(orgId)
  if (!cert) return false
  var template = CANCEL_REASON_TEMPLATES[reasonKey] || { label: 'Other', note: '' }
  var currentUser = req.session.data['currentUser'] || {}
  if (!req.session.data[SESSION_KEYS.STATUS_OVERRIDES]) {
    req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = {}
  }
  var existingOverride = req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId]
  var now = new Date()
  var actionDateDisplay = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  var actionTimeDisplay = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  var userName = currentUser.name || 'Current user'
  var existingHistory = (existingOverride && existingOverride.historyEntries) || []
  existingHistory = existingHistory.concat([{
    action: 'Cancelled',
    date: actionDateDisplay,
    time: actionTimeDisplay,
    by: userName,
    reason: template.label
  }])
  req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId] = {
    reviewStatus: 'Cancelled',
    reviewedBy: userName,
    actionDate: now.toISOString(),
    actionTime: actionTimeDisplay,
    cancelReason: template.label,
    cancelNote: template.note,
    historyEntries: existingHistory
  }
  return true
}

// A cancellation ends the current submission; the producer must make a
// re-submission. That re-submission is fresh, unassigned work, so it returns to
// the allocation pot for the team lead to re-allocate rather than staying with
// the person who cancelled it. Allocation is per-producer (orgId), so clearing
// the producer's entry releases the re-submission. The cancelled submission
// itself still persists with the caseworker who cancelled it — that is derived
// from its own record (reviewedBy), not the live allocation, so releasing the
// allocation does not lose it. Each journey passes its own allocation bag.
function returnCancelledCaseToPot (req, allocationKey, orgId) {
  if (!orgId) return
  var allocations = req.session.data[allocationKey] || {}
  if (allocations[orgId]) {
    delete allocations[orgId]
    req.session.data[allocationKey] = allocations
  }
}

// ============================================
// HELPER: Case comments (shared across all 3 personas)
// ============================================
//
// Append-only log of case notes per orgId. Visible to all personas.
// Each entry: { id, author, roleLabel, teamLabel, region, timestamp, text }

function getCommentsFor (req, orgId) {
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  var list = bag[orgId] || []
  // Newest first for display.
  return list.slice().sort(function (a, b) {
    return new Date(b.timestamp) - new Date(a.timestamp)
  })
}

function addCommentForUser (req, orgId, text, currentUser) {
  var trimmed = (text || '').trim()
  if (!trimmed || !orgId) return false
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  if (!bag[orgId]) bag[orgId] = []
  // Stamp the note just after the most recent activity on the case so it sorts
  // to the top of the newest-first timeline. The prototype's wall clock can sit
  // before the case's seeded events, so a plain "now" would drop to the bottom;
  // this keeps the new note at the top and the dates in order.
  var stampMs = Math.max(Date.now(), _latestActivityMs(req, orgId) + 60000)
  bag[orgId].push({
    id: 'c-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    author: currentUser.name || 'Unknown user',
    roleLabel: currentUser.roleLabel || '',
    teamLabel: currentUser.teamLabel || '',
    region: currentUser.region || '',
    timestamp: new Date(stampMs).toISOString(),
    text: trimmed
  })
  req.session.data[SESSION_KEYS.COMMENTS] = bag
  return true
}

// Read-and-clear the one-time "empty note" error flag, set when a case note
// is submitted blank. Returns true once after a failed submit, then resets.
function takeCommentError (req) {
  var flag = req.session.data[SESSION_KEYS.COMMENT_ERROR]
  delete req.session.data[SESSION_KEYS.COMMENT_ERROR]
  return !!flag
}

// ============================================
// HELPER: Build the activity timeline for a cert
// ============================================
//
// Builds one chronological list (newest first) from two system-event sources
// plus live notes:
//   - cert.activityLog        — a curated, full timeline seeded on the cert
//     (submitted, assigned, unassigned, cancelled, accepted, and pre-baked
//     notes). When present it is the AUTHORITATIVE source and submissionHistory
//     is ignored here, so the timeline reads exactly as authored.
//   - cert.submissionHistory  — Accepted / Cancelled events, used only as a
//     fallback for certs without an activityLog. Also drives the main detail
//     page's "Current year" table, which is left untouched either way.
//   - The session comments log — live case notes added via the form.
// Every item carries a `kind` ('system' | 'note'). System items also carry a
// normalised `event` ('submitted' | 'assigned' | 'unassigned' | 'accepted' |
// 'cancelled') so the template can build the right bold lead. Display dates
// are strings ("2 November 2026"); session note timestamps are ISO. Both are
// parsed to a sort key so the merged list orders correctly.

function _activitySortTime (dateText, timeText) {
  return new Date((dateText || '') + ' ' + (timeText || '')).getTime() || 0
}

// The sort key (ms) of the most recent activity item for a cert — across its
// seeded activityLog (or submissionHistory fallback) and any live session
// notes. Used to place a newly added note at the top of the timeline.
function _latestActivityMs (req, orgId) {
  var max = 0
  function bump (t) { if (t > max) max = t }
  var cert = certificatesData.certificates[orgId]
  if (cert) {
    var log = cert.activityLog || []
    if (log.length > 0) {
      log.forEach(function (e) { bump(_activitySortTime(e.date, e.time)) })
    } else {
      (cert.submissionHistory || []).forEach(function (e) { bump(_activitySortTime(e.date, e.time)) })
    }
  }
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  ;(bag[orgId] || []).forEach(function (c) { bump(new Date(c.timestamp).getTime() || 0) })
  var ub = req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] || {}
  ;(ub[orgId] || []).forEach(function (e) { bump(_activitySortTime(e.date, e.time)) })
  return max
}

// Record an unassign event on the case timeline. Stamped just after the most
// recent activity (so it lands at the top of the newest-first timeline, the
// same way notes are) and stored per orgId in the session.
function recordUnassignEvent (req, orgId, byName) {
  if (!orgId) return
  var stampMs = Math.max(Date.now(), _latestActivityMs(req, orgId) + 60000)
  var d = new Date(stampMs)
  var dateStr = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  var timeStr = (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes()
  var bag = req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] || {}
  if (!bag[orgId]) bag[orgId] = []
  bag[orgId].push({ by: byName || 'Unknown user', date: dateStr, time: timeStr })
  req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] = bag
}

// Format a 24-hour "HH:MM" string into GOV.UK style: 12-hour clock, lowercase
// am/pm, no leading zero, on-the-hour times drop the minutes (11am), and
// 12pm / 12am for noon / midnight. Returns '' for empty input.
function _displayTime (value) {
  if (!value) return ''
  var m = String(value).match(/^(\d{1,2}):(\d{2})/)
  if (!m) return String(value)
  var h = parseInt(m[1], 10)
  var min = parseInt(m[2], 10)
  if (isNaN(h) || isNaN(min)) return String(value)
  var period = h < 12 ? 'am' : 'pm'
  var h12 = h % 12
  if (h12 === 0) h12 = 12
  return min === 0 ? (h12 + period) : (h12 + ':' + (min < 10 ? '0' + min : min) + period)
}

function _systemActivityItem (event, e) {
  return {
    kind: 'system',
    event: event,
    to: e.to || '',
    by: e.by || '',
    reason: e.reason || '',
    dateText: e.date || '',
    timeText: _displayTime(e.time),
    sortTime: _activitySortTime(e.date, e.time)
  }
}

// Which submission does each event belong to?
//
// Same rule as coc-utils' buildCurrentYearSubmissions — a cancellation closes a
// submission, so every event up to and including the LAST cancellation belongs
// to a closed one, and anything after it belongs to the live submission. The
// rule is applied here rather than reusing that function because the timeline
// reads the curated activityLog where one exists, and the two sources can
// disagree: orgId 100105's activityLog records one cancellation and an
// acceptance, its submissionHistory two cancellations. The timeline has to link
// to the submissions it is actually showing.
//
// Only the submission's own lifecycle events are linked. A note or an
// assignment is commentary about the work, not the submission record.
var LINKED_ACTIVITY_EVENTS = ['submitted', 'accepted', 'cancelled']

function addSubmissionLinks (items, events, cert, urls) {
  if (!urls) return
  var lastCancel = -1
  events.forEach(function (e, i) {
    if (e === 'cancelled') lastCancel = i
  })
  // A cancelled cert's live submission is the one the producer now owes.
  var liveUrl = cert && cert.reviewStatus === 'Cancelled'
    ? urls.detailsUrl + '&resubmissionView=not-submitted'
    : urls.detailsUrl
  items.forEach(function (item, i) {
    if (item.kind !== 'system') return
    if (LINKED_ACTIVITY_EVENTS.indexOf(item.event) === -1) return
    item.viewUrl = i <= lastCancel ? urls.snapshotUrl : liveUrl
  })
}

// The bold lead for each system event on the Activity timeline. The shared
// component (v3/includes/allocation/activity.njk) takes these from the route
// so the wording can follow the document type: a scheme's statement, a
// producer's certificate. "Assigned to <name>" is composed by the component.
function activityLabelsFor (cert) {
  var docType = cert && cert.type === 'compliance-scheme' ? 'Statement' : 'Certificate'
  var docTypeLower = docType.toLowerCase()
  return {
    submitted: docType + ' of compliance submitted',
    unassigned: 'Unassigned',
    accepted: 'Accepted ' + docTypeLower,
    cancelled: 'Cancelled ' + docTypeLower
  }
}

function buildActivityFor (req, orgId, cert, urls) {
  var items = []

  // System events. A curated activityLog takes precedence and is the full,
  // authoritative timeline for that cert; otherwise fall back to the
  // accept/cancel submissionHistory that the main page also uses.
  var log = (cert && cert.activityLog) || []
  if (log.length > 0) {
    log.forEach(function (e) {
      if (e.type === 'note') {
        items.push({
          kind: 'note',
          author: e.author || 'Unknown user',
          roleLabel: e.roleLabel || '',
          teamLabel: e.teamLabel || '',
          region: e.region || '',
          text: e.text || '',
          dateText: e.date || '',
          timeText: _displayTime(e.time),
          sortTime: _activitySortTime(e.date, e.time)
        })
      } else {
        items.push(_systemActivityItem(e.type, e))
      }
    })
    addSubmissionLinks(items, log.map(function (e) { return e.type }), cert, urls)
  } else {
    var history = (cert && cert.submissionHistory) || []
    history.forEach(function (e) {
      items.push(_systemActivityItem((e.action || '').toLowerCase(), e))
    })
    addSubmissionLinks(items, history.map(function (e) {
      return (e.action || '').toLowerCase()
    }), cert, urls)
  }

  // Live unassign events (session) — recorded by the unassign action.
  var unassignBag = req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] || {}
  ;(unassignBag[orgId] || []).forEach(function (e) {
    items.push(_systemActivityItem('unassigned', e))
  })

  // Live case notes (session).
  getCommentsFor(req, orgId).forEach(function (c) {
    items.push({
      kind: 'note',
      author: c.author || 'Unknown user',
      roleLabel: c.roleLabel || '',
      teamLabel: c.teamLabel || '',
      region: c.region || '',
      text: c.text || '',
      timestamp: c.timestamp,
      timeText: _displayTime((c.timestamp || '').substring(11, 16)),
      sortTime: new Date(c.timestamp).getTime() || 0
    })
  })

  // Newest first.
  items.sort(function (a, b) { return b.sortTime - a.sortTime })
  return items
}

// ============================================
// HELPER: Build previous-3-years history for a cert
// ============================================
//
// Duplicated from mvp-coc.js so the allocation pages can render the same
// "Previous years" block as the main detail page without coupling to the
// main routes. The seeding is deterministic per orgId — both pages will
// show identical history for the same producer.

function _orgHash (str) {
  var h = 0
  for (var i = 0; i < str.length; i++) {
    h = ((h << 5) - h) + str.charCodeAt(i)
    h = h & h
  }
  return h
}

function _historicalDate (orgId, year) {
  var h = _orgHash(orgId + '-date-' + year)
  var month = Math.abs(h % 11) + 1
  var day = Math.abs((h >> 4) % 28) + 1
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  return day + ' ' + months[month] + ' ' + (year + 1)
}

function _historicalRef (orgId, year) {
  var h = _orgHash(orgId + '-ref-' + year)
  var num = Math.abs(h % 9000000) + 1000000
  return 'C' + (year % 100) + 'EP' + num
}

function buildPreviousCertificates (cert) {
  var complianceYear = parseInt(cert.complianceYear, 10) || 2026
  var detailBase = '/' + version + '/certificates-of-compliance/main/historical-certificate-details'
  var previous = []
  var orgHash = _orgHash(cert.orgId)
  var patterns = [
    ['submitted-met',     'submitted-met',     'submitted-met'],
    ['submitted-not-met', 'submitted-met',     'submitted-met'],
    ['submitted-met',     'submitted-met',     'submitted-not-met'],
    ['submitted-met',     'submitted-not-met', 'submitted-met'],
    ['not-submitted',     'submitted-met',     'submitted-met'],
    ['submitted-met',     'not-submitted',     'submitted-met'],
    ['submitted-met',     'submitted-not-met', 'not-submitted'],
    ['submitted-not-met', 'submitted-not-met', 'submitted-met']
  ]
  var pattern = patterns[Math.abs(orgHash) % patterns.length]

  // Most recent year first.
  for (var offset = 1; offset <= 3; offset++) {
    var year = complianceYear - offset
    var state = pattern[3 - offset]
    var entry = { year: year }
    if (state === 'not-submitted') {
      entry.submissionStatus = 'Not submitted'
      entry.submissionStatusClass = 'govuk-tag--grey'
      entry.obligationStatus = 'Not met'
      entry.obligationStatusClass = 'govuk-tag--red'
      entry.submissionDate = null
      entry.reference = '–'
      entry.linkUrl = null
    } else {
      var isMet = state === 'submitted-met'
      entry.submissionStatus = 'Submitted'
      entry.submissionStatusClass = ''
      entry.obligationStatus = isMet ? 'Met' : 'Not met'
      entry.obligationStatusClass = isMet ? 'govuk-tag--green' : 'govuk-tag--red'
      entry.submissionDate = _historicalDate(cert.orgId, year)
      entry.reference = _historicalRef(cert.orgId, year)
      entry.linkUrl = detailBase + '?orgId=' + encodeURIComponent(cert.orgId) + '&year=' + year
    }

    // Regulation 43 status — only meaningful for compliance schemes (Statements
    // of compliance). Tied to the obligation outcome: not met => not compliant
    // (mirrors the current-year rule above). Not submitted => not compliant.
    if (cert.type === 'compliance-scheme') {
      if (state === 'not-submitted') {
        entry.reg43Status = 'Not compliant'
        entry.reg43StatusClass = 'govuk-tag--red'
      } else if (state === 'submitted-met') {
        entry.reg43Status = 'Compliant'
        entry.reg43StatusClass = 'govuk-tag--green'
      } else {
        entry.reg43Status = 'Not compliant'
        entry.reg43StatusClass = 'govuk-tag--red'
      }
    }

    previous.push(entry)
  }
  return previous
}

// ============================================
// HELPER: Enrich certificates with obligation data
// ============================================

function enrichCertificates (sessionOverrides) {
  var overrides = sessionOverrides || {}
  var certs = Object.values(certificatesData.certificates)

  // Apply session overrides (actioned certificates)
  certs = certs.map(function (c) {
    var override = overrides[c.orgId]
    if (override) {
      var merged = Object.assign({}, c, {
        reviewStatus: override.reviewStatus || c.reviewStatus,
        reviewedBy: override.reviewedBy || c.reviewedBy,
        reviewDate: override.actionDate || c.reviewDate,
        actionTime: override.actionTime || null,
        cancelReason: override.cancelReason || null,
        cancelNote: override.cancelNote || null,
        resubmission: override.resubmission || c.resubmission || false,
        previousCancellation: override.previousCancellation || c.previousCancellation || null
      })
      if (override.submissionStatus) {
        merged.submissionStatus = override.submissionStatus
      }
      if (override.submissionDate) {
        merged.submissionDate = override.submissionDate
      }
      // Merge the session's history entries with the static JSON history.
      // applyCancelOverride records a Cancelled entry here; without this it is
      // written and then dropped on read, so the cancelled submission is
      // invisible to buildCurrentYearSubmissions and never appears.
      if (override.historyEntries && override.historyEntries.length > 0) {
        merged.submissionHistory = (c.submissionHistory || []).concat(override.historyEntries)
      }
      return merged
    }
    return c
  })

  // Every cancelled cert needs a Cancelled entry in its history, or the
  // submission it closed cannot be seen. Same guarantee main/ makes.
  certs = cocUtils.withCancellationHistory(certs, CANCEL_REASON_TEMPLATES)

  // Enrich each certificate with obligation status and breakdown
  return certs.map(function (cert) {
    var obligationStatus = getObligationStatus(cert.materials)
    var breakdown = getMaterialBreakdown(cert.materials)
    var obligationPercent = getObligationPercent(breakdown, obligationStatus)

    // Apply obligation overrides from session
    var override = overrides[cert.orgId]
    if (override && override.obligationStatus) {
      obligationStatus = override.obligationStatus
      obligationPercent = override.obligationPercent
    }

    // Generate a stable submission time from orgId if not set — the same
    // derivation main-coc.js makes, so the status block reads "15 December
    // 2026 at 12:55" on both journeys.
    var submissionTime = cert.submissionTime
    if (!submissionTime && cert.submissionStatus === 'Submitted') {
      var hash = 0
      for (var i = 0; i < cert.orgId.length; i++) {
        hash = ((hash << 5) - hash) + cert.orgId.charCodeAt(i)
        hash = hash & hash
      }
      var hours = Math.abs(hash % 10) + 8 // 08–17
      var minutes = Math.abs((hash >> 4) % 60)
      submissionTime = ('0' + hours).slice(-2) + ':' + ('0' + minutes).slice(-2)
    }

    // Reg 43(3)(c) is the recycling obligation, so a compliance scheme
    // that hasn't met its recycling obligations cannot be compliant with
    // reg 43 overall — cascade the failure regardless of the source value.
    var reg43Status = cert.reg43Status
    if (cert.type === 'compliance-scheme' && reg43Status && obligationStatus !== 'met') {
      reg43Status = 'not-compliant'
    }

    return Object.assign({}, cert, {
      obligationStatus: obligationStatus,
      obligationPercent: obligationPercent,
      breakdown: breakdown,
      submissionTime: submissionTime,
      reg43Status: reg43Status
    })
  })
}

// ============================================
// HELPER: Add allocation data to certificates
// ============================================

function addAllocationData (certs, allocations, teamMembers) {
  var memberLookup = {}
  // Resolve names for everyone who could hold a case — caseworkers AND team
  // leads. Most callers pass getTeamMembers() (caseworkers only), so a case a
  // team lead assigned to themselves would show no name; merge in the full
  // roster so it resolves (e.g. "Rachel Adams").
  getAllTeamMembers().concat(teamMembers || []).forEach(function (m) {
    memberLookup[m.id] = m.name
  })

  return certs.map(function (cert) {
    var memberId = allocations[cert.orgId] || null
    return Object.assign({}, cert, {
      allocatedTo: memberId,
      allocatedToName: memberId ? (memberLookup[memberId] || null) : null
    })
  })
}

// ============================================
// HELPER: Get caseworkers for a producer type
// ============================================
//
// CoC allocation runs two separate caseworker teams, split by producer type.
// Direct producers keep the established roster (the same people who appear
// across the admin/basic-user personas and the other process views).
// Compliance schemes are worked by a separate, smaller team of four — distinct
// people, so allocating on the compliance-schemes view surfaces different names.
var COMPLIANCE_SCHEME_CASEWORKERS = [
  { name: 'Aisha Rahman', id: 'cocs-cw-01' },
  { name: 'George Bennett', id: 'cocs-cw-02' },
  { name: 'Chloe Morgan', id: 'cocs-cw-03' },
  { name: 'Nathan Reed', id: 'cocs-cw-04' }
]

function getTeamMembers (producerType) {
  if (producerType === 'compliance-scheme') return COMPLIANCE_SCHEME_CASEWORKERS
  return teamConfig.teams['compliance-schemes'].members.caseworker
}

// Full roster — both producer-type teams plus team lead(s). Used for resolving
// the "Assigned to" name (a team lead can hold cases too, and a case can belong
// to either team); the producer-type-scoped getTeamMembers() stays the source
// for distribute/assign pickers.
function getAllTeamMembers () {
  var members = teamConfig.teams['compliance-schemes'].members
  return (members.caseworker || [])
    .concat(members['team-lead'] || [])
    .concat(COMPLIANCE_SCHEME_CASEWORKERS)
}

// The admin user can take a share of a bulk assign themselves, so they sit at
// the foot of the assign list below their caseworkers. Kept as one helper so
// the settings page, the POST and the review step all work from the same list.
// The name is a placeholder until content design agrees the label.
function getAssignableMembers (req, producerType) {
  var currentUser = req.session.data['currentUser'] || {}
  return getTeamMembers(producerType).concat([
    { name: 'Assign to me', id: currentUser.id }
  ])
}

// ============================================
// HELPER: Seed prototype allocations on first visit
// ============================================
//
// Gives the EA caseworker (cs-cw-01) a realistic starting state:
// 10 cases assigned to them, 50 distributed across the other 9
// compliance-schemes caseworkers. Runs once per session — won't
// overwrite once the user has clicked Distribute or Assign.
function seedAllocationsIfEmpty (req) {
  if (req.session.data[SESSION_KEYS.ALLOCATIONS]) return
  var dpTeam = getTeamMembers('direct-producer')
  var csTeam = getTeamMembers('compliance-scheme')
  if ((!dpTeam || dpTeam.length === 0) && (!csTeam || csTeam.length === 0)) return

  // Use only certs that are still in flight (Pending review, submitted) —
  // seeding allocations onto Accepted/Cancelled cases is meaningless.
  var byName = function (a, b) { return a.orgName.localeCompare(b.orgName) }
  var inFlight = enrichCertificates({}).filter(function (c) {
    return c.reviewStatus === 'Pending' &&
      c.submissionStatus !== 'Not submitted' &&
      c.submissionStatus !== 'Late'
  }).sort(byName)

  var allocations = {}

  // Direct producers — worked by the established roster. Give the basic-user
  // persona (cs-cw-01) a realistic starting caseload of 10, then round-robin
  // the next 50 across the rest of the team.
  var dpCerts = inFlight.filter(function (c) { return c.type === 'direct-producer' })
  var di = 0
  for (; di < 10 && di < dpCerts.length; di++) {
    allocations[dpCerts[di].orgId] = dpTeam[0].id
  }
  var dpOthers = dpTeam.slice(1)
  for (var dj = 0; dj < 50 && di < dpCerts.length && dpOthers.length > 0; dj++, di++) {
    allocations[dpCerts[di].orgId] = dpOthers[dj % dpOthers.length].id
  }

  // The admin user works cases alongside the team they run, so seed them a
  // small pending caseload of their own — without it the "[My workload]" row
  // on the team-workload table reads 0 across the board.
  var teamLead = (teamConfig.teams['compliance-schemes'].members['team-lead'] || [])[0]
  if (teamLead) {
    for (var dl = 0; dl < 5 && di < dpCerts.length; dl++, di++) {
      allocations[dpCerts[di].orgId] = teamLead.id
    }
  }

  // A few not-submitted cases are also assigned (the edge case — a caseworker
  // chasing/monitoring before submission), so the team lead's per-caseworker
  // distribution table shows every kind of case, not just pending.
  var dpNotSubmitted = enrichCertificates({}).filter(function (c) {
    return c.type === 'direct-producer' &&
      (c.submissionStatus === 'Not submitted' || c.submissionStatus === 'Late')
  }).sort(byName)
  for (var dn = 0; dn < 4 && dn < dpNotSubmitted.length && dpOthers.length > 0; dn++) {
    allocations[dpNotSubmitted[dn].orgId] = dpOthers[dn % dpOthers.length].id
  }

  // Compliance schemes — worked by the separate four-person team, but the
  // basic-user persona (cs-cw-01) also carries a compliance-scheme caseload so
  // their "Your tasks" compliance-scheme view is populated. Give cs-cw-01 a
  // starting pile of 5 pending schemes, round-robin a further 4 across the
  // four-person team, and leave the rest unallocated to bulk-assign.
  var basicUserId = dpTeam[0].id
  var csCerts = inFlight.filter(function (c) { return c.type === 'compliance-scheme' })
  var ci = 0
  for (; ci < 5 && ci < csCerts.length; ci++) {
    allocations[csCerts[ci].orgId] = basicUserId
  }
  for (var cc = 0; cc < 4 && ci < csCerts.length && csTeam.length > 0; cc++, ci++) {
    allocations[csCerts[ci].orgId] = csTeam[cc % csTeam.length].id
  }

  // A not-submitted compliance scheme also sits with the basic user (chasing
  // before submission), mirroring the direct-producer edge case above.
  var csNotSubmitted = enrichCertificates({}).filter(function (c) {
    return c.type === 'compliance-scheme' &&
      (c.submissionStatus === 'Not submitted' || c.submissionStatus === 'Late')
  }).sort(byName)
  for (var cn = 0; cn < 1 && cn < csNotSubmitted.length; cn++) {
    allocations[csNotSubmitted[cn].orgId] = basicUserId
  }

  // Completed work for the basic-user persona (cs-cw-01): a handful of
  // already-actioned direct-producer certificates stay assigned to them, so the
  // "Completed submissions" audit trail holds the reviews they have finished —
  // both accepted and cancelled. The loops above only seed in-flight cases, so
  // seed the completed ones here. A cancelled certificate is history (the
  // producer's resubmission appears separately in Pending), so it sits in the
  // completed table, not the active queue.
  var acceptedCerts = enrichCertificates({}).filter(function (c) {
    return c.type === 'direct-producer' && c.reviewStatus === 'Accepted'
  }).sort(byName)
  for (var k = 0; k < 6 && k < acceptedCerts.length; k++) {
    allocations[acceptedCerts[k].orgId] = dpTeam[0].id
  }
  // Work the admin user has already finished, so their Accepted column carries
  // a figure too.
  if (teamLead) {
    for (var ka = 6; ka < 8 && ka < acceptedCerts.length; ka++) {
      allocations[acceptedCerts[ka].orgId] = teamLead.id
    }
  }
  // A cancellation leaves the producer needing a re-submission. That
  // re-submission is unassigned and belongs in the pot for the team lead to
  // re-allocate, so cancelled certs are deliberately left out of the seed —
  // they start in the unassigned pool, not with whoever cancelled them. The
  // cancelled submission still persists with its canceller in the caseworker's
  // Cancelled/Completed table, keyed on the cert's reviewedBy record.

  // Completed compliance-scheme work for the basic user: an accepted scheme
  // stays assigned to them, populating the "Completed submissions" audit trail
  // on their compliance-scheme view.
  var csAccepted = enrichCertificates({}).filter(function (c) {
    return c.type === 'compliance-scheme' && c.reviewStatus === 'Accepted'
  }).sort(byName)
  for (var ca = 0; ca < 1 && ca < csAccepted.length; ca++) {
    allocations[csAccepted[ca].orgId] = basicUserId
  }

  req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations
}

// ============================================
// HELPER: Workload breakdown per caseworker
// ============================================

// One row per member, counted against the workflow's declared workload
// columns. The count itself is the shared one; what makes a certificate's
// figures particular — that they are read from the submission and the review
// together — is declared as a predicate per column in the workflow config.
function getWorkloadBreakdown (certs, allocations, teamMembers) {
  return workloadLib.workloadFor(certs, allocations, teamMembers, {
    idField: 'orgId',
    columns: WF.workloadColumns,
    activePredicate: WF.workloadActivePredicate
  })
}

// ============================================
// HELPER: Distribute by custom per-person counts
// ============================================

function distributeByCustomCounts (unallocatedOrgIds, teamMembers, customCounts) {
  var result = {}
  var pool = unallocatedOrgIds.slice()
  var poolIndex = 0

  for (var i = 0; i < teamMembers.length; i++) {
    var count = customCounts[teamMembers[i].id] || 0
    for (var j = 0; j < count && poolIndex < pool.length; j++) {
      result[pool[poolIndex]] = teamMembers[i].id
      poolIndex++
    }
  }

  return result
}

// ============================================
// HELPER: Unallocated certs for a bulk-assign status pool
// ============================================
// Bulk assign operates on one submission-status pool at a time:
//   'pending'        submitted + reviewStatus Pending (the happy path)
//   'not-submitted'  submissionStatus 'Not submitted' or 'Late' (edge case —
//                    assigning a caseworker to chase/monitor before submission)
// Accepted is never bulk-assigned (individual only). Returns only certs with
// no caseworker yet.
function unallocatedForStatus (allCerts, status) {
  return allCerts.filter(function (cert) {
    if (cert.allocatedTo) return false
    if (status === 'not-submitted') {
      return cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
    }
    return cert.submissionStatus !== 'Not submitted' &&
           cert.submissionStatus !== 'Late' &&
           cert.reviewStatus === 'Pending'
  })
}

// Normalise the ?status= param / session value to a known pool.
function normaliseBulkAssignStatus (value) {
  return value === 'not-submitted' ? 'not-submitted' : 'pending'
}

// ============================================
// HELPER: Build per-tab data + stat panels for an allocation list page
// ============================================
//
// Takes the full enriched+allocation-stamped cert list and returns
// everything needed to render submissions-tabs--allocation +
// allocation-stats + compliance-progress-stats.
//
// Tab definitions:
//   Pending       reviewStatus Pending, submission status not "Not submitted"
//   Accepted      reviewStatus Accepted
//   Not submitted submission status "Not submitted" or "Late"

function buildListPageData (allCerts, currentUserId, journeyBase) {
  // Each tab has its own default sort.
  //   Pending       → unallocated first, then oldest submission date first
  //   Accepted      → oldest submission date first
  //   Not submitted → percentage met low → high
  // Sort keys are computed per-row and exposed as cert.<tab>SortKey so the
  // moj-sortable-table data-sort-value can mirror the server-side order.
  var toIsoDate = function (value) {
    if (!value) return ''
    var d = new Date(value)
    if (isNaN(d.getTime())) return ''
    var y = d.getFullYear()
    var m = String(d.getMonth() + 1).padStart(2, '0')
    var day = String(d.getDate()).padStart(2, '0')
    return y + '-' + m + '-' + day
  }
  var padPercent = function (value) {
    var n = Math.max(0, Math.min(9999, Math.round(Number(value) || 0)))
    return String(n).padStart(4, '0')
  }

  var pending = allCerts.filter(function (c) {
    return c.submissionStatus !== 'Not submitted' &&
           c.submissionStatus !== 'Late' &&
           c.reviewStatus === 'Pending'
  }).map(function (cert) {
    var iso = toIsoDate(cert.submissionDate) || 'zzzz'
    // Compound key on the "Assigned to" column: unallocated rows (rank 0)
    // surface first sorted by oldest submission date; allocated rows
    // (rank 1) sort by assignee name then date.
    var key = cert.allocatedTo
      ? '1-' + String(cert.allocatedToName || '').toLowerCase() + '-' + iso + '-' + cert.orgName
      : '0-' + iso + '-' + cert.orgName
    return Object.assign({}, cert, { pendingSortKey: key })
  }).sort(function (a, b) { return a.pendingSortKey.localeCompare(b.pendingSortKey) })

  var accepted = allCerts.filter(function (c) {
    return c.reviewStatus === 'Accepted'
  }).map(function (cert) {
    var iso = toIsoDate(cert.submissionDate) || 'zzzz'
    return Object.assign({}, cert, { acceptedSortKey: iso + '-' + cert.orgName })
  }).sort(function (a, b) { return a.acceptedSortKey.localeCompare(b.acceptedSortKey) })

  // Cancelled certs belong here because a cancellation leaves the producer
  // owing a new submission. The row represents that new submission, not the
  // cancelled one, so it links to the new submission's view rather than the
  // cancelled record.
  var notSubmitted = allCerts.filter(function (c) {
    return c.submissionStatus === 'Not submitted' ||
           c.submissionStatus === 'Late' ||
           c.reviewStatus === 'Cancelled'
  }).map(function (cert) {
    var submissions = cocUtils.buildCurrentYearSubmissions(cert, submissionUrlsFor(cert, journeyBase))
    return Object.assign({}, cert, {
      viewUrl: submissions[submissions.length - 1].viewUrl,
      notSubmittedSortKey: padPercent(cert.obligationPercent) + '-' + cert.orgName,
      // Regulation 43 is declared in the submission, and this one has not
      // arrived. A cancelled scheme's old declaration belongs to the
      // cancelled submission, not to the one this row is waiting for.
      reg43Status: null
    })
  }).sort(function (a, b) { return a.notSubmittedSortKey.localeCompare(b.notSubmittedSortKey) })

  // Allocation stats — three status buckets plus a live "total allocated".
  //   Not submitted   submissionStatus 'Not submitted' or 'Late', plus the
  //                   submission a cancellation leaves the producer owing
  //   Pending         submitted + reviewStatus Pending (allocated or not)
  //   Accepted        reviewStatus Accepted
  // A cancelled cert is a historical record, but the new submission it leaves
  // the producer owing is live work — that is what the Not submitted bucket
  // counts, not the cancelled record itself.
  var notSubmittedStatCount = notSubmitted.length
  var pendingStatCount = pending.length
  var acceptedStatCount = accepted.length
  // Total allocated — every cert of this producer type that currently has a
  // caseworker, taken straight from the live allocation state. Recomputed each
  // request, so it tracks assigns, unassigns and session resets (and counts
  // allocated cases at any status, cancelled included).
  var allocatedCount = allCerts.filter(function (c) { return !!c.allocatedTo }).length
  // Total submissions not yet accepted.
  var toActionCount = notSubmittedStatCount + pendingStatCount

  // Allocation split for Pending — the happy path. Pending (submitted,
  // awaiting review) is the work the bulk Distribute flow acts on day to day.
  // These two always sum to pendingStatCount and can never go negative.
  var pendingAssignedCount = pending.filter(function (c) { return !!c.allocatedTo }).length
  var pendingUnassignedCount = pendingStatCount - pendingAssignedCount

  // Per-status allocation splits for the by-status breakdown panel.
  // A caseworker can be assigned a Not-submitted or Accepted cert via the
  // per-row "Assign to caseworker" action (the edge case — bulk Distribute
  // never touches these). Each pair sums to its status bucket total.
  var notSubmittedAssignedCount = notSubmitted.filter(function (c) { return !!c.allocatedTo }).length
  var notSubmittedUnassignedCount = notSubmittedStatCount - notSubmittedAssignedCount
  var acceptedAssignedCount = accepted.filter(function (c) { return !!c.allocatedTo }).length
  var acceptedUnassignedCount = acceptedStatCount - acceptedAssignedCount

  // Compliance progress stats — across all certs.
  var metSubmitted = accepted.filter(function (c) { return c.obligationStatus === 'met' }).length
  var notMetSubmitted = accepted.filter(function (c) { return c.obligationStatus !== 'met' }).length

  // Mine vs all count (used by view toggle).
  var mineCount = currentUserId
    ? allCerts.filter(function (c) { return c.allocatedTo === currentUserId }).length
    : 0

  return {
    pendingTab: { data: pending, count: pending.length },
    acceptedTab: { data: accepted, count: accepted.length },
    notSubmittedTab: { data: notSubmitted, count: notSubmitted.length },
    pendingCount: pending.length,
    acceptedCount: accepted.length,
    notSubmittedCount: notSubmitted.length,
    allocationStats: {
      notSubmitted: notSubmittedStatCount,
      pending: pendingStatCount,
      accepted: acceptedStatCount,
      allocated: allocatedCount,
      toAction: toActionCount,
      // Allocation-first overview (team-lead) — the two headline figures, both
      // scoped to pending submissions so they line up with the pending total and
      // the "Bulk assign pending submissions" action. Not submitted is a
      // secondary case, assigned individually from the Not submitted tab.
      //   toAllocate  pending submissions not yet assigned to a caseworker
      //   inProgress  pending submissions already assigned (awaiting review)
      toAllocate: pendingUnassignedCount,
      inProgress: pendingAssignedCount,
      pendingAssigned: pendingAssignedCount,
      pendingUnassigned: pendingUnassignedCount,
      notSubmittedAssigned: notSubmittedAssignedCount,
      notSubmittedUnassigned: notSubmittedUnassignedCount,
      acceptedAssigned: acceptedAssignedCount,
      acceptedUnassigned: acceptedUnassignedCount
    },
    complianceStats: {
      metSubmitted: metSubmitted,
      notMetSubmitted: notMetSubmitted,
      notSubmitted: notSubmitted.length,
      pending: pending.length
    },
    mineCount: mineCount,
    allCount: allCerts.length
  }
}

// Filter cert list to only those assigned to a specific caseworker.
function filterToMine (allCerts, currentUserId) {
  return allCerts.filter(function (c) { return c.allocatedTo === currentUserId })
}

// Build the "Assigned to me" tab: the user's full pile across all statuses,
// sorted Pending → Not submitted → Accepted → Cancelled (oldest pending
// first). Mirrors the inline caseworker logic so the self-organising list
// renders the same tab. Each row carries displayStatus + displayStatusSortKey
// so the status-column tag and client-side re-sort line up with the server.
// A submission the member cancelled stays on their list as a record even after
// cancelling returns its re-submission to the shared pool (so the cert is no
// longer allocated to them). That persistence is keyed on reviewedBy, not the
// live allocation, so pass currentUserName to keep those records surfacing.
function buildMineTab (allCerts, currentUserId, currentUserName) {
  var STATUS_SORT_ORDER = { 'Pending': 1, 'Not submitted': 2, 'Accepted': 3, 'Cancelled': 4 }
  var toIso = function (value) {
    if (!value) return ''
    var d = new Date(value)
    if (isNaN(d.getTime())) return ''
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
  }
  var mine = filterToMine(allCerts, currentUserId)
  if (currentUserName) {
    allCerts.forEach(function (c) {
      if (c.reviewStatus === 'Cancelled' && c.reviewedBy === currentUserName && mine.indexOf(c) === -1) {
        mine = mine.concat([c])
      }
    })
  }
  return mine.map(function (cert) {
    var d = deriveDisplayStatus(cert)
    var rank = STATUS_SORT_ORDER[d.displayStatus] || 9
    var secondary = d.displayStatus === 'Pending' ? (toIso(cert.submissionDate) || 'zzzz') : 'zzzz'
    return Object.assign({}, cert, d, { displayStatusSortKey: rank + '-' + secondary + '-' + cert.orgName })
  }).sort(function (a, b) { return a.displayStatusSortKey.localeCompare(b.displayStatusSortKey) })
}

// ============================================
// HELPERS: Devolved-nations self-organising journey
// ============================================
//
// A small devolved-regulator team that self-organises against a scoped
// caseload, using its OWN allocation bag (DN_ALLOCATIONS) so devolved self-
// assignment stays independent of the EA caseworker/team-lead state (they
// share the cert pool but not the allocation map).

// Devolved-nations team members — caseworkers only (no team lead).
function getDevolvedMembers () {
  return teamConfig.teams['devolved-nations'].members.caseworker
}

// The devolved caseload — a stable subset of the cert pool scoped to the small
// team. Single combined list (no producer-type sub-nav), so it is scoped to
// one producer type to keep the table columns uniform. Deterministic by
// orgName so the list is identical every session.
function getDevolvedScopedCerts (overrides) {
  return enrichCertificates(overrides || {})
    .filter(function (c) { return c.type === 'direct-producer' })
    .sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })
    .slice(0, 40)
}

// Seed a realistic starting state: a handful of cases already picked up by each
// teammate (the signed-in user included), the rest left unassigned for the user
// to self-assign. Runs once per session into the devolved bag only.
function seedDevolvedAllocationsIfEmpty (req) {
  if (req.session.data[SESSION_KEYS.DN_ALLOCATIONS]) return
  var members = getDevolvedMembers()
  if (!members || members.length === 0) return
  // Only seed onto in-flight (pending, submitted) cases.
  var certs = getDevolvedScopedCerts({}).filter(function (c) {
    return c.reviewStatus === 'Pending' &&
      c.submissionStatus !== 'Not submitted' && c.submissionStatus !== 'Late'
  })
  var allocations = {}
  var idx = 0
  members.forEach(function (m) {
    for (var k = 0; k < 4 && idx < certs.length; k++, idx++) {
      allocations[certs[idx].orgId] = m.id
    }
  })
  req.session.data[SESSION_KEYS.DN_ALLOCATIONS] = allocations
}

// ============================================
// HELPERS: Allocate-by-preassigned-list journey
// ============================================
//
// Same small devolved team and cert pool as the self-organising journey, but a
// self-service allocation model. Each member goes in and claims their own
// producers from a shared pool at the start of the year — there is no central
// allocator. A claimed producer leaves the pool for everyone else; unassigning
// one returns it to the pool. Each member then works their own queue, where
// completed work stays put (only its status changes). Uses its OWN allocation
// bag (PA_ALLOCATIONS) so it stays independent of the self-organising state.

// The caseload the team shares. A stable, deterministic subset of the
// direct-producer pool, kept small (~60) so the claim list is realistic to work
// through in one sitting.
function getPreassignedScopedCerts (overrides) {
  return enrichCertificates(overrides || {})
    .filter(function (c) { return c.type === 'direct-producer' })
    .sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })
    .slice(0, 60)
}

// The Wales regulator's caseworkers — the only people a Welsh producer can be
// assigned to. Regulators allocate within their own nation only, so this list is
// Wales-only (NOT getDevolvedMembers(), which spans all three nations and is
// still correct for the self-organising journey). dn-cw-01 (Bethan) is the
// signed-in caseworker whose work queue the demo shows.
function getPreassignedCaseworkers () {
  return [
    { name: 'Bethan Williams', id: 'dn-cw-01', region: 'Wales' },
    { name: 'James Bennett', id: 'wa-cw-02', region: 'Wales' },
    { name: 'Priya Shah', id: 'wa-cw-03', region: 'Wales' },
    { name: 'Daniel Okafor', id: 'wa-cw-04', region: 'Wales' }
  ]
}

function getPreassignedCaseworkerById (id) {
  return getPreassignedCaseworkers().find(function (m) { return m.id === id }) || null
}

// Build the producer's outstanding submissions — the work a caseworker must
// action across every process. The certificate-of-compliance item is REAL (a
// submitted certificate awaiting review, so it stays consistent with the detail
// page). The other three processes have no data for these CoC producers (the
// datasets are disjoint), so they are pre-seeded DETERMINISTICALLY per orgId —
// same approach as buildPreviousCertificates / buildActivityFor — giving the
// caseload a realistic cross-process spread without any shared data file. A
// producer can carry 0..2 outstanding submissions; producers with none fall
// into the "no action needed" list.
function buildOutstandingSubmissionsForOrg (cert) {
  var out = []
  // Certificate of compliance — real: submitted and awaiting the regulator.
  if (cert.displayStatus === 'Pending') {
    out.push({ type: 'Certificate of compliance', period: String(cert.complianceYear || '2026') })
  }
  // One pre-seeded cross-process submission for roughly half the producers.
  var pick = Math.abs(_orgHash(cert.orgId + '-xproc')) % 6
  if (pick === 0) out.push({ type: 'Registration', period: '2026' })
  else if (pick === 1) out.push({ type: 'Packaging data', period: 'H2 2025' })
  else if (pick === 2) out.push({ type: 'Approved person', period: '2026' })
  return out
}

// Seed a realistic starting state for the year-wide model. The coordinator has
// already placed most of the caseload, so the signed-in caseworker (dn-cw-01,
// Bethan) opens their queue to a mixed pile — some certificates awaiting review
// (needs action now) and some accepted / not yet submitted (nothing due) — while
// a chunk of producers stay unassigned for the coordinator to place on the
// assign page. Grouped by status so both queue sections are populated. Runs once
// per session into the PA bag only.
function seedPreassignedAllocationsIfEmpty (req) {
  if (req.session.data[SESSION_KEYS.PA_ALLOCATIONS]) return
  var certs = getPreassignedScopedCerts({})
  var pending = []
  var accepted = []
  var notSubmitted = []
  certs.forEach(function (c) {
    var status = deriveDisplayStatus(c).displayStatus
    if (status === 'Accepted') accepted.push(c)
    else if (status === 'Not submitted') notSubmitted.push(c)
    else if (status === 'Pending') pending.push(c)
    // Cancelled producers are left unassigned.
  })
  var allocations = {}
  function take (list, n, memberId) {
    for (var i = 0; i < n && list.length > 0; i++) {
      allocations[list.shift().orgId] = memberId
    }
  }
  // Bethan — a worked, mixed caseload so both the needs-attention and
  // no-action lists are populated (and the cross-process synth adds variety).
  take(pending, 5, 'dn-cw-01')
  take(accepted, 4, 'dn-cw-01')
  take(notSubmitted, 3, 'dn-cw-01')
  // Two Wales colleagues — some pending work each.
  take(pending, 10, 'wa-cw-02')
  take(pending, 10, 'wa-cw-03')
  // Everything still in the lists stays unassigned for the coordinator.
  req.session.data[SESSION_KEYS.PA_ALLOCATIONS] = allocations
}

// Build the fresh "Not submitted" obligation that a cancellation creates. Clones
// the cancelled cert (so it keeps the producer's identity and obligation data)
// but presents as an outstanding, not-yet-submitted certificate. Shares the
// producer's orgId, so it sorts and links alongside the original; the
// isNewObligation flag lets the queue label it as a resubmission.
function spawnNotSubmittedFor (cert) {
  return Object.assign({}, cert, {
    submissionStatus: 'Not submitted',
    submissionDate: null,
    reviewStatus: 'Pending',
    reviewedBy: null,
    reviewDate: null,
    displayStatus: 'Not submitted',
    displayStatusClass: 'govuk-tag--grey',
    displayStatusSortKey: '2-zzzz-' + cert.orgName,
    isNewObligation: true
  })
}

// ============================================
// HELPER: Derive submission display status (used by search-results table)
// ============================================

function deriveDisplayStatus (cert) {
  if (cert.reviewStatus === 'Cancelled') {
    return { displayStatus: 'Cancelled', displayStatusClass: 'govuk-tag--yellow' }
  }
  if (cert.reviewStatus === 'Accepted') {
    return { displayStatus: 'Accepted', displayStatusClass: 'govuk-tag--teal' }
  }
  if (cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late') {
    return { displayStatus: 'Not submitted', displayStatusClass: 'govuk-tag--grey' }
  }
  // Pending uses the same blue tag as the v1 manage-registration list so the
  // "awaiting action" signal is consistent across versions.
  return { displayStatus: 'Pending', displayStatusClass: '' }
}

// ============================================
// HELPER: URLs for a cert's submissions within a journey
// ============================================
//
// A closed submission opens main's frozen snapshot — allocation has no
// cancelled-submission page of its own, and the two folders are due to be
// merged, so pointing at main's beats a fourth copy of it.

// Each persona works the same submissions under its own journey, so a row's
// link depends on who is looking. The route knows which persona it is serving;
// the templates take the URL as data.
// Journey root — the shared action pages (bulk assign, accept, cancel) that
// sit outside any one persona's folder.
var BASE = '/' + version + '/certificates-of-compliance/allocation'

function journeyBaseFor (persona) {
  return BASE + '/' + persona
}

function submissionUrlsFor (cert, journeyBase) {
  return {
    detailsUrl: journeyBase + '/certificate-details?orgId=' + encodeURIComponent(cert.orgId),
    snapshotUrl: '/' + version + '/certificates-of-compliance/main/cancelled-submission?orgId=' + encodeURIComponent(cert.orgId)
  }
}

// ============================================
// HELPER: Build search variables for list pages
// ============================================
//
// Reads ?mvp-coc-search=, runs a substring filter against the scoped
// cert list (already filtered to producer-type / region as relevant),
// and returns the term + enriched server-side results + the trimmed
// JSON dataset the client-side v3-search module uses for live results.
//
// Results are one row per SUBMISSION, not per producer: a producer that was
// cancelled and resubmitted made two, and the cancellation is the reason the
// resubmission exists. Newest first, so the current submission leads and
// closed ones fall below it.

function buildSearchVars (req, scopedCerts, journeyBase, hideUnassigned) {
  // The form is submitted via GET, so the param is present (but empty) when
  // the user clicks Search without typing anything — that's the error case.
  var rawSearch = req.query['mvp-coc-search']
  var searchTerm = String(rawSearch || '').trim()
  var searchError = typeof rawSearch !== 'undefined' && !searchTerm
  var searchResults = []
  if (searchTerm) {
    searchResults = filterBySearch(scopedCerts, searchTerm).reduce(function (rows, cert) {
      var submissions = cocUtils.buildCurrentYearSubmissions(cert, submissionUrlsFor(cert, journeyBase))
      // A cancelled submission keeps the name of whoever cancelled it — a
      // record of who worked it, not a live allocation. The re-submission it
      // leaves shows the caseworker the case is assigned to; a cancellation
      // returns that re-submission to the pot, so it reads as unassigned until
      // the team lead re-allocates it.
      var assignedNames = submissions.map(function (submission) {
        if (submission.status !== 'Cancelled') return cert.allocatedToName
        var cancelEntry = null
        ;(submission.events || []).forEach(function (entry) {
          if (entry.action === 'Cancelled') cancelEntry = entry
        })
        return (cancelEntry && cancelEntry.by) || cert.reviewedBy || null
      })
      // Newest first, so the live submission leads and closed ones sit below.
      // Only the live one carries the allocation actions: a caseworker is
      // assigned a producer's current case, not a submission that closed
      // months ago.
      var submittedDates = cocUtils.submittedDatesFor(cert, submissionUrlsFor(cert, journeyBase))
      submissions.slice().reverse().forEach(function (submission, i) {
        var assignedToName = assignedNames[submissions.length - 1 - i]
        // A basic user only searches their own work. When a cancellation
        // returns the re-submission to the pot it is unassigned, so it must
        // not surface in their results — only the cancelled record it came
        // from, which stays theirs, should.
        if (hideUnassigned && !assignedToName) return
        rows.push(Object.assign({}, cert, {
          displayStatus: submission.status,
          displayStatusClass: submission.statusClass,
          viewUrl: submission.viewUrl,
          assignedToName: assignedToName,
          displaySubmittedDate: submittedDates[submissions.length - 1 - i],
          isLiveSubmission: i === 0
        }))
      })
      return rows
    }, [])
  }
  var searchData = scopedCerts.map(function (cert) {
    var d = deriveDisplayStatus(cert)
    return {
      orgId: cert.orgId,
      orgName: cert.orgName,
      displayStatus: d.displayStatus,
      displayStatusClass: d.displayStatusClass,
      obligationStatus: cert.obligationStatus,
      reg43Status: cert.reg43Status,
      type: cert.type
    }
  })
  return { searchTerm: searchTerm, searchError: searchError, searchResults: searchResults, searchData: searchData }
}

// ============================================
// PERSONAS — three regulator personas the iter2 journeys auto-apply on entry
// ============================================

var PERSONAS = {
  'team-lead': {
    currentUser: {
      id: 'cs-tl-01',
      name: 'Rachel Adams',
      role: 'team-lead',
      team: 'compliance-schemes',
      teamLabel: 'Environment Agency',
      roleLabel: 'Admin user'
    }
  },
  'caseworker': {
    currentUser: {
      id: 'cs-cw-01',
      name: 'Sarah Sheridan',
      role: 'caseworker',
      team: 'compliance-schemes',
      teamLabel: 'Environment Agency',
      roleLabel: 'Basic user'
    }
  },
  // Devolved-nations regulator caseworker. Small team (no team lead) that
  // self-organises — see the self-organising journey below.
  'self-organising': {
    currentUser: {
      id: 'dn-cw-01',
      name: 'Bethan Williams',
      role: 'self-organising',
      team: 'devolved-nations',
      teamLabel: 'Devolved nations regulator',
      roleLabel: 'Caseworker',
      region: 'Wales'
    }
  },
  // Same small devolved team, but a different operating model: the team
  // pre-allocates every producer across its three caseworkers at the start of
  // the year, then each member works their own fixed queue — see the
  // allocate-by-preassigned-list journey below. Shares the devolved cert pool
  // but uses its own allocation bag (PA_ALLOCATIONS).
  'allocate-by-preassigned-list': {
    currentUser: {
      id: 'dn-cw-01',
      name: 'Bethan Williams',
      role: 'allocate-by-preassigned-list',
      team: 'devolved-nations',
      teamLabel: 'Devolved nations regulator',
      roleLabel: 'Caseworker',
      region: 'Wales'
    }
  },
  // The same small devolved team, viewed from the coordinator who allocates the
  // year's work. The coordinator assigns each producer to a caseworker once, for
  // the whole scheme year and across every process (registration, approved
  // persons, packaging data, certificates of compliance) — the producer then
  // stays with that caseworker until reassigned. Drives the central-assignment
  // page; the caseworkers themselves use the allocate-by-preassigned-list view.
  'preassigned-coordinator': {
    currentUser: {
      id: 'dn-co-01',
      name: 'Mark Reynolds',
      role: 'preassigned-coordinator',
      team: 'devolved-nations',
      teamLabel: 'Devolved nations regulator',
      roleLabel: 'Coordinator',
      region: 'Wales'
    }
  }
}

// Set currentUser to a journey's persona if it isn't already set to that persona.
// Called at the start of each journey GET so any direct link (from the master
// index, a bookmark, or a snapshot) lands the user in the right persona context.
function applyPersonaForJourney (req, key) {
  var persona = PERSONAS[key]
  if (!persona) return
  var current = req.session.data['currentUser']
  // Compare role as well as id: two personas can share the same person id
  // (e.g. the devolved self-organising and allocate-by-preassigned-list
  // journeys are both Bethan Williams) but differ in operating model, so a
  // stale role must be refreshed when switching journeys.
  if (!current || current.id !== persona.currentUser.id || current.role !== persona.currentUser.role) {
    req.session.data['currentUser'] = persona.currentUser
  }
}

// ============================================
// ROUTE REGISTRATION
// ============================================

function registerM3AllocationRoutes (router) {

  // ============================================
  // EA TEAM LEAD JOURNEY
  // ============================================

  // ------------------------------------------
  // GET /allocation/admin-user/certificates
  // ------------------------------------------
  // Shared renderer for the team-lead list. Used by the live page and the
  // hybrid-panel variant — `viewName` selects which page template renders.
  function renderTeamLeadCerts (req, res, viewName) {
    applyPersonaForJourney(req, 'team-lead')
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    // Producer-type sub-navigation (mirrors the EA caseworker pattern).
    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var directProducerCount = allCerts.filter(function (c) { return c.type === 'direct-producer' }).length
    var complianceSchemeCount = allCerts.filter(function (c) { return c.type === 'compliance-scheme' }).length
    var typeFilteredCerts = allCerts.filter(function (c) { return c.type === producerType })

    var data = buildListPageData(typeFilteredCerts, currentUser.id, journeyBaseFor('admin-user'))

    // Caseworker allocation breakdown for the team-lead allocation overview.
    // Scoped to the current producer-type view so the figures line up with the
    // headline figures above. "Active caseload" is pending submissions assigned
    // (awaiting review) — the same scope as the In progress figure. Sorted
    // heaviest first, so anyone carrying the most active work surfaces at the
    // top — the team lead studies this before bulk-assigning or reassigning.
    // Capacity is not shown: what a caseworker can take on is a judgement call,
    // not a system figure.
    // A case can be held by someone outside this producer type's roster — the
    // compliance-scheme team is a separate four, but a direct-producer
    // caseworker carries schemes too. They still have to appear here, or the
    // table under-reports the work the team is carrying and stops reconciling
    // with the Assigned figure above it. The assign picker stays scoped to the
    // roster; this is about counting what is already held.
    var rosterIds = {}
    getTeamMembers(producerType).forEach(function (m) { rosterIds[m.id] = true })
    var otherHolders = []
    var seenHolder = {}
    typeFilteredCerts.forEach(function (cert) {
      var holderId = cert.allocatedTo
      // The admin's own cases have their own row at the foot of the table.
      if (!holderId || rosterIds[holderId] || holderId === currentUser.id || seenHolder[holderId]) return
      seenHolder[holderId] = true
      otherHolders.push({ id: holderId, name: cert.allocatedToName || holderId })
    })

    data.caseworkerAllocations = getWorkloadBreakdown(typeFilteredCerts, allocations, getTeamMembers(producerType).concat(otherHolders))
      .sort(function (a, b) { return b.pending - a.pending })

    // The admin user holds cases themselves, so their own caseload sits at the
    // foot of the table, below the sorted caseworker rows and inside the Total
    // — without it the table under-reports the work the team is carrying.
    data.myAllocation = getWorkloadBreakdown(typeFilteredCerts, allocations, [
      { id: currentUser.id, name: currentUser.name }
    ])[0]

    var workloadRows = data.caseworkerAllocations.concat([data.myAllocation])
    data.caseworkerAllocatedTotal = workloadRows.reduce(function (sum, cw) {
      return sum + cw.totalAllocated
    }, 0)
    data.caseworkerActiveTotal = workloadRows.reduce(function (sum, cw) {
      return sum + cw.awaitingReview
    }, 0)
    // Column totals for the per-caseworker distribution table (a per-loop
    // {% set %} total does not survive a Nunjucks for-loop).
    data.caseworkerNotSubmittedTotal = workloadRows.reduce(function (sum, cw) {
      return sum + cw.notSubmitted
    }, 0)
    data.caseworkerPendingTotal = workloadRows.reduce(function (sum, cw) {
      return sum + cw.pending
    }, 0)
    data.caseworkerAcceptedTotal = workloadRows.reduce(function (sum, cw) {
      return sum + cw.accepted
    }, 0)

    // "Assigned to me" tab — mirrors the caseworker pattern so the team lead
    // sees the same tab layout. Team leads rarely hold cases themselves, so
    // this tab is usually empty.
    var STATUS_SORT_ORDER = { 'Pending': 1, 'Not submitted': 2, 'Accepted': 3, 'Cancelled': 4 }
    var toIsoDate = function (value) {
      if (!value) return ''
      var d = new Date(value)
      if (isNaN(d.getTime())) return ''
      var y = d.getFullYear()
      var m = String(d.getMonth() + 1).padStart(2, '0')
      var day = String(d.getDate()).padStart(2, '0')
      return y + '-' + m + '-' + day
    }
    // One row per SUBMISSION, as the search results are. A cancelled case is
    // two pieces of the user's pile, and they belong in different places:
    // - the cancelled record is only a record, so it drops into its own table
    //   beneath the list — and it persists with whoever cancelled it (keyed on
    //   reviewedBy), not on the live allocation, because cancelling returns the
    //   re-submission it leaves owing to the pot;
    // - the re-submission is live work; once it has been re-allocated to this
    //   user it appears in the active list.
    // Every other case is a single row in the list.
    var adminJourneyBase = journeyBaseFor('admin-user')
    var mineActiveRows = []
    filterToMine(typeFilteredCerts, currentUser.id).forEach(function (cert) {
      var submissions = cocUtils.buildCurrentYearSubmissions(cert, submissionUrlsFor(cert, adminJourneyBase))
      // The last submission is the live one — for a re-allocated cancelled cert
      // that is the re-submission the producer now owes, so the case is ranked
      // by the status the user is actually being asked to act on.
      var live = submissions[submissions.length - 1]
      var liveCert = cert.reviewStatus === 'Cancelled' ? cocUtils.applyOwedSubmissionView(cert) : cert
      var d = deriveDisplayStatus(liveCert)
      var rank = STATUS_SORT_ORDER[d.displayStatus] || 9
      var secondary = d.displayStatus === 'Pending'
        ? (toIsoDate(cert.submissionDate) || 'zzzz')
        : 'zzzz'
      mineActiveRows.push(Object.assign({}, liveCert, {
        displayStatus: live.status,
        displayStatusClass: live.statusClass,
        viewUrl: live.viewUrl,
        displayStatusSortKey: rank + '-' + secondary + '-' + cert.orgName
      }))
    })
    // The cancelled record persists with whoever cancelled it, independent of
    // the live allocation: cancelling returns the re-submission to the pot, so
    // the cert is no longer allocated to anyone, but the closed submission stays
    // on the canceller's own "Cancelled submissions" table as an audit trail.
    var mineCancelledRows = []
    typeFilteredCerts.filter(function (c) {
      return c.reviewStatus === 'Cancelled' && c.reviewedBy === currentUser.name
    }).forEach(function (cert) {
      var submissions = cocUtils.buildCurrentYearSubmissions(cert, submissionUrlsFor(cert, adminJourneyBase))
      // Everything before the live re-submission has closed — a cancelled record.
      submissions.slice(0, -1).forEach(function (submission) {
        mineCancelledRows.push(Object.assign({}, cert, {
          displayStatus: submission.status,
          displayStatusClass: submission.statusClass,
          viewUrl: submission.viewUrl,
          displayStatusSortKey: (toIsoDate(cert.submissionDate) || '') + '-' + cert.orgName
        }))
      })
    })
    mineActiveRows.sort(function (a, b) {
      return a.displayStatusSortKey.localeCompare(b.displayStatusSortKey)
    })
    // Most recently cancelled first — a record is read newest-first.
    mineCancelledRows.sort(function (a, b) {
      return b.displayStatusSortKey.localeCompare(a.displayStatusSortKey)
    })
    data.mineTab = { data: mineActiveRows, count: mineActiveRows.length }
    data.mineCount = mineActiveRows.length
    data.mineCancelledTab = {
      data: mineCancelledRows,
      count: mineCancelledRows.length,
      heading: 'Cancelled submissions',
      headingClasses: 'govuk-heading-s'
    }

    // The Cancelled tab, built by the same helper main and the CDP options
    // use — same rows, same order, same display cap — so a producer's
    // cancellations read identically wherever the regulator meets them. It
    // sits outside the allocation tabs because its rows are submissions, not
    // allocatable cases: nothing on it is assigned or selectable.
    data.cancellationsTab = cocUtils.buildCancellationRows(
      typeFilteredCerts,
      function (cert) { return submissionUrlsFor(cert, adminJourneyBase) },
      cocUtils.CANCELLED_TAB_LIMIT[producerType]
    )

    var search = buildSearchVars(req, typeFilteredCerts, journeyBaseFor('admin-user'))

    var successBanner = req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    delete req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    var assignError = req.session.data[SESSION_KEYS.ASSIGN_ERROR]
    delete req.session.data[SESSION_KEYS.ASSIGN_ERROR]

    var listLocals = listView.buildListLocals(WF, data, {
      columns: WF.columnsFor(producerType),
      searchColumns: WF.searchColumnsFor(producerType),
      subNavValue: producerType,
      base: BASE,
      extraTable: {
        rows: mineCancelledRows,
        count: mineCancelledRows.length,
        heading: 'Cancelled submissions',
        headingClasses: 'govuk-heading-s'
      }
    })

    res.render(viewName, Object.assign(data, search, listLocals, {
      activeTab: req.query.tab || 'pending',
      currentUserId: currentUser.id,
      producerType: producerType,
      directProducerCount: directProducerCount,
      complianceSchemeCount: complianceSchemeCount,
      successBanner: successBanner,
      assignError: assignError,
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      version: version
    }))
  }

  // Scenario interstitial — "About this scenario" entry from the index card.
  router.get('/certificates-of-compliance/allocation/admin-user/scenario', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    res.render(version + '/certificates-of-compliance/allocation/admin-user/scenario', { version: version })
  })

  // ------------------------------------------
  // GET /allocation/admin-user/regulator-index — the journey's entry point
  // ------------------------------------------
  //
  // The service index a regulator signs in to, with certificates and the
  // period report pointing at this journey rather than main's. Routed rather
  // than left to auto-serve so the persona is set before anything downstream
  // reads it.
  router.get('/certificates-of-compliance/allocation/admin-user/regulator-index', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    res.render(version + '/certificates-of-compliance/allocation/admin-user/regulator-index', { version: version })
  })

  // ------------------------------------------
  // GET /allocation/admin-user/dp-report — the period report
  // GET|POST /allocation/admin-user/export-report-workbook — its spreadsheet
  // ------------------------------------------
  //
  // The same report main carries, against this journey's certificate array.
  // The view model is built in lib, so neither the figures nor the page can
  // drift between the two journeys — only the urls differ.
  //
  // The period is resolved to its year-end shape before it is counted: nothing
  // pending, every submission either accepted, cancelled or still owed. The
  // list pages keep the live mid-year data.
  function buildAdminReport (req) {
    var certs = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    // Direct producers only. A scheme operator submits one certificate for
    // every member, so its row is not the same unit as a producer's and cannot
    // share a total, a percentage or a ring with them.
    var directProducers = certs.filter(function (cert) { return cert.type === 'direct-producer' })

    // Spun to the shape the design is being reviewed at — 390 producers, 20%
    // of them short. Nothing is written to certificates.json and no other page
    // sees it; see DEMO SPIN in app/lib/coc-report.js. Delete these two calls
    // to get the real population back, here and in main-coc.js together.
    var population = cocReport.spinReportPopulation(directProducers, cocReport.SPIN)
    var closed = cocReport.spinObligationRatio(cocReport.closeSubmissionWindow(population), cocReport.SPIN)

    var base = journeyBaseFor('admin-user')
    return cocReport.buildReportViewModel(closed, {
      complianceYear: COMPLIANCE_YEAR,
      urlsFor: function (cert) { return submissionUrlsFor(cert, base) },
      tabUrlFor: function (tab) { return base + '/dp-report?tab=' + tab + '#' + tab }
    })
  }

  // The compliance schemes, the report's second population. Built here for the
  // same reason the producers' half is: the page is one shared body and it asks
  // for both, so a journey that supplies only one renders a sub-navigation with
  // a dead half behind it.
  function buildAdminSchemeReport (req) {
    var certs = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var schemes = certs.filter(function (cert) { return cert.type === 'compliance-scheme' })
    var closed = cocReport.closeSubmissionWindow(schemes, cocReport.CLOSED_WINDOW_SCHEMES)
    var base = journeyBaseFor('admin-user')
    return cocReport.buildSchemeReportViewModel(closed, {
      complianceYear: COMPLIANCE_YEAR,
      urlsFor: function (cert) { return submissionUrlsFor(cert, base) }
    })
  }

  // Validated here rather than trusted from the query, as main does.
  function adminReportProducerType (req) {
    return req.query['producer-type'] === 'compliance-scheme'
      ? 'compliance-scheme'
      : 'direct-producer'
  }

  router.get('/certificates-of-compliance/allocation/admin-user/dp-report', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    res.render(version + '/certificates-of-compliance/allocation/admin-user/dp-report', {
      report: buildAdminReport(req),
      schemeReport: buildAdminSchemeReport(req),
      producerType: adminReportProducerType(req),
      version: version
    })
  })

  function buildAdminReportWorkbook (req, res) {
    reportWorkbook.buildReportWorkbook(buildAdminReport(req), { complianceYear: COMPLIANCE_YEAR })
      .then(function (file) {
        res.setHeader('Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        res.setHeader('Content-Disposition', 'attachment; filename="' + file.filename + '"')
        res.send(file.body)
      })
      .catch(function (err) {
        console.error('Report workbook failed:', err.message)
        res.status(500).send('The report spreadsheet could not be built.')
      })
  }

  router.get('/certificates-of-compliance/allocation/admin-user/export-report-workbook', buildAdminReportWorkbook)
  router.post('/certificates-of-compliance/allocation/admin-user/export-report-workbook', buildAdminReportWorkbook)

  // The schemes' workbook, and both populations as a single filterable sheet —
  // the same four downloads main carries, off the same lib functions, because
  // the report body links to all four whichever journey renders it.
  function sendAdminSchemeWorkbook (req, res) {
    reportWorkbook.buildSchemeReportWorkbook(buildAdminSchemeReport(req), { complianceYear: COMPLIANCE_YEAR })
      .then(function (file) {
        res.setHeader('Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        res.setHeader('Content-Disposition', 'attachment; filename="' + file.filename + '"')
        res.send(file.body)
      })
      .catch(function (err) {
        console.error('Report workbook failed:', err.message)
        res.status(500).send('The report spreadsheet could not be built.')
      })
  }

  // Both halves are WORKBOOKS, not CSVs, so the two downloads are the same
  // kind of file. See the block of the same name in main-coc.js.
  function sendAdminWorkbook (res, building) {
    building
      .then(function (file) {
        res.setHeader('Content-Type',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
        res.setHeader('Content-Disposition', 'attachment; filename="' + file.filename + '"')
        res.send(file.body)
      })
      .catch(function (err) {
        console.error('Report workbook failed:', err.message)
        res.status(500).send('The report spreadsheet could not be built.')
      })
  }

  // CSVs, not workbooks — see the block of the same name in main-coc.js.
  function sendAdminCsv (res, file) {
    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="' + file.filename + '"')
    res.send(file.body)
  }

  function buildAdminFlatReport (req, res) {
    var report = buildAdminReport(req)
    sendAdminCsv(res, cocReport.buildFlatReportCsv(
      report, cocReport.buildCombinedReportRows(report),
      { complianceYear: COMPLIANCE_YEAR, population: 'Direct producers', filePrefix: 'direct-producers' }))
  }

  function buildAdminFlatSchemeReport (req, res) {
    var report = buildAdminSchemeReport(req)
    sendAdminCsv(res, cocReport.buildFlatReportCsv(
      report, cocReport.buildCombinedSchemeRows(report),
      {
        complianceYear: COMPLIANCE_YEAR,
        population: 'Compliance schemes',
        filePrefix: 'compliance-schemes'
      }))
  }

  var adminReportBase = '/certificates-of-compliance/allocation/admin-user/'
  router.get(adminReportBase + 'export-scheme-report-workbook', sendAdminSchemeWorkbook)
  router.post(adminReportBase + 'export-scheme-report-workbook', sendAdminSchemeWorkbook)
  router.get(adminReportBase + 'export-report-flat', buildAdminFlatReport)
  router.post(adminReportBase + 'export-report-flat', buildAdminFlatReport)
  router.get(adminReportBase + 'export-scheme-report-flat', buildAdminFlatSchemeReport)
  router.post(adminReportBase + 'export-scheme-report-flat', buildAdminFlatSchemeReport)

  router.get('/certificates-of-compliance/allocation/admin-user/certificates', function (req, res) {
    renderTeamLeadCerts(req, res, version + '/certificates-of-compliance/allocation/admin-user/certificates')
  })

  // Hybrid panel variant — same data and actions, "two honest stat rows" panel.
  router.get('/certificates-of-compliance/allocation/admin-user/certificates-hybrid-panel', function (req, res) {
    renderTeamLeadCerts(req, res, version + '/certificates-of-compliance/allocation/admin-user/certificates-hybrid-panel')
  })

  // ------------------------------------------
  // GET|POST /allocation/admin-user/export-submissions — CSV of one tab's list
  // ------------------------------------------
  //
  // A tab paginates at 50 rows, so a 266-row Pending list takes six pages to
  // read. The export is that tab in one file: the submissions the tab holds,
  // in the order the tab shows them, with the columns the tables carry.
  //
  // Two ways in, one builder, so the file cannot differ between them:
  //   GET   the plain link — the tab's default order (also the no-JS path)
  //   POST  carries `_row-order`, the orgIds in the order the user has sorted
  //         the table into. The leading underscore keeps prototype-kit's
  //         autoStoreData from writing the payload into session data.
  //
  // Rows come from buildListPageData — the same call the list page renders
  // from — so which submissions a tab holds, and their default order, cannot
  // drift from the screen. No tab means the whole producer-type list.
  function buildTabExport (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var isCs = producerType === 'compliance-scheme'
    var typeFilteredCerts = allCerts.filter(function (c) { return c.type === producerType })
    var listData = buildListPageData(typeFilteredCerts, currentUser.id, journeyBaseFor('admin-user'))

    var TABS = {
      'not-submitted': { data: listData.notSubmittedTab.data, label: 'Not submitted' },
      pending: { data: listData.pendingTab.data, label: 'Pending' },
      accepted: { data: listData.acceptedTab.data, label: 'Accepted' }
    }
    var tabId = TABS[req.query.tab] ? req.query.tab : 'all-submissions'
    var certs
    var tabLabel
    if (TABS[tabId]) {
      certs = TABS[tabId].data
      tabLabel = TABS[tabId].label
    } else {
      // Tab order on screen, so the whole-list file reads top to bottom the
      // way the tabs do.
      certs = listData.notSubmittedTab.data
        .concat(listData.pendingTab.data)
        .concat(listData.acceptedTab.data)
      tabLabel = 'All'
    }

    // The table is sortable client-side, so the order on screen is not always
    // the order it loaded in. `_row-order` carries what the user is actually
    // looking at. Anything the payload does not name keeps its default
    // position at the end rather than being dropped — a stale or partial list
    // must never silently shrink the file.
    var rowOrder = String((req.body || {})['_row-order'] || '').split(',')
      .map(function (id) { return id.trim() })
      .filter(Boolean)
    if (rowOrder.length) {
      var rank = {}
      rowOrder.forEach(function (id, i) {
        if (!(id in rank)) rank[id] = i
      })
      certs = certs.map(function (cert, i) { return { cert: cert, i: i } })
        .sort(function (a, b) {
          var ra = rank[String(a.cert.orgId)]
          var rb = rank[String(b.cert.orgId)]
          if (ra === undefined && rb === undefined) return a.i - b.i
          if (ra === undefined) return 1
          if (rb === undefined) return -1
          return ra - rb
        })
        .map(function (entry) { return entry.cert })
    }

    function csvEscape (val) {
      var str = (val === undefined || val === null) ? '' : String(val)
      // Prevent CSV formula injection by prefixing dangerous characters
      if (/^[=+\-@\t\r]/.test(str)) {
        str = "'" + str
      }
      // Always quote and escape internal double quotes
      return '"' + str.replace(/"/g, '""') + '"'
    }

    function notSubmitted (cert) {
      return cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
    }

    // Columns mirror the tab's on-screen table, then the contact details the
    // regulator needs to chase a producer. Two tab-driven differences, both
    // taken from the tables: Not submitted has no Date submitted column, and
    // an accepted case needs no chasing so carries no contacts. Compliance
    // schemes show Regulation 43 in place of Percentage met.
    var includeDate = tabId !== 'not-submitted'
    var includeContacts = tabId !== 'accepted'

    var columns = [
      { label: 'Organisation name', value: function (c) { return c.orgName } },
      { label: 'Organisation ID', value: function (c) { return c.orgId } }
    ]
    if (isCs) {
      columns.push({
        label: 'Regulation 43',
        // A cert that was never submitted has not declared reg 43 — that is
        // absent data, not a compliance judgement.
        value: function (c) {
          if (notSubmitted(c) || !c.reg43Status) return 'No data'
          return c.reg43Status === 'compliant' ? 'Compliant' : 'Not compliant'
        }
      })
    }
    columns.push({
      label: 'Recycling obligations',
      value: function (c) { return c.obligationStatus === 'met' ? 'Met' : 'Not met' }
    })
    if (!isCs) {
      columns.push({ label: 'Percentage met', value: function (c) { return c.obligationPercent + '%' } })
    }
    if (includeDate) {
      columns.push({
        label: 'Date submitted',
        value: function (c) {
          if (c.submissionDate) return formatDisplayDate(c.submissionDate)
          return notSubmitted(c) ? 'Not applicable' : 'No data'
        }
      })
    }
    columns.push({
      label: 'Assigned to',
      value: function (c) { return c.allocatedToName || 'Unassigned' }
    })
    if (includeContacts) {
      columns.push(
        { label: 'Contact name', value: function (c) { return (c.contact || {}).name || '' } },
        { label: 'Contact email', value: function (c) { return (c.contact || {}).email || '' } },
        { label: 'Contact phone', value: function (c) { return (c.contact || {}).phone || '' } }
      )
    }

    // Direct producers certify; compliance schemes give a statement.
    var docLabel = isCs ? 'statement of compliance' : 'certificate of compliance'
    var downloadedOn = new Date()
    var titleDate = downloadedOn.toLocaleDateString('en-GB', {
      weekday: 'long', day: 'numeric', month: 'long'
    })

    // A title row above the header, so a file opened away from the service
    // still says which list it is and when it was taken.
    var rows = [csvEscape(tabLabel + ' ' + docLabel + ' submissions, ' + titleDate)]
    rows.push(columns.map(function (col) { return csvEscape(col.label) }).join(','))
    certs.forEach(function (cert) {
      rows.push(columns.map(function (col) { return csvEscape(col.value(cert)) }).join(','))
    })

    var pad = function (n) { return String(n).padStart(2, '0') }
    var fileDate = pad(downloadedOn.getDate()) + '-' + pad(downloadedOn.getMonth() + 1) + '-' + downloadedOn.getFullYear()
    var filename = COMPLIANCE_YEAR + '-' + (isCs ? 'statements' : 'certificates') +
      '-of-compliance-' + tabId + '-' + fileDate + '.csv'

    res.setHeader('Content-Type', 'text/csv')
    res.setHeader('Content-Disposition', 'attachment; filename="' + filename + '"')
    res.send(rows.join('\n'))
  }

  router.get('/certificates-of-compliance/allocation/admin-user/export-submissions', buildTabExport)
  router.post('/certificates-of-compliance/allocation/admin-user/export-submissions', buildTabExport)

  // ------------------------------------------
  // GET /allocation/admin-user/certificate-details
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/admin-user/certificate-details', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    var orgId = req.query.orgId
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates')
    }

    // The submission a cancellation leaves owing has no record of its own, so
    // overlay it — otherwise the row that linked here says Not submitted and
    // the page it opens says Cancelled. Same view main/ shows.
    if (req.query.resubmissionView === 'not-submitted') {
      cert = cocUtils.applyOwedSubmissionView(cert)
    }

    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'

    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] === orgId
    var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS] === orgId
    if (acceptSuccess) delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    if (cancelSuccess) delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]

    res.render(version + '/certificates-of-compliance/allocation/admin-user/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      isMonitoring: isMonitoring,
      acceptSuccess: acceptSuccess,
      cancelSuccess: cancelSuccess,
      previousCertificates: buildPreviousCertificates(cert),
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      comments: getCommentsFor(req, orgId),
      activity: buildActivityFor(req, orgId, cert, submissionUrlsFor(cert, journeyBaseFor('admin-user'))),
      activityLabels: activityLabelsFor(cert),
      commentError: takeCommentError(req),
      isTeamLead: true,
      addCommentUrl: '/' + version + '/certificates-of-compliance/allocation/admin-user/add-comment',
      journeyBase: '/' + version + '/certificates-of-compliance/allocation/admin-user',
      version: version
    })
  })

  // ------------------------------------------
  // POST /allocation/admin-user/add-comment
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/admin-user/add-comment', function (req, res) {
    var orgId = req.body.orgId
    var text = req.body['comment-text']
    var currentUser = req.session.data['currentUser'] || {}
    var detailsUrl = '/' + version + '/certificates-of-compliance/allocation/admin-user/certificate-details?orgId=' + encodeURIComponent(orgId)
    if (!text || !text.trim()) {
      req.session.data[SESSION_KEYS.COMMENT_ERROR] = true
      return res.redirect(detailsUrl + '#case-notes')
    }
    addCommentForUser(req, orgId, text, currentUser)
    res.redirect(detailsUrl + '#case-notes')
  })

  // ------------------------------------------
  // ACCEPT / CANCEL JOURNEY (admin user)
  // ------------------------------------------
  // Mirrors the basic-user accept/cancel routes but stays under /admin-user/
  // so navigation returns to the admin-user detail page after acting.

  router.get('/certificates-of-compliance/allocation/admin-user/accept-certificate', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    var orgId = req.query.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates')
    res.render(version + '/certificates-of-compliance/allocation/accept-certificate', {
      cert: cert,
      orgId: cert.orgId,
      journeyBase: '/' + version + '/certificates-of-compliance/allocation/admin-user',
      version: version
    })
  })

  router.post('/certificates-of-compliance/allocation/admin-user/accept-certificate', function (req, res) {
    var orgId = req.body.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates')
    }
    var choice = req.body['confirm-accept']
    if (choice !== 'yes' && choice !== 'no') {
      var errText = 'Select yes or no'
      return res.render(version + '/certificates-of-compliance/allocation/accept-certificate', {
        cert: cert,
        orgId: cert.orgId,
        journeyBase: '/' + version + '/certificates-of-compliance/allocation/admin-user',
        version: version,
        errors: {
          summary: [{ text: errText, href: '#confirm-accept' }],
          confirmAccept: { text: errText }
        }
      })
    }
    if (choice !== 'yes') {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificate-details?orgId=' + encodeURIComponent(orgId))
    }
    applyAcceptOverride(req, orgId)
    req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] = orgId
    res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificate-details?orgId=' + encodeURIComponent(orgId))
  })

  router.get('/certificates-of-compliance/allocation/admin-user/cancel-certificate', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    var orgId = req.query.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates')
    res.render(version + '/certificates-of-compliance/allocation/cancel-certificate', {
      cert: cert,
      orgId: cert.orgId,
      journeyBase: '/' + version + '/certificates-of-compliance/allocation/admin-user',
      version: version
    })
  })

  router.post('/certificates-of-compliance/allocation/admin-user/cancel-certificate', function (req, res) {
    var orgId = req.body.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates')
    }
    var reason = req.body['cancel-reason']
    var validReasons = Object.keys(CANCEL_REASON_TEMPLATES)
    if (!reason || validReasons.indexOf(reason) === -1) {
      return res.render(version + '/certificates-of-compliance/allocation/cancel-certificate', {
        cert: cert,
        orgId: cert.orgId,
        journeyBase: '/' + version + '/certificates-of-compliance/allocation/admin-user',
        version: version,
        errors: {
          summary: [{ text: 'Select why you are cancelling this certificate', href: '#cancel-reason' }],
          cancelReason: { text: 'Select why you are cancelling this certificate' }
        }
      })
    }
    req.session.data[SESSION_KEYS.CANCEL_REASON] = reason
    res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/cancel-certificate-check?orgId=' + encodeURIComponent(orgId))
  })

  router.get('/certificates-of-compliance/allocation/admin-user/cancel-certificate-check', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    var orgId = req.query.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates')
    var reasonKey = req.session.data[SESSION_KEYS.CANCEL_REASON] || 'incorrect-signer'
    var template = CANCEL_REASON_TEMPLATES[reasonKey] || CANCEL_REASON_TEMPLATES['incorrect-signer']
    res.render(version + '/certificates-of-compliance/allocation/cancel-certificate-check', {
      cert: cert,
      orgId: cert.orgId,
      reasonKey: reasonKey,
      reasonLabel: template.label,
      reasonNote: fillReasonTokens(template.note, cert),
      reasonNote2: fillReasonTokens(template.note2, cert),
      journeyBase: '/' + version + '/certificates-of-compliance/allocation/admin-user',
      version: version
    })
  })

  router.get('/certificates-of-compliance/allocation/admin-user/cancel-certificate-email-preview', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    var orgId = req.query.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates')
    var reasonKey = req.query.reason || req.session.data[SESSION_KEYS.CANCEL_REASON] || 'incorrect-signer'
    var template = CANCEL_REASON_TEMPLATES[reasonKey] || CANCEL_REASON_TEMPLATES['incorrect-signer']
    res.render(version + '/certificates-of-compliance/allocation/cancel-certificate-email-preview', {
      cert: cert,
      orgId: cert.orgId,
      reasonKey: reasonKey,
      reasonLabel: template.label,
      reasonNote: fillReasonTokens(template.note, cert),
      reasonNote2: fillReasonTokens(template.note2, cert),
      journeyBase: '/' + version + '/certificates-of-compliance/allocation/admin-user',
      version: version
    })
  })

  router.post('/certificates-of-compliance/allocation/admin-user/cancel-certificate-confirm', function (req, res) {
    var orgId = req.body.orgId
    if (!_findCertRaw(orgId)) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates')
    }
    var reasonKey = req.body['cancel-reason'] || req.session.data[SESSION_KEYS.CANCEL_REASON] || ''
    applyCancelOverride(req, orgId, reasonKey)
    // The re-submission the producer now owes is fresh, unassigned work — it
    // returns to the pot for the team lead to re-allocate rather than staying
    // with whoever cancelled it. The cancelled submission stays on their table.
    returnCancelledCaseToPot(req, SESSION_KEYS.ALLOCATIONS, orgId)
    delete req.session.data[SESSION_KEYS.CANCEL_REASON]
    req.session.data[SESSION_KEYS.CANCEL_SUCCESS] = orgId
    res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificate-details?orgId=' + encodeURIComponent(orgId))
  })

  // ------------------------------------------
  // Multi-select assign-to-basic-user flow
  //
  // Two steps:
  //   POST /assign-to-basic-user          — stash selected orgs in session,
  //                                         redirect to the picker GET
  //   GET  /assign-to-basic-user          — render the caseworker radio picker
  //   POST /assign-to-basic-user/confirm  — apply allocations, banner, redirect
  //
  // The session bag holds the orgs in flight so the picker can survive a
  // browser refresh and so the POST handler stays render-free (per CLAUDE.md).
  // ------------------------------------------
  var PENDING_ASSIGN_KEY = 'team-lead-pending-assignment'

  router.post('/certificates-of-compliance/allocation/admin-user/assign-to-basic-user', function (req, res) {
    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]
    selected = selected.filter(function (v) { return v && v !== '_unchecked' })
    var producerType = req.body['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var listUrl = '/' + version + '/certificates-of-compliance/allocation/admin-user/certificates?producer-type=' + producerType + '&tab=pending'

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign-caseworker', problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Block if any selected case already has a caseworker — the team lead must
    // unassign it before it can be assigned to a different caseworker.
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var alreadyAssigned = selected.filter(function (orgId) { return !!allocations[orgId] })
    if (alreadyAssigned.length > 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign-caseworker', problem: 'already-assigned', count: alreadyAssigned.length }
      return res.redirect(listUrl)
    }

    req.session.data[PENDING_ASSIGN_KEY] = { orgIds: selected, producerType: producerType }
    res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/assign-to-basic-user')
  })

  // Build the locals object used by both the GET picker and the POST
  // error-path re-render. Returns null if there's nothing pending.
  function buildAssignPickerLocals (req) {
    var pending = req.session.data[PENDING_ASSIGN_KEY]
    if (!pending || !pending.orgIds || pending.orgIds.length === 0) return null

    var members = getTeamMembers(pending.producerType)
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var enrichedCerts = addAllocationData(allCerts, allocations, members)

    var selectedCerts = pending.orgIds
      .map(function (orgId) { return enrichedCerts.find(function (c) { return c.orgId === orgId }) })
      .filter(Boolean)

    var workload = getWorkloadBreakdown(enrichedCerts, allocations, members)
    var workloadById = {}
    for (var i = 0; i < workload.length; i++) workloadById[workload[i].id] = workload[i]
    var radioMembers = members.map(function (m) {
      var w = workloadById[m.id] || { awaitingReview: 0, totalAllocated: 0 }
      return {
        id: m.id,
        name: m.name,
        region: m.region || null,
        awaitingReview: w.awaitingReview,
        totalAllocated: w.totalAllocated
      }
    })

    return {
      wf: WF,
      selectedRecords: selectedCerts,
      selectedCount: selectedCerts.length,
      members: radioMembers,
      subNavValue: pending.producerType,
      cancelHref: '/' + version + '/certificates-of-compliance/allocation/admin-user/certificates?producer-type=' + pending.producerType + '&tab=pending',
      confirmUrl: '/' + version + '/certificates-of-compliance/allocation/admin-user/assign-to-basic-user/confirm',
      version: version
    }
  }

  router.get('/certificates-of-compliance/allocation/admin-user/assign-to-basic-user', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    var locals = buildAssignPickerLocals(req)
    if (!locals) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates')
    }
    res.render('v3/includes/allocation/assign-to-basic-user.njk', locals)
  })

  router.post('/certificates-of-compliance/allocation/admin-user/assign-to-basic-user/confirm', function (req, res) {
    var pending = req.session.data[PENDING_ASSIGN_KEY]
    var memberId = req.body['assign-to']
    if (!pending || !pending.orgIds || pending.orgIds.length === 0) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/assign-to-basic-user')
    }

    var members = getTeamMembers(pending.producerType)
    var validMember = !!memberId && members.some(function (m) { return m.id === memberId })

    // Missing or invalid caseworker — re-render the picker with an inline
    // error rather than silently bouncing back to the GET (which dropped
    // the user with no feedback before).
    if (!validMember) {
      var locals = buildAssignPickerLocals(req)
      if (!locals) {
        return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/assign-to-basic-user')
      }
      locals.errors = {
        summary: [{ text: 'Select a caseworker', href: '#assign-to' }],
        assignTo: { text: 'Select a caseworker' }
      }
      return res.render('v3/includes/allocation/assign-to-basic-user.njk', locals)
    }

    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    pending.orgIds.forEach(function (orgId) { allocations[orgId] = memberId })
    req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations

    var memberName = memberId
    for (var i = 0; i < members.length; i++) if (members[i].id === memberId) { memberName = members[i].name; break }

    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
      type: 'assign',
      count: pending.orgIds.length,
      memberName: memberName
    }
    delete req.session.data[PENDING_ASSIGN_KEY]

    res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates?producer-type=' + pending.producerType + '&tab=pending')
  })

  // ------------------------------------------
  // Assign-by-count — quick allocate from the caseworker breakdown
  // ------------------------------------------
  // From the "Assigned to caseworkers" overview, a team lead picks a caseworker
  // and says how many pending submissions to assign, without selecting
  // individual rows in the table below. Cases are drawn from the top of the
  // unallocated pending pool for the current producer type.

  // Shared locals for the GET page and the POST error re-render. Returns null
  // if the caseworker id is unknown.
  function buildAssignCountLocals (req, memberId, producerType) {
    var members = getTeamMembers(producerType)
    var member = members.find(function (m) { return m.id === memberId })
    if (!member) return null

    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, members)
    var typeFiltered = allCerts.filter(function (c) { return c.type === producerType })

    var poolCount = unallocatedForStatus(typeFiltered, 'pending').length
    var workload = getWorkloadBreakdown(typeFiltered, allocations, members)
    var w = workload.find(function (x) { return x.id === memberId }) || { awaitingReview: 0 }

    return {
      wf: WF,
      memberId: member.id,
      memberName: member.name,
      subNavValue: producerType,
      poolCount: poolCount,
      currentCaseload: w.awaitingReview,
      formAction: '/' + version + '/certificates-of-compliance/allocation/admin-user/assign-count',
      cancelHref: '/' + version + '/certificates-of-compliance/allocation/admin-user/certificates?producer-type=' + producerType + '&tab=pending',
      version: version
    }
  }

  router.get('/certificates-of-compliance/allocation/admin-user/assign-count', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    seedAllocationsIfEmpty(req)
    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var locals = buildAssignCountLocals(req, req.query.member, producerType)
    if (!locals) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates')
    }
    res.render('v3/includes/allocation/assign-count.njk', locals)
  })

  router.post('/certificates-of-compliance/allocation/admin-user/assign-count', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    seedAllocationsIfEmpty(req)
    var producerType = req.body['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var memberId = req.body['member']
    var locals = buildAssignCountLocals(req, memberId, producerType)
    if (!locals) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates')
    }

    var raw = (req.body['assign-count'] || '').toString().trim()
    var count = parseInt(raw, 10)
    var error = null
    if (raw === '' || isNaN(count)) {
      error = 'Enter how many submissions to assign'
    } else if (count < 1) {
      error = 'Enter a number of 1 or more'
    } else if (count > locals.poolCount) {
      error = 'There ' + (locals.poolCount === 1 ? 'is' : 'are') + ' only ' + locals.poolCount + ' pending submission' + (locals.poolCount === 1 ? '' : 's') + ' to allocate'
    }

    if (error) {
      locals.errors = { summary: [{ text: error, href: '#assign-count' }], count: { text: error } }
      locals.countValue = raw
      return res.render('v3/includes/allocation/assign-count.njk', locals)
    }

    // Draw `count` cases from the top of the unallocated pending pool and assign
    // them to the caseworker.
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var enriched = addAllocationData(allCerts, allocations, getTeamMembers())
    var pool = unallocatedForStatus(enriched.filter(function (c) { return c.type === producerType }), 'pending')

    var assigned = Math.min(count, pool.length)
    for (var i = 0; i < assigned; i++) {
      allocations[pool[i].orgId] = memberId
    }
    req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations

    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
      type: 'assign',
      count: assigned,
      memberName: locals.memberName
    }
    res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates?producer-type=' + producerType + '&tab=pending')
  })

  // ------------------------------------------
  // POST /allocation/admin-user/unassign
  // Bulk unassign — team leads can unassign any caseworker's cases,
  // returning them to the unallocated pool. Shares the same checkbox
  // selection as the other tab buttons.
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/admin-user/unassign', function (req, res) {
    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]
    selected = selected.filter(function (v) { return v && v !== '_unchecked' })
    var producerType = req.body['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var listUrl = '/' + version + '/certificates-of-compliance/allocation/admin-user/certificates?producer-type=' + producerType + '&tab=pending'

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Only cases that currently have a caseworker can be unassigned.
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var assignable = selected.filter(function (orgId) { return !!allocations[orgId] })
    if (assignable.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'already-unassigned', count: selected.length }
      return res.redirect(listUrl)
    }

    // Unassign inline — no reason screen.
    var currentUser = req.session.data['currentUser'] || {}
    var unassigned = 0
    assignable.forEach(function (orgId) {
      if (allocations[orgId]) {
        delete allocations[orgId]
        recordUnassignEvent(req, orgId, currentUser.name)
        unassigned++
      }
    })
    req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations
    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'unassign', count: unassigned }
    res.redirect(listUrl)
  })

  // ------------------------------------------
  // POST /allocation/admin-user/assign-to-me
  // Team leads can pick up work themselves — but only cases that are currently
  // unassigned. If any selected case is already assigned (to a caseworker or
  // themselves), the action is blocked with an error telling them to unassign
  // it first. Reuses the same checkbox selection as the other tab buttons.
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/admin-user/assign-to-me', function (req, res) {
    var currentUser = req.session.data['currentUser'] || {}
    if (!currentUser.id) {
      return res.redirect('/')
    }

    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]
    selected = selected.filter(function (v) { return v && v !== '_unchecked' })
    var producerType = req.body['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var listUrl = '/' + version + '/certificates-of-compliance/allocation/admin-user/certificates?producer-type=' + producerType + '&tab=pending'

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign-me', problem: 'empty' }
      return res.redirect(listUrl)
    }

    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}

    // Block if any selected case is already assigned. Distinguish cases already
    // assigned to the team lead themselves (just tell them) from cases assigned
    // to someone else (they must unassign it first).
    var assignedToOther = selected.filter(function (orgId) { return allocations[orgId] && allocations[orgId] !== currentUser.id })
    var assignedToSelf = selected.filter(function (orgId) { return allocations[orgId] === currentUser.id })
    if (assignedToOther.length > 0 || assignedToSelf.length > 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = {
        action: 'assign-me',
        problem: 'already-assigned',
        count: (assignedToOther.length + assignedToSelf.length),
        reason: (assignedToOther.length > 0 ? 'other' : 'self')
      }
      return res.redirect(listUrl)
    }

    var assigned = 0
    selected.forEach(function (orgId) {
      allocations[orgId] = currentUser.id
      assigned++
    })
    req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations

    if (assigned > 0) {
      req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
        type: 'self-assign',
        count: assigned
      }
    }
    res.redirect(listUrl)
  })

  // ============================================
  // EA CASEWORKER JOURNEY
  // ============================================

  // ------------------------------------------
  // GET /allocation/basic-user/certificates
  // ------------------------------------------
  // Scenario interstitial — "About this scenario" entry from the index card.
  router.get('/certificates-of-compliance/allocation/basic-user/scenario', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    res.render(version + '/certificates-of-compliance/allocation/basic-user/scenario', { version: version })
  })

  router.get('/certificates-of-compliance/allocation/basic-user/certificates', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var directProducerCount = allCerts.filter(function (c) { return c.type === 'direct-producer' }).length
    var complianceSchemeCount = allCerts.filter(function (c) { return c.type === 'compliance-scheme' }).length

    var typeFilteredCerts = allCerts.filter(function (c) { return c.type === producerType })

    var data = buildListPageData(typeFilteredCerts, currentUser.id, journeyBaseFor('basic-user'))

    // Caseworker's own pile, split across two tabs. Each row is enriched with
    // displayStatus so the panel can render a status tag column.
    // - dateSortKey drives the "Date submitted" column data-sort-value, so the
    //   client-side re-sort matches the server order. No submission date (Not
    //   submitted) → '9999-99-99' so it sorts last when oldest-first.
    // - displayStatusSortKey still drives the Status column data-sort-value
    //   (so clicking Status re-sorts by status).
    var STATUS_SORT_ORDER = { 'Pending': 1, 'Not submitted': 2, 'Accepted': 3, 'Cancelled': 4 }
    var toIsoDate = function (value) {
      if (!value) return ''
      var d = new Date(value)
      if (isNaN(d.getTime())) return ''
      var y = d.getFullYear()
      var m = String(d.getMonth() + 1).padStart(2, '0')
      var day = String(d.getDate()).padStart(2, '0')
      return y + '-' + m + '-' + day
    }
    var mineCerts = filterToMine(typeFilteredCerts, currentUser.id)
      .map(function (cert) {
        var d = deriveDisplayStatus(cert)
        var iso = toIsoDate(cert.submissionDate)
        return Object.assign({}, cert, d, {
          displayStatusSortKey: (STATUS_SORT_ORDER[d.displayStatus] || 9) + '-' + (iso || 'zzzz') + '-' + cert.orgName,
          dateSortKey: (iso || '9999-99-99') + '-' + cert.orgName
        })
      })
    // Split the pile into active work and completed reviews.
    // - Active: oldest submission first (clear the most overdue work first).
    // - Completed: most recent first (a record of what's been done).
    //
    // Cancelling a submission returns the re-submission it leaves owing to the
    // pot for the team lead to re-allocate, so a freshly-cancelled cert is no
    // longer allocated to this caseworker — it drops out of their active list.
    // A cancelled cert only appears in this loop once the team lead has
    // re-allocated its re-submission back to this caseworker, in which case the
    // re-submission is their active work again. The cancelled record itself is
    // added to Completed below, keyed on who cancelled it, not the allocation.
    var mineActive = []
    var mineCompleted = []
    mineCerts.forEach(function (cert) {
      if (cert.displayStatus === 'Cancelled') {
        var submissions = cocUtils.buildCurrentYearSubmissions(cert, submissionUrlsFor(cert, journeyBaseFor('basic-user')))
        var resubmission = submissions[submissions.length - 1]
        // Overlay the re-submission so the row carries ITS state, not the
        // cancelled one's — otherwise it reads "Not submitted" against the
        // date the cancelled submission came in.
        mineActive.push(Object.assign({}, cocUtils.applyOwedSubmissionView(cert), {
          displayStatus: resubmission.status,
          displayStatusClass: resubmission.statusClass,
          viewUrl: resubmission.viewUrl,
          // The re-submission has no date yet, so it sorts last in the
          // oldest-first active list and under Not submitted by status.
          displayStatusSortKey: (STATUS_SORT_ORDER[resubmission.status] || 9) + '-zzzz-' + cert.orgName,
          dateSortKey: '9999-99-99-' + cert.orgName
        }))
      } else if (cert.displayStatus === 'Accepted') {
        mineCompleted.push(cert)
      } else {
        mineActive.push(cert)
      }
    })
    // Cancelled submissions persist with the caseworker who cancelled them as an
    // audit trail, even though the re-submission they leave owing has returned
    // to the pot (so the cert is no longer allocated). Keyed on reviewedBy, not
    // the live allocation, so they still show here once cancelled.
    typeFilteredCerts.filter(function (c) {
      return c.reviewStatus === 'Cancelled' && c.reviewedBy === currentUser.name
    }).forEach(function (cert) {
      var d = deriveDisplayStatus(cert)
      var iso = toIsoDate(cert.submissionDate)
      mineCompleted.push(Object.assign({}, cert, d, {
        displayStatusSortKey: (STATUS_SORT_ORDER[d.displayStatus] || 9) + '-' + (iso || 'zzzz') + '-' + cert.orgName,
        dateSortKey: (iso || '9999-99-99') + '-' + cert.orgName
      }))
    })
    mineActive.sort(function (a, b) { return a.dateSortKey.localeCompare(b.dateSortKey) })
    mineCompleted.sort(function (a, b) { return b.dateSortKey.localeCompare(a.dateSortKey) })
    data.mineTab = { data: mineActive, count: mineActive.length }
    data.mineCompletedTab = { data: mineCompleted, count: mineCompleted.length }
    data.mineCount = mineActive.length

    // Search is scoped to the caseworker's own pile — a basic user finds
    // work within what's assigned to them, not the whole pool. A submission
    // they cancelled stays part of that pile even though its re-submission has
    // returned to the pot: the cancelled record is still theirs (keyed on
    // reviewedBy), so it must keep surfacing in their search.
    var mineForSearch = filterToMine(typeFilteredCerts, currentUser.id)
    typeFilteredCerts.forEach(function (c) {
      if (c.reviewStatus === 'Cancelled' && c.reviewedBy === currentUser.name &&
          mineForSearch.indexOf(c) === -1) {
        mineForSearch = mineForSearch.concat([c])
      }
    })
    var search = buildSearchVars(req, mineForSearch, journeyBaseFor('basic-user'), true)

    var listLocals = listView.buildListLocals(WF, data, {
      columns: WF.columnsFor(producerType),
      searchColumns: WF.searchColumnsFor(producerType),
      tabSpecs: WF.ownWorkTabs,
      subNavValue: producerType,
      base: BASE
    })

    res.render(version + '/certificates-of-compliance/allocation/basic-user/certificates', Object.assign(data, search, listLocals, {
      // Caseworkers no longer allocate their own work — the team lead manages
      // allocation — so the page shows a single "Your tasks" list, not the
      // pending/accepted pool tabs.
      activeTab: 'mine',
      currentUserId: currentUser.id,
      producerType: producerType,
      directProducerCount: directProducerCount,
      complianceSchemeCount: complianceSchemeCount,
      // The caseworker "your tasks" list is active-focused: completed reviews
      // drop into a separate audit table, so the copy emphasises work to do.
      mineTabLabel: 'Your tasks',
      mineSummaryBase: 'submission{n_s} to action',
      mineCaptionText: 'Active submissions',
      mineEmptyText: 'You have no submissions to action.',
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      version: version
    }))
  })

  // ------------------------------------------
  // GET /allocation/basic-user/certificate-details
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/basic-user/certificate-details', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    var orgId = req.query.orgId
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/basic-user/certificates')
    }

    // The submission a cancellation leaves owing has no record of its own, so
    // overlay it — otherwise the row that linked here says Not submitted and
    // the page it opens says Cancelled. Same view main/ shows.
    if (req.query.resubmissionView === 'not-submitted') {
      cert = cocUtils.applyOwedSubmissionView(cert)
    }

    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
    var isMine = cert.allocatedTo === currentUser.id
    var isUnallocated = !cert.allocatedTo

    // One-time accept / cancel banners after the allocation accept/cancel flow.
    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] === orgId
    var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS] === orgId
    if (acceptSuccess) delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    if (cancelSuccess) delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]

    res.render(version + '/certificates-of-compliance/allocation/basic-user/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      isMonitoring: isMonitoring,
      isMine: isMine,
      isUnallocated: isUnallocated,
      acceptSuccess: acceptSuccess,
      cancelSuccess: cancelSuccess,
      journeyBase: '/' + version + '/certificates-of-compliance/allocation/basic-user',
      previousCertificates: buildPreviousCertificates(cert),
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      comments: getCommentsFor(req, orgId),
      activity: buildActivityFor(req, orgId, cert, submissionUrlsFor(cert, journeyBaseFor('basic-user'))),
      activityLabels: activityLabelsFor(cert),
      commentError: takeCommentError(req),
      isTeamLead: false,
      addCommentUrl: '/' + version + '/certificates-of-compliance/allocation/basic-user/add-comment',
      version: version
    })
  })

  // ------------------------------------------
  // POST /allocation/basic-user/add-comment
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/basic-user/add-comment', function (req, res) {
    var orgId = req.body.orgId
    var text = req.body['comment-text']
    var currentUser = req.session.data['currentUser'] || {}
    var detailsUrl = '/' + version + '/certificates-of-compliance/allocation/basic-user/certificate-details?orgId=' + encodeURIComponent(orgId)
    if (!text || !text.trim()) {
      req.session.data[SESSION_KEYS.COMMENT_ERROR] = true
      return res.redirect(detailsUrl + '#case-notes')
    }
    addCommentForUser(req, orgId, text, currentUser)
    res.redirect(detailsUrl + '#case-notes')
  })

  // ------------------------------------------
  // GET /allocation/examples/submission-history
  // Component preview — renders ONLY the submission history (activity)
  // component, with no page chrome. Embedded by the docs patterns library.
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/examples/submission-history', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    var orgId = req.query.orgId || '100105'
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return res.status(404).send('Example certificate not found')
    }

    res.render(version + '/certificates-of-compliance/allocation/examples/submission-history', {
      cert: cert,
      activity: buildActivityFor(req, orgId, cert, submissionUrlsFor(cert, journeyBaseFor('admin-user'))),
      activityLabels: activityLabelsFor(cert),
      isTeamLead: false,
      addCommentUrl: '/' + version + '/certificates-of-compliance/allocation/examples/submission-history-add-comment',
      version: version
    })
  })

  // POST companion — adds a note then returns to the component preview.
  router.post('/certificates-of-compliance/allocation/examples/submission-history-add-comment', function (req, res) {
    var orgId = req.body.orgId
    var text = req.body['comment-text']
    var currentUser = req.session.data['currentUser'] || {}
    addCommentForUser(req, orgId, text, currentUser)
    res.redirect('/' + version + '/certificates-of-compliance/allocation/examples/submission-history?orgId=' + encodeURIComponent(orgId) + '#case-notes')
  })

  // ------------------------------------------
  // GET /allocation/examples/donut-chart
  // Component preview — the report's ring and its figures table, with no page
  // chrome. Renders the live includes against the live report view model, so
  // the preview cannot drift from the real page. Embedded by the docs
  // implementation library.
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/examples/donut-chart', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    res.render(version + '/certificates-of-compliance/allocation/examples/donut-chart', {
      report: buildAdminReport(req),
      version: version
    })
  })

  // ------------------------------------------
  // GET /allocation/examples/team-lead-overview
  // Component preview — renders ONLY the team-lead workload overview panel
  // (the live allocation-panel-block--allocation-first), with no page chrome.
  // Embedded by the docs patterns library. Reuses the live team-lead data
  // renderer, so the preview cannot drift from the real page: myAllocation and
  // the per-column totals the panel needs are built there, not here.
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/examples/team-lead-overview', function (req, res) {
    renderTeamLeadCerts(req, res, version + '/certificates-of-compliance/allocation/examples/team-lead-overview')
  })

  // ------------------------------------------
  // GET /allocation/examples/team-lead-list
  // Component preview — renders ONLY the team-lead tabbed submissions panel
  // (submissions-tabs--allocation.njk) with the multi-select Assign / Unassign
  // actions, no page chrome. Reuses the live team-lead data renderer so every
  // tab carries real data. Embedded by the docs patterns library to show the
  // Unassign action.
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/examples/team-lead-list', function (req, res) {
    renderTeamLeadCerts(req, res, version + '/certificates-of-compliance/allocation/examples/team-lead-list')
  })

  // ------------------------------------------
  // GET /allocation/examples/assignment?part=bulk-assign|self-assign|unassign
  // Component preview — renders ONE focused allocation assignment panel
  // (the real multi-select table component) with no page chrome. Each
  // "part" is a granular allocation action. Embedded by the docs patterns
  // library.
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/examples/assignment', function (req, res) {
    var part = req.query.part || 'bulk-assign'
    applyPersonaForJourney(req, part === 'self-assign' ? 'caseworker' : 'team-lead')
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    // Focused dataset: a handful of pending direct-producer submissions.
    var pending = allCerts.filter(function (c) {
      return c.type === 'direct-producer' &&
        c.submissionStatus !== 'Not submitted' && c.submissionStatus !== 'Late' &&
        c.reviewStatus === 'Pending'
    })

    var rows
    if (part === 'unassign') {
      // Assigned cases — so the "Assigned to" names show and rows can be unassigned.
      rows = pending.filter(function (c) { return c.allocatedTo }).slice(0, 6)
    } else {
      // Unassigned cases — for bulk assign and self assign.
      rows = pending.filter(function (c) { return !c.allocatedTo }).slice(0, 6)
    }

    // The preview renders the real table component, so it needs the same tab
    // shape the live lists build — one pending tab holding the focused rows.
    var previewTabs = listView.buildTabs(
      WF.tabs.filter(function (t) { return t.id === 'pending' }),
      WF.columnsFor('direct-producer'),
      { pendingTab: { data: rows, count: rows.length } }
    )

    res.render(version + '/certificates-of-compliance/allocation/examples/assignment', {
      part: part,
      wf: WF,
      listTabs: previewTabs,
      currentUserId: currentUser.id,
      version: version
    })
  })

  // POST companion — the preview buttons are visual affordances; this just
  // returns to the same component preview (the full flow lives on the real
  // allocation pages, linked from the doc's "Open in new tab").
  router.post('/certificates-of-compliance/allocation/examples/assignment-action', function (req, res) {
    var part = req.query.part || 'bulk-assign'
    res.redirect('/' + version + '/certificates-of-compliance/allocation/examples/assignment?part=' + encodeURIComponent(part))
  })

  // ------------------------------------------
  // Caseworker self-allocation removed — allocation is now managed by the team
  // lead. The former POST /caseworker/assign-to-me and GET /caseworker/assign-self
  // handlers (and the list's "Assign to me" controls) have been retired.
  // ------------------------------------------
  // ACCEPT / CANCEL JOURNEY (EA caseworker)
  // ------------------------------------------
  // Replicates the main accept/cancel flows under the allocation route prefix
  // so the back/forward navigation stays inside the allocation experience.
  // Underlying state writes (STATUS_OVERRIDES) match the main shape so the
  // case shows the same status on either page.

  router.get('/certificates-of-compliance/allocation/basic-user/accept-certificate', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    var orgId = req.query.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) return res.redirect('/' + version + '/certificates-of-compliance/allocation/basic-user/certificates')
    res.render(version + '/certificates-of-compliance/allocation/accept-certificate', {
      cert: cert,
      orgId: cert.orgId,
      journeyBase: '/' + version + '/certificates-of-compliance/allocation/basic-user',
      version: version
    })
  })

  router.post('/certificates-of-compliance/allocation/basic-user/accept-certificate', function (req, res) {
    var orgId = req.body.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/basic-user/certificates')
    }
    var choice = req.body['confirm-accept']
    if (choice !== 'yes' && choice !== 'no') {
      var docTypeLower = cert.type === 'compliance-scheme' ? 'statement' : 'certificate'
      var errText = 'Select yes or no'
      return res.render(version + '/certificates-of-compliance/allocation/accept-certificate', {
        cert: cert,
        orgId: cert.orgId,
        journeyBase: '/' + version + '/certificates-of-compliance/allocation/basic-user',
        version: version,
        errors: {
          summary: [{ text: errText, href: '#confirm-accept' }],
          confirmAccept: { text: errText }
        }
      })
    }
    if (choice !== 'yes') {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/basic-user/certificate-details?orgId=' + encodeURIComponent(orgId))
    }
    applyAcceptOverride(req, orgId)
    req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] = orgId
    res.redirect('/' + version + '/certificates-of-compliance/allocation/basic-user/certificate-details?orgId=' + encodeURIComponent(orgId))
  })

  router.get('/certificates-of-compliance/allocation/basic-user/cancel-certificate', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    var orgId = req.query.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) return res.redirect('/' + version + '/certificates-of-compliance/allocation/basic-user/certificates')
    res.render(version + '/certificates-of-compliance/allocation/cancel-certificate', {
      cert: cert,
      orgId: cert.orgId,
      journeyBase: '/' + version + '/certificates-of-compliance/allocation/basic-user',
      version: version
    })
  })

  router.post('/certificates-of-compliance/allocation/basic-user/cancel-certificate', function (req, res) {
    var orgId = req.body.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/basic-user/certificates')
    }
    var reason = req.body['cancel-reason']
    var validReasons = Object.keys(CANCEL_REASON_TEMPLATES)
    if (!reason || validReasons.indexOf(reason) === -1) {
      return res.render(version + '/certificates-of-compliance/allocation/cancel-certificate', {
        cert: cert,
        orgId: cert.orgId,
        journeyBase: '/' + version + '/certificates-of-compliance/allocation/basic-user',
        version: version,
        errors: {
          summary: [{ text: 'Select why you are cancelling this certificate', href: '#cancel-reason' }],
          cancelReason: { text: 'Select why you are cancelling this certificate' }
        }
      })
    }
    req.session.data[SESSION_KEYS.CANCEL_REASON] = reason
    res.redirect('/' + version + '/certificates-of-compliance/allocation/basic-user/cancel-certificate-check?orgId=' + encodeURIComponent(orgId))
  })

  router.get('/certificates-of-compliance/allocation/basic-user/cancel-certificate-check', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    var orgId = req.query.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) return res.redirect('/' + version + '/certificates-of-compliance/allocation/basic-user/certificates')
    var reasonKey = req.session.data[SESSION_KEYS.CANCEL_REASON] || 'incorrect-signer'
    var template = CANCEL_REASON_TEMPLATES[reasonKey] || CANCEL_REASON_TEMPLATES['incorrect-signer']
    res.render(version + '/certificates-of-compliance/allocation/cancel-certificate-check', {
      cert: cert,
      orgId: cert.orgId,
      reasonKey: reasonKey,
      reasonLabel: template.label,
      reasonNote: fillReasonTokens(template.note, cert),
      reasonNote2: fillReasonTokens(template.note2, cert),
      journeyBase: '/' + version + '/certificates-of-compliance/allocation/basic-user',
      version: version
    })
  })

  // GET /allocation/basic-user/cancel-certificate-email-preview — read-only
  // preview of the cancellation email surfaced from the check page so the
  // caseworker can see what the producer will receive before confirming.
  router.get('/certificates-of-compliance/allocation/basic-user/cancel-certificate-email-preview', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    var orgId = req.query.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) return res.redirect('/' + version + '/certificates-of-compliance/allocation/basic-user/certificates')
    // Allow ?reason=<key> to override session so the index can deep-link
    // directly to a specific template variant for demo purposes.
    var reasonKey = req.query.reason || req.session.data[SESSION_KEYS.CANCEL_REASON] || 'incorrect-signer'
    var template = CANCEL_REASON_TEMPLATES[reasonKey] || CANCEL_REASON_TEMPLATES['incorrect-signer']
    res.render(version + '/certificates-of-compliance/allocation/cancel-certificate-email-preview', {
      cert: cert,
      orgId: cert.orgId,
      reasonKey: reasonKey,
      reasonLabel: template.label,
      reasonNote: fillReasonTokens(template.note, cert),
      reasonNote2: fillReasonTokens(template.note2, cert),
      journeyBase: '/' + version + '/certificates-of-compliance/allocation/basic-user',
      version: version
    })
  })

  router.post('/certificates-of-compliance/allocation/basic-user/cancel-certificate-confirm', function (req, res) {
    var orgId = req.body.orgId
    if (!_findCertRaw(orgId)) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/basic-user/certificates')
    }
    var reasonKey = req.body['cancel-reason'] || req.session.data[SESSION_KEYS.CANCEL_REASON] || ''
    applyCancelOverride(req, orgId, reasonKey)
    // The re-submission returns to the pot for the team lead to re-allocate
    // rather than staying with the caseworker who cancelled it (the cancelled
    // submission itself stays on their Completed submissions table).
    returnCancelledCaseToPot(req, SESSION_KEYS.ALLOCATIONS, orgId)
    delete req.session.data[SESSION_KEYS.CANCEL_REASON]
    req.session.data[SESSION_KEYS.CANCEL_SUCCESS] = orgId
    res.redirect('/' + version + '/certificates-of-compliance/allocation/basic-user/certificate-details?orgId=' + encodeURIComponent(orgId))
  })

  // ============================================
  // DEVOLVED NATIONS — SELF-ORGANISING JOURNEY
  // ============================================
  //
  // A small devolved-regulator team (no team lead, ~40 cases) that self-
  // organises: members go through one combined list and assign work to
  // themselves, and can unassign their own cases (an edge case). No bulk
  // distribute, no team-lead dashboard. Reuses every caseworker building block
  // (list data, detail page, accept/cancel templates, the multi-select tabs
  // include); the differences are an independent allocation bag, a scoped
  // caseload, and a self-unassign action on the "Assigned to me" tab.

  var SO_BASE = '/' + version + '/certificates-of-compliance/allocation/self-organising'
  var SO_VIEW = version + '/certificates-of-compliance/allocation/self-organising'

  // ------------------------------------------
  // GET /allocation/self-organising/certificates
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/self-organising/certificates', function (req, res) {
    applyPersonaForJourney(req, 'self-organising')
    seedDevolvedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = getDevolvedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.DN_ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getDevolvedMembers())

    var data = buildListPageData(allCerts, currentUser.id, journeyBaseFor('self-organising'))
    var mineCerts = buildMineTab(allCerts, currentUser.id, currentUser.name)
    data.mineTab = { data: mineCerts, count: mineCerts.length }
    data.mineCount = mineCerts.length

    var search = buildSearchVars(req, allCerts, journeyBaseFor('self-organising'))

    var successBanner = req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    delete req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    var assignError = req.session.data[SESSION_KEYS.ASSIGN_ERROR]
    delete req.session.data[SESSION_KEYS.ASSIGN_ERROR]

    var listLocals = listView.buildListLocals(WF, data, {
      columns: WF.columnsFor('direct-producer'),
      searchColumns: WF.searchColumnsFor('direct-producer'),
      subNavValue: 'direct-producer',
      base: SO_BASE
    })

    res.render(SO_VIEW + '/certificates', Object.assign(data, search, listLocals, {
      activeTab: req.query.tab || 'mine',
      currentUserId: currentUser.id,
      // Single combined list — the caseload is scoped to one producer type so
      // the tabs include renders uniform columns.
      producerType: 'direct-producer',
      successBanner: successBanner,
      assignError: assignError,
      version: version
    }))
  })

  // ------------------------------------------
  // GET /allocation/self-organising/certificate-details
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/self-organising/certificate-details', function (req, res) {
    applyPersonaForJourney(req, 'self-organising')
    var orgId = req.query.orgId
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = getDevolvedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.DN_ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getDevolvedMembers())

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return res.redirect(SO_BASE + '/certificates')
    }

    // The submission a cancellation leaves owing has no record of its own, so
    // overlay it — otherwise the row that linked here says Not submitted and
    // the page it opens says Cancelled. Same view main/ shows.
    if (req.query.resubmissionView === 'not-submitted') {
      cert = cocUtils.applyOwedSubmissionView(cert)
    }

    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
    var isMine = cert.allocatedTo === currentUser.id
    var isUnallocated = !cert.allocatedTo

    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] === orgId
    var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS] === orgId
    if (acceptSuccess) delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    if (cancelSuccess) delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]

    res.render(SO_VIEW + '/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      isMonitoring: isMonitoring,
      isMine: isMine,
      isUnallocated: isUnallocated,
      acceptSuccess: acceptSuccess,
      cancelSuccess: cancelSuccess,
      journeyBase: SO_BASE,
      previousCertificates: buildPreviousCertificates(cert),
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      comments: getCommentsFor(req, orgId),
      activity: buildActivityFor(req, orgId, cert, submissionUrlsFor(cert, journeyBaseFor('self-organising'))),
      activityLabels: activityLabelsFor(cert),
      isTeamLead: false,
      addCommentUrl: SO_BASE + '/add-comment',
      version: version
    })
  })

  // ------------------------------------------
  // POST /allocation/self-organising/add-comment
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/self-organising/add-comment', function (req, res) {
    var orgId = req.body.orgId
    addCommentForUser(req, orgId, req.body['comment-text'], req.session.data['currentUser'] || {})
    res.redirect(SO_BASE + '/certificate-details?orgId=' + encodeURIComponent(orgId) + '#case-notes')
  })

  // ------------------------------------------
  // POST /allocation/self-organising/assign-to-me
  // Multi-select self-assign from the Pending tab. Mirrors the caseworker
  // action but writes the devolved bag.
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/self-organising/assign-to-me', function (req, res) {
    var currentUser = req.session.data['currentUser'] || {}
    if (!currentUser.id) {
      return res.redirect('/')
    }
    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]
    selected = selected.filter(function (v) { return v && v !== '_unchecked' })
    var listUrl = SO_BASE + '/certificates?tab=pending'

    // Nothing selected.
    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign-me', problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Block if any selected case is already assigned. Distinguish cases already
    // assigned to the user themselves from cases a teammate holds (they must
    // unassign it first). Mirrors the team-lead assign-to-me validation.
    var allocations = req.session.data[SESSION_KEYS.DN_ALLOCATIONS] || {}
    var assignedToOther = selected.filter(function (orgId) { return allocations[orgId] && allocations[orgId] !== currentUser.id })
    var assignedToSelf = selected.filter(function (orgId) { return allocations[orgId] === currentUser.id })
    if (assignedToOther.length > 0 || assignedToSelf.length > 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = {
        action: 'assign-me',
        problem: 'already-assigned',
        count: assignedToOther.length + assignedToSelf.length,
        reason: assignedToOther.length > 0 ? 'other' : 'self'
      }
      return res.redirect(listUrl)
    }

    var assigned = 0
    selected.forEach(function (orgId) { allocations[orgId] = currentUser.id; assigned++ })
    req.session.data[SESSION_KEYS.DN_ALLOCATIONS] = allocations
    if (assigned > 0) {
      req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'self-assign', count: assigned }
    }
    res.redirect(listUrl)
  })

  // ------------------------------------------
  // POST /allocation/self-organising/unassign-self
  // Self-unassign from the "Assigned to me" tab (edge case). No reason — it's
  // the user's own work — so this skips the team-lead reason screen.
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/self-organising/unassign-self', function (req, res) {
    var currentUser = req.session.data['currentUser'] || {}
    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]
    selected = selected.filter(function (v) { return v && v !== '_unchecked' })
    var listUrl = SO_BASE + '/certificates?tab=mine'

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Only the user's own assigned cases can be unassigned. If none of the
    // selection is theirs to unassign, surface the already-unassigned message
    // (mirrors the team-lead unassign validation).
    var allocations = req.session.data[SESSION_KEYS.DN_ALLOCATIONS] || {}
    var assignable = selected.filter(function (orgId) { return allocations[orgId] === currentUser.id })
    if (assignable.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'already-unassigned', count: selected.length }
      return res.redirect(listUrl)
    }

    var unassigned = 0
    assignable.forEach(function (orgId) {
      delete allocations[orgId]
      recordUnassignEvent(req, orgId, currentUser.name)
      unassigned++
    })
    req.session.data[SESSION_KEYS.DN_ALLOCATIONS] = allocations
    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'unassign', count: unassigned }
    res.redirect(listUrl)
  })

  // ------------------------------------------
  // ACCEPT / CANCEL JOURNEY (self-organising)
  // ------------------------------------------
  // Same flow and templates as the caseworker accept/cancel, routed through the
  // self-organising base so back/forward stays in this journey. Underlying
  // state (STATUS_OVERRIDES) is shared, so a case reads the same on every page.

  router.get('/certificates-of-compliance/allocation/self-organising/accept-certificate', function (req, res) {
    applyPersonaForJourney(req, 'self-organising')
    var cert = _findCertRaw(req.query.orgId)
    if (!cert) return res.redirect(SO_BASE + '/certificates')
    res.render(version + '/certificates-of-compliance/allocation/accept-certificate', {
      cert: cert, orgId: cert.orgId, journeyBase: SO_BASE, version: version
    })
  })

  router.post('/certificates-of-compliance/allocation/self-organising/accept-certificate', function (req, res) {
    var orgId = req.body.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) return res.redirect(SO_BASE + '/certificates')
    var choice = req.body['confirm-accept']
    if (choice !== 'yes' && choice !== 'no') {
      var errText = 'Select yes or no'
      return res.render(version + '/certificates-of-compliance/allocation/accept-certificate', {
        cert: cert, orgId: cert.orgId, journeyBase: SO_BASE, version: version,
        errors: {
          summary: [{ text: errText, href: '#confirm-accept' }],
          confirmAccept: { text: errText }
        }
      })
    }
    if (choice !== 'yes') {
      return res.redirect(SO_BASE + '/certificate-details?orgId=' + encodeURIComponent(orgId))
    }
    applyAcceptOverride(req, orgId)
    req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] = orgId
    res.redirect(SO_BASE + '/certificate-details?orgId=' + encodeURIComponent(orgId))
  })

  router.get('/certificates-of-compliance/allocation/self-organising/cancel-certificate', function (req, res) {
    applyPersonaForJourney(req, 'self-organising')
    var cert = _findCertRaw(req.query.orgId)
    if (!cert) return res.redirect(SO_BASE + '/certificates')
    res.render(version + '/certificates-of-compliance/allocation/cancel-certificate', {
      cert: cert, orgId: cert.orgId, journeyBase: SO_BASE, version: version
    })
  })

  router.post('/certificates-of-compliance/allocation/self-organising/cancel-certificate', function (req, res) {
    var orgId = req.body.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) return res.redirect(SO_BASE + '/certificates')
    var reason = req.body['cancel-reason']
    var validReasons = Object.keys(CANCEL_REASON_TEMPLATES)
    if (!reason || validReasons.indexOf(reason) === -1) {
      return res.render(version + '/certificates-of-compliance/allocation/cancel-certificate', {
        cert: cert, orgId: cert.orgId, journeyBase: SO_BASE, version: version,
        errors: {
          summary: [{ text: 'Select why you are cancelling this certificate', href: '#cancel-reason' }],
          cancelReason: { text: 'Select why you are cancelling this certificate' }
        }
      })
    }
    req.session.data[SESSION_KEYS.CANCEL_REASON] = reason
    res.redirect(SO_BASE + '/cancel-certificate-check?orgId=' + encodeURIComponent(orgId))
  })

  router.get('/certificates-of-compliance/allocation/self-organising/cancel-certificate-check', function (req, res) {
    applyPersonaForJourney(req, 'self-organising')
    var cert = _findCertRaw(req.query.orgId)
    if (!cert) return res.redirect(SO_BASE + '/certificates')
    var reasonKey = req.session.data[SESSION_KEYS.CANCEL_REASON] || 'incorrect-signer'
    var template = CANCEL_REASON_TEMPLATES[reasonKey] || CANCEL_REASON_TEMPLATES['incorrect-signer']
    res.render(version + '/certificates-of-compliance/allocation/cancel-certificate-check', {
      cert: cert, orgId: cert.orgId, reasonKey: reasonKey, reasonLabel: template.label,
      reasonNote: fillReasonTokens(template.note, cert),
      reasonNote2: fillReasonTokens(template.note2, cert),
      journeyBase: SO_BASE, version: version
    })
  })

  router.get('/certificates-of-compliance/allocation/self-organising/cancel-certificate-email-preview', function (req, res) {
    applyPersonaForJourney(req, 'self-organising')
    var cert = _findCertRaw(req.query.orgId)
    if (!cert) return res.redirect(SO_BASE + '/certificates')
    var reasonKey = req.query.reason || req.session.data[SESSION_KEYS.CANCEL_REASON] || 'incorrect-signer'
    var template = CANCEL_REASON_TEMPLATES[reasonKey] || CANCEL_REASON_TEMPLATES['incorrect-signer']
    res.render(version + '/certificates-of-compliance/allocation/cancel-certificate-email-preview', {
      cert: cert, orgId: cert.orgId, reasonKey: reasonKey, reasonLabel: template.label,
      reasonNote: fillReasonTokens(template.note, cert),
      reasonNote2: fillReasonTokens(template.note2, cert),
      journeyBase: SO_BASE, version: version
    })
  })

  router.post('/certificates-of-compliance/allocation/self-organising/cancel-certificate-confirm', function (req, res) {
    var orgId = req.body.orgId
    if (!_findCertRaw(orgId)) return res.redirect(SO_BASE + '/certificates')
    var reasonKey = req.body['cancel-reason'] || req.session.data[SESSION_KEYS.CANCEL_REASON] || ''
    applyCancelOverride(req, orgId, reasonKey)
    // The re-submission returns to the shared pool for anyone on the team to
    // pick up, rather than staying with the person who cancelled it.
    returnCancelledCaseToPot(req, SESSION_KEYS.DN_ALLOCATIONS, orgId)
    delete req.session.data[SESSION_KEYS.CANCEL_REASON]
    req.session.data[SESSION_KEYS.CANCEL_SUCCESS] = orgId
    res.redirect(SO_BASE + '/certificate-details?orgId=' + encodeURIComponent(orgId))
  })


  // ============================================
  // DEVOLVED NATIONS — ALLOCATE-BY-PREASSIGNED-LIST JOURNEY
  // ============================================
  //
  // Same small devolved team as the self-organising journey, but a self-service
  // allocation model. Rather than a central person distributing the work, each
  // member opens the page and claims their own producers from a shared pool at
  // the start of the year. A claimed producer leaves the pool for everyone
  // else; unassigning one returns it to the pool. Each member then works their
  // own tab-less queue, where completed work stays put (only its status
  // changes). Reuses the caseworker/self-organising detail + accept/cancel
  // building blocks; the differences are the claim page, an independent
  // allocation bag (PA_ALLOCATIONS), and a single tab-less queue.

  var PA_BASE = '/' + version + '/certificates-of-compliance/allocation/preassigned'
  var PA_VIEW = version + '/certificates-of-compliance/allocation/preassigned'

  // ------------------------------------------
  // GET /allocation/preassigned/certificates
  // The signed-in member's queue — the producers they have claimed, sorted
  // Pending (oldest first) → Not submitted → Accepted → Cancelled. Always
  // offers an "Assign producers" button to claim more from the pool.
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/preassigned/certificates', function (req, res) {
    applyPersonaForJourney(req, 'allocate-by-preassigned-list')
    seedPreassignedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = getPreassignedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.PA_ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getPreassignedCaseworkers())

    // The signed-in caseworker's own producers, across all statuses.
    var mine = buildMineTab(allCerts, currentUser.id, currentUser.name)

    // A cancelled certificate becomes history and the producer owes a fresh one —
    // swap it for a spawned "Not submitted" record so the producer still shows as
    // owing a certificate. The regulator waits on the producer, so it is no action.
    var spawned = []
    mine.forEach(function (row) {
      if (row.displayStatus === 'Cancelled') spawned.push(spawnNotSubmittedFor(row))
    })
    mine = mine.filter(function (row) { return row.displayStatus !== 'Cancelled' })
    if (spawned.length > 0) mine = mine.concat(spawned)

    // Split the caseload by whether the producer has a submission to action.
    // "Needs attention" is one row per outstanding submission, across all four
    // processes (so a producer with two outstanding submissions appears twice).
    // Producers with nothing outstanding fall into "No action needed".
    var needsAttention = []
    var noAction = []
    mine.forEach(function (cert) {
      var outstanding = buildOutstandingSubmissionsForOrg(cert)
      if (outstanding.length > 0) {
        outstanding.forEach(function (sub) {
          needsAttention.push({ orgId: cert.orgId, orgName: cert.orgName, type: sub.type, period: sub.period })
        })
      } else {
        noAction.push({
          orgId: cert.orgId,
          orgName: cert.orgName,
          displayStatus: cert.displayStatus,
          displayStatusClass: cert.displayStatusClass,
          isNewObligation: cert.isNewObligation
        })
      }
    })

    // Keep a producer's rows together (A→Z), then group by submission type.
    needsAttention.sort(function (a, b) {
      return a.orgName.localeCompare(b.orgName) || a.type.localeCompare(b.type)
    })
    noAction.sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

    var needsAttentionProducers = {}
    needsAttention.forEach(function (r) { needsAttentionProducers[r.orgId] = true })

    res.render(PA_VIEW + '/certificates', {
      needsAttention: needsAttention,
      needsAttentionProducerCount: Object.keys(needsAttentionProducers).length,
      noAction: noAction,
      producerCount: mine.length,
      currentUser: currentUser,
      version: version
    })
  })

  // ------------------------------------------
  // CENTRAL ASSIGNMENT — coordinator journey (Wales regulator)
  //   1. /allocate               choose a caseworker
  //   2. /allocate/producers     choose the producers to assign to them
  //   3. /allocate/check         check your answers
  //   4. /allocate/confirmation  confirmation + assign more to another person
  // Regulators allocate within their own nation, so the caseworker options are
  // Wales-only (getPreassignedCaseworkers). One sticky allocation per producer,
  // for the whole scheme year and across every process.
  // ------------------------------------------

  // STEP 1 — GET /allocate: choose the caseworker to assign producers to.
  // START — GET /allocation/preassigned: regulator index landing for this
  // journey. Re-uses the regulator index and links into the assign flow.
  router.get('/certificates-of-compliance/allocation/preassigned', function (req, res) {
    applyPersonaForJourney(req, 'preassigned-coordinator')
    res.render(PA_VIEW + '/index', Object.assign({
      currentUser: req.session.data['currentUser'] || {},
      version: version,
      pagePath: PA_BASE,
      showManageAccount: true
    }, buildProducerSearch(req)))
  })

  router.get('/certificates-of-compliance/allocation/preassigned/allocate', function (req, res) {
    applyPersonaForJourney(req, 'preassigned-coordinator')
    seedPreassignedAllocationsIfEmpty(req)
    var assignError = req.session.data[SESSION_KEYS.ASSIGN_ERROR]
    delete req.session.data[SESSION_KEYS.ASSIGN_ERROR]

    res.render(PA_VIEW + '/allocate', {
      caseworkers: getPreassignedCaseworkers(),
      assignTo: req.session.data[SESSION_KEYS.PA_ASSIGN_TO] || null,
      currentUser: req.session.data['currentUser'] || {},
      assignError: assignError,
      version: version
    })
  })

  // STEP 1 — POST /allocate: store the chosen caseworker, go to the producer list.
  router.post('/certificates-of-compliance/allocation/preassigned/allocate', function (req, res) {
    var caseworkerId = req.body['assign-to']
    if (caseworkerId === '_unchecked') caseworkerId = null
    var caseworker = getPreassignedCaseworkerById(caseworkerId)
    if (!caseworker) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign', problem: 'no-caseworker' }
      return res.redirect(PA_BASE + '/allocate')
    }
    req.session.data[SESSION_KEYS.PA_ASSIGN_TO] = caseworkerId
    // Fresh person → fresh producer selection.
    delete req.session.data[SESSION_KEYS.PA_ASSIGN_SELECTION]
    res.redirect(PA_BASE + '/allocate/producers')
  })

  // STEP 2 — GET /allocate/producers: choose the producers to assign to them.
  router.get('/certificates-of-compliance/allocation/preassigned/allocate/producers', function (req, res) {
    applyPersonaForJourney(req, 'preassigned-coordinator')
    seedPreassignedAllocationsIfEmpty(req)
    var caseworker = getPreassignedCaseworkerById(req.session.data[SESSION_KEYS.PA_ASSIGN_TO])
    if (!caseworker) return res.redirect(PA_BASE + '/allocate')

    var allCerts = getPreassignedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.PA_ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getPreassignedCaseworkers())

    // Every producer, sorted A→Z, with its current caseworker. Allocation spans
    // all processes, so submission status isn't shown — only who holds it.
    var producers = allCerts.slice().sort(function (a, b) {
      return a.orgName.localeCompare(b.orgName)
    })

    var assignError = req.session.data[SESSION_KEYS.ASSIGN_ERROR]
    delete req.session.data[SESSION_KEYS.ASSIGN_ERROR]

    res.render(PA_VIEW + '/allocate-producers', {
      producers: producers,
      caseworker: caseworker,
      selection: req.session.data[SESSION_KEYS.PA_ASSIGN_SELECTION] || [],
      unassignedCount: producers.filter(function (c) { return !c.allocatedTo }).length,
      currentUser: req.session.data['currentUser'] || {},
      assignError: assignError,
      version: version
    })
  })

  // STEP 2 — POST /allocate/producers: store the selection, go to check answers.
  router.post('/certificates-of-compliance/allocation/preassigned/allocate/producers', function (req, res) {
    if (!getPreassignedCaseworkerById(req.session.data[SESSION_KEYS.PA_ASSIGN_TO])) {
      return res.redirect(PA_BASE + '/allocate')
    }
    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]
    selected = selected.filter(function (v) { return v && v !== '_unchecked' })

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign', problem: 'empty' }
      return res.redirect(PA_BASE + '/allocate/producers')
    }
    req.session.data[SESSION_KEYS.PA_ASSIGN_SELECTION] = selected
    res.redirect(PA_BASE + '/allocate/check')
  })

  // STEP 3 — GET /allocate/check: check your answers before assigning.
  router.get('/certificates-of-compliance/allocation/preassigned/allocate/check', function (req, res) {
    applyPersonaForJourney(req, 'preassigned-coordinator')
    var caseworker = getPreassignedCaseworkerById(req.session.data[SESSION_KEYS.PA_ASSIGN_TO])
    var selection = req.session.data[SESSION_KEYS.PA_ASSIGN_SELECTION] || []
    if (!caseworker) return res.redirect(PA_BASE + '/allocate')
    if (selection.length === 0) return res.redirect(PA_BASE + '/allocate/producers')

    var certById = {}
    getPreassignedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
      .forEach(function (c) { certById[c.orgId] = c })
    var selectedProducers = selection.map(function (orgId) {
      return { orgId: orgId, orgName: certById[orgId] ? certById[orgId].orgName : orgId }
    }).sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

    res.render(PA_VIEW + '/allocate-check', {
      caseworker: caseworker,
      selectedProducers: selectedProducers,
      currentUser: req.session.data['currentUser'] || {},
      version: version
    })
  })

  // STEP 3 — POST /allocate/check: write the allocations, go to confirmation.
  router.post('/certificates-of-compliance/allocation/preassigned/allocate/check', function (req, res) {
    var caseworker = getPreassignedCaseworkerById(req.session.data[SESSION_KEYS.PA_ASSIGN_TO])
    var selection = req.session.data[SESSION_KEYS.PA_ASSIGN_SELECTION] || []
    if (!caseworker || selection.length === 0) return res.redirect(PA_BASE + '/allocate')

    var allocations = req.session.data[SESSION_KEYS.PA_ALLOCATIONS] || {}
    selection.forEach(function (orgId) { allocations[orgId] = caseworker.id })
    req.session.data[SESSION_KEYS.PA_ALLOCATIONS] = allocations

    req.session.data[SESSION_KEYS.PA_ASSIGN_CONFIRMATION] = { count: selection.length, memberName: caseworker.name }
    delete req.session.data[SESSION_KEYS.PA_ASSIGN_TO]
    delete req.session.data[SESSION_KEYS.PA_ASSIGN_SELECTION]
    res.redirect(PA_BASE + '/allocate/confirmation')
  })

  // STEP 4 — GET /allocate/confirmation: confirmation + assign more.
  router.get('/certificates-of-compliance/allocation/preassigned/allocate/confirmation', function (req, res) {
    applyPersonaForJourney(req, 'preassigned-coordinator')
    var confirmation = req.session.data[SESSION_KEYS.PA_ASSIGN_CONFIRMATION]
    delete req.session.data[SESSION_KEYS.PA_ASSIGN_CONFIRMATION]
    if (!confirmation) return res.redirect(PA_BASE + '/allocate')

    res.render(PA_VIEW + '/allocate-confirmation', {
      confirmation: confirmation,
      currentUser: req.session.data['currentUser'] || {},
      version: version
    })
  })

  // ------------------------------------------
  // POST /allocation/preassigned/unassign
  // Return selected producers to the shared pool. Every queue row is selectable,
  // but accepted work stays on the queue — trying to unassign it is blocked with
  // a validation message rather than hidden. (Cancelled submissions no longer
  // appear on the queue; the spawned not-submitted resubmission can be
  // unassigned like any other in-flight work.)
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/preassigned/unassign', function (req, res) {
    var currentUser = req.session.data['currentUser'] || {}
    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]
    selected = selected.filter(function (v) { return v && v !== '_unchecked' })

    var listUrl = PA_BASE + '/certificates'
    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Block the action if any selection is an accepted submission — those stay
    // on the queue. A cancelled producer's only visible row is the spawned
    // not-submitted resubmission, which is in-flight work and can be unassigned.
    // Look the status up from the override-applied cert pool.
    var certs = getPreassignedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var certById = {}
    certs.forEach(function (c) { certById[c.orgId] = c })
    var blocked = selected.filter(function (orgId) {
      var c = certById[orgId]
      return c && c.reviewStatus === 'Accepted'
    })
    if (blocked.length > 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'completed', count: blocked.length }
      return res.redirect(listUrl)
    }

    var allocations = req.session.data[SESSION_KEYS.PA_ALLOCATIONS] || {}
    var removable = selected.filter(function (orgId) { return allocations[orgId] === currentUser.id })
    removable.forEach(function (orgId) { delete allocations[orgId] })
    req.session.data[SESSION_KEYS.PA_ALLOCATIONS] = allocations

    if (removable.length > 0) {
      req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'unassign', count: removable.length }
    }
    res.redirect(listUrl)
  })

  // ------------------------------------------
  // GET /allocation/preassigned/certificate-details
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/preassigned/certificate-details', function (req, res) {
    applyPersonaForJourney(req, 'allocate-by-preassigned-list')
    var orgId = req.query.orgId
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = getPreassignedScopedCerts(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.PA_ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getPreassignedCaseworkers())

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return res.redirect(PA_BASE + '/certificates')
    }

    // The submission a cancellation leaves owing has no record of its own, so
    // overlay it — otherwise the row that linked here says Not submitted and
    // the page it opens says Cancelled. Same view main/ shows.
    if (req.query.resubmissionView === 'not-submitted') {
      cert = cocUtils.applyOwedSubmissionView(cert)
    }

    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
    var isMine = cert.allocatedTo === currentUser.id

    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] === orgId
    var cancelSuccess = req.session.data[SESSION_KEYS.CANCEL_SUCCESS] === orgId
    if (acceptSuccess) delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    if (cancelSuccess) delete req.session.data[SESSION_KEYS.CANCEL_SUCCESS]

    res.render(PA_VIEW + '/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      isMonitoring: isMonitoring,
      isMine: isMine,
      acceptSuccess: acceptSuccess,
      cancelSuccess: cancelSuccess,
      journeyBase: PA_BASE,
      previousCertificates: buildPreviousCertificates(cert),
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      comments: getCommentsFor(req, orgId),
      activity: buildActivityFor(req, orgId, cert, submissionUrlsFor(cert, journeyBaseFor('preassigned'))),
      activityLabels: activityLabelsFor(cert),
      isTeamLead: false,
      addCommentUrl: PA_BASE + '/add-comment',
      version: version
    })
  })

  // ------------------------------------------
  // POST /allocation/preassigned/add-comment
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/preassigned/add-comment', function (req, res) {
    var orgId = req.body.orgId
    addCommentForUser(req, orgId, req.body['comment-text'], req.session.data['currentUser'] || {})
    res.redirect(PA_BASE + '/certificate-details?orgId=' + encodeURIComponent(orgId) + '#case-notes')
  })

  // ------------------------------------------
  // ACCEPT / CANCEL JOURNEY (allocate-by-preassigned-list)
  // ------------------------------------------
  // Same flow and templates as the caseworker accept/cancel, routed through the
  // preassigned base so back/forward stays in this journey. Underlying state
  // (STATUS_OVERRIDES) is shared, so a case reads the same on every page.

  router.get('/certificates-of-compliance/allocation/preassigned/accept-certificate', function (req, res) {
    applyPersonaForJourney(req, 'allocate-by-preassigned-list')
    var cert = _findCertRaw(req.query.orgId)
    if (!cert) return res.redirect(PA_BASE + '/certificates')
    res.render(version + '/certificates-of-compliance/allocation/accept-certificate', {
      cert: cert, orgId: cert.orgId, journeyBase: PA_BASE, version: version
    })
  })

  router.post('/certificates-of-compliance/allocation/preassigned/accept-certificate', function (req, res) {
    var orgId = req.body.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) return res.redirect(PA_BASE + '/certificates')
    var choice = req.body['confirm-accept']
    if (choice !== 'yes' && choice !== 'no') {
      var errText = 'Select yes or no'
      return res.render(version + '/certificates-of-compliance/allocation/accept-certificate', {
        cert: cert, orgId: cert.orgId, journeyBase: PA_BASE, version: version,
        errors: {
          summary: [{ text: errText, href: '#confirm-accept' }],
          confirmAccept: { text: errText }
        }
      })
    }
    if (choice !== 'yes') {
      return res.redirect(PA_BASE + '/certificate-details?orgId=' + encodeURIComponent(orgId))
    }
    applyAcceptOverride(req, orgId)
    req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] = orgId
    res.redirect(PA_BASE + '/certificate-details?orgId=' + encodeURIComponent(orgId))
  })

  router.get('/certificates-of-compliance/allocation/preassigned/cancel-certificate', function (req, res) {
    applyPersonaForJourney(req, 'allocate-by-preassigned-list')
    var cert = _findCertRaw(req.query.orgId)
    if (!cert) return res.redirect(PA_BASE + '/certificates')
    res.render(version + '/certificates-of-compliance/allocation/cancel-certificate', {
      cert: cert, orgId: cert.orgId, journeyBase: PA_BASE, version: version
    })
  })

  router.post('/certificates-of-compliance/allocation/preassigned/cancel-certificate', function (req, res) {
    var orgId = req.body.orgId
    var cert = _findCertRaw(orgId)
    if (!cert) return res.redirect(PA_BASE + '/certificates')
    var reason = req.body['cancel-reason']
    var validReasons = Object.keys(CANCEL_REASON_TEMPLATES)
    if (!reason || validReasons.indexOf(reason) === -1) {
      return res.render(version + '/certificates-of-compliance/allocation/cancel-certificate', {
        cert: cert, orgId: cert.orgId, journeyBase: PA_BASE, version: version,
        errors: {
          summary: [{ text: 'Select why you are cancelling this certificate', href: '#cancel-reason' }],
          cancelReason: { text: 'Select why you are cancelling this certificate' }
        }
      })
    }
    req.session.data[SESSION_KEYS.CANCEL_REASON] = reason
    res.redirect(PA_BASE + '/cancel-certificate-check?orgId=' + encodeURIComponent(orgId))
  })

  router.get('/certificates-of-compliance/allocation/preassigned/cancel-certificate-check', function (req, res) {
    applyPersonaForJourney(req, 'allocate-by-preassigned-list')
    var cert = _findCertRaw(req.query.orgId)
    if (!cert) return res.redirect(PA_BASE + '/certificates')
    var reasonKey = req.session.data[SESSION_KEYS.CANCEL_REASON] || 'incorrect-signer'
    var template = CANCEL_REASON_TEMPLATES[reasonKey] || CANCEL_REASON_TEMPLATES['incorrect-signer']
    res.render(version + '/certificates-of-compliance/allocation/cancel-certificate-check', {
      cert: cert, orgId: cert.orgId, reasonKey: reasonKey, reasonLabel: template.label,
      reasonNote: fillReasonTokens(template.note, cert),
      reasonNote2: fillReasonTokens(template.note2, cert),
      journeyBase: PA_BASE, version: version
    })
  })

  router.get('/certificates-of-compliance/allocation/preassigned/cancel-certificate-email-preview', function (req, res) {
    applyPersonaForJourney(req, 'allocate-by-preassigned-list')
    var cert = _findCertRaw(req.query.orgId)
    if (!cert) return res.redirect(PA_BASE + '/certificates')
    var reasonKey = req.query.reason || req.session.data[SESSION_KEYS.CANCEL_REASON] || 'incorrect-signer'
    var template = CANCEL_REASON_TEMPLATES[reasonKey] || CANCEL_REASON_TEMPLATES['incorrect-signer']
    res.render(version + '/certificates-of-compliance/allocation/cancel-certificate-email-preview', {
      cert: cert, orgId: cert.orgId, reasonKey: reasonKey, reasonLabel: template.label,
      reasonNote: fillReasonTokens(template.note, cert),
      reasonNote2: fillReasonTokens(template.note2, cert),
      journeyBase: PA_BASE, version: version
    })
  })

  router.post('/certificates-of-compliance/allocation/preassigned/cancel-certificate-confirm', function (req, res) {
    var orgId = req.body.orgId
    if (!_findCertRaw(orgId)) return res.redirect(PA_BASE + '/certificates')
    var reasonKey = req.body['cancel-reason'] || req.session.data[SESSION_KEYS.CANCEL_REASON] || ''
    applyCancelOverride(req, orgId, reasonKey)
    // The re-submission returns to the shared claim pool rather than staying
    // with the person who cancelled it.
    returnCancelledCaseToPot(req, SESSION_KEYS.PA_ALLOCATIONS, orgId)
    delete req.session.data[SESSION_KEYS.CANCEL_REASON]
    req.session.data[SESSION_KEYS.CANCEL_SUCCESS] = orgId
    res.redirect(PA_BASE + '/certificate-details?orgId=' + encodeURIComponent(orgId))
  })


  // ============================================
  // TEAM-LEAD DISTRIBUTE & ASSIGN (kept at original URLs, used by EA team lead)
  // ============================================

  // ------------------------------------------
  // GET /m3/distribute-settings
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/distribute-settings', function (req, res) {
    // Bulk assign is only reached from the admin-user panels, and the assign
    // list now includes the admin user themselves — so the persona has to be
    // settled before getAssignableMembers() reads currentUser.
    applyPersonaForJourney(req, 'team-lead')
    // Seed as the admin-user list page does — landing here directly otherwise
    // shows an unallocated team, and every Workload figure reads 0.
    seedAllocationsIfEmpty(req)
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    // Which producer-type team are we bulk assigning within? Each producer type
    // has its own caseworkers and its own pool. Remember it for the POST (which
    // has no query string) and the review step.
    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    req.session.data['m3-bulk-assign-producer-type'] = producerType
    var typeCerts = allCerts.filter(function (c) { return c.type === producerType })

    // Which submission-status pool are we bulk assigning? Remember it for the
    // POST (which has no query string) and for the review step.
    var status = normaliseBulkAssignStatus(req.query.status)
    req.session.data['m3-bulk-assign-status'] = status
    var statusCaption = status === 'not-submitted' ? 'Submissions not yet submitted' : 'Pending submissions'

    var unallocated = unallocatedForStatus(typeCerts, status)

    var members = getAssignableMembers(req, producerType)
    var workload = getWorkloadBreakdown(typeCerts, allocations, members)

    var teamMembers = members.map(function (m, i) {
      return {
        name: m.name,
        id: m.id,
        currentWorkload: workload[i] ? workload[i].totalAllocated : 0
      }
    })

    // One-shot error flag set by the POST when nothing was assigned.
    var distributeError = req.session.data['m3-distribute-error'] || false
    delete req.session.data['m3-distribute-error']

    res.render('v3/includes/allocation/distribute-settings.njk', {
      teamMembers: teamMembers,
      unallocatedCount: unallocated.length,
      unallocatedCerts: unallocated,
      statusCaption: statusCaption,
      distributeError: distributeError,
      producerType: producerType,
      formAction: '/' + version + '/certificates-of-compliance/allocation/distribute-settings',
      backHref: '/' + version + '/certificates-of-compliance/allocation/admin-user/certificates?producer-type=' + producerType + '&tab=pending',
      version: version
    })
  })

  // ------------------------------------------
  // POST /m3/distribute-settings
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/distribute-settings', function (req, res) {
    var producerType = req.session.data['m3-bulk-assign-producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var members = getAssignableMembers(req, producerType)
    var customCounts = {}
    for (var i = 0; i < members.length; i++) {
      customCounts[members[i].id] = parseInt(req.body['count-' + members[i].id], 10) || 0
    }

    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var status = normaliseBulkAssignStatus(req.session.data['m3-bulk-assign-status'])
    var settingsUrl = '/' + version + '/certificates-of-compliance/allocation/distribute-settings?status=' + status + '&producer-type=' + producerType

    var unallocatedOrgIds = unallocatedForStatus(allCerts.filter(function (c) { return c.type === producerType }), status)
      .map(function (c) { return c.orgId })
    var available = unallocatedOrgIds.length

    // Validate the entered counts before going to the review page:
    //  - nothing assigned (all 0): there's nothing to review
    //  - more than what's available: can't assign submissions that don't exist
    var totalToAssign = 0
    for (var id in customCounts) { totalToAssign += customCounts[id] }
    if (totalToAssign < 1) {
      req.session.data['m3-distribute-error'] = 'empty'
      return res.redirect(settingsUrl)
    }
    if (totalToAssign > available) {
      req.session.data['m3-distribute-error'] = 'too-many'
      return res.redirect(settingsUrl)
    }

    var proposed = distributeByCustomCounts(unallocatedOrgIds, members, customCounts)
    req.session.data[SESSION_KEYS.PROPOSED] = proposed
    req.session.data['m3-custom-counts'] = customCounts

    res.redirect('/' + version + '/certificates-of-compliance/allocation/distribute-review')
  })

  // ------------------------------------------
  // GET /m3/distribute-review
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/distribute-review', function (req, res) {
    var proposed = req.session.data[SESSION_KEYS.PROPOSED] || {}
    var customCounts = req.session.data['m3-custom-counts'] || {}
    var producerType = req.session.data['m3-bulk-assign-producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var members = getAssignableMembers(req, producerType)

    var reviewData = members.map(function (m) {
      return {
        name: m.name,
        casesToAssign: customCounts[m.id] || 0
      }
    })

    var totalToAssign = 0
    for (var i = 0; i < reviewData.length; i++) {
      totalToAssign += reviewData[i].casesToAssign
    }

    res.render('v3/includes/allocation/distribute-review.njk', {
      reviewData: reviewData,
      totalToAssign: totalToAssign,
      producerType: producerType,
      settingsHref: '/' + version + '/certificates-of-compliance/allocation/distribute-settings?producer-type=' + producerType,
      formAction: '/' + version + '/certificates-of-compliance/allocation/distribute-review',
      version: version
    })
  })

  // ------------------------------------------
  // POST /m3/distribute-review
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/distribute-review', function (req, res) {
    var proposed = req.session.data[SESSION_KEYS.PROPOSED] || {}
    var existing = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    Object.assign(existing, proposed)
    req.session.data[SESSION_KEYS.ALLOCATIONS] = existing

    var producerType = req.session.data['m3-bulk-assign-producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var count = Object.keys(proposed).length
    delete req.session.data[SESSION_KEYS.PROPOSED]
    delete req.session.data['m3-custom-counts']
    delete req.session.data['m3-bulk-assign-status']
    delete req.session.data['m3-bulk-assign-producer-type']

    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'distribute', count: count }
    res.redirect('/' + version + '/certificates-of-compliance/allocation/admin-user/certificates?producer-type=' + producerType + '&tab=pending')
  })

}


// ============================================
// EXPORT: caseworker's outstanding items for the basic-user homepage
// ============================================
//
// Returns the current user's active (outstanding) certificates of compliance,
// normalised to the shared homepage-item shape. Uses the basic-user allocation
// bag (SESSION_KEYS.ALLOCATIONS) and seeds it on first call so counts match the
// basic-user certificates page. Active = anything not yet Accepted or Cancelled.
function getCaseworkerActiveItems (req, currentUserId, ver) {
  if (!currentUserId) return []
  seedAllocationsIfEmpty(req)
  var toIso = function (value) {
    if (!value) return ''
    var d = new Date(value)
    if (isNaN(d.getTime())) return ''
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
  }
  var certs = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
  certs = addAllocationData(certs, req.session.data[SESSION_KEYS.ALLOCATIONS] || {}, getTeamMembers())
  return certs
    .filter(function (c) { return c.allocatedTo === currentUserId })
    .map(function (c) { return Object.assign({}, c, deriveDisplayStatus(c)) })
    .filter(function (c) { return c.displayStatus !== 'Accepted' && c.displayStatus !== 'Cancelled' })
    .map(function (c) {
      return {
        processKey: 'coc',
        process: 'Certificate of compliance',
        orgName: c.orgName,
        orgId: c.orgId || '',
        reference: '',
        subType: '',
        // Obligation columns mirror the basic-user certificates listing so the
        // CoC tab shows the same data: Recycling obligations + Percentage met.
        obligationStatus: c.obligationStatus,
        obligationPercent: c.obligationPercent,
        status: c.displayStatus,
        statusClass: c.displayStatusClass || '',
        dateLabel: c.submissionDate || '',
        dateIso: toIso(c.submissionDate),
        dateHeader: 'Date submitted',
        detailHref: '/' + ver + '/certificates-of-compliance/allocation/basic-user/certificate-details?orgId=' + encodeURIComponent(c.orgId)
      }
    })
}

module.exports = { registerM3AllocationRoutes, getCaseworkerActiveItems }
