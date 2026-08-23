// ============================================
// V3 DIRECT-REGISTRANTS REGISTRATION ROUTES
// ============================================
//
// Applies the CoC allocation working model (iteration 2) to registration
// submissions for the direct-registrants team. Two persona journeys:
// admin-user (oversight + bulk distribute/assign) and basic-user
// ("Your tasks" + review). Both rendered against the EA compliance-schemes
// team, with a producer-type sub-nav splitting direct producers from
// compliance schemes.
//
// Fully isolated from the CoC and manage-registration allocation features —
// own session keys (dr3-*), own status-override bag, registration data only.
//
// Exports: registerDirectRegistrantsRegistrationRoutes
// ============================================

var teamConfig = require('../../data/team-config.json')
var version = 'v3'

// Use the RAW submissions data, not data-loader's loadSubmissions():
// the loader flattens each compliance scheme into two per-producer-size
// rows that share one orgId. Allocation is one case per registration
// submission, keyed by orgId, so the raw one-row-per-scheme records
// are the right shape here.
var allSubmissions = require('../../data/submissions.json')

// Data comparison POC engine — used only to decide whether a "Compare data"
// button can be shown for this producer (deep-links out, never modifies state).
var dataComparison = require('../../lib/data-comparison-engine')

var SESSION_KEYS = {
  ALLOCATIONS: 'dr3-allocations',
  PROPOSED: 'dr3-proposed-allocations',
  SUCCESS_BANNER: 'dr3-allocation-success',
  ASSIGN_ERROR: 'dr3-assign-error',
  COMMENT_ERROR: 'dr3-comment-error',
  STATUS_OVERRIDES: 'dr3-reg-status-overrides',
  COMMENTS: 'dr3-case-comments',
  UNASSIGN_EVENTS: 'dr3-unassign-events',
  GRANT_SUCCESS: 'dr3-grant-success',
  REFUSE_SUCCESS: 'dr3-refuse-success',
  BULK_STATUS: 'dr3-bulk-assign-status',
  CUSTOM_COUNTS: 'dr3-custom-counts',
  PENDING_ASSIGN: 'dr3-team-lead-pending-assignment'
}

var BASE = '/' + version + '/direct-registrants/registration'
var VIEW = version + '/direct-registrants/registration'

// ============================================
// HELPERS: Registration pool
// ============================================
//
// The allocation pool is every registration submission — the same records
// the v1 manage-registration list shows. Submissions are keyed by orgId
// (unique per registration submission).

function _findSubmissionRaw (orgId) {
  if (!orgId) return null
  return allSubmissions.find(function (s) {
    return s.orgId === orgId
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

// Tag class per registration status — matches the registrationStatusColour
// values already used on the main manage-registration pages, except where
// a session override applies (Granted → green, Refused → red).
var STATUS_TAG_CLASSES = {
  'Pending': 'govuk-tag--blue',
  'Queried': 'govuk-tag--purple',
  'Granted': 'govuk-tag--green',
  'Refused': 'govuk-tag--red',
  'Cancelled': 'govuk-tag--yellow'
}

// ============================================
// HELPER: Enrich registrations with status + override data
// ============================================

function enrichRegistrations (sessionOverrides) {
  var overrides = sessionOverrides || {}
  return allSubmissions
    .map(function (s) {
      var override = overrides[s.orgId]
      var status = (override && override.registrationStatus) || s.registrationStatus || 'Pending'
      return Object.assign({}, s, {
        producerType: _producerTypeFor(s),
        registrationStatus: status,
        displayStatus: status,
        displayStatusClass: STATUS_TAG_CLASSES[status] || 'govuk-tag--blue',
        actionedBy: (override && override.actionedBy) || null,
        actionDate: (override && override.actionDate) || null,
        actionTime: (override && override.actionTime) || null,
        refuseReason: (override && override.refuseReason) || null,
        submissionDateIso: _toIsoDate(s.date)
      })
    })
}

// ============================================
// HELPERS: Grant / Refuse state mutations
// ============================================
//
// Writes into the feature's own STATUS_OVERRIDES bag. Each override carries
// a history entry so the activity timeline can show who actioned the
// submission and when.

function _applyOverride (req, orgId, action, reason) {
  var sub = _findSubmissionRaw(orgId)
  if (!sub) return false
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
  var entry = {
    action: action,
    date: actionDateDisplay,
    time: actionTimeDisplay,
    by: userName
  }
  if (reason) entry.reason = reason
  existingHistory = existingHistory.concat([entry])
  req.session.data[SESSION_KEYS.STATUS_OVERRIDES][orgId] = {
    registrationStatus: action,
    actionedBy: userName,
    actionDate: now.toISOString(),
    actionTime: actionTimeDisplay,
    refuseReason: reason || null,
    historyEntries: existingHistory
  }
  return true
}

function applyGrantOverride (req, orgId) {
  return _applyOverride(req, orgId, 'Granted', null)
}

function applyRefuseOverride (req, orgId, reason) {
  return _applyOverride(req, orgId, 'Refused', reason)
}

// ============================================
// HELPER: Case comments (shared across both personas)
// ============================================
//
// Append-only log of case notes per orgId. Visible to both personas.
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
  // Stamp the note just after the most recent activity on the case so it
  // sorts to the top of the newest-first timeline (the seeded submission
  // dates can sit ahead of the prototype's wall clock).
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
//   - the session override history — 'Granted' / 'Refused' events
//   - live unassign events (session)
//   - live case notes (session)
// Every item carries a `kind` ('system' | 'note'). System items carry a
// normalised `event` so the template can build the right bold lead.

function _activitySortTime (dateText, timeText) {
  return new Date((dateText || '') + ' ' + (timeText || '')).getTime() || 0
}

function _latestActivityMs (req, orgId) {
  var max = 0
  function bump (t) { if (t > max) max = t }
  var sub = _findSubmissionRaw(orgId)
  if (sub) bump(_activitySortTime(sub.date, sub.time))
  var overrides = req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}
  var override = overrides[orgId]
  ;((override && override.historyEntries) || []).forEach(function (e) {
    bump(_activitySortTime(e.date, e.time))
  })
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  ;(bag[orgId] || []).forEach(function (c) { bump(new Date(c.timestamp).getTime() || 0) })
  var ub = req.session.data[SESSION_KEYS.UNASSIGN_EVENTS] || {}
  ;(ub[orgId] || []).forEach(function (e) { bump(_activitySortTime(e.date, e.time)) })
  return max
}

// Record an unassign event on the case timeline.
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

function buildActivityFor (req, orgId, sub) {
  var items = []

  // Submitted event from the record itself.
  if (sub && sub.date) {
    items.push(_systemActivityItem('submitted', { date: sub.date, time: sub.time }))
  }

  // Granted / Refused events from the session override history.
  var overrides = req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}
  var override = overrides[orgId]
  ;((override && override.historyEntries) || []).forEach(function (e) {
    items.push(_systemActivityItem((e.action || '').toLowerCase(), e))
  })

  // Live unassign events (session).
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
// HELPER: Add allocation data to registrations
// ============================================

function addAllocationData (regs, allocations, teamMembers) {
  var memberLookup = {}
  // Resolve names for everyone who could hold a case — caseworkers AND the
  // team lead (a team lead can assign work to themselves).
  getAllTeamMembers().concat(teamMembers || []).forEach(function (m) {
    memberLookup[m.id] = m.name
  })

  return regs.map(function (reg) {
    var memberId = allocations[reg.orgId] || null
    return Object.assign({}, reg, {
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

  // Use only submissions still awaiting review (Pending) —
  // seeding allocations onto Granted/Refused cases is meaningless.
  var regs = enrichRegistrations({}).filter(function (r) {
    return r.registrationStatus === 'Pending'
  })

  // Stable order: alphabetical by orgName so the seed is deterministic.
  regs.sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

  // The registration pool is much smaller than the CoC one (~31 pending),
  // so seed every OTHER submission: roughly half of each producer-type list
  // stays unassigned, giving the self-assign and bulk-distribute flows a
  // realistic pot to draw from. The first 10 seeded go to the EA caseworker
  // persona (cs-cw-01), the rest round-robin across the other caseworkers.
  var allocations = {}
  var others = caseworkers.slice(1)
  var assignedSoFar = 0
  regs.forEach(function (reg, idx) {
    if (idx % 2 === 1) return
    var target = assignedSoFar < 10
      ? caseworkers[0]
      : (others.length > 0 ? others[(assignedSoFar - 10) % others.length] : caseworkers[0])
    allocations[reg.orgId] = target.id
    assignedSoFar++
  })

  // A query is raised by the caseworker reviewing the case, so a queried
  // submission always stays assigned to the person it was originally
  // assigned to. Seed EVERY queried submission with an assignee — the
  // queried pool never holds unassigned work. Round-robin from cs-cw-01
  // so the signed-in caseworker persona holds a queried case too.
  var queried = enrichRegistrations({}).filter(function (r) {
    return r.registrationStatus === 'Queried'
  }).sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })
  queried.forEach(function (reg, idx) {
    allocations[reg.orgId] = caseworkers[idx % caseworkers.length].id
  })

  // Granted and refused submissions stay assigned to whoever reviewed them,
  // so the basic-user Completed tab and the workload table's Granted /
  // Refused columns have content — mirrors the CoC allocation seed, which
  // keeps accepted certificates assigned. Round-robin from cs-cw-01 so the
  // signed-in basic-user persona holds completed work too.
  var completed = enrichRegistrations({}).filter(function (r) {
    return r.registrationStatus === 'Granted' || r.registrationStatus === 'Refused'
  }).sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })
  completed.forEach(function (reg, idx) {
    if (idx % 2 === 1) return
    allocations[reg.orgId] = caseworkers[(idx / 2) % caseworkers.length].id
  })

  // Give the admin user (cs-tl-01) a small caseload of their own so the
  // "Assigned to me" row in the Team workload table has content — mirrors
  // the CoC allocation seed.
  var adminId = (teamConfig.teams['compliance-schemes'].members['team-lead'] || [{}])[0].id
  if (adminId) {
    regs.filter(function (reg) { return !allocations[reg.orgId] })
      .slice(0, 3)
      .forEach(function (reg) { allocations[reg.orgId] = adminId })
  }

  req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations
}

// ============================================
// HELPER: Workload breakdown per caseworker
// ============================================

function getWorkloadBreakdown (regs, allocations, teamMembers) {
  return teamMembers.map(function (member) {
    var allocated = regs.filter(function (r) {
      return allocations[r.orgId] === member.id
    })

    var awaitingReview = allocated.filter(function (r) {
      return r.registrationStatus === 'Pending'
    }).length

    var queried = allocated.filter(function (r) {
      return r.registrationStatus === 'Queried'
    }).length

    var granted = allocated.filter(function (r) {
      return r.registrationStatus === 'Granted'
    }).length

    var refused = allocated.filter(function (r) {
      return r.registrationStatus === 'Refused'
    }).length

    return {
      id: member.id,
      name: member.name,
      totalAllocated: allocated.length,
      awaitingReview: awaitingReview,
      queried: queried,
      pending: awaitingReview,
      granted: granted,
      refused: refused
    }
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
// HELPER: Unallocated submissions for a bulk-assign status pool
// ============================================
// Bulk assign operates on one status pool at a time:
//   'pending'  registrationStatus Pending (the happy path)
//   'queried'  registrationStatus Queried (edge case — assigning a
//              caseworker to chase/monitor while waiting on the producer)
// Granted is never bulk-assigned (individual only). Returns only
// submissions with no caseworker yet.
function unallocatedForStatus (allRegs, status) {
  return allRegs.filter(function (reg) {
    if (reg.allocatedTo) return false
    if (status === 'queried') {
      return reg.registrationStatus === 'Queried'
    }
    return reg.registrationStatus === 'Pending'
  })
}

// Normalise the ?status= param / session value to a known pool.
function normaliseBulkAssignStatus (value) {
  return value === 'queried' ? 'queried' : 'pending'
}

// ============================================
// HELPER: Build per-tab data + stat panels for an allocation list page
// ============================================
//
// Takes the full enriched + allocation-stamped registration list and
// returns everything needed to render registrations-tabs--allocation +
// the allocation panel.
//
// Tab definitions:
//   Pending   registrationStatus Pending (awaiting review)
//   Queried   registrationStatus Queried (waiting on the producer)
//   Granted   registrationStatus Granted
//   Refused   registrationStatus Refused
// Cancelled submissions are historical records and sit outside the tabs
// (they still appear on the "Assigned to me" tab if assigned).

var STATUS_SORT_ORDER = { 'Pending': 1, 'Queried': 2, 'Granted': 3, 'Refused': 4, 'Cancelled': 5 }

function buildListPageData (allRegs, currentUserId) {
  // Each tab has its own default sort.
  //   Pending  → unallocated first, then oldest submission date first
  //   Queried  → oldest submission date first
  //   Granted  → oldest submission date first
  //   Refused  → oldest submission date first
  // Sort keys are computed per-row and exposed as reg.<tab>SortKey so the
  // moj-sortable-table data-sort-value can mirror the server-side order.

  var pending = allRegs.filter(function (r) {
    return r.registrationStatus === 'Pending'
  }).map(function (reg) {
    var iso = reg.submissionDateIso || 'zzzz'
    // Compound key on the "Assigned to" column: unallocated rows (rank 0)
    // surface first sorted by oldest submission date; allocated rows
    // (rank 1) sort by assignee name then date.
    var key = reg.allocatedTo
      ? '1-' + String(reg.allocatedToName || '').toLowerCase() + '-' + iso + '-' + reg.orgName
      : '0-' + iso + '-' + reg.orgName
    return Object.assign({}, reg, {
      pendingSortKey: key,
      displayStatusSortKey: (STATUS_SORT_ORDER[reg.displayStatus] || 9) + '-' + iso + '-' + reg.orgName
    })
  }).sort(function (a, b) { return a.pendingSortKey.localeCompare(b.pendingSortKey) })

  var byDate = function (tabKeyName) {
    return function (reg) {
      var patch = {}
      patch[tabKeyName] = (reg.submissionDateIso || 'zzzz') + '-' + reg.orgName
      return Object.assign({}, reg, patch)
    }
  }
  var sortByKey = function (tabKeyName) {
    return function (a, b) { return a[tabKeyName].localeCompare(b[tabKeyName]) }
  }

  var queried = allRegs.filter(function (r) { return r.registrationStatus === 'Queried' })
    .map(byDate('queriedSortKey')).sort(sortByKey('queriedSortKey'))

  var granted = allRegs.filter(function (r) { return r.registrationStatus === 'Granted' })
    .map(byDate('grantedSortKey')).sort(sortByKey('grantedSortKey'))

  var refused = allRegs.filter(function (r) { return r.registrationStatus === 'Refused' })
    .map(byDate('refusedSortKey')).sort(sortByKey('refusedSortKey'))

  // Allocation stats — three status buckets plus a live "total assigned".
  var pendingStatCount = pending.length
  var queriedStatCount = queried.length
  var grantedStatCount = granted.length
  var allocatedCount = allRegs.filter(function (r) { return !!r.allocatedTo }).length
  var toActionCount = pendingStatCount + queriedStatCount

  // Per-status allocation splits for the by-status breakdown panel.
  var pendingAssignedCount = pending.filter(function (r) { return !!r.allocatedTo }).length
  var queriedAssignedCount = queried.filter(function (r) { return !!r.allocatedTo }).length
  var grantedAssignedCount = granted.filter(function (r) { return !!r.allocatedTo }).length

  // Mine vs all count.
  var mineCount = currentUserId
    ? allRegs.filter(function (r) { return r.allocatedTo === currentUserId }).length
    : 0

  return {
    pendingTab: { data: pending, count: pending.length },
    queriedTab: { data: queried, count: queried.length },
    grantedTab: { data: granted, count: granted.length },
    refusedTab: { data: refused, count: refused.length },
    pendingCount: pending.length,
    queriedCount: queried.length,
    grantedCount: granted.length,
    refusedCount: refused.length,
    allocationStats: {
      pending: pendingStatCount,
      queried: queriedStatCount,
      granted: grantedStatCount,
      allocated: allocatedCount,
      toAction: toActionCount,
      pendingAssigned: pendingAssignedCount,
      pendingUnassigned: pendingStatCount - pendingAssignedCount,
      queriedAssigned: queriedAssignedCount,
      queriedUnassigned: queriedStatCount - queriedAssignedCount,
      grantedAssigned: grantedAssignedCount,
      grantedUnassigned: grantedStatCount - grantedAssignedCount
    },
    mineCount: mineCount,
    allCount: allRegs.length
  }
}

// Filter list to only those assigned to a specific caseworker.
function filterToMine (allRegs, currentUserId) {
  return allRegs.filter(function (r) { return r.allocatedTo === currentUserId })
}

// Build the "Assigned to me" tab: the user's full pile across all statuses,
// sorted Pending → Queried → Granted → Refused → Cancelled
// (oldest pending first). Each row carries displayStatusSortKey so the
// status-column tag and client-side re-sort line up with the server.
function buildMineTab (allRegs, currentUserId) {
  return filterToMine(allRegs, currentUserId).map(function (reg) {
    var rank = STATUS_SORT_ORDER[reg.displayStatus] || 9
    var secondary = reg.displayStatus === 'Pending'
      ? (reg.submissionDateIso || 'zzzz')
      : 'zzzz'
    return Object.assign({}, reg, {
      displayStatusSortKey: rank + '-' + secondary + '-' + reg.orgName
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

function buildSearchVars (req, scopedRegs) {
  var searchTerm = String(req.query['reg-search'] || '').trim()
  var searchResults = []
  if (searchTerm) {
    var q = searchTerm.toLowerCase()
    searchResults = scopedRegs.filter(function (reg) {
      return String(reg.orgName || '').toLowerCase().indexOf(q) !== -1 ||
             String(reg.orgId || '').toLowerCase().indexOf(q) !== -1
    })
  }
  return { searchTerm: searchTerm, searchResults: searchResults }
}

// ============================================
// HELPER: Fee formatting for the details page (mirrors manage-registration.js)
// ============================================

function formatCurrency (amount) {
  if (typeof amount !== 'number') return amount
  return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

function formatRegistrationFees (sub) {
  if (!sub.registrationFees) return
  var fees = sub.registrationFees
  if (fees.applicationFee && fees.applicationFee.breakdown) {
    fees.applicationFee.breakdown.forEach(function (item) {
      item.formattedAmount = formatCurrency(item.amount)
    })
  }
  if (fees.applicationFee) {
    fees.applicationFee.formattedTotal = formatCurrency(fees.applicationFee.total)
  }
  if (fees.lateFees) {
    fees.lateFees.formattedTotal = formatCurrency(fees.lateFees.total)
  }
  fees.formattedSubTotal = formatCurrency(fees.subTotal)
  fees.formattedTotalOutstanding = formatCurrency(fees.totalOutstanding)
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

function registerDirectRegistrantsRegistrationRoutes (router) {
  // Shared loader: enriched + allocation-stamped registration list.
  function loadRegs (req) {
    var regs = enrichRegistrations(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    return addAllocationData(regs, allocations, getTeamMembers())
  }

  // Shared renderer for both list pages.
  function renderListPage (req, res, personaKey) {
    applyPersonaForJourney(req, personaKey)
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allRegs = loadRegs(req)

    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var directProducerCount = allRegs.filter(function (r) { return r.producerType === 'direct-producer' }).length
    var complianceSchemeCount = allRegs.filter(function (r) { return r.producerType === 'compliance-scheme' }).length
    var typeFilteredRegs = allRegs.filter(function (r) { return r.producerType === producerType })

    // Reduced filter (admin list only): resubmission status. The Prototype
    // Kit's auto-store writes the checkbox group straight into session on
    // POST — strip the _unchecked sentinel before using it.
    var resubmissionFilter = []
    if (personaKey === 'admin-user') {
      var rawResub = req.session.data['dr3-filter-resubmission']
      resubmissionFilter = (Array.isArray(rawResub) ? rawResub : [rawResub].filter(Boolean))
        .filter(function (v) { return v && v !== '_unchecked' })
    }
    var tabRegs = resubmissionFilter.length
      ? typeFilteredRegs.filter(function (r) { return resubmissionFilter.indexOf(r.resubmissionStatus) !== -1 })
      : typeFilteredRegs

    var data = buildListPageData(tabRegs, currentUser.id)
    if (resubmissionFilter.length) {
      // The allocation panel always reflects the whole pool — filtering the
      // team's workload figures by resubmission status would misstate them.
      data.allocationStats = buildListPageData(typeFilteredRegs, currentUser.id).allocationStats
    }

    // "Assigned to me" tab — full pile across all statuses.
    var mineRegs = buildMineTab(tabRegs, currentUser.id)
    data.mineTab = { data: mineRegs, count: mineRegs.length }
    data.mineCount = mineRegs.length

    // Caseworkers no longer allocate their own work — the team lead manages
    // allocation — so the caseworker page is a "Your tasks" view: their own pile
    // split across "Submissions to action" (active statuses) and "Completed
    // submissions" (Granted + Refused, kept for audit).
    //   - Active: oldest submission first (clear the most overdue work first).
    //   - Completed: most recent first (a record of what's been done).
    // dateSortKey drives the Date submitted column data-sort-value so the
    // client-side re-sort matches the server order; no date → '9999-99-99' so it
    // sorts last when oldest-first.
    if (personaKey === 'basic-user') {
      var ACTIVE_STATUSES = { 'Pending': true, 'Queried': true }
      var mineWithDateKey = mineRegs.map(function (reg) {
        var iso = reg.submissionDateIso || '9999-99-99'
        return Object.assign({}, reg, { dateSortKey: iso + '-' + reg.orgName })
      })
      var mineActive = mineWithDateKey
        .filter(function (r) { return ACTIVE_STATUSES[r.registrationStatus] })
        .sort(function (a, b) { return a.dateSortKey.localeCompare(b.dateSortKey) })
      var mineCompleted = mineWithDateKey
        .filter(function (r) { return !ACTIVE_STATUSES[r.registrationStatus] })
        .sort(function (a, b) { return b.dateSortKey.localeCompare(a.dateSortKey) })
      data.mineTab = { data: mineActive, count: mineActive.length }
      data.mineCompletedTab = { data: mineCompleted, count: mineCompleted.length }
      data.mineCount = mineActive.length
    }

    if (personaKey === 'admin-user') {
      // Caseworker allocation breakdown for the team-lead allocation-first
      // overview. Scoped to the current producer-type view, sorted heaviest
      // active caseload first so whoever is carrying the most pending work
      // surfaces at the top.
      var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
      data.caseworkerAllocations = getWorkloadBreakdown(typeFilteredRegs, allocations, getTeamMembers())
        .sort(function (a, b) { return b.awaitingReview - a.awaitingReview })
      data.caseworkerAllocatedTotal = data.caseworkerAllocations.reduce(function (sum, cw) {
        return sum + cw.totalAllocated
      }, 0)
      data.caseworkerActiveTotal = data.caseworkerAllocations.reduce(function (sum, cw) {
        return sum + cw.awaitingReview
      }, 0)
      // The admin user's own caseload — pinned below the sorted basic-user
      // rows in the Team workload table and counted in the column totals.
      data.myAllocation = getWorkloadBreakdown(typeFilteredRegs, allocations, [{ id: currentUser.id, name: currentUser.name }])[0]
      // Column totals for the Team workload table — pre-computed because a
      // per-loop {% set %} total does not survive a Nunjucks for-loop.
      data.caseworkerQueriedTotal = data.caseworkerAllocations.reduce(function (sum, cw) { return sum + cw.queried }, 0) + data.myAllocation.queried
      data.caseworkerPendingTotal = data.caseworkerAllocations.reduce(function (sum, cw) { return sum + cw.pending }, 0) + data.myAllocation.pending
      data.caseworkerGrantedTotal = data.caseworkerAllocations.reduce(function (sum, cw) { return sum + cw.granted }, 0) + data.myAllocation.granted
      data.caseworkerRefusedTotal = data.caseworkerAllocations.reduce(function (sum, cw) { return sum + cw.refused }, 0) + data.myAllocation.refused
      // Allocation-first headline figures: pending split by allocation state.
      data.allocationStats.toAllocate = data.allocationStats.pendingUnassigned
      data.allocationStats.inProgress = data.allocationStats.pendingAssigned
    }

    // The basic user's search only covers their own caseload — allocation is
    // the gate, so cases held by others or the pool never surface (mirrors
    // the CoC allocation model's scoped basic-user search).
    var searchScope = personaKey === 'basic-user'
      ? typeFilteredRegs.filter(function (r) { return r.allocatedTo === currentUser.id })
      : typeFilteredRegs
    var search = buildSearchVars(req, searchScope)

    var successBanner = req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    delete req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    var assignError = req.session.data[SESSION_KEYS.ASSIGN_ERROR]
    delete req.session.data[SESSION_KEYS.ASSIGN_ERROR]

    // The caseworker "Your tasks" list is active-focused: completed reviews drop
    // into a separate audit tab, so the copy emphasises work to do.
    var caseworkerLabels = personaKey === 'basic-user' ? {
      mineTabLabel: 'Your tasks',
      mineSummaryBase: 'submission{n_s} to action',
      mineCaptionText: 'Active submissions',
      mineEmptyText: 'You have no submissions to action.'
    } : {}

    res.render(VIEW + '/' + personaKey + '/registrations', Object.assign(data, search, caseworkerLabels, {
      activeTab: req.query.tab || (personaKey === 'admin-user' ? 'pending' : 'mine'),
      currentUserId: currentUser.id,
      producerType: producerType,
      directProducerCount: directProducerCount,
      complianceSchemeCount: complianceSchemeCount,
      successBanner: successBanner,
      assignError: assignError,
      resubmissionFilter: resubmissionFilter,
      version: version
    }))
  }

  // Shared renderer for both detail pages.
  function renderDetailsPage (req, res, personaKey) {
    applyPersonaForJourney(req, personaKey)
    var orgId = req.query.orgId
    var currentUser = req.session.data['currentUser'] || {}
    var allRegs = loadRegs(req)

    var sub = allRegs.find(function (r) { return r.orgId === orgId })
    if (!sub) {
      return res.redirect(BASE + '/' + personaKey + '/registrations')
    }

    formatRegistrationFees(sub)

    // Generate file names if not present (mirrors manage-registration.js).
    var orgIdShort = sub.orgId || 'unknown'
    var submissionPeriodFormatted = (sub.SubmissionPeriod || '')
      .replace(/\s+/g, '-')
      .replace(/to/g, '-')
      .toLowerCase()
    sub.organisationDetailsFile = sub.organisationDetailsFile || ('RegData_' + orgIdShort + '_' + submissionPeriodFormatted + '.csv')
    sub.brandDetailsFile = sub.brandDetailsFile || ('BrandData_' + orgIdShort + '_' + submissionPeriodFormatted + '.csv')
    sub.partnerDetailsFile = sub.partnerDetailsFile || ('PartnerData_' + orgIdShort + '_' + submissionPeriodFormatted + '.csv')

    // Get telephone from submission or from first person if available.
    if (!sub.telephone && sub.persons && sub.persons.length > 0) {
      sub.telephone = sub.persons[0].telephone || null
    }

    var isMine = sub.allocatedTo === currentUser.id
    var isUnallocated = !sub.allocatedTo

    // One-time banners after the grant / refuse actions.
    var grantSuccess = req.session.data[SESSION_KEYS.GRANT_SUCCESS] === orgId
    var refuseSuccess = req.session.data[SESSION_KEYS.REFUSE_SUCCESS] === orgId
    if (grantSuccess) delete req.session.data[SESSION_KEYS.GRANT_SUCCESS]
    if (refuseSuccess) delete req.session.data[SESSION_KEYS.REFUSE_SUCCESS]

    var canCompare = dataComparison.hasComparison(sub.orgId)
    var compareUrl = '/' + version + '/caseworking/data-comparison/compare?orgId=' + encodeURIComponent(sub.orgId || '') + '&type=registration'

    res.render(VIEW + '/' + personaKey + '/registration-details', {
      submission: sub,
      isMine: isMine,
      isUnallocated: isUnallocated,
      isTeamLead: personaKey === 'admin-user',
      grantSuccess: grantSuccess,
      refuseSuccess: refuseSuccess,
      canCompare: canCompare,
      compareUrl: compareUrl,
      journeyBase: BASE + '/' + personaKey,
      comments: getCommentsFor(req, orgId),
      activity: buildActivityFor(req, orgId, sub),
      commentError: takeCommentError(req),
      addCommentUrl: BASE + '/' + personaKey + '/add-note',
      version: version
    })
  }

  // ============================================
  // GRANT / REFUSE JOURNEY (shared between personas)
  // ============================================
  //
  // Mirrors the CoC allocation accept/cancel pattern but reuses the
  // existing manage-registration grant/refuse pages' content. State is
  // written to the feature's own STATUS_OVERRIDES bag.

  function registerActionRoutes (personaKey) {
    var journeyBase = BASE + '/' + personaKey
    var routeBase = '/direct-registrants/registration/' + personaKey

    router.get(routeBase + '/grant-registration', function (req, res) {
      applyPersonaForJourney(req, personaKey)
      var sub = _findSubmissionRaw(req.query.orgId)
      if (!sub) return res.redirect(journeyBase + '/registrations')
      res.render(VIEW + '/grant-registration', {
        submission: sub,
        orgId: sub.orgId,
        journeyBase: journeyBase,
        version: version
      })
    })

    router.post(routeBase + '/grant-registration', function (req, res) {
      var orgId = req.body.orgId
      var sub = _findSubmissionRaw(orgId)
      if (!sub) return res.redirect(journeyBase + '/registrations')
      var choice = req.body['confirm-grant']
      if (choice !== 'yes' && choice !== 'no') {
        var errText = 'Select yes or no'
        return res.render(VIEW + '/grant-registration', {
          submission: sub,
          orgId: sub.orgId,
          journeyBase: journeyBase,
          version: version,
          errors: {
            summary: [{ text: errText, href: '#confirm-grant' }],
            confirmGrant: { text: errText }
          }
        })
      }
      if (choice !== 'yes') {
        return res.redirect(journeyBase + '/registration-details?orgId=' + encodeURIComponent(orgId))
      }
      applyGrantOverride(req, orgId)
      req.session.data[SESSION_KEYS.GRANT_SUCCESS] = orgId
      res.redirect(journeyBase + '/registration-details?orgId=' + encodeURIComponent(orgId))
    })

    router.get(routeBase + '/refuse-registration', function (req, res) {
      applyPersonaForJourney(req, personaKey)
      var sub = _findSubmissionRaw(req.query.orgId)
      if (!sub) return res.redirect(journeyBase + '/registrations')
      res.render(VIEW + '/refuse-registration', {
        submission: sub,
        orgId: sub.orgId,
        journeyBase: journeyBase,
        version: version
      })
    })

    router.post(routeBase + '/refuse-registration', function (req, res) {
      var orgId = req.body.orgId
      var sub = _findSubmissionRaw(orgId)
      if (!sub) return res.redirect(journeyBase + '/registrations')
      var reason = (req.body['refuse-reason'] || '').trim()
      if (!reason) {
        var errText = 'Enter why you are refusing this registration'
        return res.render(VIEW + '/refuse-registration', {
          submission: sub,
          orgId: sub.orgId,
          journeyBase: journeyBase,
          version: version,
          errors: {
            summary: [{ text: errText, href: '#refuse-reason' }],
            refuseReason: { text: errText }
          }
        })
      }
      applyRefuseOverride(req, orgId, reason)
      req.session.data[SESSION_KEYS.REFUSE_SUCCESS] = orgId
      res.redirect(journeyBase + '/registration-details?orgId=' + encodeURIComponent(orgId))
    })

    // Add-note POST for the activity timeline.
    router.post(routeBase + '/add-note', function (req, res) {
      var orgId = req.body.orgId
      var text = req.body['comment-text']
      var currentUser = req.session.data['currentUser'] || {}
      var detailsUrl = journeyBase + '/registration-details?orgId=' + encodeURIComponent(orgId)
      if (!text || !text.trim()) {
        req.session.data[SESSION_KEYS.COMMENT_ERROR] = true
        return res.redirect(detailsUrl + '#case-notes')
      }
      addCommentForUser(req, orgId, text, currentUser)
      res.redirect(detailsUrl + '#case-notes')
    })
  }

  // ============================================
  // EA TEAM LEAD JOURNEY
  // ============================================

  // Apply filters — auto-store has already written the checkbox group into
  // session from the POST body; just redirect back to the same view.
  router.post('/direct-registrants/registration/admin-user/registrations', function (req, res) {
    var producerType = req.body['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var tab = req.body.tab || 'pending'
    res.redirect(BASE + '/admin-user/registrations?producer-type=' + producerType + '&tab=' + encodeURIComponent(tab))
  })

  // Clear filters — the whole group, or one value via ?remove=.
  router.get('/direct-registrants/registration/admin-user/registrations-clear-filters', function (req, res) {
    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var tab = req.query.tab || 'pending'
    if (req.query.remove) {
      var raw = req.session.data['dr3-filter-resubmission']
      var values = (Array.isArray(raw) ? raw : [raw].filter(Boolean))
        .filter(function (v) { return v && v !== '_unchecked' && v !== req.query.remove })
      if (values.length) {
        req.session.data['dr3-filter-resubmission'] = values
      } else {
        delete req.session.data['dr3-filter-resubmission']
      }
    } else {
      delete req.session.data['dr3-filter-resubmission']
    }
    res.redirect(BASE + '/admin-user/registrations?producer-type=' + producerType + '&tab=' + encodeURIComponent(tab))
  })

  // Journey entry point — the regulator service picker. Applies the admin
  // persona so everything downstream renders as the admin user.
  router.get('/direct-registrants/registration/admin-user/regulator-index', function (req, res) {
    applyPersonaForJourney(req, 'admin-user')
    res.render(VIEW + '/admin-user/regulator-index', { version: version })
  })

  router.get('/direct-registrants/registration/admin-user/scenario', function (req, res) {
    applyPersonaForJourney(req, 'admin-user')
    res.render(VIEW + '/admin-user/scenario', { version: version })
  })

  router.get('/direct-registrants/registration/admin-user/registrations', function (req, res) {
    renderListPage(req, res, 'admin-user')
  })

  router.get('/direct-registrants/registration/admin-user/registration-details', function (req, res) {
    renderDetailsPage(req, res, 'admin-user')
  })

  // ------------------------------------------
  // Multi-select assign-to-basic-user flow (two steps, mirrors CoC):
  //   POST /assign-to-basic-user          — stash selected org IDs in session
  //   GET  /assign-to-basic-user          — render the caseworker radio picker
  //   POST /assign-to-basic-user/confirm  — apply allocations, banner, redirect
  // ------------------------------------------

  router.post('/direct-registrants/registration/admin-user/assign-to-basic-user', function (req, res) {
    var selected = cleanSelection(req.body['selected-orgs'])
    var producerType = req.body['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var listUrl = BASE + '/admin-user/registrations?producer-type=' + producerType + '&tab=pending'

    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign-caseworker', problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Block if any selected case already has a caseworker — it must be
    // unassigned before it can be assigned to a different caseworker.
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var alreadyAssigned = selected.filter(function (orgId) { return !!allocations[orgId] })
    if (alreadyAssigned.length > 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { action: 'assign-caseworker', problem: 'already-assigned', count: alreadyAssigned.length }
      return res.redirect(listUrl)
    }

    req.session.data[SESSION_KEYS.PENDING_ASSIGN] = { orgIds: selected, producerType: producerType }
    res.redirect(BASE + '/admin-user/assign-to-basic-user')
  })

  // Build the locals object used by both the GET picker and the POST
  // error-path re-render. Returns null if there's nothing pending.
  function buildAssignPickerLocals (req) {
    var pending = req.session.data[SESSION_KEYS.PENDING_ASSIGN]
    if (!pending || !pending.orgIds || pending.orgIds.length === 0) return null

    var members = getTeamMembers()
    var enrichedRegs = loadRegs(req)
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}

    var selectedRegs = pending.orgIds
      .map(function (orgId) { return enrichedRegs.find(function (r) { return r.orgId === orgId }) })
      .filter(Boolean)

    var workload = getWorkloadBreakdown(enrichedRegs, allocations, members)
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
      selectedRegs: selectedRegs,
      selectedCount: selectedRegs.length,
      members: radioMembers,
      producerType: pending.producerType,
      cancelHref: BASE + '/admin-user/registrations?producer-type=' + pending.producerType + '&tab=pending',
      version: version
    }
  }

  router.get('/direct-registrants/registration/admin-user/assign-to-basic-user', function (req, res) {
    applyPersonaForJourney(req, 'admin-user')
    var locals = buildAssignPickerLocals(req)
    if (!locals) {
      return res.redirect(BASE + '/admin-user/registrations')
    }
    res.render(VIEW + '/admin-user/assign-to-basic-user', locals)
  })

  router.post('/direct-registrants/registration/admin-user/assign-to-basic-user/confirm', function (req, res) {
    var pending = req.session.data[SESSION_KEYS.PENDING_ASSIGN]
    var memberId = req.body['assign-to']
    if (!pending || !pending.orgIds || pending.orgIds.length === 0) {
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
      return res.render(VIEW + '/admin-user/assign-to-basic-user', locals)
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
    delete req.session.data[SESSION_KEYS.PENDING_ASSIGN]

    res.redirect(BASE + '/admin-user/registrations?producer-type=' + pending.producerType + '&tab=pending')
  })

  // ------------------------------------------
  // POST /admin-user/unassign — bulk unassign back to the pool.
  // ------------------------------------------
  router.post('/direct-registrants/registration/admin-user/unassign', function (req, res) {
    var selected = cleanSelection(req.body['selected-orgs'])
    var producerType = req.body['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var listUrl = BASE + '/admin-user/registrations?producer-type=' + producerType + '&tab=pending'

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
  // POST /admin-user/assign-to-me — team leads can pick up unassigned work.
  // ------------------------------------------
  router.post('/direct-registrants/registration/admin-user/assign-to-me', function (req, res) {
    handleAssignToMe(req, res, 'admin-user')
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

    var typeFiltered = loadRegs(req).filter(function (r) { return r.producerType === producerType })
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var poolCount = unallocatedForStatus(typeFiltered, 'pending').length
    var w = getWorkloadBreakdown(typeFiltered, allocations, members)
      .find(function (x) { return x.id === memberId }) || { awaitingReview: 0 }

    return {
      memberId: member.id,
      memberName: member.name,
      producerType: producerType,
      poolCount: poolCount,
      currentCaseload: w.awaitingReview,
      cancelHref: BASE + '/admin-user/registrations?producer-type=' + producerType + '&tab=pending',
      version: version
    }
  }

  router.get('/direct-registrants/registration/admin-user/assign-count', function (req, res) {
    applyPersonaForJourney(req, 'admin-user')
    seedAllocationsIfEmpty(req)
    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var locals = buildAssignCountLocals(req, req.query.member, producerType)
    if (!locals) {
      return res.redirect(BASE + '/admin-user/registrations')
    }
    res.render(VIEW + '/admin-user/assign-count', locals)
  })

  router.post('/direct-registrants/registration/admin-user/assign-count', function (req, res) {
    applyPersonaForJourney(req, 'admin-user')
    seedAllocationsIfEmpty(req)
    var producerType = req.body['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var memberId = req.body['member']
    var locals = buildAssignCountLocals(req, memberId, producerType)
    if (!locals) {
      return res.redirect(BASE + '/admin-user/registrations')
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
      return res.render(VIEW + '/admin-user/assign-count', locals)
    }

    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var pool = unallocatedForStatus(loadRegs(req).filter(function (r) { return r.producerType === producerType }), 'pending')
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
    res.redirect(BASE + '/admin-user/registrations?producer-type=' + producerType + '&tab=pending')
  })

  // ============================================
  // EA CASEWORKER JOURNEY
  // ============================================

  router.get('/direct-registrants/registration/basic-user/scenario', function (req, res) {
    applyPersonaForJourney(req, 'basic-user')
    res.render(VIEW + '/basic-user/scenario', { version: version })
  })

  router.get('/direct-registrants/registration/basic-user/registrations', function (req, res) {
    renderListPage(req, res, 'basic-user')
  })

  router.get('/direct-registrants/registration/basic-user/registration-details', function (req, res) {
    renderDetailsPage(req, res, 'basic-user')
  })

  // Caseworker self-allocation removed — allocation is now managed by the team
  // lead. The former POST /basic-user/assign-to-me and GET /basic-user/assign-self
  // handlers (and the list's "Assign to me" controls) have been retired.

  // Shared assign-to-me handler — only unassigned cases can be claimed.
  // Distinguishes cases already assigned to the user themselves from cases
  // assigned to someone else (those must be unassigned first).
  function handleAssignToMe (req, res, personaKey) {
    var currentUser = req.session.data['currentUser'] || {}
    if (!currentUser.id) {
      return res.redirect('/')
    }

    var selected = cleanSelection(req.body['selected-orgs'])
    var producerType = req.body['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var listUrl = BASE + '/' + personaKey + '/registrations?producer-type=' + producerType + '&tab=pending'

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

  // Grant / refuse / add-note routes for both personas.
  registerActionRoutes('admin-user')
  registerActionRoutes('basic-user')

  // ============================================
  // TEAM-LEAD BULK DISTRIBUTE
  // ============================================

  router.get('/direct-registrants/registration/distribute-settings', function (req, res) {
    applyPersonaForJourney(req, 'admin-user')
    var allRegs = loadRegs(req)

    // Which status pool are we bulk assigning? Remember it for the POST
    // (which has no query string) and for the review step.
    var status = normaliseBulkAssignStatus(req.query.status)
    req.session.data[SESSION_KEYS.BULK_STATUS] = status
    var statusCaption = status === 'queried' ? 'Queried submissions' : 'Pending submissions'

    var unallocated = unallocatedForStatus(allRegs, status)

    var members = getTeamMembers()
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var workload = getWorkloadBreakdown(allRegs, allocations, members)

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
      statusCaption: statusCaption,
      version: version
    })
  })

  router.post('/direct-registrants/registration/distribute-settings', function (req, res) {
    applyPersonaForJourney(req, 'admin-user')
    var members = getTeamMembers()
    var customCounts = {}
    for (var i = 0; i < members.length; i++) {
      customCounts[members[i].id] = parseInt(req.body['count-' + members[i].id], 10) || 0
    }

    var allRegs = loadRegs(req)
    var status = normaliseBulkAssignStatus(req.session.data[SESSION_KEYS.BULK_STATUS])
    var unallocatedOrgIds = unallocatedForStatus(allRegs, status)
      .map(function (r) { return r.orgId })

    var proposed = distributeByCustomCounts(unallocatedOrgIds, members, customCounts)
    req.session.data[SESSION_KEYS.PROPOSED] = proposed
    req.session.data[SESSION_KEYS.CUSTOM_COUNTS] = customCounts

    res.redirect(BASE + '/distribute-review')
  })

  router.get('/direct-registrants/registration/distribute-review', function (req, res) {
    applyPersonaForJourney(req, 'admin-user')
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

  router.post('/direct-registrants/registration/distribute-review', function (req, res) {
    applyPersonaForJourney(req, 'admin-user')
    var proposed = req.session.data[SESSION_KEYS.PROPOSED] || {}
    var existing = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    Object.assign(existing, proposed)
    req.session.data[SESSION_KEYS.ALLOCATIONS] = existing

    var count = Object.keys(proposed).length
    delete req.session.data[SESSION_KEYS.PROPOSED]
    delete req.session.data[SESSION_KEYS.CUSTOM_COUNTS]
    delete req.session.data[SESSION_KEYS.BULK_STATUS]

    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'distribute', count: count }
    res.redirect(BASE + '/admin-user/registrations')
  })
}

// ============================================
// EXPORT: caseworker's outstanding items for the basic-user homepage
// ============================================
//
// Returns the current user's active (outstanding) registration cases,
// normalised to the shared homepage-item shape. Seeds allocations on first
// call so counts match the caseworker registrations page.
function getCaseworkerActiveItems (req, currentUserId, ver) {
  if (!currentUserId) return []
  seedAllocationsIfEmpty(req)
  var regs = enrichRegistrations(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
  regs = addAllocationData(regs, req.session.data[SESSION_KEYS.ALLOCATIONS] || {}, getTeamMembers())
  var ACTIVE = { 'Pending': true, 'Queried': true }
  return regs
    .filter(function (r) { return r.allocatedTo === currentUserId && ACTIVE[r.registrationStatus] })
    .map(function (r) {
      return {
        processKey: 'registration',
        process: 'Registration',
        orgName: r.orgName,
        orgId: r.orgId || '',
        reference: r.orgId || '',
        subType: r.typeLabel || '',
        status: r.displayStatus,
        statusClass: r.displayStatusClass || 'govuk-tag--blue',
        dateLabel: r.date || '',
        dateIso: r.submissionDateIso || '',
        dateHeader: 'Date submitted',
        detailHref: '/' + ver + '/direct-registrants/registration/basic-user/registration-details?orgId=' + encodeURIComponent(r.orgId)
      }
    })
}

module.exports = { registerDirectRegistrantsRegistrationRoutes, getCaseworkerActiveItems }
