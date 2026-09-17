// ============================================
// ALLOCATION JOURNEY
// ============================================
//
// The working model every cdp-migration workflow shares: an admin user who
// allocates a queue, and a basic user who works what they are given.
//
// Registration, packaging data and approved persons are the same journey over
// different records — same tabs, same multi-select assign / unassign / assign
// to me, same bulk distribute, same case notes and activity timeline, same
// accept-or-reject pair at the end. This file is that journey. A workflow
// supplies its records and its wording; it does not supply a copy of the
// routes.
//
// Pairs with:
//   app/lib/allocation-workflows.js    what the list shows
//   app/lib/allocation-list-view.js    turning that into rows
//   app/views/v3/includes/allocation/    the pages themselves
//
// Exports: registerAllocationJourney
// ============================================

var listView = require('./allocation-list-view')
var workload = require('./allocation-workload')

var version = 'v3'

// --------------------------------------------
// Session keys
// --------------------------------------------
// Each workflow gets its own bag under its own prefix, so allocating a
// registration never moves a packaging-data case.
function sessionKeys (prefix) {
  return {
    ALLOCATIONS: prefix + '-allocations',
    PROPOSED: prefix + '-proposed-allocations',
    SUCCESS_BANNER: prefix + '-allocation-success',
    ASSIGN_ERROR: prefix + '-assign-error',
    COMMENT_ERROR: prefix + '-comment-error',
    STATUS_OVERRIDES: prefix + '-status-overrides',
    COMMENTS: prefix + '-case-comments',
    UNASSIGN_EVENTS: prefix + '-unassign-events',
    ACTION_SUCCESS: prefix + '-action-success',
    BULK_STATUS: prefix + '-bulk-assign-status',
    CUSTOM_COUNTS: prefix + '-custom-counts',
    PENDING_ASSIGN: prefix + '-pending-assignment'
  }
}

// --------------------------------------------
// Small shared formatters
// --------------------------------------------

function toIsoDate (value) {
  if (!value) return ''
  var d = new Date(value)
  if (isNaN(d.getTime())) return ''
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0')
}

// Format a 24-hour "HH:MM[:SS]" string GOV.UK style: 12-hour clock, lowercase
// am/pm, no leading zero, on-the-hour times drop the minutes.
function displayTime (value) {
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

function activitySortTime (dateText, timeText) {
  return new Date((dateText || '') + ' ' + (timeText || '')).getTime() || 0
}

// Strip the Prototype Kit's hidden `_unchecked` sentinel, which auto-store-data
// appends to every checkbox group on submit.
function cleanSelection (value) {
  var selected = value
  if (!selected) selected = []
  if (!Array.isArray(selected)) selected = [selected]
  return selected.filter(function (v) { return v && v !== '_unchecked' })
}

// ============================================
// registerAllocationJourney(router, cfg)
// ============================================
//
// cfg:
//   wf              the workflow's view config (allocation-workflows.js)
//   base            journey root URL, e.g. '/v3/cdp-migration/option-3/packaging-data'
//   routeBase       the same path without the version prefix — the router is
//                   already mounted at /v3
//   viewPath        view folder, e.g. 'v3/cdp-migration/option-3/packaging-data'
//   sessionPrefix   e.g. 'pd3'
//   personas        { 'admin-user': { currentUser }, 'basic-user': {...} }
//   teamMembers()   the basic users work can be assigned to
//   allTeamMembers() everyone who could hold a case, for name lookup
//   loadRecords(overrides)  enriched rows carrying the workflow's own fields
//                   plus: id, status, displayStatus, displayStatusClass,
//                   subNavValue, dateText, dateIso, timeText, orgName
//   activeStatuses  statuses that count as work still to do
//   seedStatuses    { seed: [...], alwaysAssigned: [...] }
//   actions         [{ key, path, status, kind: 'confirm' | 'reason', field,
//                      errorText, copy }]
//   detailLocals(req, record, ctx)  extra locals for the detail page
//   listLocals(req, ctx)            extra locals for the list page (optional)
function registerAllocationJourney (router, cfg) {
  var wf = cfg.wf
  var KEYS = sessionKeys(cfg.sessionPrefix)
  var BASE = cfg.base
  var VIEW = cfg.viewPath
  var idField = wf.idField

  // --------------------------------------------
  // Personas — applied on journey entry
  // --------------------------------------------
  function applyPersona (req, personaKey) {
    var persona = cfg.personas[personaKey]
    if (!persona) return
    var current = req.session.data['currentUser']
    if (!current || current.id !== persona.currentUser.id || current.role !== persona.currentUser.role) {
      req.session.data['currentUser'] = persona.currentUser
    }
  }

  // --------------------------------------------
  // Records + allocation state
  // --------------------------------------------
  function loadAll (req) {
    var records = cfg.loadRecords(req.session.data[KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[KEYS.ALLOCATIONS] || {}
    var names = {}
    cfg.allTeamMembers().forEach(function (m) { names[m.id] = m.name })
    return records.map(function (record) {
      var memberId = allocations[record[idField]] || null
      return Object.assign({}, record, {
        allocatedTo: memberId,
        allocatedToName: memberId ? (names[memberId] || null) : null
      })
    })
  }

  function findRecord (req, id) {
    if (!id) return null
    return loadAll(req).find(function (r) { return r[idField] === id }) || null
  }

  // Give the journey a realistic starting state on first visit: some of the
  // queue already assigned, the rest still in the pot so the assign and bulk
  // distribute flows have something to draw on. Runs once per session — it
  // never overwrites work the user has already allocated.
  function seedAllocationsIfEmpty (req) {
    if (req.session.data[KEYS.ALLOCATIONS]) return
    var members = cfg.teamMembers()
    if (!members || members.length === 0) return

    var allocations = {}
    var records = cfg.loadRecords({})
    var byName = function (a, b) { return String(a.orgName).localeCompare(String(b.orgName)) }

    // Work still to do: seed every other one, so roughly half the queue stays
    // unassigned. The first ten go to the signed-in basic user so that persona
    // opens on a real caseload.
    var open = records.filter(function (r) {
      return cfg.seedStatuses.seed.indexOf(r.status) !== -1
    }).sort(byName)
    var others = members.slice(1)
    var assigned = 0
    open.forEach(function (record, idx) {
      if (idx % 2 === 1) return
      var target = assigned < 10
        ? members[0]
        : (others.length > 0 ? others[(assigned - 10) % others.length] : members[0])
      allocations[record[idField]] = target.id
      assigned++
    })

    // A case that has been queried, accepted or refused always has someone
    // against it — whoever raised the query or made the decision — so these
    // pools never hold unassigned work.
    records.filter(function (r) {
      return cfg.seedStatuses.alwaysAssigned.indexOf(r.status) !== -1
    }).sort(byName).forEach(function (record, idx) {
      allocations[record[idField]] = members[idx % members.length].id
    })

    // A small caseload for the admin user, so the "Assigned to me" row in the
    // Team workload table has something in it.
    var adminId = cfg.personas['admin-user'] && cfg.personas['admin-user'].currentUser.id
    if (adminId) {
      open.filter(function (r) { return !allocations[r[idField]] })
        .slice(0, 3)
        .forEach(function (r) { allocations[r[idField]] = adminId })
    }

    req.session.data[KEYS.ALLOCATIONS] = allocations
  }

  // --------------------------------------------
  // Accept / reject state
  // --------------------------------------------
  // Written into the journey's own overrides bag, each carrying a history entry
  // so the activity timeline can say who did it and when.
  function applyOverride (req, id, action, reason) {
    var record = findRecord(req, id)
    if (!record) return false
    var currentUser = req.session.data['currentUser'] || {}
    if (!req.session.data[KEYS.STATUS_OVERRIDES]) req.session.data[KEYS.STATUS_OVERRIDES] = {}
    var existing = req.session.data[KEYS.STATUS_OVERRIDES][id]
    var now = new Date()
    var entry = {
      action: action,
      date: now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      time: now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
      by: currentUser.name || 'Current user'
    }
    if (reason) entry.reason = reason
    req.session.data[KEYS.STATUS_OVERRIDES][id] = {
      status: action,
      actionedBy: entry.by,
      actionDate: now.toISOString(),
      actionTime: entry.time,
      actionReason: reason || null,
      historyEntries: ((existing && existing.historyEntries) || []).concat([entry])
    }
    return true
  }

  // --------------------------------------------
  // Case notes
  // --------------------------------------------
  // Append-only log per case, visible to both personas.
  function getComments (req, id) {
    var bag = req.session.data[KEYS.COMMENTS] || {}
    return (bag[id] || []).slice().sort(function (a, b) {
      return new Date(b.timestamp) - new Date(a.timestamp)
    })
  }

  function latestActivityMs (req, id) {
    var max = 0
    var bump = function (t) { if (t > max) max = t }
    var record = findRecord(req, id)
    if (record) bump(activitySortTime(record.dateText, record.timeText))
    var overrides = req.session.data[KEYS.STATUS_OVERRIDES] || {}
    ;(((overrides[id] || {}).historyEntries) || []).forEach(function (e) {
      bump(activitySortTime(e.date, e.time))
    })
    ;((req.session.data[KEYS.COMMENTS] || {})[id] || []).forEach(function (c) {
      bump(new Date(c.timestamp).getTime() || 0)
    })
    ;((req.session.data[KEYS.UNASSIGN_EVENTS] || {})[id] || []).forEach(function (e) {
      bump(activitySortTime(e.date, e.time))
    })
    return max
  }

  function addComment (req, id, text, currentUser) {
    var trimmed = (text || '').trim()
    if (!trimmed || !id) return false
    var bag = req.session.data[KEYS.COMMENTS] || {}
    if (!bag[id]) bag[id] = []
    // Stamp the note just after the most recent activity so it sorts to the top
    // of the newest-first timeline: the seeded dates can sit ahead of the
    // prototype's own clock.
    var stampMs = Math.max(Date.now(), latestActivityMs(req, id) + 60000)
    bag[id].push({
      id: 'c-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
      author: currentUser.name || 'Unknown user',
      roleLabel: currentUser.roleLabel || '',
      teamLabel: currentUser.teamLabel || '',
      timestamp: new Date(stampMs).toISOString(),
      text: trimmed
    })
    req.session.data[KEYS.COMMENTS] = bag
    return true
  }

  function recordUnassignEvent (req, id, byName) {
    if (!id) return
    var d = new Date(Math.max(Date.now(), latestActivityMs(req, id) + 60000))
    var bag = req.session.data[KEYS.UNASSIGN_EVENTS] || {}
    if (!bag[id]) bag[id] = []
    bag[id].push({
      by: byName || 'Unknown user',
      date: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
      time: (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes()
    })
    req.session.data[KEYS.UNASSIGN_EVENTS] = bag
  }

  // --------------------------------------------
  // Activity timeline
  // --------------------------------------------
  // One chronological list, newest first, drawn from the record itself, the
  // accept/reject history, live unassign events and live case notes.
  function buildActivity (req, id, record) {
    var items = []
    var systemItem = function (event, e) {
      return {
        kind: 'system',
        event: event,
        to: e.to || '',
        by: e.by || '',
        reason: e.reason || '',
        dateText: e.date || '',
        timeText: displayTime(e.time),
        sortTime: activitySortTime(e.date, e.time)
      }
    }

    if (record && record.dateText) {
      items.push(systemItem('submitted', { date: record.dateText, time: record.timeText }))
    }

    var overrides = req.session.data[KEYS.STATUS_OVERRIDES] || {}
    ;(((overrides[id] || {}).historyEntries) || []).forEach(function (e) {
      items.push(systemItem((e.action || '').toLowerCase(), e))
    })

    ;((req.session.data[KEYS.UNASSIGN_EVENTS] || {})[id] || []).forEach(function (e) {
      items.push(systemItem('unassigned', e))
    })

    getComments(req, id).forEach(function (c) {
      items.push({
        kind: 'note',
        author: c.author || 'Unknown user',
        roleLabel: c.roleLabel || '',
        teamLabel: c.teamLabel || '',
        text: c.text || '',
        timestamp: c.timestamp,
        timeText: displayTime((c.timestamp || '').substring(11, 16)),
        sortTime: new Date(c.timestamp).getTime() || 0
      })
    })

    items.sort(function (a, b) { return b.sortTime - a.sortTime })
    return items
  }

  // --------------------------------------------
  // Workload
  // --------------------------------------------
  // One row per team member, counted against the workflow's own status columns
  // so the Team workload table reconciles with the tabs above it.
  function workloadFor (records, allocations, members) {
    return workload.workloadFor(records, allocations, members, {
      idField: idField,
      columns: wf.workloadColumns,
      activeStatuses: cfg.activeStatuses
    })
  }

  // --------------------------------------------
  // Tab data
  // --------------------------------------------
  // Every tab is "the records matching these statuses, in this order", so the
  // workflow's tab config is enough to build them all.
  function buildTabData (records, currentUserId) {
    var data = {}

    // A tab sorts on one key, and the same key is what the table cell carries as
    // its data-sort-value, so the client-side re-sort starts from the order the
    // server rendered. `sortKeyName` lets a tab whose id is not a valid key name
    // ("not-submitted") name its own.
    var withKeys = function (record, spec) {
      var iso = record.dateIso || 'zzzz'
      var patch = {
        dateSortKey: iso + '-' + record.orgName,
        nameSortKey: String(record.orgName || '').toLowerCase(),
        // Unassigned work first, then whoever is carrying it — the order an
        // admin user allocating a queue wants, with nobody's cases in the way
        // of the ones still in the pot.
        allocationSortKey: (record.allocatedTo
          ? '1-' + String(record.allocatedToName || '').toLowerCase()
          : '0') + '-' + iso + '-' + record.orgName,
        displayStatusSortKey: (wf.statusRank[record.status] || 9) + '-' + iso + '-' + record.orgName
      }
      if (spec) {
        var source = spec.sortField === 'name'
          ? 'nameSortKey'
          : (spec.sortField === 'allocation' ? 'allocationSortKey' : 'dateSortKey')
        patch[sortKeyNameFor(spec)] = patch[source]
      }
      return Object.assign({}, record, patch)
    }

    wf.tabs.forEach(function (spec) {
      if (spec.id === 'mine') return
      var key = sortKeyNameFor(spec)
      var rows = records
        .filter(function (r) { return spec.statuses.indexOf(r.status) !== -1 })
        .map(function (r) { return withKeys(r, spec) })
        .sort(function (a, b) {
          return spec.sortDir === 'descending'
            ? b[key].localeCompare(a[key])
            : a[key].localeCompare(b[key])
        })
      data[spec.dataKey] = { data: rows, count: rows.length }
      if (spec.countKey) data[spec.countKey] = rows.length
    })

    // "Assigned to me" — the user's whole pile across every status, oldest
    // first, so the longest-waiting case is at the top.
    var mine = records
      .filter(function (r) { return r.allocatedTo === currentUserId })
      .map(function (r) { return withKeys(r, null) })
      .sort(function (a, b) { return a.dateSortKey.localeCompare(b.dateSortKey) })
    data.mineTab = { data: mine, count: mine.length }
    data.mineCount = mine.length

    // Allocation headline figures, scoped to the work still to do.
    var headline = cfg.headlineStatuses || cfg.activeStatuses
    var open = records.filter(function (r) { return headline.indexOf(r.status) !== -1 })
    data.allocationStats = {
      toAllocate: open.filter(function (r) { return !r.allocatedTo }).length,
      inProgress: open.filter(function (r) { return !!r.allocatedTo }).length
    }

    return data
  }

  // Unassigned records in the pool bulk assign draws from — the same scope as
  // the headline "To assign" figure above the table.
  function unallocatedOpen (records) {
    var headline = cfg.headlineStatuses || cfg.activeStatuses
    return records.filter(function (r) {
      return !r.allocatedTo && headline.indexOf(r.status) !== -1
    })
  }

  function sortKeyNameFor (spec) {
    return spec.sortKeyName || (spec.id + 'SortKey')
  }

  // ============================================
  // LIST PAGES
  // ============================================
  function renderList (req, res, personaKey) {
    applyPersona(req, personaKey)
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var all = loadAll(req)
    var isAdmin = personaKey === 'admin-user'

    var subNavValue = wf.subNav
      ? (wf.subNav.items.some(function (i) { return i.value === req.query[wf.subNav.param] })
        ? req.query[wf.subNav.param]
        : wf.subNav.items[0].value)
      : null
    var scoped = wf.subNav
      ? all.filter(function (r) { return r.subNavValue === subNavValue })
      : all

    var data = buildTabData(scoped, currentUser.id)

    // The basic user's list is their own caseload split into work to action and
    // work already done, kept for audit.
    if (!isAdmin) {
      var mineRows = data.mineTab.data
      var active = mineRows.filter(function (r) { return cfg.activeStatuses.indexOf(r.status) !== -1 })
      var done = mineRows.filter(function (r) { return cfg.activeStatuses.indexOf(r.status) === -1 })
        .sort(function (a, b) { return b.dateSortKey.localeCompare(a.dateSortKey) })
      data.mineTab = { data: active, count: active.length }
      data.mineCompletedTab = { data: done, count: done.length }
      data.mineCount = active.length
    }

    if (isAdmin) {
      var allocations = req.session.data[KEYS.ALLOCATIONS] || {}
      data.caseworkerAllocations = workloadFor(scoped, allocations, cfg.teamMembers())
        .sort(function (a, b) { return b.awaitingReview - a.awaitingReview })
      data.myAllocation = workloadFor(scoped, allocations, [{ id: currentUser.id, name: currentUser.name }])[0]
    }

    // A basic user searches within what is assigned to them: allocation is the
    // gate, so cases held by someone else never surface.
    var searchScope = isAdmin
      ? scoped
      : scoped.filter(function (r) { return r.allocatedTo === currentUser.id })
    var searchTerm = String(req.query[wf.searchParam] || '').trim()
    var searchResults = []
    if (searchTerm) {
      var q = searchTerm.toLowerCase()
      searchResults = searchScope.filter(function (r) {
        return String(r.orgName || '').toLowerCase().indexOf(q) !== -1 ||
               String(r[idField] || '').toLowerCase().indexOf(q) !== -1 ||
               String(r.searchExtra || '').toLowerCase().indexOf(q) !== -1
      })
    }

    var successBanner = req.session.data[KEYS.SUCCESS_BANNER]
    delete req.session.data[KEYS.SUCCESS_BANNER]
    var assignError = req.session.data[KEYS.ASSIGN_ERROR]
    delete req.session.data[KEYS.ASSIGN_ERROR]

    // A workflow whose columns change with the sub-nav supplies them as a
    // function of it — the certificates list swaps its middle columns between
    // direct producers and compliance schemes.
    var locals = listView.buildListLocals(wf, data, {
      tabSpecs: isAdmin ? wf.tabs : wf.ownWorkTabs,
      columns: wf.columnsFor ? wf.columnsFor(subNavValue) : wf.columns,
      searchColumns: wf.searchColumnsFor ? wf.searchColumnsFor(subNavValue) : wf.searchColumns,
      subNavValue: subNavValue,
      base: BASE
    })

    res.render(VIEW + '/' + personaKey + '/list', Object.assign(data, locals, {
      searchTerm: searchTerm,
      searchResults: searchResults,
      activeTab: req.query.tab || (isAdmin ? wf.defaultTab : 'mine'),
      currentUserId: currentUser.id,
      subNavValue: subNavValue,
      successBanner: successBanner,
      assignError: assignError,
      version: version
    }, cfg.listLocals ? cfg.listLocals(req, { personaKey: personaKey, records: scoped, subNavValue: subNavValue }) : {}))
  }

  // ============================================
  // DETAIL PAGES
  // ============================================
  function renderDetail (req, res, personaKey) {
    applyPersona(req, personaKey)
    var id = req.query[wf.idParam]
    var currentUser = req.session.data['currentUser'] || {}
    var record = findRecord(req, id)
    if (!record) return res.redirect(BASE + '/' + personaKey + '/' + wf.listPage)

    var actionSuccess = req.session.data[KEYS.ACTION_SUCCESS]
    if (actionSuccess && actionSuccess.id === id) {
      delete req.session.data[KEYS.ACTION_SUCCESS]
    } else {
      actionSuccess = null
    }

    var commentError = req.session.data[KEYS.COMMENT_ERROR]
    delete req.session.data[KEYS.COMMENT_ERROR]

    res.render(VIEW + '/' + personaKey + '/detail', Object.assign({
      record: record,
      wf: wf,
      isMine: record.allocatedTo === currentUser.id,
      isUnallocated: !record.allocatedTo,
      isAdmin: personaKey === 'admin-user',
      actionSuccess: actionSuccess,
      journeyBase: BASE + '/' + personaKey,
      activity: buildActivity(req, id, record),
      activityLabels: wf.activityLabels,
      recordId: id,
      addCommentUrl: BASE + '/' + personaKey + '/add-note',
      commentError: !!commentError,
      actions: cfg.actions,
      version: version
    }, cfg.detailLocals ? cfg.detailLocals(req, record, { personaKey: personaKey }) : {}))
  }

  // ============================================
  // ROUTES
  // ============================================
  var R = cfg.routeBase

  // Both decision shapes are shared pages: a yes/no confirmation, or a reason
  // the organisation will be told.
  function actionView (action) {
    return 'v3/includes/allocation/action-' + action.kind + '.njk'
  }

  ;['admin-user', 'basic-user'].forEach(function (personaKey) {
    var journeyBase = BASE + '/' + personaKey
    var pr = R + '/' + personaKey

    router.get(pr + '/scenario', function (req, res) {
      applyPersona(req, personaKey)
      res.render(VIEW + '/' + personaKey + '/scenario', { version: version })
    })

    router.get(pr + '/' + wf.listPage, function (req, res) { renderList(req, res, personaKey) })
    router.get(pr + '/' + wf.detailPage, function (req, res) { renderDetail(req, res, personaKey) })

    // Accept / reject. Both shapes are the same two screens everywhere: a
    // yes/no confirmation, or a reason the producer will be told.
    cfg.actions.forEach(function (action) {
      var detailUrl = function (id) {
        return journeyBase + '/' + wf.detailPage + '?' + wf.idParam + '=' + encodeURIComponent(id)
      }

      // An inert action is a button with no journey behind it yet — it carries
      // no route, and the detail page renders it without a link.
      if (action.kind === 'inert') return

      // An immediate action has no screen of its own: the detail page posts
      // straight to it. Accepting a person's application works this way, and
      // always has — there is nothing to confirm beyond the button itself.
      if (action.kind === 'immediate') {
        router.post(pr + '/' + action.path, function (req, res) {
          applyPersona(req, personaKey)
          var id = req.body[wf.idParam]
          var record = findRecord(req, id)
          if (!record) return res.redirect(journeyBase + '/' + wf.listPage)
          applyOverride(req, id, action.status, null)
          req.session.data[KEYS.ACTION_SUCCESS] = { id: id, action: action.key }
          res.redirect(detailUrl(id))
        })
        return
      }

      router.get(pr + '/' + action.path, function (req, res) {
        applyPersona(req, personaKey)
        var record = findRecord(req, req.query[wf.idParam])
        if (!record) return res.redirect(journeyBase + '/' + wf.listPage)
        res.render(actionView(action), {
          record: record,
          wf: wf,
          action: action,
          recordId: record[idField],
          journeyBase: journeyBase,
          version: version
        })
      })

      router.post(pr + '/' + action.path, function (req, res) {
        applyPersona(req, personaKey)
        var id = req.body[wf.idParam]
        var record = findRecord(req, id)
        if (!record) return res.redirect(journeyBase + '/' + wf.listPage)

        var value = (req.body[action.field] || '').trim()
        // A reason the workflow declares optional is accepted empty — the v1
        // approved-person reject page has always let it through.
        var invalid = action.kind === 'confirm'
          ? (value !== 'yes' && value !== 'no')
          : (!value && !action.copy.optional)

        if (invalid) {
          return res.render(actionView(action), {
            record: record,
            wf: wf,
            action: action,
            recordId: record[idField],
            journeyBase: journeyBase,
            version: version,
            errors: {
              summary: [{ text: action.errorText, href: '#' + action.field }],
              field: { text: action.errorText }
            }
          })
        }

        // "No" on a confirmation is a way out, not a decision.
        if (action.kind === 'confirm' && value === 'no') {
          return res.redirect(detailUrl(id))
        }

        applyOverride(req, id, action.status, action.kind === 'reason' ? value : null)
        req.session.data[KEYS.ACTION_SUCCESS] = { id: id, action: action.key }
        res.redirect(detailUrl(id))
      })
    })

    router.post(pr + '/add-note', function (req, res) {
      var id = req.body[wf.idParam] || req.body.orgId
      var text = req.body['comment-text']
      var url = journeyBase + '/' + wf.detailPage + '?' + wf.idParam + '=' + encodeURIComponent(id)
      if (!text || !text.trim()) {
        req.session.data[KEYS.COMMENT_ERROR] = true
        return res.redirect(url + '#case-notes')
      }
      addComment(req, id, text, req.session.data['currentUser'] || {})
      res.redirect(url + '#case-notes')
    })
  })

  // --------------------------------------------
  // ADMIN USER — allocation actions
  // --------------------------------------------
  var adminBase = BASE + '/admin-user'
  var adminRoute = R + '/admin-user'

  function listUrlFor (req) {
    var subNavValue = req.body[wf.subNav.param] || wf.subNav.items[0].value
    return adminBase + '/' + wf.listPage + '?' + wf.subNav.param + '=' + subNavValue + '&tab=' + wf.defaultTab
  }

  // Two-step assign: stash the selection, pick who gets it, apply.
  router.post(adminRoute + '/assign-to-basic-user', function (req, res) {
    var selected = cleanSelection(req.body['selected-orgs'])
    var listUrl = listUrlFor(req)
    if (selected.length === 0) {
      req.session.data[KEYS.ASSIGN_ERROR] = { action: 'assign-caseworker', problem: 'empty' }
      return res.redirect(listUrl)
    }
    // A case has to be unassigned before it can go to someone else.
    var allocations = req.session.data[KEYS.ALLOCATIONS] || {}
    var taken = selected.filter(function (id) { return !!allocations[id] })
    if (taken.length > 0) {
      req.session.data[KEYS.ASSIGN_ERROR] = { action: 'assign-caseworker', problem: 'already-assigned', count: taken.length }
      return res.redirect(listUrl)
    }
    req.session.data[KEYS.PENDING_ASSIGN] = {
      ids: selected,
      subNavValue: req.body[wf.subNav.param] || wf.subNav.items[0].value
    }
    res.redirect(adminBase + '/assign-to-basic-user')
  })

  function assignPickerLocals (req) {
    var pending = req.session.data[KEYS.PENDING_ASSIGN]
    if (!pending || !pending.ids || pending.ids.length === 0) return null
    var members = cfg.teamMembers()
    var all = loadAll(req)
    var allocations = req.session.data[KEYS.ALLOCATIONS] || {}
    var workload = {}
    workloadFor(all, allocations, members).forEach(function (w) { workload[w.id] = w })

    return {
      wf: wf,
      selectedRecords: pending.ids
        .map(function (id) { return all.find(function (r) { return r[idField] === id }) })
        .filter(Boolean),
      selectedCount: pending.ids.length,
      members: members.map(function (m) {
        var w = workload[m.id] || { awaitingReview: 0, totalAllocated: 0 }
        return { id: m.id, name: m.name, region: m.region || null, awaitingReview: w.awaitingReview, totalAllocated: w.totalAllocated }
      }),
      subNavValue: pending.subNavValue,
      cancelHref: adminBase + '/' + wf.listPage + '?' + wf.subNav.param + '=' + pending.subNavValue + '&tab=' + wf.defaultTab,
      confirmUrl: adminBase + '/assign-to-basic-user/confirm',
      version: version
    }
  }

  router.get(adminRoute + '/assign-to-basic-user', function (req, res) {
    applyPersona(req, 'admin-user')
    var locals = assignPickerLocals(req)
    if (!locals) return res.redirect(adminBase + '/' + wf.listPage)
    res.render('v3/includes/allocation/assign-to-basic-user.njk', locals)
  })

  router.post(adminRoute + '/assign-to-basic-user/confirm', function (req, res) {
    var pending = req.session.data[KEYS.PENDING_ASSIGN]
    if (!pending || !pending.ids || pending.ids.length === 0) {
      return res.redirect(adminBase + '/assign-to-basic-user')
    }
    var memberId = req.body['assign-to']
    var members = cfg.teamMembers()
    var member = members.find(function (m) { return m.id === memberId })
    if (!member) {
      var locals = assignPickerLocals(req)
      if (!locals) return res.redirect(adminBase + '/assign-to-basic-user')
      locals.errors = {
        summary: [{ text: 'Select a caseworker', href: '#assign-to' }],
        assignTo: { text: 'Select a caseworker' }
      }
      return res.render('v3/includes/allocation/assign-to-basic-user.njk', locals)
    }

    var allocations = req.session.data[KEYS.ALLOCATIONS] || {}
    pending.ids.forEach(function (id) { allocations[id] = memberId })
    req.session.data[KEYS.ALLOCATIONS] = allocations
    req.session.data[KEYS.SUCCESS_BANNER] = { type: 'assign', count: pending.ids.length, memberName: member.name }
    delete req.session.data[KEYS.PENDING_ASSIGN]

    res.redirect(adminBase + '/' + wf.listPage + '?' + wf.subNav.param + '=' + pending.subNavValue + '&tab=' + wf.defaultTab)
  })

  router.post(adminRoute + '/unassign', function (req, res) {
    var selected = cleanSelection(req.body['selected-orgs'])
    var listUrl = listUrlFor(req)
    if (selected.length === 0) {
      req.session.data[KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'empty' }
      return res.redirect(listUrl)
    }
    var allocations = req.session.data[KEYS.ALLOCATIONS] || {}
    var held = selected.filter(function (id) { return !!allocations[id] })
    if (held.length === 0) {
      req.session.data[KEYS.ASSIGN_ERROR] = { action: 'unassign', problem: 'already-unassigned', count: selected.length }
      return res.redirect(listUrl)
    }
    var currentUser = req.session.data['currentUser'] || {}
    held.forEach(function (id) {
      delete allocations[id]
      recordUnassignEvent(req, id, currentUser.name)
    })
    req.session.data[KEYS.ALLOCATIONS] = allocations
    req.session.data[KEYS.SUCCESS_BANNER] = { type: 'unassign', count: held.length }
    res.redirect(listUrl)
  })

  router.post(adminRoute + '/assign-to-me', function (req, res) {
    var currentUser = req.session.data['currentUser'] || {}
    if (!currentUser.id) return res.redirect('/')
    var selected = cleanSelection(req.body['selected-orgs'])
    var listUrl = listUrlFor(req)
    if (selected.length === 0) {
      req.session.data[KEYS.ASSIGN_ERROR] = { action: 'assign-me', problem: 'empty' }
      return res.redirect(listUrl)
    }
    var allocations = req.session.data[KEYS.ALLOCATIONS] || {}
    var toOther = selected.filter(function (id) { return allocations[id] && allocations[id] !== currentUser.id })
    var toSelf = selected.filter(function (id) { return allocations[id] === currentUser.id })
    if (toOther.length > 0 || toSelf.length > 0) {
      req.session.data[KEYS.ASSIGN_ERROR] = {
        action: 'assign-me',
        problem: 'already-assigned',
        count: toOther.length + toSelf.length,
        reason: toOther.length > 0 ? 'other' : 'self'
      }
      return res.redirect(listUrl)
    }
    selected.forEach(function (id) { allocations[id] = currentUser.id })
    req.session.data[KEYS.ALLOCATIONS] = allocations
    req.session.data[KEYS.SUCCESS_BANNER] = { type: 'self-assign', count: selected.length }
    res.redirect(listUrl)
  })

  // Quick allocate: the admin user says how many cases to give one person, and
  // they come off the top of the unassigned pool.
  function assignCountLocals (req, memberId, subNavValue) {
    var member = cfg.teamMembers().find(function (m) { return m.id === memberId })
    if (!member) return null
    var scoped = loadAll(req).filter(function (r) {
      return !wf.subNav || r.subNavValue === subNavValue
    })
    var allocations = req.session.data[KEYS.ALLOCATIONS] || {}
    var w = workloadFor(scoped, allocations, [member])[0]
    return {
      wf: wf,
      memberId: member.id,
      memberName: member.name,
      subNavValue: subNavValue,
      poolCount: unallocatedOpen(scoped).length,
      currentCaseload: w.awaitingReview,
      formAction: adminBase + '/assign-count',
      cancelHref: adminBase + '/' + wf.listPage + '?' + wf.subNav.param + '=' + subNavValue + '&tab=' + wf.defaultTab,
      version: version
    }
  }

  router.get(adminRoute + '/assign-count', function (req, res) {
    applyPersona(req, 'admin-user')
    seedAllocationsIfEmpty(req)
    var subNavValue = req.query[wf.subNav.param] || wf.subNav.items[0].value
    var locals = assignCountLocals(req, req.query.member, subNavValue)
    if (!locals) return res.redirect(adminBase + '/' + wf.listPage)
    res.render('v3/includes/allocation/assign-count.njk', locals)
  })

  router.post(adminRoute + '/assign-count', function (req, res) {
    applyPersona(req, 'admin-user')
    seedAllocationsIfEmpty(req)
    var subNavValue = req.body[wf.subNav.param] || wf.subNav.items[0].value
    var locals = assignCountLocals(req, req.body.member, subNavValue)
    if (!locals) return res.redirect(adminBase + '/' + wf.listPage)

    var raw = String(req.body['assign-count'] || '').trim()
    var count = parseInt(raw, 10)
    var error = null
    if (raw === '' || isNaN(count)) error = 'Enter how many submissions to assign'
    else if (count < 1) error = 'Enter a number of 1 or more'
    else if (count > locals.poolCount) {
      error = 'There ' + (locals.poolCount === 1 ? 'is' : 'are') + ' only ' + locals.poolCount +
        ' submission' + (locals.poolCount === 1 ? '' : 's') + ' to allocate'
    }
    if (error) {
      locals.errors = { summary: [{ text: error, href: '#assign-count' }], count: { text: error } }
      locals.countValue = raw
      return res.render('v3/includes/allocation/assign-count.njk', locals)
    }

    var allocations = req.session.data[KEYS.ALLOCATIONS] || {}
    var pool = unallocatedOpen(loadAll(req).filter(function (r) {
      return !wf.subNav || r.subNavValue === subNavValue
    }))
    var assigned = Math.min(count, pool.length)
    for (var i = 0; i < assigned; i++) allocations[pool[i][idField]] = req.body.member
    req.session.data[KEYS.ALLOCATIONS] = allocations
    req.session.data[KEYS.SUCCESS_BANNER] = { type: 'assign', count: assigned, memberName: locals.memberName }
    res.redirect(adminBase + '/' + wf.listPage + '?' + wf.subNav.param + '=' + subNavValue + '&tab=' + wf.defaultTab)
  })

  // --------------------------------------------
  // BULK DISTRIBUTE
  // --------------------------------------------
  router.get(R + '/distribute-settings', function (req, res) {
    applyPersona(req, 'admin-user')
    var all = loadAll(req)
    var members = cfg.teamMembers()
    var allocations = req.session.data[KEYS.ALLOCATIONS] || {}
    var workload = workloadFor(all, allocations, members)
    res.render('v3/includes/allocation/distribute-settings.njk', {
      wf: wf,
      teamMembers: members.map(function (m, i) {
        return { id: m.id, name: m.name, currentWorkload: workload[i] ? workload[i].totalAllocated : 0 }
      }),
      unallocatedCount: unallocatedOpen(all).length,
      formAction: BASE + '/distribute-settings',
      backHref: adminBase + '/' + wf.listPage,
      version: version
    })
  })

  router.post(R + '/distribute-settings', function (req, res) {
    applyPersona(req, 'admin-user')
    var members = cfg.teamMembers()
    var counts = {}
    members.forEach(function (m) { counts[m.id] = parseInt(req.body['count-' + m.id], 10) || 0 })

    var pool = unallocatedOpen(loadAll(req)).map(function (r) { return r[idField] })
    var proposed = {}
    var index = 0
    members.forEach(function (m) {
      for (var i = 0; i < counts[m.id] && index < pool.length; i++) {
        proposed[pool[index]] = m.id
        index++
      }
    })
    req.session.data[KEYS.PROPOSED] = proposed
    req.session.data[KEYS.CUSTOM_COUNTS] = counts
    res.redirect(BASE + '/distribute-review')
  })

  router.get(R + '/distribute-review', function (req, res) {
    applyPersona(req, 'admin-user')
    var counts = req.session.data[KEYS.CUSTOM_COUNTS] || {}
    var rows = cfg.teamMembers().map(function (m) {
      return { name: m.name, casesToAssign: counts[m.id] || 0 }
    })
    res.render('v3/includes/allocation/distribute-review.njk', {
      wf: wf,
      reviewData: rows,
      totalToAssign: rows.reduce(function (sum, r) { return sum + r.casesToAssign }, 0),
      settingsHref: BASE + '/distribute-settings',
      formAction: BASE + '/distribute-review',
      version: version
    })
  })

  router.post(R + '/distribute-review', function (req, res) {
    applyPersona(req, 'admin-user')
    var proposed = req.session.data[KEYS.PROPOSED] || {}
    var allocations = req.session.data[KEYS.ALLOCATIONS] || {}
    Object.assign(allocations, proposed)
    req.session.data[KEYS.ALLOCATIONS] = allocations
    var count = Object.keys(proposed).length
    delete req.session.data[KEYS.PROPOSED]
    delete req.session.data[KEYS.CUSTOM_COUNTS]
    req.session.data[KEYS.SUCCESS_BANNER] = { type: 'distribute', count: count }
    res.redirect(adminBase + '/' + wf.listPage)
  })
}

module.exports = { registerAllocationJourney, toIsoDate, displayTime, cleanSelection }
