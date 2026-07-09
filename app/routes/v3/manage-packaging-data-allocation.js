// ============================================
// V3 MANAGE-PACKAGING-DATA ALLOCATION ROUTES
// ============================================
//
// Applies the CoC allocation working model (iteration 2) to packaging
// data submissions. Two persona journeys: team-lead (oversight + bulk
// distribute/assign) and caseworker (self-assign + review). Both rendered
// against the EA compliance-schemes team.
//
// Fully isolated from both the CoC allocation and registration allocation
// features — own session keys (pd3-*), own status-override bag, packaging
// data submissions only.
//
// Exports: registerManagePackagingDataAllocationRoutes
// ============================================

var teamConfig = require('../../data/team-config.json')
var version = 'v3'

var allSubmissions = require('../../data/submissions.json')

// Data comparison POC engine — used only to decide whether a "Compare data"
// button can be shown for this producer (deep-links out, never modifies state).
var dataComparison = require('../../lib/data-comparison-engine')

// Packaging data is only ever submitted by an organisation classified as a
// small producer, large producer or compliance scheme. Records carrying a
// registration-stage org type ("Companies House Company", "Sole Trader")
// describe how the organisation was identified at registration, not a
// packaging-data producer classification, so they are excluded from this pool.
var PRODUCER_TYPE_LABELS = ['Compliance scheme', 'Large producer', 'Small producer']

var SESSION_KEYS = {
  ALLOCATIONS: 'pd3-allocations',
  PROPOSED: 'pd3-proposed-allocations',
  SUCCESS_BANNER: 'pd3-allocation-success',
  ASSIGN_ERROR: 'pd3-assign-error',
  COMMENT_ERROR: 'pd3-comment-error',
  STATUS_OVERRIDES: 'pd3-status-overrides',
  COMMENTS: 'pd3-case-comments',
  UNASSIGN_EVENTS: 'pd3-unassign-events',
  ACCEPT_SUCCESS: 'pd3-accept-success',
  REJECT_SUCCESS: 'pd3-reject-success',
  BULK_STATUS: 'pd3-bulk-assign-status',
  CUSTOM_COUNTS: 'pd3-custom-counts',
  PENDING_ASSIGN: 'pd3-team-lead-pending-assignment'
}

var BASE = '/' + version + '/caseworking/manage-packaging-data/allocation'
var VIEW = version + '/caseworking/manage-packaging-data/allocation'

// ============================================
// HELPERS: Packaging data submission pool
// ============================================
//
// The allocation pool is all submissions — every record in submissions.json
// has packagingStatus, matching the population shown on the v1 list page.
// Submissions are keyed by refNumber (unique per record).

function _findSubmissionRaw (refNumber) {
  if (!refNumber) return null
  return allSubmissions.find(function (s) {
    return s.refNumber === refNumber && PRODUCER_TYPE_LABELS.indexOf(s.typeLabel) !== -1
  }) || null
}

function _producerTypeFor (sub) {
  var t = Array.isArray(sub.type) ? sub.type[0] : sub.type
  return t === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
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

// Tag class per packaging status — matches the packagingStatusColour
// values in submissions.json, except where a session override applies
// (Accepted → green, Rejected → red).
var STATUS_TAG_CLASSES = {
  'Pending': 'govuk-tag--blue',
  'Accepted': 'govuk-tag--green',
  'Rejected': 'govuk-tag--red'
}

// ============================================
// HELPER: Enrich submissions with packaging status + override data
// ============================================

function enrichSubmissions (sessionOverrides) {
  var overrides = sessionOverrides || {}
  return allSubmissions
    .filter(function (s) { return PRODUCER_TYPE_LABELS.indexOf(s.typeLabel) !== -1 })
    .map(function (s) {
      var override = overrides[s.refNumber]
      // Use packagingStatus from the session override first, then the record,
      // then fall back to the generic status field — matching how the v1 list
      // handles packagingStatus / status.
      var status = (override && override.packagingStatus) || s.packagingStatus || s.status || 'Pending'
      return Object.assign({}, s, {
        producerType: _producerTypeFor(s),
        packagingStatus: status,
        displayStatus: status,
        displayStatusClass: STATUS_TAG_CLASSES[status] || 'govuk-tag--blue',
        actionedBy: (override && override.actionedBy) || null,
        actionDate: (override && override.actionDate) || null,
        actionTime: (override && override.actionTime) || null,
        rejectReason: (override && override.rejectReason) || null,
        submissionDateIso: _toIsoDate(s.date)
      })
    })
}

// ============================================
// HELPERS: Accept / Reject state mutations
// ============================================
//
// Writes into the feature's own STATUS_OVERRIDES bag. Each override carries
// a history entry so the activity timeline can show who actioned the
// submission and when.

function _applyOverride (req, refNumber, action, reason) {
  var sub = _findSubmissionRaw(refNumber)
  if (!sub) return false
  var currentUser = req.session.data['currentUser'] || {}
  if (!req.session.data[SESSION_KEYS.STATUS_OVERRIDES]) {
    req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = {}
  }
  var existingOverride = req.session.data[SESSION_KEYS.STATUS_OVERRIDES][refNumber]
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
  req.session.data[SESSION_KEYS.STATUS_OVERRIDES][refNumber] = {
    packagingStatus: action,
    actionedBy: userName,
    actionDate: now.toISOString(),
    actionTime: actionTimeDisplay,
    rejectReason: reason || null,
    historyEntries: existingHistory
  }
  return true
}

function applyAcceptOverride (req, refNumber) {
  return _applyOverride(req, refNumber, 'Accepted', null)
}

function applyRejectOverride (req, refNumber, reason) {
  return _applyOverride(req, refNumber, 'Rejected', reason)
}

// ============================================
// HELPER: Case comments (shared across both personas)
// ============================================
//
// Append-only log of case notes per refNumber. Visible to both personas.
// Each entry: { id, author, roleLabel, teamLabel, region, timestamp, text }

function getCommentsFor (req, refNumber) {
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  var list = bag[refNumber] || []
  // Newest first for display.
  return list.slice().sort(function (a, b) {
    return new Date(b.timestamp) - new Date(a.timestamp)
  })
}

function addCommentForUser (req, refNumber, text, currentUser) {
  var trimmed = (text || '').trim()
  if (!trimmed || !refNumber) return false
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  if (!bag[refNumber]) bag[refNumber] = []
  // Stamp the note just after the most recent activity on the case so it
  // sorts to the top of the newest-first timeline (the seeded submission
  // dates can sit ahead of the prototype's wall clock).
  var stampMs = Math.max(Date.now(), _latestActivityMs(req, refNumber) + 60000)
  bag[refNumber].push({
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
// HELPER: Build the activity timeline for a submission
// ============================================
//
// One chronological list (newest first) built from:
//   - the submission record itself — a 'submitted' event from its date/time
//   - the session override history — 'Accepted' / 'Rejected' events
//   - live unassign events (session)
//   - live case notes (session)
// Every item carries a `kind` ('system' | 'note'). System items carry a
// normalised `event` so the template can build the right bold lead.

function _activitySortTime (dateText, timeText) {
  return new Date((dateText || '') + ' ' + (timeText || '')).getTime() || 0
}

function _latestActivityMs (req, refNumber) {
  var max = 0
  function bump (t) { if (t > max) max = t }
  var sub = _findSubmissionRaw(refNumber)
  if (sub) bump(_activitySortTime(sub.date, sub.time))
  var overrides = req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}
  var override = overrides[refNumber]
  ;((override && override.historyEntries) || []).forEach(function (e) {
    bump(_activitySortTime(e.date, e.time))
  })
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  ;(bag[refNumber] || []).forEach(function (c) { bump(new Date(c.timestamp).getTime() || 0) })
  var ub = req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] || {}
  ;(ub[refNumber] || []).forEach(function (e) { bump(_activitySortTime(e.date, e.time)) })
  return max
}

// Record an unassign event on the case timeline.
function recordUnassignEvent (req, refNumber, byName) {
  if (!refNumber) return
  var stampMs = Math.max(Date.now(), _latestActivityMs(req, refNumber) + 60000)
  var d = new Date(stampMs)
  var dateStr = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  var timeStr = (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes()
  var bag = req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] || {}
  if (!bag[refNumber]) bag[refNumber] = []
  bag[refNumber].push({ by: byName || 'Unknown user', date: dateStr, time: timeStr })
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

function buildActivityFor (req, refNumber, sub) {
  var items = []

  // Submitted event from the record itself.
  if (sub && sub.date) {
    items.push(_systemActivityItem('submitted', { date: sub.date, time: sub.time }))
  }

  // Accepted / Rejected events from the session override history.
  var overrides = req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}
  var override = overrides[refNumber]
  ;((override && override.historyEntries) || []).forEach(function (e) {
    items.push(_systemActivityItem((e.action || '').toLowerCase(), e))
  })

  // Live unassign events (session).
  var unassignBag = req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] || {}
  ;(unassignBag[refNumber] || []).forEach(function (e) {
    items.push(_systemActivityItem('unassigned', e))
  })

  // Live case notes (session).
  getCommentsFor(req, refNumber).forEach(function (c) {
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
// HELPER: Add allocation data to submissions
// ============================================

function addAllocationData (subs, allocations, teamMembers) {
  var memberLookup = {}
  // Resolve names for everyone who could hold a case — caseworkers AND the
  // team lead (a team lead can assign work to themselves).
  getAllTeamMembers().concat(teamMembers || []).forEach(function (m) {
    memberLookup[m.id] = m.name
  })

  return subs.map(function (sub) {
    var memberId = allocations[sub.refNumber] || null
    return Object.assign({}, sub, {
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

  // Use only submissions still awaiting review (Pending) — seeding
  // allocations onto Accepted/Rejected cases is meaningless.
  var subs = enrichSubmissions({}).filter(function (s) {
    return s.packagingStatus === 'Pending'
  })

  // Stable order: alphabetical by orgName so the seed is deterministic.
  subs.sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

  // Seed every queried submission as assigned — mirrors the registration
  // allocation seeding pattern. Assign roughly half of the pending pool,
  // with the first 10 going to the EA caseworker persona (cs-cw-01), the
  // rest round-robin across the other caseworkers.
  var allocations = {}
  var others = caseworkers.slice(1)
  var assignedSoFar = 0
  subs.forEach(function (sub, idx) {
    if (idx % 2 === 1) return
    var target = assignedSoFar < 10
      ? caseworkers[0]
      : (others.length > 0 ? others[(assignedSoFar - 10) % others.length] : caseworkers[0])
    allocations[sub.refNumber] = target.id
    assignedSoFar++
  })

  req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations
}

// ============================================
// HELPER: Workload breakdown per caseworker
// ============================================

function getWorkloadBreakdown (subs, allocations, teamMembers) {
  return teamMembers.map(function (member) {
    var allocated = subs.filter(function (s) {
      return allocations[s.refNumber] === member.id
    })

    var awaitingReview = allocated.filter(function (s) {
      return s.packagingStatus === 'Pending'
    }).length

    var accepted = allocated.filter(function (s) {
      return s.packagingStatus === 'Accepted'
    }).length

    var rejected = allocated.filter(function (s) {
      return s.packagingStatus === 'Rejected'
    }).length

    return {
      id: member.id,
      name: member.name,
      totalAllocated: allocated.length,
      awaitingReview: awaitingReview,
      accepted: accepted,
      rejected: rejected
    }
  })
}

// ============================================
// HELPER: Distribute by custom per-person counts
// ============================================

function distributeByCustomCounts (unallocatedRefs, teamMembers, customCounts) {
  var result = {}
  var pool = unallocatedRefs.slice()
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
// HELPER: Unallocated submissions for bulk-assign
// ============================================
// Bulk assign operates on the Pending pool only (no queried concept in
// packaging data). Returns only submissions with no caseworker yet.
function unallocatedForStatus (allSubs) {
  return allSubs.filter(function (sub) {
    if (sub.allocatedTo) return false
    return sub.packagingStatus === 'Pending'
  })
}

// ============================================
// HELPER: Build per-tab data + stat panels for an allocation list page
// ============================================
//
// Takes the full enriched + allocation-stamped submission list and returns
// everything needed to render submissions-tabs--allocation + the
// allocation panel.
//
// Tab definitions:
//   Pending   packagingStatus Pending (awaiting review)
//   Accepted  packagingStatus Accepted
//   Rejected  packagingStatus Rejected

var STATUS_SORT_ORDER = { 'Pending': 1, 'Accepted': 2, 'Rejected': 3 }

function buildListPageData (allSubs, currentUserId) {
  // Each tab has its own default sort.
  //   Pending   → unallocated first, then oldest submission date first
  //   Accepted  → oldest submission date first
  //   Rejected  → oldest submission date first

  var pending = allSubs.filter(function (s) {
    return s.packagingStatus === 'Pending'
  }).map(function (sub) {
    var iso = sub.submissionDateIso || 'zzzz'
    // Compound key on the "Assigned to" column: unallocated rows (rank 0)
    // surface first sorted by oldest submission date; allocated rows
    // (rank 1) sort by assignee name then date.
    var key = sub.allocatedTo
      ? '1-' + String(sub.allocatedToName || '').toLowerCase() + '-' + iso + '-' + sub.orgName
      : '0-' + iso + '-' + sub.orgName
    return Object.assign({}, sub, {
      pendingSortKey: key,
      displayStatusSortKey: (STATUS_SORT_ORDER[sub.displayStatus] || 9) + '-' + iso + '-' + sub.orgName
    })
  }).sort(function (a, b) { return a.pendingSortKey.localeCompare(b.pendingSortKey) })

  var byDate = function (tabKeyName) {
    return function (sub) {
      var patch = {}
      patch[tabKeyName] = (sub.submissionDateIso || 'zzzz') + '-' + sub.orgName
      return Object.assign({}, sub, patch)
    }
  }
  var sortByKey = function (tabKeyName) {
    return function (a, b) { return a[tabKeyName].localeCompare(b[tabKeyName]) }
  }

  var accepted = allSubs.filter(function (s) { return s.packagingStatus === 'Accepted' })
    .map(byDate('acceptedSortKey')).sort(sortByKey('acceptedSortKey'))

  var rejected = allSubs.filter(function (s) { return s.packagingStatus === 'Rejected' })
    .map(byDate('rejectedSortKey')).sort(sortByKey('rejectedSortKey'))

  // Allocation stats — status buckets plus a live "total assigned".
  var pendingStatCount = pending.length
  var acceptedStatCount = accepted.length
  var allocatedCount = allSubs.filter(function (s) { return !!s.allocatedTo }).length

  // Per-status allocation splits for the by-status breakdown panel.
  var pendingAssignedCount = pending.filter(function (s) { return !!s.allocatedTo }).length
  var acceptedAssignedCount = accepted.filter(function (s) { return !!s.allocatedTo }).length
  var rejectedAssignedCount = rejected.filter(function (s) { return !!s.allocatedTo }).length

  // Mine vs all count.
  var mineCount = currentUserId
    ? allSubs.filter(function (s) { return s.allocatedTo === currentUserId }).length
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
    allCount: allSubs.length
  }
}

// Filter list to only those assigned to a specific caseworker.
function filterToMine (allSubs, currentUserId) {
  return allSubs.filter(function (s) { return s.allocatedTo === currentUserId })
}

// Build the "Assigned to me" tab: the user's full pile across all statuses,
// sorted Pending → Accepted → Rejected (oldest pending first). Each row
// carries displayStatusSortKey so the status-column tag and client-side
// re-sort line up with the server.
function buildMineTab (allSubs, currentUserId) {
  return filterToMine(allSubs, currentUserId).map(function (sub) {
    var rank = STATUS_SORT_ORDER[sub.displayStatus] || 9
    var secondary = sub.displayStatus === 'Pending'
      ? (sub.submissionDateIso || 'zzzz')
      : 'zzzz'
    return Object.assign({}, sub, {
      displayStatusSortKey: rank + '-' + secondary + '-' + sub.orgName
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
// (already filtered to producer type), and returns the term + results.

function buildSearchVars (req, scopedSubs) {
  var searchTerm = String(req.query['reg-search'] || '').trim()
  var searchResults = []
  if (searchTerm) {
    var q = searchTerm.toLowerCase()
    searchResults = scopedSubs.filter(function (sub) {
      return String(sub.orgName || '').toLowerCase().indexOf(q) !== -1 ||
             String(sub.orgId || '').toLowerCase().indexOf(q) !== -1 ||
             String(sub.refNumber || '').toLowerCase().indexOf(q) !== -1
    })
  }
  return { searchTerm: searchTerm, searchResults: searchResults }
}

// ============================================
// PERSONAS — auto-applied on journey entry (mirrors the CoC allocation model)
// ============================================

var PERSONAS = {
  'team-lead': {
    currentUser: {
      id: 'cs-tl-01',
      name: 'Rachel Adams',
      role: 'team-lead',
      team: 'compliance-schemes',
      teamLabel: 'Environment Agency',
      roleLabel: 'Team Lead'
    }
  },
  'caseworker': {
    currentUser: {
      id: 'cs-cw-01',
      name: 'Sarah Sheridan',
      role: 'caseworker',
      team: 'compliance-schemes',
      teamLabel: 'Environment Agency',
      roleLabel: 'Caseworker'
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

function registerManagePackagingDataAllocationRoutes (router) {
  // Shared loader: enriched + allocation-stamped submission list.
  function loadSubs (req) {
    var subs = enrichSubmissions(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    return addAllocationData(subs, allocations, getTeamMembers())
  }

  // Shared renderer for both list pages.
  function renderListPage (req, res, personaKey) {
    applyPersonaForJourney(req, personaKey)
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allSubs = loadSubs(req)

    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var directProducerCount = allSubs.filter(function (s) { return s.producerType === 'direct-producer' }).length
    var complianceSchemeCount = allSubs.filter(function (s) { return s.producerType === 'compliance-scheme' }).length
    var typeFilteredSubs = allSubs.filter(function (s) { return s.producerType === producerType })

    var data = buildListPageData(typeFilteredSubs, currentUser.id)

    // "Assigned to me" tab — full pile across all statuses.
    var mineSubs = buildMineTab(typeFilteredSubs, currentUser.id)
    data.mineTab = { data: mineSubs, count: mineSubs.length }
    data.mineCount = mineSubs.length

    // Caseworkers no longer allocate their own work — the team lead manages
    // allocation — so the caseworker page is a "Your tasks" view: their own pile
    // split across "Submissions to action" (Pending) and "Completed submissions"
    // (Accepted + Rejected, kept for audit).
    //   - Active: oldest submission first (clear the most overdue work first).
    //   - Completed: most recent first (a record of what's been done).
    // dateSortKey drives the Date submitted column data-sort-value so the
    // client-side re-sort matches the server order; no date → '9999-99-99' so it
    // sorts last when oldest-first.
    if (personaKey === 'caseworker') {
      var ACTIVE_STATUSES = { 'Pending': true }
      var mineWithDateKey = mineSubs.map(function (sub) {
        var iso = sub.submissionDateIso || '9999-99-99'
        return Object.assign({}, sub, { dateSortKey: iso + '-' + sub.orgName })
      })
      var mineActive = mineWithDateKey
        .filter(function (s) { return ACTIVE_STATUSES[s.packagingStatus] })
        .sort(function (a, b) { return a.dateSortKey.localeCompare(b.dateSortKey) })
      var mineCompleted = mineWithDateKey
        .filter(function (s) { return !ACTIVE_STATUSES[s.packagingStatus] })
        .sort(function (a, b) { return b.dateSortKey.localeCompare(a.dateSortKey) })
      data.mineTab = { data: mineActive, count: mineActive.length }
      data.mineCompletedTab = { data: mineCompleted, count: mineCompleted.length }
      data.mineCount = mineActive.length
    }

    if (personaKey === 'team-lead') {
      // Caseworker allocation breakdown for the team-lead allocation-first
      // overview. Scoped to the current producer-type view, sorted heaviest
      // active caseload first so whoever is carrying the most pending work
      // surfaces at the top.
      var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
      data.caseworkerAllocations = getWorkloadBreakdown(typeFilteredSubs, allocations, getTeamMembers())
        .sort(function (a, b) { return b.awaitingReview - a.awaitingReview })
      data.caseworkerAllocatedTotal = data.caseworkerAllocations.reduce(function (sum, cw) {
        return sum + cw.totalAllocated
      }, 0)
      data.caseworkerActiveTotal = data.caseworkerAllocations.reduce(function (sum, cw) {
        return sum + cw.awaitingReview
      }, 0)
      // Allocation-first headline figures: pending split by allocation state.
      data.allocationStats.toAllocate = data.allocationStats.pendingUnassigned
      data.allocationStats.inProgress = data.allocationStats.pendingAssigned
    }

    var search = buildSearchVars(req, typeFilteredSubs)

    var successBanner = req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    delete req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    var assignError = req.session.data[SESSION_KEYS.ASSIGN_ERROR]
    delete req.session.data[SESSION_KEYS.ASSIGN_ERROR]

    // The caseworker "Your tasks" list is active-focused: completed reviews drop
    // into a separate audit tab, so the copy emphasises work to do.
    var caseworkerLabels = personaKey === 'caseworker' ? {
      mineTabLabel: 'Your tasks',
      mineSummaryBase: 'submission{n_s} to action',
      mineCaptionText: 'Active submissions',
      mineEmptyText: 'You have no submissions to action.'
    } : {}

    res.render(VIEW + '/' + personaKey + '/submissions', Object.assign(data, search, caseworkerLabels, {
      activeTab: req.query.tab || (personaKey === 'team-lead' ? 'pending' : 'mine'),
      currentUserId: currentUser.id,
      producerType: producerType,
      directProducerCount: directProducerCount,
      complianceSchemeCount: complianceSchemeCount,
      successBanner: successBanner,
      assignError: assignError,
      version: version
    }))
  }

  // Shared renderer for both detail pages.
  function renderDetailsPage (req, res, personaKey) {
    applyPersonaForJourney(req, personaKey)
    var refNumber = req.query.ref
    var currentUser = req.session.data['currentUser'] || {}
    var allSubs = loadSubs(req)

    var sub = allSubs.find(function (s) { return s.refNumber === refNumber })
    if (!sub) {
      return res.redirect(BASE + '/' + personaKey + '/submissions')
    }

    // Generate a packaging data filename if not present.
    var orgIdShort = sub.orgId || sub.refNumber || 'unknown'
    var submissionPeriodFormatted = (sub.SubmissionPeriod || '')
      .replace(/\s+/g, '-')
      .replace(/to/g, '-')
      .toLowerCase()
    sub.packagingDataFile = sub.packagingDataFile || ('PackagingData_' + orgIdShort + '_' + submissionPeriodFormatted + '.csv')

    // Get telephone from submission or from first person if available.
    if (!sub.telephone && sub.persons && sub.persons.length > 0) {
      sub.telephone = sub.persons[0].telephone || null
    }

    var isMine = sub.allocatedTo === currentUser.id
    var isUnallocated = !sub.allocatedTo

    // One-time banners after the accept / reject actions.
    var acceptSuccess = req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] === refNumber
    var rejectSuccess = req.session.data[SESSION_KEYS.REJECT_SUCCESS] === refNumber
    if (acceptSuccess) delete req.session.data[SESSION_KEYS.ACCEPT_SUCCESS]
    if (rejectSuccess) delete req.session.data[SESSION_KEYS.REJECT_SUCCESS]

    var canCompare = dataComparison.hasComparison(sub.orgId)
    var compareUrl = '/' + version + '/caseworking/data-comparison/compare?orgId=' + encodeURIComponent(sub.orgId || '') + '&type=packaging'

    res.render(VIEW + '/' + personaKey + '/submission-details', {
      submission: sub,
      isMine: isMine,
      isUnallocated: isUnallocated,
      isTeamLead: personaKey === 'team-lead',
      acceptSuccess: acceptSuccess,
      rejectSuccess: rejectSuccess,
      canCompare: canCompare,
      compareUrl: compareUrl,
      journeyBase: BASE + '/' + personaKey,
      comments: getCommentsFor(req, refNumber),
      activity: buildActivityFor(req, refNumber, sub),
      commentError: takeCommentError(req),
      addCommentUrl: BASE + '/' + personaKey + '/add-note',
      version: version
    })
  }

  // ============================================
  // ACCEPT / REJECT JOURNEY (shared between personas)
  // ============================================
  //
  // Routes accept/reject through this allocation journey so the back/forward
  // stays inside the allocation experience. State is written to the feature's
  // own STATUS_OVERRIDES bag — deliberately separate from the main
  // packaging-data pages' session flags.

  function registerActionRoutes (personaKey) {
    var journeyBase = BASE + '/' + personaKey
    var routeBase = '/caseworking/manage-packaging-data/allocation/' + personaKey

    router.get(routeBase + '/accept-submission', function (req, res) {
      applyPersonaForJourney(req, personaKey)
      var sub = _findSubmissionRaw(req.query.ref)
      if (!sub) return res.redirect(journeyBase + '/submissions')
      res.render(VIEW + '/accept-submission', {
        submission: sub,
        ref: sub.refNumber,
        journeyBase: journeyBase,
        version: version
      })
    })

    router.post(routeBase + '/accept-submission', function (req, res) {
      var refNumber = req.body.ref
      var sub = _findSubmissionRaw(refNumber)
      if (!sub) return res.redirect(journeyBase + '/submissions')
      var choice = req.body['confirm-accept']
      if (choice !== 'yes' && choice !== 'no') {
        var errText = 'Select yes or no'
        return res.render(VIEW + '/accept-submission', {
          submission: sub,
          ref: sub.refNumber,
          journeyBase: journeyBase,
          version: version,
          errors: {
            summary: [{ text: errText, href: '#confirm-accept' }],
            confirmAccept: { text: errText }
          }
        })
      }
      if (choice !== 'yes') {
        return res.redirect(journeyBase + '/submission-details?ref=' + encodeURIComponent(refNumber))
      }
      applyAcceptOverride(req, refNumber)
      req.session.data[SESSION_KEYS.ACCEPT_SUCCESS] = refNumber
      res.redirect(journeyBase + '/submission-details?ref=' + encodeURIComponent(refNumber))
    })

    router.get(routeBase + '/reject-submission', function (req, res) {
      applyPersonaForJourney(req, personaKey)
      var sub = _findSubmissionRaw(req.query.ref)
      if (!sub) return res.redirect(journeyBase + '/submissions')
      res.render(VIEW + '/reject-submission', {
        submission: sub,
        ref: sub.refNumber,
        journeyBase: journeyBase,
        version: version
      })
    })

    router.post(routeBase + '/reject-submission', function (req, res) {
      var refNumber = req.body.ref
      var sub = _findSubmissionRaw(refNumber)
      if (!sub) return res.redirect(journeyBase + '/submissions')
      var reason = (req.body['reject-reason'] || '').trim()
      if (!reason) {
        var errText = 'Enter why you are rejecting this submission'
        return res.render(VIEW + '/reject-submission', {
          submission: sub,
          ref: sub.refNumber,
          journeyBase: journeyBase,
          version: version,
          errors: {
            summary: [{ text: errText, href: '#reject-reason' }],
            rejectReason: { text: errText }
          }
        })
      }
      applyRejectOverride(req, refNumber, reason)
      req.session.data[SESSION_KEYS.REJECT_SUCCESS] = refNumber
      res.redirect(journeyBase + '/submission-details?ref=' + encodeURIComponent(refNumber))
    })

    // Add-note POST for the activity timeline.
    router.post(routeBase + '/add-note', function (req, res) {
      var refNumber = req.body.ref
      var text = req.body['comment-text']
      var currentUser = req.session.data['currentUser'] || {}
      var detailsUrl = journeyBase + '/submission-details?ref=' + encodeURIComponent(refNumber)
      if (!text || !text.trim()) {
        req.session.data[SESSION_KEYS.COMMENT_ERROR] = true
        return res.redirect(detailsUrl + '#case-notes')
      }
      addCommentForUser(req, refNumber, text, currentUser)
      res.redirect(detailsUrl + '#case-notes')
    })
  }

  // ============================================
  // EA TEAM LEAD JOURNEY
  // ============================================

  router.get('/caseworking/manage-packaging-data/allocation/team-lead/scenario', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    res.render(VIEW + '/team-lead/scenario', { version: version })
  })

  router.get('/caseworking/manage-packaging-data/allocation/team-lead/submissions', function (req, res) {
    renderListPage(req, res, 'team-lead')
  })

  router.get('/caseworking/manage-packaging-data/allocation/team-lead/submission-details', function (req, res) {
    renderDetailsPage(req, res, 'team-lead')
  })

  // ------------------------------------------
  // Multi-select assign-to-caseworker flow (two steps, mirrors CoC):
  //   POST /assign-to-caseworker          — stash selected refs in session
  //   GET  /assign-to-caseworker          — render the caseworker radio picker
  //   POST /assign-to-caseworker/confirm  — apply allocations, banner, redirect
  // ------------------------------------------

  router.post('/caseworking/manage-packaging-data/allocation/team-lead/assign-to-caseworker', function (req, res) {
    var selected = cleanSelection(req.body['selected-refs'])
    var producerType = req.body['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var listUrl = BASE + '/team-lead/submissions?producer-type=' + producerType + '&tab=pending'

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign-caseworker', problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Block if any selected case already has a caseworker — it must be
    // unassigned before it can be assigned to a different caseworker.
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var alreadyAssigned = selected.filter(function (ref) { return !!allocations[ref] })
    if (alreadyAssigned.length > 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign-caseworker', problem: 'already-assigned', count: alreadyAssigned.length }
      return res.redirect(listUrl)
    }

    req.session.data[SESSION_KEYS.PENDING_ASSIGN] = { refs: selected, producerType: producerType }
    res.redirect(BASE + '/team-lead/assign-to-caseworker')
  })

  // Build the locals object used by both the GET picker and the POST
  // error-path re-render. Returns null if there's nothing pending.
  function buildAssignPickerLocals (req) {
    var pending = req.session.data[SESSION_KEYS.PENDING_ASSIGN]
    if (!pending || !pending.refs || pending.refs.length === 0) return null

    var members = getTeamMembers()
    var enrichedSubs = loadSubs(req)
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}

    var selectedSubs = pending.refs
      .map(function (ref) { return enrichedSubs.find(function (s) { return s.refNumber === ref }) })
      .filter(Boolean)

    var workload = getWorkloadBreakdown(enrichedSubs, allocations, members)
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
      selectedSubs: selectedSubs,
      selectedCount: selectedSubs.length,
      members: radioMembers,
      producerType: pending.producerType,
      cancelHref: BASE + '/team-lead/submissions?producer-type=' + pending.producerType + '&tab=pending',
      version: version
    }
  }

  router.get('/caseworking/manage-packaging-data/allocation/team-lead/assign-to-caseworker', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    var locals = buildAssignPickerLocals(req)
    if (!locals) {
      return res.redirect(BASE + '/team-lead/submissions')
    }
    res.render(VIEW + '/team-lead/assign-to-caseworker', locals)
  })

  router.post('/caseworking/manage-packaging-data/allocation/team-lead/assign-to-caseworker/confirm', function (req, res) {
    var pending = req.session.data[SESSION_KEYS.PENDING_ASSIGN]
    var memberId = req.body['assign-to']
    if (!pending || !pending.refs || pending.refs.length === 0) {
      return res.redirect(BASE + '/team-lead/assign-to-caseworker')
    }

    var members = getTeamMembers()
    var validMember = !!memberId && members.some(function (m) { return m.id === memberId })

    // Missing or invalid caseworker — re-render the picker with an inline error.
    if (!validMember) {
      var locals = buildAssignPickerLocals(req)
      if (!locals) {
        return res.redirect(BASE + '/team-lead/assign-to-caseworker')
      }
      locals.errors = {
        summary: [{ text: 'Select a caseworker', href: '#assign-to' }],
        assignTo: { text: 'Select a caseworker' }
      }
      return res.render(VIEW + '/team-lead/assign-to-caseworker', locals)
    }

    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    pending.refs.forEach(function (ref) { allocations[ref] = memberId })
    req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations

    var memberName = memberId
    for (var i = 0; i < members.length; i++) if (members[i].id === memberId) { memberName = members[i].name; break }

    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
      type: 'assign',
      count: pending.refs.length,
      memberName: memberName
    }
    delete req.session.data[SESSION_KEYS.PENDING_ASSIGN]

    res.redirect(BASE + '/team-lead/submissions?producer-type=' + pending.producerType + '&tab=pending')
  })

  // ------------------------------------------
  // POST /team-lead/unassign — bulk unassign back to the pool.
  // ------------------------------------------
  router.post('/caseworking/manage-packaging-data/allocation/team-lead/unassign', function (req, res) {
    var selected = cleanSelection(req.body['selected-refs'])
    var producerType = req.body['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var listUrl = BASE + '/team-lead/submissions?producer-type=' + producerType + '&tab=pending'

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Only cases that currently have a caseworker can be unassigned.
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var assignable = selected.filter(function (ref) { return !!allocations[ref] })
    if (assignable.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'already-unassigned', count: selected.length }
      return res.redirect(listUrl)
    }

    var currentUser = req.session.data['currentUser'] || {}
    var unassigned = 0
    assignable.forEach(function (ref) {
      if (allocations[ref]) {
        delete allocations[ref]
        recordUnassignEvent(req, ref, currentUser.name)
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
  router.post('/caseworking/manage-packaging-data/allocation/team-lead/assign-to-me', function (req, res) {
    handleAssignToMe(req, res, 'team-lead')
  })

  // ------------------------------------------
  // Assign-by-count — quick allocate N pending submissions to one caseworker.
  // Reached from the "Assigned to caseworkers" overview on the team-lead list.
  // Draws `count` cases from the top of the unallocated pending pool.
  // ------------------------------------------
  function buildAssignCountLocals (req, memberId, producerType) {
    var members = getTeamMembers()
    var member = members.find(function (m) { return m.id === memberId })
    if (!member) return null

    var typeFiltered = loadSubs(req).filter(function (s) { return s.producerType === producerType })
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var poolCount = unallocatedForStatus(typeFiltered).length
    var w = getWorkloadBreakdown(typeFiltered, allocations, members)
      .find(function (x) { return x.id === memberId }) || { awaitingReview: 0 }

    return {
      memberId: member.id,
      memberName: member.name,
      producerType: producerType,
      poolCount: poolCount,
      currentCaseload: w.awaitingReview,
      cancelHref: BASE + '/team-lead/submissions?producer-type=' + producerType + '&tab=pending',
      version: version
    }
  }

  router.get('/caseworking/manage-packaging-data/allocation/team-lead/assign-count', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    seedAllocationsIfEmpty(req)
    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var locals = buildAssignCountLocals(req, req.query.member, producerType)
    if (!locals) {
      return res.redirect(BASE + '/team-lead/submissions')
    }
    res.render(VIEW + '/team-lead/assign-count', locals)
  })

  router.post('/caseworking/manage-packaging-data/allocation/team-lead/assign-count', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    seedAllocationsIfEmpty(req)
    var producerType = req.body['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var memberId = req.body['member']
    var locals = buildAssignCountLocals(req, memberId, producerType)
    if (!locals) {
      return res.redirect(BASE + '/team-lead/submissions')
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
      return res.render(VIEW + '/team-lead/assign-count', locals)
    }

    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var pool = unallocatedForStatus(loadSubs(req).filter(function (s) { return s.producerType === producerType }))
    var assigned = Math.min(count, pool.length)
    for (var i = 0; i < assigned; i++) {
      allocations[pool[i].refNumber] = memberId
    }
    req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations

    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
      type: 'assign',
      count: assigned,
      memberName: locals.memberName
    }
    res.redirect(BASE + '/team-lead/submissions?producer-type=' + producerType + '&tab=pending')
  })

  // ============================================
  // EA CASEWORKER JOURNEY
  // ============================================

  router.get('/caseworking/manage-packaging-data/allocation/caseworker/scenario', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    res.render(VIEW + '/caseworker/scenario', { version: version })
  })

  router.get('/caseworking/manage-packaging-data/allocation/caseworker/submissions', function (req, res) {
    renderListPage(req, res, 'caseworker')
  })

  router.get('/caseworking/manage-packaging-data/allocation/caseworker/submission-details', function (req, res) {
    renderDetailsPage(req, res, 'caseworker')
  })

  // Caseworker self-allocation removed — allocation is now managed by the team
  // lead. The former POST /caseworker/assign-to-me and GET /caseworker/assign-self
  // handlers (and the list's "Assign to me" controls) have been retired.

  // Shared assign-to-me handler — only unassigned cases can be claimed.
  // Distinguishes cases already assigned to the user themselves from cases
  // assigned to someone else (those must be unassigned first).
  function handleAssignToMe (req, res, personaKey) {
    var currentUser = req.session.data['currentUser'] || {}
    if (!currentUser.id) {
      return res.redirect('/')
    }

    var selected = cleanSelection(req.body['selected-refs'])
    var producerType = req.body['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var listUrl = BASE + '/' + personaKey + '/submissions?producer-type=' + producerType + '&tab=pending'

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign-me', problem: 'empty' }
      return res.redirect(listUrl)
    }

    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var assignedToOther = selected.filter(function (ref) { return allocations[ref] && allocations[ref] !== currentUser.id })
    var assignedToSelf = selected.filter(function (ref) { return allocations[ref] === currentUser.id })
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
    selected.forEach(function (ref) {
      allocations[ref] = currentUser.id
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
  registerActionRoutes('team-lead')
  registerActionRoutes('caseworker')

  // ============================================
  // TEAM-LEAD BULK DISTRIBUTE
  // ============================================

  router.get('/caseworking/manage-packaging-data/allocation/distribute-settings', function (req, res) {
    var allSubs = loadSubs(req)

    // Packaging data bulk distribute is Pending only (no queried concept).
    req.session.data[SESSION_KEYS.BULK_STATUS] = 'pending'

    var unallocated = unallocatedForStatus(allSubs)

    var members = getTeamMembers()
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var workload = getWorkloadBreakdown(allSubs, allocations, members)

    var teamMembers = members.map(function (m, i) {
      return {
        name: m.name,
        id: m.id,
        currentWorkload: workload[i] ? workload[i].totalAllocated : 0
      }
    })

    res.render(VIEW + '/distribute-settings', {
      teamMembers: teamMembers,
      unallocatedCount: unallocated.length,
      version: version
    })
  })

  router.post('/caseworking/manage-packaging-data/allocation/distribute-settings', function (req, res) {
    var members = getTeamMembers()
    var customCounts = {}
    for (var i = 0; i < members.length; i++) {
      customCounts[members[i].id] = parseInt(req.body['count-' + members[i].id], 10) || 0
    }

    var allSubs = loadSubs(req)
    var unallocatedRefs = unallocatedForStatus(allSubs)
      .map(function (s) { return s.refNumber })

    var proposed = distributeByCustomCounts(unallocatedRefs, members, customCounts)
    req.session.data[SESSION_KEYS.PROPOSED] = proposed
    req.session.data[SESSION_KEYS.CUSTOM_COUNTS] = customCounts

    res.redirect(BASE + '/distribute-review')
  })

  router.get('/caseworking/manage-packaging-data/allocation/distribute-review', function (req, res) {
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

    res.render(VIEW + '/distribute-review', {
      reviewData: reviewData,
      totalToAssign: totalToAssign,
      version: version
    })
  })

  router.post('/caseworking/manage-packaging-data/allocation/distribute-review', function (req, res) {
    var proposed = req.session.data[SESSION_KEYS.PROPOSED] || {}
    var existing = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    Object.assign(existing, proposed)
    req.session.data[SESSION_KEYS.ALLOCATIONS] = existing

    var count = Object.keys(proposed).length
    delete req.session.data[SESSION_KEYS.PROPOSED]
    delete req.session.data[SESSION_KEYS.CUSTOM_COUNTS]
    delete req.session.data[SESSION_KEYS.BULK_STATUS]

    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'distribute', count: count }
    res.redirect(BASE + '/team-lead/submissions')
  })
}

// ============================================
// EXPORT: caseworker's outstanding items for the basic-user homepage
// ============================================
//
// Returns the current user's active (outstanding) packaging submissions,
// normalised to the shared homepage-item shape. Seeds allocations on first
// call so counts match the caseworker submissions page.

// Reporting-half suffix from the record's SubmissionPeriod, so a "Packaging
// data" row is distinguishable from the producer's registration at a glance.
// Full-year periods (small producers report annually) get no suffix.
function periodSuffix (submissionPeriod) {
  var p = String(submissionPeriod || '')
  if (/july to december/i.test(p)) return ' (H2)'
  if (/january to june/i.test(p)) return ' (H1)'
  return ''
}

function getCaseworkerActiveItems (req, currentUserId, ver) {
  if (!currentUserId) return []
  seedAllocationsIfEmpty(req)
  var subs = enrichSubmissions(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
  subs = addAllocationData(subs, req.session.data[SESSION_KEYS.ALLOCATIONS] || {}, getTeamMembers())
  var ACTIVE = { 'Pending': true }
  return subs
    .filter(function (s) { return s.allocatedTo === currentUserId && ACTIVE[s.packagingStatus] })
    .map(function (s) {
      return {
        processKey: 'packaging',
        process: 'Packaging data' + periodSuffix(s.SubmissionPeriod),
        orgName: s.orgName,
        orgId: s.orgId || '',
        reference: s.refNumber || '',
        subType: s.typeLabel || '',
        // Submission period mirrors the v1 packaging-data-submissions listing;
        // packaging data carries no reference number of its own.
        submissionPeriod: s.SubmissionPeriod || '',
        status: s.displayStatus,
        statusClass: s.displayStatusClass || 'govuk-tag--blue',
        dateLabel: s.date || '',
        dateIso: s.submissionDateIso || '',
        dateHeader: 'Date submitted',
        detailHref: '/' + ver + '/caseworking/manage-packaging-data/allocation/caseworker/submission-details?ref=' + encodeURIComponent(s.refNumber)
      }
    })
}

module.exports = { registerManagePackagingDataAllocationRoutes, getCaseworkerActiveItems }
