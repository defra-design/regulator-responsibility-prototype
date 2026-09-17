// ============================================
// V3 MANAGE-ENROLMENT ALLOCATION ROUTES
// ============================================
//
// Applies the CoC allocation working model (iteration 2) to enrolment —
// approving the approved and delegated person applications on an account.
// Two persona journeys: team-lead (oversight + bulk distribute/assign) and
// caseworker (reviews the cases assigned to them). Both rendered against
// the EA compliance-schemes team.
//
// The work items are the person applications flattened from
// submissions.json persons[] — the same population and content as the v1
// approved-person-applications pages. Fully isolated from the other
// allocation features — own session keys (ap3-*), own status-override bag.
//
// Exports: registerManageEnrolmentAllocationRoutes
// ============================================

var teamConfig = require('../../data/team-config.json')
var version = 'v3'

var allSubmissions = require('../../data/submissions.json')

// Shared allocation view layer — the workflow's declared list shape, and the
// helpers that turn it into the rows and workload the shared components
// render. This journey draws its list table, search panel, sub-nav, allocation
// panel, assign and distribute screens, the reject screen and the activity
// timeline from app/views/v3/includes/allocation/, the same set the
// certificates journey uses, so the two cannot drift apart.
var workflows = require('../../lib/allocation-workflows')
var listView = require('../../lib/allocation-list-view')
var workloadLib = require('../../lib/allocation-workload')
var WF = workflows.caseworkingEnrolment

// The allocation pool is applications for approved and delegated people —
// the same records the v1 approved-person-applications list renders.
// Admin/Basic user person records belong to account management, not the
// enrolment approval journey, so they are excluded.
var APPLICATION_TYPE_LABELS = ['Approved person', 'Delegated person']

var SESSION_KEYS = {
  ALLOCATIONS: 'ap3-allocations',
  PROPOSED: 'ap3-proposed-allocations',
  SUCCESS_BANNER: 'ap3-allocation-success',
  ASSIGN_ERROR: 'ap3-assign-error',
  COMMENT_ERROR: 'ap3-comment-error',
  STATUS_OVERRIDES: 'ap3-status-overrides',
  COMMENTS: 'ap3-case-comments',
  UNASSIGN_EVENTS: 'ap3-unassign-events',
  ACCEPT_SUCCESS: 'ap3-accept-success',
  REJECT_SUCCESS: 'ap3-reject-success',
  BULK_STATUS: 'ap3-bulk-assign-status',
  CUSTOM_COUNTS: 'ap3-custom-counts',
  PENDING_ASSIGN: 'ap3-team-lead-pending-assignment'
}

var BASE = '/' + version + '/caseworking/manage-enrolment/allocation'
var VIEW = version + '/caseworking/manage-enrolment/allocation'

// ============================================
// HELPERS: Application pool
// ============================================
//
// Each application is one person from a submission's persons[] array,
// keyed by the person's unique id (e.g. "app-1000"). The flattened shape
// mirrors the v1 approved-person-applications route exactly, plus the
// record's applicationStatus for the tab model.

function buildAllApplications () {
  var apps = []
  allSubmissions.forEach(function (submission) {
    if (submission.persons && submission.persons.length > 0) {
      submission.persons.forEach(function (person) {
        if (APPLICATION_TYPE_LABELS.indexOf(person.type) === -1) return
        apps.push({
          id: person.id,
          organisation: submission.orgName,
          organisationType: submission.organisationType || submission.typeLabel || 'Companies House Company',
          registeredAddress: submission.registeredAddress || '',
          companiesHouseNumber: submission.companiesHouseNumber || '',
          registeredNation: submission.registeredNation || 'England',
          applicationDate: person.applicationDate || submission.date || '',
          type: person.type,
          name: person.name,
          companyRole: person.role,
          telephone: person.telephone,
          email: person.email,
          submissionId: submission.orgId,
          submissionRefNumber: submission.refNumber,
          applicationStatus: person.applicationStatus || 'Pending'
        })
      })
    }
  })
  return apps
}

var allApplications = buildAllApplications()

function _findApplicationRaw (id) {
  if (!id) return null
  return allApplications.find(function (a) { return a.id === id }) || null
}

// 'approved-person' | 'delegated-person' — drives the application-type sub-nav.
function _applicationTypeFor (app) {
  return app.type === 'Delegated person' ? 'delegated-person' : 'approved-person'
}

function _toIsoDate (value) {
  if (!value) return ''
  var d = new Date(value)
  if (isNaN(d.getTime())) return ''
  var y = d.getFullYear()
  var m = String(d.getMonth() + 1).padStart(2, '0')
  var day = String(d.getDate()).padStart(2, '0')
  return y + '-' + m + '-' + day
}

// Tag class per application status — Accepted/Rejected match the tag
// colours the v1 approved-person-details page uses.
var STATUS_TAG_CLASSES = {
  'Pending': 'govuk-tag--blue',
  'Accepted': 'govuk-tag--teal',
  'Rejected': 'govuk-tag--red'
}

// ============================================
// HELPER: Enrich applications with status + override data
// ============================================

function enrichApplications (sessionOverrides) {
  var overrides = sessionOverrides || {}
  return allApplications.map(function (a) {
    var override = overrides[a.id]
    var status = (override && override.applicationStatus) || a.applicationStatus || 'Pending'
    return Object.assign({}, a, {
      applicationType: _applicationTypeFor(a),
      applicationStatus: status,
      // `status` and `orgName` are the fields every shared allocation
      // component reads. An application record carries them alongside its own
      // `applicationStatus` and `organisation`.
      status: status,
      orgName: a.organisation,
      displayStatus: status,
      displayStatusClass: STATUS_TAG_CLASSES[status] || 'govuk-tag--blue',
      actionedBy: (override && override.actionedBy) || null,
      actionDate: (override && override.actionDate) || null,
      actionTime: (override && override.actionTime) || null,
      rejectReason: (override && override.rejectReason) || null,
      applicationDateIso: _toIsoDate(a.applicationDate)
    })
  })
}

// ============================================
// HELPERS: Accept / Reject state mutations
// ============================================
//
// Writes into the feature's own STATUS_OVERRIDES bag. Each override carries
// a history entry so the activity timeline can show who actioned the
// application and when.

function _applyOverride (req, id, action, reason) {
  var app = _findApplicationRaw(id)
  if (!app) return false
  var currentUser = req.session.data['currentUser'] || {}
  if (!req.session.data[SESSION_KEYS.STATUS_OVERRIDES]) {
    req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = {}
  }
  var existingOverride = req.session.data[SESSION_KEYS.STATUS_OVERRIDES][id]
  var now = new Date()
  var actionDateDisplay = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  var actionTimeDisplay = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  var userName = currentUser.name || 'Current user'
  var existingHistory = (existingOverride && existingOverride.historyEntries) || []
  var entry = {
    action: action,
    date: actionDateDisplay,
    time: actionTimeDisplay,
    by: userName
  }
  if (reason) entry.reason = reason
  existingHistory = existingHistory.concat([entry])
  req.session.data[SESSION_KEYS.STATUS_OVERRIDES][id] = {
    applicationStatus: action,
    actionedBy: userName,
    actionDate: now.toISOString(),
    actionTime: actionTimeDisplay,
    rejectReason: reason || null,
    historyEntries: existingHistory
  }
  return true
}

function applyAcceptOverride (req, id) {
  return _applyOverride(req, id, 'Accepted', null)
}

function applyRejectOverride (req, id, reason) {
  return _applyOverride(req, id, 'Rejected', reason)
}

// ============================================
// HELPER: Case comments (shared across both personas)
// ============================================
//
// Append-only log of case notes per application id. Visible to both
// personas. Each entry: { id, author, roleLabel, teamLabel, region,
// timestamp, text }

function getCommentsFor (req, id) {
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  var list = bag[id] || []
  // Newest first for display.
  return list.slice().sort(function (a, b) {
    return new Date(b.timestamp) - new Date(a.timestamp)
  })
}

function addCommentForUser (req, id, text, currentUser) {
  var trimmed = (text || '').trim()
  if (!trimmed || !id) return false
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  if (!bag[id]) bag[id] = []
  // Stamp the note just after the most recent activity on the case so it
  // sorts to the top of the newest-first timeline (the seeded application
  // dates can sit ahead of the prototype's wall clock).
  var stampMs = Math.max(Date.now(), _latestActivityMs(req, id) + 60000)
  bag[id].push({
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

// Read-and-clear the one-time "empty note" error flag.
function takeCommentError (req) {
  var flag = req.session.data[SESSION_KEYS.COMMENT_ERROR]
  delete req.session.data[SESSION_KEYS.COMMENT_ERROR]
  return !!flag
}

// ============================================
// HELPER: Build the activity timeline for an application
// ============================================
//
// One chronological list (newest first) built from:
//   - the application record itself — a 'submitted' event from its date
//   - the session override history — 'Accepted' / 'Rejected' events
//   - live unassign events (session)
//   - live case notes (session)
// Every item carries a `kind` ('system' | 'note'). System items carry a
// normalised `event` so the template can build the right bold lead.

function _activitySortTime (dateText, timeText) {
  return new Date((dateText || '') + ' ' + (timeText || '')).getTime() || 0
}

function _latestActivityMs (req, id) {
  var max = 0
  function bump (t) { if (t > max) max = t }
  var app = _findApplicationRaw(id)
  if (app) bump(_activitySortTime(app.applicationDate, ''))
  var overrides = req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}
  var override = overrides[id]
  ;((override && override.historyEntries) || []).forEach(function (e) {
    bump(_activitySortTime(e.date, e.time))
  })
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  ;(bag[id] || []).forEach(function (c) { bump(new Date(c.timestamp).getTime() || 0) })
  var ub = req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] || {}
  ;(ub[id] || []).forEach(function (e) { bump(_activitySortTime(e.date, e.time)) })
  return max
}

// Record an unassign event on the case timeline.
function recordUnassignEvent (req, id, byName) {
  if (!id) return
  var stampMs = Math.max(Date.now(), _latestActivityMs(req, id) + 60000)
  var d = new Date(stampMs)
  var dateStr = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  var timeStr = (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes()
  var bag = req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] || {}
  if (!bag[id]) bag[id] = []
  bag[id].push({ by: byName || 'Unknown user', date: dateStr, time: timeStr })
  req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] = bag
}

// Format a 24-hour "HH:MM[:SS]" string into GOV.UK style: 12-hour clock,
// lowercase am/pm, no leading zero, on-the-hour times drop the minutes.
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

function buildActivityFor (req, id, app) {
  var items = []

  // Submitted event from the record itself.
  if (app && app.applicationDate) {
    items.push(_systemActivityItem('submitted', { date: app.applicationDate }))
  }

  // Accepted / Rejected events from the session override history.
  var overrides = req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}
  var override = overrides[id]
  ;((override && override.historyEntries) || []).forEach(function (e) {
    items.push(_systemActivityItem((e.action || '').toLowerCase(), e))
  })

  // Live unassign events (session).
  var unassignBag = req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] || {}
  ;(unassignBag[id] || []).forEach(function (e) {
    items.push(_systemActivityItem('unassigned', e))
  })

  // Live case notes (session).
  getCommentsFor(req, id).forEach(function (c) {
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
// HELPER: Add allocation data to applications
// ============================================

function addAllocationData (apps, allocations, teamMembers) {
  var memberLookup = {}
  // Resolve names for everyone who could hold a case — caseworkers AND the
  // team lead (a team lead can assign work to themselves).
  getAllTeamMembers().concat(teamMembers || []).forEach(function (m) {
    memberLookup[m.id] = m.name
  })

  return apps.map(function (app) {
    var memberId = allocations[app.id] || null
    return Object.assign({}, app, {
      allocatedTo: memberId,
      allocatedToName: memberId ? (memberLookup[memberId] || null) : null
    })
  })
}

// ============================================
// HELPER: Team members (EA compliance-schemes team)
// ============================================

function getTeamMembers () {
  return teamConfig.teams['compliance-schemes'].members.caseworker
}

function getAllTeamMembers () {
  var members = teamConfig.teams['compliance-schemes'].members
  return (members.caseworker || []).concat(members['team-lead'] || [])
}

// ============================================
// HELPER: Seed prototype allocations on first visit
// ============================================
//
// Gives the EA caseworker (cs-cw-01) a realistic starting state: 10 cases
// assigned to them, the rest distributed across the other caseworkers.
// Runs once per session — won't overwrite once the user has clicked
// Distribute or Assign.
function seedAllocationsIfEmpty (req) {
  if (req.session.data[SESSION_KEYS.ALLOCATIONS]) return
  var caseworkers = getTeamMembers()
  if (!caseworkers || caseworkers.length === 0) return

  // Use only applications still awaiting review (Pending) — seeding
  // allocations onto Accepted/Rejected cases is meaningless.
  var apps = enrichApplications({}).filter(function (a) {
    return a.applicationStatus === 'Pending'
  })

  // Stable order: alphabetical by organisation, then person name, then id
  // (an organisation can hold several applications) so the seed is
  // deterministic.
  apps.sort(function (a, b) {
    return (a.organisation + '-' + a.name + '-' + a.id).localeCompare(b.organisation + '-' + b.name + '-' + b.id)
  })

  // Assign roughly half of the pending pool — every other application stays
  // unassigned, giving the assign and bulk-distribute flows a realistic pot
  // to draw from. The first 10 seeded go to the EA caseworker persona
  // (cs-cw-01), the rest round-robin across the other caseworkers.
  var allocations = {}
  var others = caseworkers.slice(1)
  var assignedSoFar = 0
  apps.forEach(function (app, idx) {
    if (idx % 2 === 1) return
    var target = assignedSoFar < 10
      ? caseworkers[0]
      : (others.length > 0 ? others[(assignedSoFar - 10) % others.length] : caseworkers[0])
    allocations[app.id] = target.id
    assignedSoFar++
  })

  req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations
}

// ============================================
// HELPER: Workload breakdown per caseworker
// ============================================

// One row per member, counted against the workflow's declared workload
// columns. The count itself is the shared one — what varies between workflows
// is the columns, and those are declared in the config.
function getWorkloadBreakdown (apps, allocations, teamMembers) {
  return workloadLib.workloadFor(apps, allocations, teamMembers, {
    idField: WF.idField,
    columns: WF.workloadColumns,
    activeStatuses: ['Pending']
  })
}

// ============================================
// HELPER: Distribute by custom per-person counts
// ============================================

function distributeByCustomCounts (unallocatedIds, teamMembers, customCounts) {
  var result = {}
  var pool = unallocatedIds.slice()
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
// HELPER: Unallocated applications for bulk-assign
// ============================================
// Bulk assign operates on the Pending pool only. Returns only applications
// with no caseworker yet.
function unallocatedForStatus (allApps) {
  return allApps.filter(function (app) {
    if (app.allocatedTo) return false
    return app.applicationStatus === 'Pending'
  })
}

// ============================================
// HELPER: Build per-tab data + stat panels for an allocation list page
// ============================================
//
// Takes the full enriched + allocation-stamped application list and returns
// everything needed to render applications-tabs--allocation + the
// allocation panel.
//
// Tab definitions:
//   Pending   applicationStatus Pending (awaiting review)
//   Accepted  applicationStatus Accepted
//   Rejected  applicationStatus Rejected

var STATUS_SORT_ORDER = { 'Pending': 1, 'Accepted': 2, 'Rejected': 3 }

function buildListPageData (allApps, currentUserId) {
  // Each tab has its own default sort.
  //   Pending   → unallocated first, then oldest application date first
  //   Accepted  → oldest application date first
  //   Rejected  → oldest application date first

  var pending = allApps.filter(function (a) {
    return a.applicationStatus === 'Pending'
  }).map(function (app) {
    var iso = app.applicationDateIso || 'zzzz'
    // Compound key on the "Assigned to" column: unallocated rows (rank 0)
    // surface first sorted by oldest application date; allocated rows
    // (rank 1) sort by assignee name then date.
    var key = app.allocatedTo
      ? '1-' + String(app.allocatedToName || '').toLowerCase() + '-' + iso + '-' + app.organisation
      : '0-' + iso + '-' + app.organisation
    return Object.assign({}, app, {
      pendingSortKey: key,
      displayStatusSortKey: (STATUS_SORT_ORDER[app.displayStatus] || 9) + '-' + iso + '-' + app.organisation
    })
  }).sort(function (a, b) { return a.pendingSortKey.localeCompare(b.pendingSortKey) })

  var byDate = function (tabKeyName) {
    return function (app) {
      var patch = {}
      patch[tabKeyName] = (app.applicationDateIso || 'zzzz') + '-' + app.organisation
      return Object.assign({}, app, patch)
    }
  }
  var sortByKey = function (tabKeyName) {
    return function (a, b) { return a[tabKeyName].localeCompare(b[tabKeyName]) }
  }

  var accepted = allApps.filter(function (a) { return a.applicationStatus === 'Accepted' })
    .map(byDate('acceptedSortKey')).sort(sortByKey('acceptedSortKey'))

  var rejected = allApps.filter(function (a) { return a.applicationStatus === 'Rejected' })
    .map(byDate('rejectedSortKey')).sort(sortByKey('rejectedSortKey'))

  // Allocation stats — status buckets plus a live "total assigned".
  var pendingStatCount = pending.length
  var acceptedStatCount = accepted.length
  var allocatedCount = allApps.filter(function (a) { return !!a.allocatedTo }).length

  // Per-status allocation splits for the by-status breakdown panel.
  var pendingAssignedCount = pending.filter(function (a) { return !!a.allocatedTo }).length
  var acceptedAssignedCount = accepted.filter(function (a) { return !!a.allocatedTo }).length
  var rejectedAssignedCount = rejected.filter(function (a) { return !!a.allocatedTo }).length

  // Mine vs all count.
  var mineCount = currentUserId
    ? allApps.filter(function (a) { return a.allocatedTo === currentUserId }).length
    : 0

  return {
    pendingTab: { data: pending, count: pending.length },
    acceptedTab: { data: accepted, count: accepted.length },
    rejectedTab: { data: rejected, count: rejected.length },
    pendingCount: pending.length,
    acceptedCount: accepted.length,
    rejectedCount: rejected.length,
    allocationStats: {
      pending: pendingStatCount,
      accepted: acceptedStatCount,
      rejected: rejected.length,
      allocated: allocatedCount,
      toAction: pendingStatCount,
      pendingAssigned: pendingAssignedCount,
      pendingUnassigned: pendingStatCount - pendingAssignedCount,
      acceptedAssigned: acceptedAssignedCount,
      acceptedUnassigned: acceptedStatCount - acceptedAssignedCount,
      rejectedAssigned: rejectedAssignedCount,
      rejectedUnassigned: rejected.length - rejectedAssignedCount
    },
    mineCount: mineCount,
    allCount: allApps.length
  }
}

// Filter list to only those assigned to a specific caseworker.
function filterToMine (allApps, currentUserId) {
  return allApps.filter(function (a) { return a.allocatedTo === currentUserId })
}

// Build the "Assigned to me" tab: the user's full pile across all statuses,
// sorted Pending → Accepted → Rejected (oldest pending first). Each row
// carries displayStatusSortKey so the status-column tag and client-side
// re-sort line up with the server.
function buildMineTab (allApps, currentUserId) {
  return filterToMine(allApps, currentUserId).map(function (app) {
    var rank = STATUS_SORT_ORDER[app.displayStatus] || 9
    var secondary = app.displayStatus === 'Pending'
      ? (app.applicationDateIso || 'zzzz')
      : 'zzzz'
    return Object.assign({}, app, {
      displayStatusSortKey: rank + '-' + secondary + '-' + app.organisation
    })
  }).sort(function (a, b) {
    return a.displayStatusSortKey.localeCompare(b.displayStatusSortKey)
  })
}

// ============================================
// HELPER: Build search variables for list pages
// ============================================
//
// Reads ?reg-search=, runs a substring filter against the scoped list
// (already filtered to application type), and returns the term + results.

function buildSearchVars (req, scopedApps) {
  var searchTerm = String(req.query['reg-search'] || '').trim()
  var searchResults = []
  if (searchTerm) {
    var q = searchTerm.toLowerCase()
    searchResults = scopedApps.filter(function (app) {
      return String(app.organisation || '').toLowerCase().indexOf(q) !== -1 ||
             String(app.submissionId || '').toLowerCase().indexOf(q) !== -1 ||
             String(app.id || '').toLowerCase().indexOf(q) !== -1
    })
  }
  return { searchTerm: searchTerm, searchResults: searchResults }
}

// ============================================
// PERSONAS — auto-applied on journey entry (mirrors the CoC allocation model)
// ============================================

var PERSONAS = {
  'admin-user': {
    currentUser: {
      id: 'cs-tl-01',
      name: 'Rachel Adams',
      role: 'team-lead',
      team: 'compliance-schemes',
      teamLabel: 'Environment Agency',
      roleLabel: 'Admin user'
    }
  },
  'basic-user': {
    currentUser: {
      id: 'cs-cw-01',
      name: 'Sarah Sheridan',
      role: 'caseworker',
      team: 'compliance-schemes',
      teamLabel: 'Environment Agency',
      roleLabel: 'Basic user'
    }
  }
}

// Set currentUser to a journey's persona if it isn't already.
function applyPersonaForJourney (req, key) {
  var persona = PERSONAS[key]
  if (!persona) return
  var current = req.session.data['currentUser']
  if (!current || current.id !== persona.currentUser.id || current.role !== persona.currentUser.role) {
    req.session.data['currentUser'] = persona.currentUser
  }
}

// ============================================
// HELPER: Strip the Prototype Kit checkbox sentinel from a selection
// ============================================

function cleanSelection (value) {
  var selected = value
  if (!selected) selected = []
  if (!Array.isArray(selected)) selected = [selected]
  return selected.filter(function (v) { return v && v !== '_unchecked' })
}

// ============================================
// ROUTE REGISTRATION
// ============================================

function registerManageEnrolmentAllocationRoutes (router) {
  // Shared loader: enriched + allocation-stamped application list.
  function loadApps (req) {
    var apps = enrichApplications(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    return addAllocationData(apps, allocations, getTeamMembers())
  }

  // Shared renderer for both list pages.
  function renderListPage (req, res, personaKey) {
    applyPersonaForJourney(req, personaKey)
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allApps = loadApps(req)

    var applicationType = req.query['application-type'] === 'delegated-person' ? 'delegated-person' : 'approved-person'
    var approvedPersonCount = allApps.filter(function (a) { return a.applicationType === 'approved-person' }).length
    var delegatedPersonCount = allApps.filter(function (a) { return a.applicationType === 'delegated-person' }).length
    var typeFilteredApps = allApps.filter(function (a) { return a.applicationType === applicationType })

    var data = buildListPageData(typeFilteredApps, currentUser.id)

    // "Assigned to me" tab — full pile across all statuses.
    var mineApps = buildMineTab(typeFilteredApps, currentUser.id)
    data.mineTab = { data: mineApps, count: mineApps.length }
    data.mineCount = mineApps.length

    // Caseworkers no longer allocate their own work — the team lead manages
    // allocation — so the caseworker page is a "Your tasks" view: their own pile
    // split across "Applications to action" (Pending) and "Completed applications"
    // (Accepted + Rejected, kept for audit).
    //   - Active: oldest application first (clear the most overdue work first).
    //   - Completed: most recent first (a record of what's been done).
    // dateSortKey drives the Application date column data-sort-value so the
    // client-side re-sort matches the server order; no date → '9999-99-99' so it
    // sorts last when oldest-first.
    if (personaKey === 'basic-user') {
      var ACTIVE_STATUSES = { 'Pending': true }
      var mineWithDateKey = mineApps.map(function (app) {
        var iso = app.applicationDateIso || '9999-99-99'
        return Object.assign({}, app, { dateSortKey: iso + '-' + app.organisation })
      })
      var mineActive = mineWithDateKey
        .filter(function (a) { return ACTIVE_STATUSES[a.applicationStatus] })
        .sort(function (a, b) { return a.dateSortKey.localeCompare(b.dateSortKey) })
      var mineCompleted = mineWithDateKey
        .filter(function (a) { return !ACTIVE_STATUSES[a.applicationStatus] })
        .sort(function (a, b) { return b.dateSortKey.localeCompare(a.dateSortKey) })
      data.mineTab = { data: mineActive, count: mineActive.length }
      data.mineCompletedTab = { data: mineCompleted, count: mineCompleted.length }
      data.mineCount = mineActive.length
    }

    if (personaKey === 'admin-user') {
      // Caseworker allocation breakdown for the team-lead allocation-first
      // overview. Scoped to the current application-type view, sorted heaviest
      // active caseload first so whoever is carrying the most pending work
      // surfaces at the top.
      var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
      data.caseworkerAllocations = getWorkloadBreakdown(typeFilteredApps, allocations, getTeamMembers())
        .sort(function (a, b) { return b.awaitingReview - a.awaitingReview })
      data.caseworkerAllocatedTotal = data.caseworkerAllocations.reduce(function (sum, cw) {
        return sum + cw.totalAllocated
      }, 0)
      data.caseworkerActiveTotal = data.caseworkerAllocations.reduce(function (sum, cw) {
        return sum + cw.awaitingReview
      }, 0)
      // The admin user's own caseload — pinned below the sorted basic-user
      // rows in the Team workload table and counted in the column totals.
      data.myAllocation = getWorkloadBreakdown(typeFilteredApps, allocations, [{ id: currentUser.id, name: currentUser.name }])[0]
      // Allocation-first headline figures: pending split by allocation state.
      data.allocationStats.toAllocate = data.allocationStats.pendingUnassigned
      data.allocationStats.inProgress = data.allocationStats.pendingAssigned
    }

    var search = buildSearchVars(req, typeFilteredApps)

    var successBanner = req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    delete req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    var assignError = req.session.data[SESSION_KEYS.ASSIGN_ERROR]
    delete req.session.data[SESSION_KEYS.ASSIGN_ERROR]

    // The basic user's list is their own caseload split into work to action
    // and work done, so it renders the workflow's own-work tabs rather than
    // the status pool tabs. The tab wording comes from the config.
    var isAdmin = personaKey === 'admin-user'

    var listLocals = listView.buildListLocals(WF, data, {
      tabSpecs: isAdmin ? WF.tabs : WF.ownWorkTabs,
      subNavValue: applicationType,
      base: BASE
    })

    res.render(VIEW + '/' + personaKey + '/applications', Object.assign(data, search, listLocals, {
      activeTab: req.query.tab || (isAdmin ? 'pending' : 'mine'),
      currentUserId: currentUser.id,
      applicationType: applicationType,
      approvedPersonCount: approvedPersonCount,
      delegatedPersonCount: delegatedPersonCount,
      successBanner: successBanner,
      assignError: assignError,
      version: version
    }))
  }

  // Shared renderer for both detail pages.
  function renderDetailsPage (req, res, personaKey) {
    applyPersonaForJourney(req, personaKey)
    var id = req.query.id
    var currentUser = req.session.data['currentUser'] || {}
    var allApps = loadApps(req)

    var app = allApps.find(function (a) { return a.id === id })
    if (!app) {
      return res.redirect(BASE + '/' + personaKey + '/applications')
    }

    var isMine = app.allocatedTo === currentUser.id
    var isUnallocated = !app.allocatedTo

    // One-time banners after the accept / reject actions.
    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] === id
    var rejectSuccess = req.session.data[SESSION_KEYS.REJECT_SUCCESS] === id
    if (acceptSuccess) delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    if (rejectSuccess) delete req.session.data[SESSION_KEYS.REJECT_SUCCESS]

    res.render(VIEW + '/' + personaKey + '/application-details', {
      application: app,
      isMine: isMine,
      isUnallocated: isUnallocated,
      isTeamLead: personaKey === 'admin-user',
      acceptSuccess: acceptSuccess,
      rejectSuccess: rejectSuccess,
      journeyBase: BASE + '/' + personaKey,
      comments: getCommentsFor(req, id),
      activity: buildActivityFor(req, id, app),
      // The activity timeline is the shared component; its event wording and
      // its "Application history" heading come from this workflow's config.
      wf: WF,
      activityLabels: WF.activityLabels,
      recordId: app.id,
      commentError: takeCommentError(req),
      addCommentUrl: BASE + '/' + personaKey + '/add-note',
      version: version
    })
  }

  // ============================================
  // ACCEPT / REJECT JOURNEY (shared between personas)
  // ============================================
  //
  // Mirrors the v1 approved-person-applications actions: Accept posts
  // directly from the details page (no confirm step); Reject goes via the
  // reject-application page to collect a reason. State is written to the
  // feature's own STATUS_OVERRIDES bag — deliberately separate from the v1
  // pages' session flags.

  // The reject screen is the shared reason page; this journey's wording for it
  // is declared in its workflow config, so the screen holds no copy of its own.
  // Accept stays a direct post from the detail page — there is nothing to
  // confirm beyond the button, exactly as the v1 pages work.
  function actionFor (key) {
    return WF.actions.filter(function (a) { return a.key === key })[0]
  }

  function actionView (action) {
    return 'v3/includes/allocation/action-' + action.kind + '.njk'
  }

  function actionLocals (app, action, journeyBase, errors) {
    return {
      record: app,
      wf: WF,
      action: action,
      recordId: app.id,
      journeyBase: journeyBase,
      version: version,
      errors: errors
    }
  }

  function registerActionRoutes (personaKey) {
    var journeyBase = BASE + '/' + personaKey
    var routeBase = '/caseworking/manage-enrolment/allocation/' + personaKey

    router.post(routeBase + '/accept-application', function (req, res) {
      var id = req.query.id || req.body.id
      var app = _findApplicationRaw(id)
      if (!app) return res.redirect(journeyBase + '/applications')
      if (req.body.action === 'accept') {
        applyAcceptOverride(req, id)
        req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] = id
      }
      res.redirect(journeyBase + '/application-details?id=' + encodeURIComponent(id))
    })

    // The reject screen is the shared reason page. This journey's wording for
    // it — including the applicant's name in the label and hint, its 200
    // character limit and its optional reason — is declared in the config.
    router.get(routeBase + '/reject-application', function (req, res) {
      applyPersonaForJourney(req, personaKey)
      var app = _findApplicationRaw(req.query.id)
      if (!app) return res.redirect(journeyBase + '/applications')
      var action = actionFor('reject')
      res.render(actionView(action), actionLocals(app, action, journeyBase))
    })

    router.post(routeBase + '/reject-application', function (req, res) {
      var id = req.query.id || req.body.id
      var app = _findApplicationRaw(id)
      if (!app) return res.redirect(journeyBase + '/applications')
      var action = actionFor('reject')
      var reason = (req.body[action.field] || '').trim()
      applyRejectOverride(req, id, reason || null)
      req.session.data[SESSION_KEYS.REJECT_SUCCESS] = id
      res.redirect(journeyBase + '/application-details?id=' + encodeURIComponent(id))
    })

    // Add-note POST for the activity timeline. The shared timeline names its
    // hidden id field `orgId`, so accept either rather than making the shared
    // component workflow-aware.
    router.post(routeBase + '/add-note', function (req, res) {
      var id = req.body.ref || req.body.orgId
      var text = req.body['comment-text']
      var currentUser = req.session.data['currentUser'] || {}
      var detailsUrl = journeyBase + '/application-details?id=' + encodeURIComponent(id)
      if (!text || !text.trim()) {
        req.session.data[SESSION_KEYS.COMMENT_ERROR] = true
        return res.redirect(detailsUrl + '#case-notes')
      }
      addCommentForUser(req, id, text, currentUser)
      res.redirect(detailsUrl + '#case-notes')
    })
  }

  // ============================================
  // EA TEAM LEAD JOURNEY
  // ============================================

  router.get('/caseworking/manage-enrolment/allocation/admin-user/scenario', function (req, res) {
    applyPersonaForJourney(req, 'admin-user')
    res.render(VIEW + '/admin-user/scenario', { version: version })
  })

  router.get('/caseworking/manage-enrolment/allocation/admin-user/applications', function (req, res) {
    renderListPage(req, res, 'admin-user')
  })

  router.get('/caseworking/manage-enrolment/allocation/admin-user/application-details', function (req, res) {
    renderDetailsPage(req, res, 'admin-user')
  })

  // ------------------------------------------
  // Multi-select assign-to-basic-user flow (two steps, mirrors CoC):
  //   POST /assign-to-basic-user          — stash selected ids in session
  //   GET  /assign-to-basic-user          — render the caseworker radio picker
  //   POST /assign-to-basic-user/confirm  — apply allocations, banner, redirect
  // ------------------------------------------

  router.post('/caseworking/manage-enrolment/allocation/admin-user/assign-to-basic-user', function (req, res) {
    var selected = cleanSelection(req.body['selected-orgs'])
    var applicationType = req.body['application-type'] === 'delegated-person' ? 'delegated-person' : 'approved-person'
    var listUrl = BASE + '/admin-user/applications?application-type=' + applicationType + '&tab=pending'

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign-caseworker', problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Block if any selected case already has a caseworker — it must be
    // unassigned before it can be assigned to a different caseworker.
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var alreadyAssigned = selected.filter(function (id) { return !!allocations[id] })
    if (alreadyAssigned.length > 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign-caseworker', problem: 'already-assigned', count: alreadyAssigned.length }
      return res.redirect(listUrl)
    }

    req.session.data[SESSION_KEYS.PENDING_ASSIGN] = { refs: selected, applicationType: applicationType }
    res.redirect(BASE + '/admin-user/assign-to-basic-user')
  })

  // Build the locals object used by both the GET picker and the POST
  // error-path re-render. Returns null if there's nothing pending.
  function buildAssignPickerLocals (req) {
    var pending = req.session.data[SESSION_KEYS.PENDING_ASSIGN]
    if (!pending || !pending.refs || pending.refs.length === 0) return null

    var members = getTeamMembers()
    var enrichedApps = loadApps(req)
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}

    var selectedApps = pending.refs
      .map(function (id) { return enrichedApps.find(function (a) { return a.id === id }) })
      .filter(Boolean)

    var workload = getWorkloadBreakdown(enrichedApps, allocations, members)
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
      selectedRecords: selectedApps,
      selectedCount: selectedApps.length,
      members: radioMembers,
      subNavValue: pending.applicationType,
      applicationType: pending.applicationType,
      cancelHref: BASE + '/admin-user/applications?application-type=' + pending.applicationType + '&tab=pending',
      confirmUrl: BASE + '/admin-user/assign-to-basic-user/confirm',
      version: version
    }
  }

  router.get('/caseworking/manage-enrolment/allocation/admin-user/assign-to-basic-user', function (req, res) {
    applyPersonaForJourney(req, 'admin-user')
    var locals = buildAssignPickerLocals(req)
    if (!locals) {
      return res.redirect(BASE + '/admin-user/applications')
    }
    res.render('v3/includes/allocation/assign-to-basic-user.njk', locals)
  })

  router.post('/caseworking/manage-enrolment/allocation/admin-user/assign-to-basic-user/confirm', function (req, res) {
    var pending = req.session.data[SESSION_KEYS.PENDING_ASSIGN]
    var memberId = req.body['assign-to']
    if (!pending || !pending.refs || pending.refs.length === 0) {
      return res.redirect(BASE + '/admin-user/assign-to-basic-user')
    }

    var members = getTeamMembers()
    var validMember = !!memberId && members.some(function (m) { return m.id === memberId })

    // Missing or invalid caseworker — re-render the picker with an inline error.
    if (!validMember) {
      var locals = buildAssignPickerLocals(req)
      if (!locals) {
        return res.redirect(BASE + '/admin-user/assign-to-basic-user')
      }
      locals.errors = {
        summary: [{ text: 'Select a caseworker', href: '#assign-to' }],
        assignTo: { text: 'Select a caseworker' }
      }
      return res.render('v3/includes/allocation/assign-to-basic-user.njk', locals)
    }

    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    pending.refs.forEach(function (id) { allocations[id] = memberId })
    req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations

    var memberName = memberId
    for (var i = 0; i < members.length; i++) if (members[i].id === memberId) { memberName = members[i].name; break }

    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
      type: 'assign',
      count: pending.refs.length,
      memberName: memberName
    }
    delete req.session.data[SESSION_KEYS.PENDING_ASSIGN]

    res.redirect(BASE + '/admin-user/applications?application-type=' + pending.applicationType + '&tab=pending')
  })

  // ------------------------------------------
  // POST /team-lead/unassign — bulk unassign back to the pool.
  // ------------------------------------------
  router.post('/caseworking/manage-enrolment/allocation/admin-user/unassign', function (req, res) {
    var selected = cleanSelection(req.body['selected-orgs'])
    var applicationType = req.body['application-type'] === 'delegated-person' ? 'delegated-person' : 'approved-person'
    var listUrl = BASE + '/admin-user/applications?application-type=' + applicationType + '&tab=pending'

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Only cases that currently have a caseworker can be unassigned.
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var assignable = selected.filter(function (id) { return !!allocations[id] })
    if (assignable.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'already-unassigned', count: selected.length }
      return res.redirect(listUrl)
    }

    var currentUser = req.session.data['currentUser'] || {}
    var unassigned = 0
    assignable.forEach(function (id) {
      if (allocations[id]) {
        delete allocations[id]
        recordUnassignEvent(req, id, currentUser.name)
        unassigned++
      }
    })
    req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations
    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'unassign', count: unassigned }
    res.redirect(listUrl)
  })

  // ------------------------------------------
  // POST /team-lead/assign-to-me — team leads can pick up unassigned work.
  // ------------------------------------------
  router.post('/caseworking/manage-enrolment/allocation/admin-user/assign-to-me', function (req, res) {
    handleAssignToMe(req, res, 'admin-user')
  })

  // ------------------------------------------
  // Assign-by-count — quick allocate N pending applications to one caseworker.
  // Reached from the "Assigned to caseworkers" overview on the team-lead list.
  // Draws `count` cases from the top of the unallocated pending pool.
  // ------------------------------------------
  function buildAssignCountLocals (req, memberId, applicationType) {
    var members = getTeamMembers()
    var member = members.find(function (m) { return m.id === memberId })
    if (!member) return null

    var typeFiltered = loadApps(req).filter(function (a) { return a.applicationType === applicationType })
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var poolCount = unallocatedForStatus(typeFiltered).length
    var w = getWorkloadBreakdown(typeFiltered, allocations, members)
      .find(function (x) { return x.id === memberId }) || { awaitingReview: 0 }

    return {
      wf: WF,
      memberId: member.id,
      memberName: member.name,
      subNavValue: applicationType,
      applicationType: applicationType,
      poolCount: poolCount,
      currentCaseload: w.awaitingReview,
      formAction: BASE + '/admin-user/assign-count',
      cancelHref: BASE + '/admin-user/applications?application-type=' + applicationType + '&tab=pending',
      version: version
    }
  }

  router.get('/caseworking/manage-enrolment/allocation/admin-user/assign-count', function (req, res) {
    applyPersonaForJourney(req, 'admin-user')
    seedAllocationsIfEmpty(req)
    var applicationType = req.query['application-type'] === 'delegated-person' ? 'delegated-person' : 'approved-person'
    var locals = buildAssignCountLocals(req, req.query.member, applicationType)
    if (!locals) {
      return res.redirect(BASE + '/admin-user/applications')
    }
    res.render('v3/includes/allocation/assign-count.njk', locals)
  })

  router.post('/caseworking/manage-enrolment/allocation/admin-user/assign-count', function (req, res) {
    applyPersonaForJourney(req, 'admin-user')
    seedAllocationsIfEmpty(req)
    var applicationType = req.body['application-type'] === 'delegated-person' ? 'delegated-person' : 'approved-person'
    var memberId = req.body['member']
    var locals = buildAssignCountLocals(req, memberId, applicationType)
    if (!locals) {
      return res.redirect(BASE + '/admin-user/applications')
    }

    var raw = (req.body['assign-count'] || '').toString().trim()
    var count = parseInt(raw, 10)
    var error = null
    if (raw === '' || isNaN(count)) {
      error = 'Enter how many applications to assign'
    } else if (count < 1) {
      error = 'Enter a number of 1 or more'
    } else if (count > locals.poolCount) {
      error = 'There ' + (locals.poolCount === 1 ? 'is' : 'are') + ' only ' + locals.poolCount + ' pending application' + (locals.poolCount === 1 ? '' : 's') + ' to allocate'
    }

    if (error) {
      locals.errors = { summary: [{ text: error, href: '#assign-count' }], count: { text: error } }
      locals.countValue = raw
      return res.render('v3/includes/allocation/assign-count.njk', locals)
    }

    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var pool = unallocatedForStatus(loadApps(req).filter(function (a) { return a.applicationType === applicationType }))
    var assigned = Math.min(count, pool.length)
    for (var i = 0; i < assigned; i++) {
      allocations[pool[i].id] = memberId
    }
    req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations

    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
      type: 'assign',
      count: assigned,
      memberName: locals.memberName
    }
    res.redirect(BASE + '/admin-user/applications?application-type=' + applicationType + '&tab=pending')
  })

  // ============================================
  // EA CASEWORKER JOURNEY
  // ============================================

  router.get('/caseworking/manage-enrolment/allocation/basic-user/scenario', function (req, res) {
    applyPersonaForJourney(req, 'basic-user')
    res.render(VIEW + '/basic-user/scenario', { version: version })
  })

  router.get('/caseworking/manage-enrolment/allocation/basic-user/applications', function (req, res) {
    renderListPage(req, res, 'basic-user')
  })

  router.get('/caseworking/manage-enrolment/allocation/basic-user/application-details', function (req, res) {
    renderDetailsPage(req, res, 'basic-user')
  })

  // Caseworker self-allocation removed — allocation is now managed by the team
  // lead, matching the registration and packaging allocation journeys.

  // Shared assign-to-me handler — only unassigned cases can be claimed.
  // Distinguishes cases already assigned to the user themselves from cases
  // assigned to someone else (those must be unassigned first).
  function handleAssignToMe (req, res, personaKey) {
    var currentUser = req.session.data['currentUser'] || {}
    if (!currentUser.id) {
      return res.redirect('/')
    }

    var selected = cleanSelection(req.body['selected-orgs'])
    var applicationType = req.body['application-type'] === 'delegated-person' ? 'delegated-person' : 'approved-person'
    var listUrl = BASE + '/' + personaKey + '/applications?application-type=' + applicationType + '&tab=pending'

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign-me', problem: 'empty' }
      return res.redirect(listUrl)
    }

    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var assignedToOther = selected.filter(function (id) { return allocations[id] && allocations[id] !== currentUser.id })
    var assignedToSelf = selected.filter(function (id) { return allocations[id] === currentUser.id })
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
    selected.forEach(function (id) {
      allocations[id] = currentUser.id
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
  }

  // Accept / reject / add-note routes for both personas.
  registerActionRoutes('admin-user')
  registerActionRoutes('basic-user')

  // ============================================
  // TEAM-LEAD BULK DISTRIBUTE
  // ============================================

  router.get('/caseworking/manage-enrolment/allocation/distribute-settings', function (req, res) {
    var allApps = loadApps(req)

    // Enrolment bulk distribute is Pending only (no queried concept).
    req.session.data[SESSION_KEYS.BULK_STATUS] = 'pending'

    var unallocated = unallocatedForStatus(allApps)

    var members = getTeamMembers()
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var workload = getWorkloadBreakdown(allApps, allocations, members)

    var teamMembers = members.map(function (m, i) {
      return {
        name: m.name,
        id: m.id,
        currentWorkload: workload[i] ? workload[i].totalAllocated : 0
      }
    })

    res.render('v3/includes/allocation/distribute-settings.njk', {
      wf: WF,
      teamMembers: teamMembers,
      unallocatedCount: unallocated.length,
      formAction: BASE + '/distribute-settings',
      backHref: BASE + '/admin-user/applications',
      version: version
    })
  })

  router.post('/caseworking/manage-enrolment/allocation/distribute-settings', function (req, res) {
    var members = getTeamMembers()
    var customCounts = {}
    for (var i = 0; i < members.length; i++) {
      customCounts[members[i].id] = parseInt(req.body['count-' + members[i].id], 10) || 0
    }

    var allApps = loadApps(req)
    var unallocatedIds = unallocatedForStatus(allApps)
      .map(function (a) { return a.id })

    var proposed = distributeByCustomCounts(unallocatedIds, members, customCounts)
    req.session.data[SESSION_KEYS.PROPOSED] = proposed
    req.session.data[SESSION_KEYS.CUSTOM_COUNTS] = customCounts

    res.redirect(BASE + '/distribute-review')
  })

  router.get('/caseworking/manage-enrolment/allocation/distribute-review', function (req, res) {
    var customCounts = req.session.data[SESSION_KEYS.CUSTOM_COUNTS] || {}
    var members = getTeamMembers()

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
      wf: WF,
      reviewData: reviewData,
      totalToAssign: totalToAssign,
      settingsHref: BASE + '/distribute-settings',
      formAction: BASE + '/distribute-review',
      version: version
    })
  })

  router.post('/caseworking/manage-enrolment/allocation/distribute-review', function (req, res) {
    var proposed = req.session.data[SESSION_KEYS.PROPOSED] || {}
    var existing = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    Object.assign(existing, proposed)
    req.session.data[SESSION_KEYS.ALLOCATIONS] = existing

    var count = Object.keys(proposed).length
    delete req.session.data[SESSION_KEYS.PROPOSED]
    delete req.session.data[SESSION_KEYS.CUSTOM_COUNTS]
    delete req.session.data[SESSION_KEYS.BULK_STATUS]

    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'distribute', count: count }
    res.redirect(BASE + '/admin-user/applications')
  })
}

// ============================================
// EXPORT: caseworker's outstanding items for the basic-user homepage
// ============================================
//
// Returns the current user's active (outstanding) approved/delegated person
// applications, normalised to the shared homepage-item shape. Seeds
// allocations on first call so counts match the caseworker applications page.
function getCaseworkerActiveItems (req, currentUserId, ver) {
  if (!currentUserId) return []
  seedAllocationsIfEmpty(req)
  var apps = enrichApplications(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
  apps = addAllocationData(apps, req.session.data[SESSION_KEYS.ALLOCATIONS] || {}, getTeamMembers())
  var ACTIVE = { 'Pending': true }
  return apps
    .filter(function (a) { return a.allocatedTo === currentUserId && ACTIVE[a.applicationStatus] })
    .map(function (a) {
      return {
        processKey: 'enrolment',
        process: 'Approved people',
        orgName: a.organisation,
        orgId: a.submissionId || '',
        reference: a.submissionId || '',
        subType: a.type || '',
        personName: a.name || '',
        status: a.displayStatus,
        statusClass: a.displayStatusClass || 'govuk-tag--blue',
        dateLabel: a.applicationDate || '',
        dateIso: a.applicationDateIso || '',
        dateHeader: 'Application date',
        detailHref: '/' + ver + '/caseworking/manage-enrolment/allocation/basic-user/application-details?id=' + encodeURIComponent(a.id)
      }
    })
}

module.exports = { registerManageEnrolmentAllocationRoutes, getCaseworkerActiveItems }
