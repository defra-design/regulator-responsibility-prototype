// ============================================
// V4 — ALLOCATION LAYER
// ============================================
//
// What allocation adds to v4's sections, written once so every section —
// registration, packaging data, approved and delegated people, organisation
// details — allocates the same way. Moved from app/lib/cdp-allocation-layer.js
// when Option 2.1 became v4 (16 Oct 2026).
//
// What it adds, per section:
//   - an allocation stamp on each row: allocatedTo / allocatedToName
//   - a seeded starting state, once per session, so the lists are not empty
//   - the admin user's allocation panel figures and Team workload table
//   - the admin user's "Assigned to me" tab, and the basic user's own caseload
//     split into "To action" and "Completed"
//   - the routes behind the list's buttons: assign to basic users (the
//     selection goes into bulk assign: how many each, review, confirm),
//     assign to me, unassign, assign a number of cases to one person, and
//     bulk distribute
//
// The screens behind those routes, the panel and the workload table are the
// allocation set in app/views/v4/includes/allocation/, v4's copy of the one
// v3's allocation explorations render.
//
// Persona: every v4 page runs as one of two people, held in the session
// and switched with ?persona=admin-user or ?persona=basic-user on any page.
// They are the same two people v3's registration, packaging data and enrolment
// allocation explorations use.
//
// First release (2 Nov 2026): the admin lists have no allocation panel (the
// pending figures, the Assign button and Team workload); the admin user
// assigns from the list itself. The panel is the future option, shown with
// ?view=future until ?view=first-release. One key for every v4 section,
// held in the session so the panel's own flows come back to it; the
// regulator index clears it.
//
// Exports: PERSONAS, personaMiddleware, createAllocation, futureView,
// LIST_VIEW_KEY
// ============================================

var teamConfig = require('../../data/team-config.json')
var workloadLib = require('./allocation-workload')
var navigation = require('../navigation')

var TEAM = 'compliance-schemes'
var PERSONA_KEY = 'a21-persona'

var PERSONAS = {
  'admin-user': {
    id: 'cs-tl-01',
    name: 'Rachel Adams',
    userName: 'Rachel Adams',
    role: 'team-lead',
    team: TEAM,
    teamLabel: 'Environment Agency',
    roleLabel: 'Admin user'
  },
  'basic-user': {
    id: 'cs-cw-01',
    name: 'Sarah Sheridan',
    userName: 'Sarah Sheridan',
    role: 'caseworker',
    team: TEAM,
    teamLabel: 'Environment Agency',
    roleLabel: 'Basic user'
  }
}

function basicUsers () {
  return teamConfig.teams[TEAM].members.caseworker || []
}

function everyone () {
  var members = teamConfig.teams[TEAM].members
  return (members.caseworker || []).concat(members['team-lead'] || [])
}

function nameFor (id) {
  var hit = everyone().filter(function (m) { return m.id === id })[0]
  return hit ? hit.name : null
}

// Strip the Prototype Kit's checkbox sentinel from a selection.
function cleanSelection (value) {
  var selected = value
  if (!selected) selected = []
  if (!Array.isArray(selected)) selected = [selected]
  return selected.filter(function (v) { return v && v !== '_unchecked' })
}

// ============================================
// PERSONA
// ============================================
//
// Mounted on the folder's base path. ?persona= switches; otherwise the session
// keeps whoever was chosen last, defaulting to the admin user. currentUser is
// re-asserted on every request because other journeys set it too.
function personaMiddleware (urlBase) {
  return function (req, res, next) {
    var data = req.session.data
    if (PERSONAS[req.query.persona]) data[PERSONA_KEY] = req.query.persona
    // The certificates pages carry the persona in their path, as the CSoC
    // allocation journey does, so the path decides there.
    var inPath = req.path.match(/\/(admin-user|basic-user)(\/|$)/)
    if (inPath) data[PERSONA_KEY] = inPath[1]
    if (!PERSONAS[data[PERSONA_KEY]]) data[PERSONA_KEY] = 'admin-user'
    var persona = data[PERSONA_KEY]
    var user = PERSONAS[persona]
    var current = data.currentUser
    // The router's fallback user has no userName, so the account menu would
    // show its default name: replace it with the persona too.
    if (!current || current.id !== user.id || current.role !== user.role || !current.userName) {
      data.currentUser = Object.assign({}, user)
    }
    res.locals.currentUser = data.currentUser
    // The account menu was built before this ran, from whoever was signed in
    // then, so build it again for this persona.
    res.locals.accountNavigation = navigation.buildAccountNavigation(data.currentUser)
    res.locals.a21 = {
      persona: persona,
      isAdmin: persona === 'admin-user',
      base: urlBase
    }
    next()
  }
}

function isAdmin (req) {
  return req.session.data[PERSONA_KEY] !== 'basic-user'
}

var LIST_VIEW_KEY = 'a21-list-view'

function futureView (req) {
  if (req.query.view === 'future' || req.query.view === 'first-release') req.session.data[LIST_VIEW_KEY] = req.query.view
  return req.session.data[LIST_VIEW_KEY] === 'future'
}

// ============================================
// ONE SECTION'S ALLOCATION
// ============================================
//
// config:
//   key              short name, used in the session keys: a21-<key>-*
//   urlBase          the section's folder URL, e.g. /v4/registration
//   listPage         the list page's name in that folder, e.g. 'index'
//   idField          the field that identifies a case on a row
//   rowLabelField    the field that names a case on the assign screen
//   idLabel          column heading for the ID column on the assign screen
//   idColumnField    the field shown in that column, when it is not idField
//   nameLabel        column heading for rowLabelField on the assign screen
//   statusField      the field holding the row's status
//   poolStatus       the status the admin user allocates from: 'Pending'
//   activeStatuses   statuses that are still work: on "To action" and
//                    counted as active in the workload
//   workloadColumns  [{ key, label, status }] — one per status tab
//   workloadCaption  visually-hidden caption for the Team workload table
//   headlineHeading  heading above the To assign / Assigned figures
//   subNavParam      query parameter the list's sub-navigation uses, or null
//   defaultSubNav    the sub-navigation value when none is given
//   allRows(req)     every row the section has, every lane, decisions applied
//   rowsFor(req, v)  the rows on one sub-navigation lane
//   teamSize         optional: only the first n basic users work this section
//   seedBatch        optional: seed EVERY pending case, n to a person in turn
//   familyKeyOf(row) optional: the producer a row belongs to, or null. Every
//                    row of one producer is held by the same person, so a
//                    query or re-submission stays with whoever has the
//                    producer, and assigning or unassigning one moves all.
//   familyOwners(req) optional: { producer: assignee } from another process,
//                    taken by a producer here that nobody holds yet
//   afterSave(req, owners) optional: called with { producer: assignee or '' }
//                    after an assign or unassign, to carry it to another process
function createAllocation (config) {
  function team () {
    var all = basicUsers()
    return config.teamSize ? all.slice(0, config.teamSize) : all
  }

  var keys = {
    ALLOCATIONS: 'a21-' + config.key + '-allocations',
    SUCCESS: 'a21-' + config.key + '-allocation-success',
    ERROR: 'a21-' + config.key + '-assign-error',
    PENDING_ASSIGN: 'a21-' + config.key + '-pending-assignment',
    BULK: 'a21-' + config.key + '-bulk'
  }

  var subNavParam = config.subNavParam || null

  // The workflow shape the shared allocation screens read.
  var wf = {
    idField: config.idField,
    rowLabelField: config.rowLabelField,
    idLabel: config.idLabel,
    idColumnField: config.idColumnField,
    nameLabel: config.nameLabel,
    subNav: subNavParam ? { param: subNavParam } : null,
    workloadColumns: config.workloadColumns,
    workloadRowAction: true,
    workloadCaption: config.workloadCaption,
    // The caseworking processes' wording for the banners and buttons, as the
    // registration, packaging data and enrolment explorations use it.
    copy: {
      assignBannerSuffix: '',
      alreadyAssignedSuffix: '.',
      selfAssignBannerLink: false,
      mineUnassignLabel: 'Unassign'
    }
  }

  function lane (value) {
    if (!subNavParam) return null
    return config.normaliseSubNav ? config.normaliseSubNav(value) : (value || config.defaultSubNav)
  }

  function listUrl (subNavValue, tab) {
    var params = []
    if (subNavParam && subNavValue) params.push(subNavParam + '=' + encodeURIComponent(subNavValue))
    if (tab) params.push('tab=' + tab)
    return config.urlBase + '/' + config.listPage + (params.length ? '?' + params.join('&') : '')
  }

  function statusOf (row) {
    return row[config.statusField]
  }

  // Once per session: about half of each lane's pending cases are assigned —
  // the first ten to the basic user persona, the rest round-robin across the
  // others — so there is work to allocate and work already being carried.
  function seed (req) {
    if (req.session.data[keys.ALLOCATIONS]) return
    var people = team()
    var allocations = {}
    var pool = config.allRows(req)
      .filter(function (r) { return statusOf(r) === config.poolStatus })
      .sort(function (a, b) { return String(a[config.rowLabelField]).localeCompare(String(b[config.rowLabelField])) })
    var others = people.slice(1)
    var assigned = 0
    pool.forEach(function (row, i) {
      if (config.seedBatch) {
        // The first few stay unassigned, so there is work to assign.
        if (i < (config.seedUnassigned || 0)) return
        allocations[row[config.idField]] = people[Math.floor(i / config.seedBatch) % people.length].id
        return
      }
      if (i % 2 === 1) return
      var target = assigned < 10 || others.length === 0 ? people[0] : others[(assigned - 10) % others.length]
      allocations[row[config.idField]] = target.id
      assigned++
    })
    // Every other active status is already in someone's hands: a query, say,
    // is raised by the person reviewing the case.
    config.activeStatuses.forEach(function (status) {
      if (status === config.poolStatus) return
      config.allRows(req)
        .filter(function (r) { return statusOf(r) === status })
        .forEach(function (row, i) { allocations[row[config.idField]] = people[i % people.length].id })
    })
    // One person per producer: the other process's holder first, then the
    // first of its rows already seeded. A producer with more than one row
    // and nobody holding it (an original and its re-submission, say) is
    // given to someone, so the re-submission arrives with them.
    if (config.familyKeyOf) {
      var outside = config.familyOwners ? config.familyOwners(req) : {}
      var n = 0
      families(req).forEach(function (ids, key) {
        var owner = outside[key] || ids.map(function (id) { return allocations[id] }).filter(Boolean)[0]
        if (!owner && ids.length > 1) owner = people[n++ % people.length].id
        if (owner) ids.forEach(function (id) { allocations[id] = owner })
      })
    }
    req.session.data[keys.ALLOCATIONS] = allocations
  }

  // producer -> the ids of its rows, for a config with familyKeyOf.
  function families (req) {
    var map = new Map()
    config.allRows(req).forEach(function (row) {
      var key = config.familyKeyOf(row)
      if (key === null || key === undefined) return
      key = String(key)
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(row[config.idField])
    })
    return map
  }

  // A row with no entry yet (a new re-submission, say) takes its producer's
  // holder. An empty string is a deliberate unassign, so it is left alone.
  function allocations (req) {
    seed(req)
    var bag = req.session.data[keys.ALLOCATIONS] || {}
    if (config.familyKeyOf) {
      var outside = config.familyOwners ? config.familyOwners(req) : {}
      families(req).forEach(function (ids, key) {
        var owner = ids.map(function (id) { return bag[id] }).filter(Boolean)[0] || outside[key]
        if (!owner) return
        ids.forEach(function (id) { if (!(id in bag)) bag[id] = owner })
      })
    }
    return bag
  }

  // Save after a change to `changed`: each one's producer follows it.
  function save (req, bag, changed) {
    if (config.familyKeyOf) {
      var fam = families(req)
      var keyOf = {}
      fam.forEach(function (ids, key) { ids.forEach(function (id) { keyOf[id] = key }) })
      var owners = {}
      changed.forEach(function (id) {
        var ids = keyOf[id] !== undefined ? fam.get(keyOf[id]) : [id]
        ids.forEach(function (other) { bag[other] = bag[id] || '' })
        if (keyOf[id] !== undefined) owners[keyOf[id]] = bag[id] || ''
      })
      req.session.data[keys.ALLOCATIONS] = bag
      if (config.afterSave) config.afterSave(req, owners)
      return
    }
    req.session.data[keys.ALLOCATIONS] = bag
  }

  // Give each producer in `owners` to its holder ('' releases it).
  function assignFamilies (req, owners) {
    var bag = allocations(req)
    families(req).forEach(function (ids, key) {
      if (!(key in owners)) return
      ids.forEach(function (id) { bag[id] = owners[key] })
    })
    req.session.data[keys.ALLOCATIONS] = bag
  }

  // producer -> holder, for another process to take its producers from.
  function ownersByFamily (req) {
    var bag = allocations(req)
    var owners = {}
    if (!config.familyKeyOf) return owners
    families(req).forEach(function (ids, key) {
      var owner = ids.map(function (id) { return bag[id] }).filter(Boolean)[0]
      if (owner) owners[key] = owner
    })
    return owners
  }

  // The allocation stamp on each row.
  function stamp (req, rows) {
    var bag = allocations(req)
    return rows.map(function (row) {
      var id = bag[row[config.idField]] || null
      return Object.assign({}, row, { allocatedTo: id, allocatedToName: id ? nameFor(id) : null })
    })
  }

  function workload (rows, people, bag) {
    return workloadLib.workloadFor(rows, bag, people, {
      idField: config.idField,
      columns: config.workloadColumns,
      statusField: config.statusField,
      activeStatuses: config.activeStatuses
    })
  }

  // Every active status, so an unassigned queried registration can be
  // given to someone as well as a pending one.
  function unallocatedPool (rows) {
    return rows.filter(function (r) { return config.activeStatuses.indexOf(statusOf(r)) !== -1 && !r.allocatedTo })
  }

  // What bulk assign draws from: the rows selected on the list when a
  // selection is in flight, otherwise the lane's whole unassigned pool.
  function bulkPool (req, rows) {
    var pending = req.session.data[keys.PENDING_ASSIGN]
    var pool = unallocatedPool(rows)
    if (!pending || !pending.ids || !pending.ids.length) return pool
    return pool.filter(function (r) { return pending.ids.indexOf(r[config.idField]) !== -1 })
  }

  // ------------------------------------------
  // What a list page needs. `rows` are the lane's rows, already stamped.
  // ------------------------------------------
  function listLocals (req, rows, subNavValue) {
    var user = req.session.data.currentUser || {}
    var admin = isAdmin(req)
    var tab = function (data) { return { data: data, count: data.length } }

    // The tabs follow who holds the work, as on certificates (2 Nov 2026):
    // active work by holder, then what is done. A query stays active, with
    // whoever holds it. A done row sits with whoever decided it.
    var isActive = function (r) { return config.activeStatuses.indexOf(statusOf(r)) !== -1 }
    var active = rows.filter(isActive)
    var done = rows.filter(function (r) { return !isActive(r) }).map(function (r) {
      return Object.assign({}, r, { allocatedToName: r.actionedBy || r.allocatedToName })
    })
    var mine = active.filter(function (r) { return r.allocatedTo === user.id })

    var locals = {
      allocWf: wf,
      futureView: futureView(req),
      allocListUrl: listUrl(subNavValue),
      allocActionBase: config.urlBase,
      currentUserId: user.id,
      unassignedTab: tab(active.filter(function (r) { return !r.allocatedTo })),
      teamTab: tab(active.filter(function (r) { return r.allocatedTo && r.allocatedTo !== user.id })),
      mineTab: tab(mine),
      toActionTab: tab(mine),
      // The basic user's Completed holds only what they decided.
      completedTab: tab(admin ? done : done.filter(function (r) { return r.allocatedToName === user.name }))
    }

    if (admin) {
      var bag = allocations(req)
      var pool = rows.filter(function (r) { return statusOf(r) === config.poolStatus })
      var assignedInPool = pool.filter(function (r) { return !!r.allocatedTo }).length
      var people = workload(rows, team(), bag)
        .sort(function (a, b) { return b.awaitingReview - a.awaitingReview })
      var me = workload(rows, [{ id: user.id, name: user.name }], bag)[0]
      var totals = {}
      config.workloadColumns.forEach(function (col) {
        totals[col.key] = people.reduce(function (n, p) { return n + (p[col.key] || 0) }, 0) + (me[col.key] || 0)
      })
      Object.assign(locals, {
        wf: wf,
        subNavValue: subNavValue,
        headlineHeading: config.headlineHeading,
        allocationStats: { toAllocate: pool.length - assignedInPool, inProgress: assignedInPool },
        caseworkerAllocations: people,
        myAllocation: me,
        workloadTotals: totals,
        showDistributeButton: true,
        distributeHref: config.urlBase + '/distribute-settings' + (subNavParam ? '?' + subNavParam + '=' + encodeURIComponent(subNavValue) : ''),
        assignCountBase: config.urlBase + '/assign-count'
      })
    }

    // A visit to the list drops an abandoned bulk assign selection, as on
    // certificates, so a later Distribute draws from the whole pool.
    delete req.session.data[keys.PENDING_ASSIGN]
    locals.allocSuccess = req.session.data[keys.SUCCESS] || null
    delete req.session.data[keys.SUCCESS]
    locals.allocError = req.session.data[keys.ERROR] || null
    delete req.session.data[keys.ERROR]
    return locals
  }

  // ------------------------------------------
  // What a detail page needs for one case.
  // ------------------------------------------
  function detailLocals (req, id) {
    var user = req.session.data.currentUser || {}
    var assignee = allocations(req)[id] || null
    return {
      allocatedToName: assignee ? nameFor(assignee) : null,
      isMine: !!assignee && assignee === user.id,
      // Anyone who can open a case can decide it, a basic user included on a
      // case someone else holds (decided 22 October 2026): people work from
      // their own queue, so this is a rare edge case, and every action is
      // recorded with who took it.
      canDecide: true
    }
  }

  // ------------------------------------------
  // Routes behind the list's buttons and panel
  // ------------------------------------------
  function register (router, routeBase) {
    function laneRows (req, value) {
      return stamp(req, config.rowsFor(req, value))
    }

    // Only the admin user allocates: a basic user who reaches any of these
    // routes (a stale admin page, say) goes back to their own list.
    router.use(routeBase, function (req, res, next) {
      var paths = ['/assign-to-basic-user', '/unassign', '/assign-to-me', '/assign-count', '/distribute-settings', '/distribute-review']
      var hit = paths.some(function (p) { return req.path === p || req.path.indexOf(p + '/') === 0 })
      if (hit && !isAdmin(req)) return res.redirect(listUrl(lane(req.body && req.body[subNavParam])))
      next()
    })

    // The ticked ids this section actually has: a stale or tampered form
    // can post ids that do not exist, and they are dropped.
    function knownSelection (req) {
      var known = {}
      config.allRows(req).forEach(function (r) { known[r[config.idField]] = true })
      return cleanSelection(req.body['selected-orgs']).filter(function (id) { return known[id] })
    }

    function backToList (req, res, value, tab) {
      res.redirect(listUrl(value, encodeURIComponent(tab || 'unassigned')))
    }

    // Assign: remember the selection, then into bulk assign with the
    // selection as its pool.
    router.post(routeBase + '/assign-to-basic-user', function (req, res) {
      var value = lane(req.body[subNavParam])
      var selected = knownSelection(req)
      var bag = allocations(req)
      if (!selected.length) {
        req.session.data[keys.ERROR] = { action: 'assign-caseworker', problem: 'empty' }
        return backToList(req, res, value, req.body.tab)
      }
      var taken = selected.filter(function (id) { return !!bag[id] })
      if (taken.length) {
        req.session.data[keys.ERROR] = { action: 'assign-caseworker', problem: 'already-assigned', count: taken.length }
        return backToList(req, res, value, req.body.tab)
      }
      req.session.data[keys.PENDING_ASSIGN] = { ids: selected, lane: value, tab: req.body.tab }
      res.redirect(config.urlBase + '/distribute-settings' + (subNavParam ? '?' + subNavParam + '=' + encodeURIComponent(value) : ''))
    })

    // The single-person picker that used to follow (the two routes below) is
    // kept as a future option; nothing links to it since 2 Nov 2026.

    function pickerLocals (req) {
      var pending = req.session.data[keys.PENDING_ASSIGN]
      if (!pending || !pending.ids || !pending.ids.length) return null
      var rows = stamp(req, config.allRows(req))
      var bag = allocations(req)
      var load = {}
      workload(rows, team(), bag).forEach(function (w) { load[w.id] = w })
      return {
        wf: wf,
        selectedRecords: pending.ids.map(function (id) {
          return rows.filter(function (r) { return r[config.idField] === id })[0]
        }).filter(Boolean),
        selectedCount: pending.ids.length,
        members: team().map(function (m) {
          var w = load[m.id] || { awaitingReview: 0, totalAllocated: 0 }
          return { id: m.id, name: m.name, region: m.region || null, awaitingReview: w.awaitingReview, totalAllocated: w.totalAllocated }
        }),
        subNavValue: pending.lane,
        cancelHref: listUrl(pending.lane, pending.tab || 'unassigned'),
        confirmUrl: config.urlBase + '/assign-to-basic-user/confirm',
        version: 'v4'
      }
    }

    // Step 2: pick the person.
    router.get(routeBase + '/assign-to-basic-user', function (req, res) {
      var locals = pickerLocals(req)
      if (!locals) return res.redirect(listUrl(lane()))
      res.render('v4/includes/allocation/assign-to-basic-user.njk', locals)
    })

    // Step 3: apply it.
    router.post(routeBase + '/assign-to-basic-user/confirm', function (req, res) {
      var pending = req.session.data[keys.PENDING_ASSIGN]
      if (!pending || !pending.ids || !pending.ids.length) return res.redirect(listUrl(lane()))
      var memberId = req.body['assign-to']
      var valid = team().some(function (m) { return m.id === memberId })
      if (!valid) {
        var locals = pickerLocals(req)
        locals.errors = {
          summary: [{ text: 'Select a basic user', href: '#assign-to' }],
          assignTo: { text: 'Select a basic user' }
        }
        return res.render('v4/includes/allocation/assign-to-basic-user.njk', locals)
      }
      var bag = allocations(req)
      pending.ids.forEach(function (id) { bag[id] = memberId })
      save(req, bag, pending.ids)
      req.session.data[keys.SUCCESS] = { type: 'assign', count: pending.ids.length, memberName: nameFor(memberId) }
      delete req.session.data[keys.PENDING_ASSIGN]
      backToList(req, res, pending.lane, pending.tab)
    })

    // Unassign: back to the pool.
    router.post(routeBase + '/unassign', function (req, res) {
      var value = lane(req.body[subNavParam])
      var selected = knownSelection(req)
      var bag = allocations(req)
      if (!selected.length) {
        req.session.data[keys.ERROR] = { action: 'unassign', problem: 'empty' }
        return backToList(req, res, value, req.body.tab)
      }
      var held = selected.filter(function (id) { return !!bag[id] })
      if (!held.length) {
        req.session.data[keys.ERROR] = { action: 'unassign', problem: 'already-unassigned', count: selected.length }
        return backToList(req, res, value, req.body.tab)
      }
      held.forEach(function (id) { bag[id] = '' })
      save(req, bag, held)
      req.session.data[keys.SUCCESS] = { type: 'unassign', count: held.length }
      backToList(req, res, value, req.body.tab)
    })

    // Assign to me: only cases nobody holds.
    router.post(routeBase + '/assign-to-me', function (req, res) {
      var user = req.session.data.currentUser || {}
      var value = lane(req.body[subNavParam])
      var selected = knownSelection(req)
      var bag = allocations(req)
      if (!selected.length) {
        req.session.data[keys.ERROR] = { action: 'assign-me', problem: 'empty' }
        return backToList(req, res, value, req.body.tab)
      }
      var toOther = selected.filter(function (id) { return bag[id] && bag[id] !== user.id })
      var toSelf = selected.filter(function (id) { return bag[id] === user.id })
      if (toOther.length || toSelf.length) {
        req.session.data[keys.ERROR] = {
          action: 'assign-me',
          problem: 'already-assigned',
          count: toOther.length + toSelf.length,
          reason: toOther.length ? 'other' : 'self'
        }
        return backToList(req, res, value, req.body.tab)
      }
      selected.forEach(function (id) { bag[id] = user.id })
      save(req, bag, selected)
      req.session.data[keys.SUCCESS] = { type: 'self-assign', count: selected.length }
      backToList(req, res, value, req.body.tab)
    })

    // Assign a number of pending cases to one person, from the Team workload table.
    function countLocals (req, memberId, value) {
      var member = team().filter(function (m) { return m.id === memberId })[0]
      if (!member) return null
      var rows = laneRows(req, value)
      var mineNow = workload(rows, [member], allocations(req))[0] || { awaitingReview: 0 }
      return {
        wf: wf,
        memberId: member.id,
        memberName: member.name,
        subNavValue: value,
        poolCount: unallocatedPool(rows).length,
        currentCaseload: mineNow.awaitingReview,
        formAction: config.urlBase + '/assign-count',
        cancelHref: listUrl(value, 'unassigned'),
        version: 'v4'
      }
    }

    router.get(routeBase + '/assign-count', function (req, res) {
      var value = lane(req.query[subNavParam])
      var locals = countLocals(req, req.query.member, value)
      if (!locals) return res.redirect(listUrl(value))
      res.render('v4/includes/allocation/assign-count.njk', locals)
    })

    router.post(routeBase + '/assign-count', function (req, res) {
      var value = lane(req.body[subNavParam])
      var locals = countLocals(req, req.body.member, value)
      if (!locals) return res.redirect(listUrl(value))
      var raw = String(req.body['assign-count'] || '').trim()
      var count = parseInt(raw, 10)
      var error = null
      if (raw === '' || isNaN(count)) error = 'Enter how many submissions to assign'
      else if (count < 1) error = 'Enter a number of 1 or more'
      else if (count > locals.poolCount) {
        error = 'There ' + (locals.poolCount === 1 ? 'is' : 'are') + ' only ' + locals.poolCount +
          ' pending submission' + (locals.poolCount === 1 ? '' : 's') + ' to allocate'
      }
      if (error) {
        locals.errors = { summary: [{ text: error, href: '#assign-count' }], count: { text: error } }
        locals.countValue = raw
        return res.render('v4/includes/allocation/assign-count.njk', locals)
      }
      var bag = allocations(req)
      var pool = unallocatedPool(laneRows(req, value)).slice(0, count)
      pool.forEach(function (r) { bag[r[config.idField]] = locals.memberId })
      save(req, bag, pool.map(function (r) { return r[config.idField] }))
      req.session.data[keys.SUCCESS] = { type: 'assign', count: pool.length, memberName: locals.memberName }
      backToList(req, res, value, 'team')
    })

    // Bulk distribute the lane's unassigned pending cases: how many each, then review.
    router.get(routeBase + '/distribute-settings', function (req, res) {
      var value = lane(req.query[subNavParam] || (req.session.data[keys.BULK] || {}).lane)
      req.session.data[keys.BULK] = { lane: value }
      var rows = laneRows(req, value)
      var people = team()
      var load = workload(rows, people, allocations(req))
      // One-shot errors and the values entered, set by the POST below.
      var errors = req.session.data[keys.ERROR + '-distribute'] || null
      delete req.session.data[keys.ERROR + '-distribute']
      var values = (errors && errors.values) || {}
      res.render('v4/includes/allocation/distribute-settings.njk', {
        wf: wf,
        errors: errors,
        teamMembers: people.map(function (m, i) {
          return { name: m.name, id: m.id, currentWorkload: load[i] ? load[i].totalAllocated : 0, value: values[m.id] !== undefined ? values[m.id] : 0 }
        }),
        unallocatedCount: bulkPool(req, rows).length,
        statusCaption: config.headlineHeading,
        formAction: config.urlBase + '/distribute-settings',
        backHref: listUrl(value, (req.session.data[keys.PENDING_ASSIGN] || {}).tab || 'unassigned'),
        version: 'v4'
      })
    })

    router.post(routeBase + '/distribute-settings', function (req, res) {
      var bulk = req.session.data[keys.BULK] || {}
      // No lane in hand means the settings page was never opened: start again.
      if (!bulk.lane && subNavParam) return res.redirect(listUrl(lane()))
      var people = team()
      var counts = {}
      var values = {}
      var fieldErrors = {}
      // As certificates: each count blank (0) or a whole number, at least one
      // in total, and no more than the pool holds.
      people.forEach(function (m) {
        var raw = String(req.body['count-' + m.id] || '').trim()
        values[m.id] = raw
        if (raw !== '' && !/^\d+$/.test(raw)) fieldErrors[m.id] = 'Enter a whole number of 0 or more for ' + m.name
        else counts[m.id] = parseInt(raw, 10) || 0
      })
      var pool = bulkPool(req, laneRows(req, bulk.lane))
      var total = Object.keys(counts).reduce(function (n, id) { return n + counts[id] }, 0)
      var fieldIds = Object.keys(fieldErrors)
      var groupError = null
      if (!fieldIds.length && total < 1) groupError = 'Assign at least one submission to a basic user'
      else if (!fieldIds.length && total > pool.length) groupError = 'You can only assign ' + pool.length + ' submission' + (pool.length === 1 ? '' : 's') + ' total'
      if (fieldIds.length || groupError) {
        var summary = fieldIds.map(function (id) { return { text: fieldErrors[id], href: '#count-' + id } })
        if (groupError) summary.push({ text: groupError, href: '#count-' + people[0].id })
        req.session.data[keys.ERROR + '-distribute'] = { summary: summary, group: groupError, fields: fieldErrors, values: values }
        return res.redirect(config.urlBase + '/distribute-settings' + (subNavParam ? '?' + subNavParam + '=' + encodeURIComponent(bulk.lane) : ''))
      }
      var proposed = {}
      var i = 0
      people.forEach(function (m) {
        for (var n = 0; n < counts[m.id] && i < pool.length; n++, i++) {
          proposed[pool[i][config.idField]] = m.id
        }
      })
      req.session.data[keys.BULK] = { lane: bulk.lane, counts: counts, proposed: proposed }
      res.redirect(config.urlBase + '/distribute-review')
    })

    router.get(routeBase + '/distribute-review', function (req, res) {
      var bulk = req.session.data[keys.BULK] || {}
      if (!bulk.proposed) return res.redirect(listUrl(lane()))
      var counts = bulk.counts || {}
      var reviewData = team().map(function (m) { return { name: m.name, casesToAssign: counts[m.id] || 0 } })
      res.render('v4/includes/allocation/distribute-review.njk', {
        wf: wf,
        reviewData: reviewData,
        totalToAssign: reviewData.reduce(function (n, r) { return n + r.casesToAssign }, 0),
        settingsHref: config.urlBase + '/distribute-settings',
        formAction: config.urlBase + '/distribute-review',
        version: 'v4'
      })
    })

    router.post(routeBase + '/distribute-review', function (req, res) {
      var bulk = req.session.data[keys.BULK] || {}
      if (!bulk.proposed) return res.redirect(listUrl(lane()))
      var proposed = bulk.proposed || {}
      var bag = allocations(req)
      Object.assign(bag, proposed)
      save(req, bag, Object.keys(proposed))
      req.session.data[keys.SUCCESS] = { type: 'distribute', count: Object.keys(proposed).length }
      delete req.session.data[keys.BULK]
      delete req.session.data[keys.PENDING_ASSIGN]
      backToList(req, res, bulk.lane, 'team')
    })
  }

  return {
    wf: wf,
    stamp: stamp,
    listLocals: listLocals,
    detailLocals: detailLocals,
    ownersByFamily: ownersByFamily,
    assignFamilies: assignFamilies,
    register: register
  }
}

module.exports = {
  PERSONAS: PERSONAS,
  personaMiddleware: personaMiddleware,
  isAdmin: isAdmin,
  futureView: futureView,
  LIST_VIEW_KEY: LIST_VIEW_KEY,
  basicUsers: basicUsers,
  createAllocation: createAllocation
}
