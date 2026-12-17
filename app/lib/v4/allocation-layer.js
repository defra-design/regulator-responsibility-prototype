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
// and switched with ?persona=all-users, ?persona=admin-user or
// ?persona=basic-user on any page. all-users is the first release's name for
// the admin user.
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
// Exports: PERSONAS, personaMiddleware, hasNoNation, createAllocation, futureView,
// LIST_VIEW_KEY
// ============================================

var teamConfig = require('../../data/team-config.json')
// v4's own basic users (brief 2026-11-17-v4-people-picker): team-config.json
// stays as v2 and v3 read it. The team lead still comes from team-config.
var V4_BASIC_USERS = require('../../data/v4-basic-users.json').members
var workloadLib = require('./allocation-workload')
var navigation = require('../navigation')
// Words come from words files, read when used, so an edit shows on the next
// page load. Words kept in the session or in a case's history are read with
// load(), so they carry no edit marks; words a page shows straight away with
// pageContent().
var pageContent = require('../page-content')
var featureFlags = require('./feature-flags')

var TEAM = 'compliance-schemes'
var PERSONA_KEY = 'a21-persona'
// A user with no nation, for testing (brief 2026-11-26-case-management-model.md,
// D4, S21). ?persona=no-nation sets it and keeps the persona; any other
// ?persona= clears it.
var NO_NATION_KEY = 'a21-no-nation'

// Their role and team words are in v4/includes/chrome/personas.content.md, added
// when the persona signs in (personaMiddleware).
var PERSONAS = {
  'admin-user': {
    id: 'cs-tl-01',
    name: 'Rachel Adams',
    userName: 'Rachel Adams',
    role: 'team-lead',
    team: TEAM
  },
  'basic-user': {
    id: 'cs-cw-01',
    name: 'Sarah Sheridan',
    userName: 'Sarah Sheridan',
    role: 'caseworker',
    team: TEAM
  }
}

// First release: everyone has the same functionality (user, 3 Nov 2026), so
// its persona is "all-users", to tell it apart from the future iteration's
// admin user and basic user (user, 9 Dec 2026). It is the admin user's person
// and rights; its CSoC pages are under /all-users/.
PERSONAS['all-users'] = PERSONAS['admin-user']

function basicUsers () {
  return V4_BASIC_USERS
}

function everyone () {
  return V4_BASIC_USERS.concat(teamConfig.teams[TEAM].members['team-lead'] || [])
}

// How the people pickers list people: the signed-in admin user first, then
// everyone else A to Z by first name. Display only: the roster's own order
// decides who the seed hands work to, so it is never sorted in place.
function pickerOrder (people, you) {
  return [you].concat(people.slice().sort(function (a, b) { return a.name.localeCompare(b.name) }))
}

// A persona's teamLabel and roleLabel. all-users is the admin user.
function personaLabels (persona) {
  var words = pageContent.lookup('v4/includes/chrome/personas', 'personas', persona === 'all-users' ? 'admin-user' : persona, pageContent.load)
  return { teamLabel: words.teamLabel, roleLabel: words.roleLabel }
}

// "Rachel Adams (you)": the signed-in admin user in the people pickers.
function youName (user) {
  var settingsWords = pageContent.load('v4/includes/allocation/distribute-settings')
  return pageContent.fill(settingsWords.you, { name: user.name || settingsWords.unknownUser })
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
// keeps whoever was chosen last, defaulting to all-users. currentUser is
// re-asserted on every request because other journeys set it too.
function personaMiddleware (urlBase) {
  return function (req, res, next) {
    var data = req.session.data
    if (req.query.persona === 'no-nation') data[NO_NATION_KEY] = true
    else if (req.query.persona) delete data[NO_NATION_KEY]
    if (PERSONAS[req.query.persona]) data[PERSONA_KEY] = req.query.persona
    // The certificates pages carry the persona in their path, so the path
    // decides there: all-users is first release, admin-user and basic-user the
    // exploration (briefs/2026-12-09-v4-csoc-all-users.md).
    var inPath = req.path.match(/\/certificates-of-compliance\/(all-users|admin-user|basic-user|iteration-2)(\/|$)/)
    // CSoC Iteration 2, the stable version, is all users (briefs/2026-12-14-stable-iterations.md)
    if (inPath) data[PERSONA_KEY] = inPath[1] === 'iteration-2' ? 'all-users' : inPath[1]
    // So do registration, packaging data and approved people: first release
    // (and approved people's details in manage-organisation) is all-users, the
    // exploration names its role (briefs/2026-12-09-v4-reg-packaging-all-users.md)
    var area = req.path.match(/^\/(?:explorations\/(?:registration|packaging-data|approved-persons)\/(admin-user|basic-user)|registration|packaging-data|approved-persons|manage-organisation)(\/|$)/)
    if (area) data[PERSONA_KEY] = area[1] || 'all-users'
    // No choice yet: first release (user, 9 Dec 2026)
    if (!PERSONAS[data[PERSONA_KEY]]) data[PERSONA_KEY] = 'all-users'
    var persona = data[PERSONA_KEY]
    var user = PERSONAS[persona]
    var current = data.currentUser
    // The router's fallback user has no userName, so the account menu would
    // show its default name: replace it with the persona too.
    if (!current || current.id !== user.id || current.role !== user.role || !current.userName) {
      data.currentUser = Object.assign({}, user, personaLabels(persona))
    }
    res.locals.currentUser = data.currentUser
    // The account menu was built before this ran, from whoever was signed in
    // then, so build it again for this persona.
    res.locals.accountNavigation = navigation.buildAccountNavigation(data.currentUser)
    res.locals.a21 = {
      persona: persona,
      isAdmin: persona !== 'basic-user',
      // The persona's CSoC folder: first release, or the role split exploration
      csocBase: urlBase + (persona === 'all-users' ? '' : '/explorations') + '/certificates-of-compliance/' + persona,
      // Registration, packaging data and approved people, the same way
      areas: ['registration', 'packaging-data', 'approved-persons'].reduce(function (out, area) {
        out[area] = urlBase + (persona === 'all-users' ? '/' + area : '/explorations/' + area + '/' + persona)
        return out
      }, {}),
      base: urlBase
    }
    next()
  }
}

function hasNoNation (req) {
  return !!req.session.data[NO_NATION_KEY]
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
//   oldestFirst(a, b) optional: sorts rows oldest first, as the list's work
//                    tabs do. Bulk assign hands the selected cases out in
//                    this order (user, 17 Nov 2026)
//   seedBatch        optional: seed EVERY pending case, n to a person in turn
//   familyKeyOf(row) optional: the producer a row belongs to, or null. Every
//                    row of one producer is held by the same person, so a
//                    query or re-submission stays with whoever has the
//                    producer, and assigning or unassigning one moves all.
//   familyOwners(req) optional: { producer: assignee } from another process,
//                    taken by a producer here that nobody holds yet
//   afterAssignTab   optional: the tab a confirmed assign to the team lands
//                    on (default 'team')
//   partialAssign    optional: Assign and Assign to me take the free cases of
//                    a selection and say why each of the rest failed, as the
//                    case management backend does (brief
//                    2026-11-26-case-management-model.md, R06). Otherwise one
//                    taken case refuses the whole selection.
//   seedUnassignedRow optional: row => true for a row the seed leaves
//                    unassigned, outside the seedUnassigned count
//   seedUnassignedFamilies optional: producers (familyKeyOf values) the seed
//                    leaves held by nobody, so a re-submission can be Unassigned
//   seedFamilyHolders optional: { producer: user id } the seed gives to that
//                    person, e.g. the admin user, so Assigned to me has work
//   afterSave(req, owners) optional: called with { producer: assignee or '' }
//                    after an assign or unassign, to carry it to another process
function createAllocation (config) {
  function team () {
    var all = basicUsers()
    return config.teamSize ? all.slice(0, config.teamSize) : all
  }

  // The people who work a lane: a section can have a team per lane
  // (certificates' compliance schemes have their own four).
  function teamFor (req, lane) {
    return config.teamFor ? config.teamFor(req, lane) : team()
  }

  // A holder's name, from the section's own roster when it has one.
  function nameOf (id) {
    return config.nameFor ? config.nameFor(id) : nameFor(id)
  }

  // Is this row still work? Registration's Pending and Queried, say.
  function isActive (row) {
    return config.isActive ? config.isActive(row) : config.activeStatuses.indexOf(statusOf(row)) !== -1
  }

  // Can this row be taken? Open work always. A decided case only when the
  // section's takeable says so (registration: a granted original that can
  // still be cancelled); a section without one takes any decided case
  // (brief 2026-12-09-reopen-closed-case, P1).
  function takeable (req, row) {
    return isActive(row) || !config.takeable || config.takeable(req, row)
  }

  // Session keys. A section with keys of its own already (certificates,
  // whose detail pages and cancel flow read them) passes its prefix.
  var prefix = config.keyPrefix || ('a21-' + config.key + '-')
  var keys = {
    ALLOCATIONS: prefix + 'allocations',
    SUCCESS: prefix + 'allocation-success',
    ERROR: prefix + 'assign-error',
    PENDING_ASSIGN: prefix + 'pending-assignment',
    BULK: prefix + 'bulk',
    // producer -> whoever last held it, so a re-submission goes back to them
    // after every one of its submissions has been decided (brief
    // 2026-12-02-action-only-assigned-cases, S31).
    LAST_HOLDERS: prefix + 'last-holders',
    // A decision refused because the case is not the user's: the details page
    // says so once (S1, S2).
    REFUSED: prefix + 'decision-refused',
    // Assign to me or Unassign from a details page's Assigned to row: the
    // page shows a banner once (brief 2026-12-09-assign-to-me-on-details-pages).
    DETAIL_ASSIGNED: prefix + 'detail-assigned',
    DETAIL_UNASSIGNED: prefix + 'detail-unassigned'
  }

  var subNavParam = config.subNavParam || null

  // A grid cell for this workflow is off. Only a section on the home page
  // grid (config.grid) has cells; any other keeps everything on, as do the
  // explorations served from these routes (/v4/explorations/<area>/…), which
  // stay as they were.
  function gridded (req) {
    return !!config.grid && (req.originalUrl || '').indexOf('/explorations/') === -1
  }
  function gridOff (req, row) {
    return gridded(req) && !featureFlags.isOn(req.session.data, row, config.key)
  }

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
      // Read only by the CSoC list's tabs (list-tabs.njk), which match it
      // to the list's Unassign button: the same words.
      get mineUnassignLabel () {
        var listWords = pageContent.pageContent('v4/certificates-of-compliance/includes/list-content')
        return listWords.unassign
      },
      // What a case is called: 'submission', or 'application' on approved
      // people. Read raw (load), as templates capitalise it.
      get noun () {
        var tabsWords = pageContent.load('v4/includes/allocation/tabs-list')
        return config.noun || tabsWords.noun
      }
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
    if (config.seed) return config.seed(req)
    if (req.session.data[keys.ALLOCATIONS]) return
    var people = team()
    var allocations = {}
    // Sample data: these producers are held by nobody, so a re-submission
    // can arrive Unassigned (config.seedUnassignedFamilies, user 12 Nov 2026).
    // Left out of the pool, so no other case's seeded holder moves.
    var leftUnassigned = function (row) {
      if (config.seedUnassignedRow && config.seedUnassignedRow(row)) return true
      return !!(config.familyKeyOf && config.seedUnassignedFamilies &&
        config.seedUnassignedFamilies.indexOf(String(config.familyKeyOf(row))) !== -1)
    }
    var pool = config.allRows(req)
      .filter(function (r) { return statusOf(r) === config.poolStatus && !leftUnassigned(r) })
      .sort(function (a, b) { return String(a[config.rowLabelField]).localeCompare(String(b[config.rowLabelField])) })
    var others = people.slice(1)
    var assigned = 0
    pool.forEach(function (row, i) {
      if (config.seedBatch) {
        // The first few stay unassigned, so there is work to assign.
        var unassigned = config.seedUnassigned || 0
        if (i < unassigned) return
        // Batches count from the first assigned row, so the first person
        // (the basic user) always gets a batch, however many stay unassigned.
        allocations[row[config.idField]] = people[Math.floor((i - unassigned) / config.seedBatch) % people.length].id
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
        if ((config.seedUnassignedFamilies || []).indexOf(key) !== -1) return
        var owner = (config.seedFamilyHolders || {})[key] || outside[key] ||ids.map(function (id) { return allocations[id] }).filter(Boolean)[0]
        if (!owner && ids.length > 1) owner = people[n++ % people.length].id
        if (owner) ids.forEach(function (id) { allocations[id] = owner })
      })
    }
    // Once actioned, a case is held by no one (user, 2 Dec 2026). Its
    // producer's holder is kept, so the producer's work stays with them.
    var last = {}
    config.allRows(req).forEach(function (row) {
      var id = row[config.idField]
      if (isActive(row) || !allocations[id]) return
      var key = config.familyKeyOf ? config.familyKeyOf(row) : null
      if (key !== null && key !== undefined && !last[String(key)]) last[String(key)] = allocations[id]
      allocations[id] = ''
    })
    req.session.data[keys.LAST_HOLDERS] = last
    req.session.data[keys.ALLOCATIONS] = allocations
  }

  // id -> row, for telling active work from decided work.
  function rowsById (req) {
    var map = {}
    config.allRows(req).forEach(function (row) { map[String(row[config.idField])] = row })
    return map
  }

  // Who holds a producer: whoever holds its active work, else whoever last
  // did. A decided case someone took to cancel does not count.
  function familyOwner (req, bag, ids, key, byId) {
    var active = ids.filter(function (id) { var row = byId[String(id)]; return row && isActive(row) })
    return active.map(function (id) { return bag[id] }).filter(Boolean)[0] ||
      (req.session.data[keys.LAST_HOLDERS] || {})[key] || null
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

  // An open row with no entry yet (a new re-submission, say) takes its
  // producer's holder; a decided one stays held by no one (S6). An empty
  // string is a deliberate unassign, so it is left alone.
  function allocations (req) {
    seed(req)
    var bag = req.session.data[keys.ALLOCATIONS] || {}
    if (config.familyKeyOf) {
      var outside = config.familyOwners ? config.familyOwners(req) : {}
      var byId = rowsById(req)
      families(req).forEach(function (ids, key) {
        var owner = familyOwner(req, bag, ids, key, byId) || outside[key]
        if (!owner) return
        ids.forEach(function (id) {
          var row = byId[String(id)]
          if (!(id in bag) && row && isActive(row)) bag[id] = owner
        })
      })
    }
    return bag
  }

  // Save after a change to `changed`: each one's producer follows it. A
  // decided case moves on its own (taken to cancel, say), and moves nothing
  // else; the producer's decided cases stay held by no one.
  function save (req, bag, changed) {
    if (config.familyKeyOf) {
      var before = Object.assign({}, bag)
      var fam = families(req)
      var byId = rowsById(req)
      var keyOf = {}
      fam.forEach(function (ids, key) { ids.forEach(function (id) { keyOf[id] = key }) })
      var owners = {}
      var last = req.session.data[keys.LAST_HOLDERS] || {}
      changed.forEach(function (id) {
        var row = byId[String(id)]
        if (row && !isActive(row)) return
        var ids = keyOf[id] !== undefined ? fam.get(keyOf[id]) : [id]
        ids.forEach(function (other) {
          var o = byId[String(other)]
          if (other === id || !o || isActive(o)) bag[other] = bag[id] || ''
        })
        if (keyOf[id] !== undefined) {
          owners[keyOf[id]] = bag[id] || ''
          last[keyOf[id]] = bag[id] || ''
        }
      })
      req.session.data[keys.LAST_HOLDERS] = last
      req.session.data[keys.ALLOCATIONS] = bag
      // One row per case, naming who holds it at the end: each case clicked,
      // and each of its producer's cases that moved with it (brief
      // 2026-12-11-record-assign-and-unassign, S5, S7).
      var moved = {}
      changed.forEach(function (id) { moved[id] = true })
      Object.keys(bag).forEach(function (id) { if ((bag[id] || '') !== (before[id] || '')) moved[id] = true })
      Object.keys(moved).forEach(function (id) { emit(req, id, bag[id]) })
      if (config.afterSave) config.afterSave(req, owners)
      return
    }
    req.session.data[keys.ALLOCATIONS] = bag
  }

  // What an assign or unassign records (onAllocate), naming the case's
  // holder: '' or none is an unassign.
  function emit (req, id, holderId) {
    if (!config.onAllocate) return
    var user = req.session.data.currentUser || {}
    var toName = holderId ? (holderId === user.id ? user.name : nameOf(holderId)) || holderId : undefined
    config.onAllocate(req, id, user.name, toName)
  }

  // A route's record of one case. A section that moves a producer's cases
  // together records in save() instead, from the final state.
  function record (req, id, toName) {
    if (config.familyKeyOf || !config.onAllocate) return
    config.onAllocate(req, id, (req.session.data.currentUser || {}).name, toName)
  }

  // A final decision (grant, refuse, accept, reject, cancel) leaves that case
  // held by no one, and nothing else (user, 2 Dec 2026). Its producer's other
  // work stays with the holder, who is remembered for a later re-submission.
  function release (req, id) {
    var bag = allocations(req)
    var holder = bag[id]
    bag[id] = ''
    if (holder && config.familyKeyOf) {
      var row = rowsById(req)[String(id)]
      var key = row ? config.familyKeyOf(row) : null
      if (key !== null && key !== undefined) {
        var last = req.session.data[keys.LAST_HOLDERS] || {}
        last[String(key)] = holder
        req.session.data[keys.LAST_HOLDERS] = last
      }
    }
    req.session.data[keys.ALLOCATIONS] = bag
  }

  // Only the person a case is assigned to can action it (user, 2 Dec 2026).
  function holds (req, id) {
    var user = req.session.data.currentUser || {}
    var holder = allocations(req)[id]
    return !!holder && holder === user.id
  }

  // A decision route that is refused: the details page says why, once.
  // Mostly when anyone unassigns a case while someone else is part way
  // through deciding it (user, 9 Dec 2026).
  function refuse (req, id) {
    req.session.data[keys.REFUSED] = String(id)
  }

  // Give each producer in `owners` to its holder ('' releases it).
  // Decided cases stay held by no one (S6).
  function assignFamilies (req, owners) {
    // The stored entries, before allocations() fills in the new owner, so a
    // case with no entry yet still counts as moved (S5).
    seed(req)
    var bag = req.session.data[keys.ALLOCATIONS] || {}
    var byId = rowsById(req)
    families(req).forEach(function (ids, key) {
      if (!(key in owners)) return
      ids.forEach(function (id) {
        var row = byId[String(id)]
        if (!row || !isActive(row) || (bag[id] || '') === (owners[key] || '')) return
        bag[id] = owners[key]
        emit(req, id, bag[id])
      })
    })
    req.session.data[keys.ALLOCATIONS] = bag
  }

  // producer -> holder, for another process to take its producers from.
  function ownersByFamily (req) {
    var bag = allocations(req)
    var owners = {}
    if (!config.familyKeyOf) return owners
    var byId = rowsById(req)
    families(req).forEach(function (ids, key) {
      var owner = familyOwner(req, bag, ids, key, byId)
      if (owner) owners[key] = owner
    })
    return owners
  }

  // The allocation stamp on each row.
  function stamp (req, rows) {
    var bag = allocations(req)
    return rows.map(function (row) {
      var id = bag[row[config.idField]] || null
      return Object.assign({}, row, { allocatedTo: id, allocatedToName: id ? nameOf(id) : null })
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
    return rows.filter(function (r) { return isActive(r) && !r.allocatedTo })
  }

  // Each member's caseload in a lane, in the members' order.
  function workloadFor (req, lane, rows, members) {
    return config.workloadFor ? config.workloadFor(req, lane, rows, members) : workload(rows, members, allocations(req))
  }

  // What bulk assign draws from: the rows selected on the list when a
  // selection is in flight, otherwise the lane's whole unassigned pool.
  function bulkPool (req, rows) {
    var pending = req.session.data[keys.PENDING_ASSIGN]
    // poolFilter: an optional narrowing, e.g. the chosen area on registration.
    // A selection from Completed is decided cases nobody holds, taken to be
    // cancelled (user, 2 Dec 2026).
    if (pending && pending.tab === 'completed' && pending.ids && pending.ids.length) {
      return rows.filter(function (r) { return !isActive(r) && !r.allocatedTo && takeable(req, r) && pending.ids.indexOf(r[config.idField]) !== -1 })
    }
    var pool = unallocatedPool(config.poolFilter ? config.poolFilter(req, rows) : rows)
    if (config.oldestFirst) pool = pool.slice().sort(config.oldestFirst)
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
    // decidedStayInCompleted: a held decided case stays in Completed, naming
    // its holder, as CSoC all users (brief 2026-12-09-reopen-closed-case, P2).
    // Only a case that can be taken, nobody holds, has a checkbox there (P1).
    var keepDone = !!config.decidedStayInCompleted
    var done = rows.filter(function (r) { return !isActive(r) }).map(function (r) {
      return Object.assign({}, r, {
        allocatedToName: keepDone && r.allocatedTo ? r.allocatedToName : (r.actionedBy || r.allocatedToName),
        noSelect: !!config.takeable && (!!r.allocatedTo || !takeable(req, r))
      })
    })
    // Otherwise a decided case someone has been assigned, to cancel it, sits
    // in the work tabs like any held case, so it can be unassigned (user, 3 Dec
    // 2026), and not in Completed: a row is in one tab at a time (user, 11 Dec 2026).
    var held = byHolder(rows.filter(function (r) { return isActive(r) || (!keepDone && !!r.allocatedTo) }), user.id)
    var mine = held.mine

    // grid: Team workload and assign to others follow this workflow's cells
    // on the home page grid (briefs/2026-12-15-feature-flag-grid.md).
    var selfAssignOnly = gridOff(req, 'assign-others')
    var locals = {
      allocWf: wf,
      futureView: gridded(req) ? !gridOff(req, 'team-workload') : futureView(req),
      selfAssignOnly: selfAssignOnly,
      allocListUrl: listUrl(subNavValue),
      allocActionBase: config.urlBase,
      currentUserId: user.id,
      unassignedTab: tab(held.unassigned),
      teamTab: tab(held.team),
      mineTab: tab(mine),
      toActionTab: tab(mine),
      // The basic user's Completed holds only what they decided.
      completedTab: tab(done.filter(function (r) {
        if (keepDone && r.allocatedTo) return admin || r.allocatedTo === user.id
        return admin ? !r.allocatedTo : r.allocatedTo !== user.id && r.allocatedToName === user.name
      }))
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
        showDistributeButton: !selfAssignOnly,
        distributeHref: config.urlBase + '/distribute-settings' + (subNavParam ? '?' + subNavParam + '=' + encodeURIComponent(subNavValue) : ''),
        assignCountBase: config.urlBase + '/assign-count'
      })
    }

    // A visit to the list drops an abandoned bulk assign selection and its
    // counts, so a later bulk assign draws from the whole pool.
    clearBulk(req)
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
    var refused = req.session.data[keys.REFUSED] === String(id)
    if (refused) delete req.session.data[keys.REFUSED]
    var isMine = !!assignee && assignee === user.id
    var assignSuccess = req.session.data[keys.DETAIL_ASSIGNED] === String(id)
    var unassignSuccess = req.session.data[keys.DETAIL_UNASSIGNED] === String(id)
    if (assignSuccess) delete req.session.data[keys.DETAIL_ASSIGNED]
    if (unassignSuccess) delete req.session.data[keys.DETAIL_UNASSIGNED]
    return {
      assignSuccess: assignSuccess,
      unassignSuccess: unassignSuccess,
      allocatedToName: assignee ? nameOf(assignee) : null,
      isMine: isMine,
      // Anyone can open a case, but only the person it is assigned to can
      // action it (BA requirement, user 2 Dec 2026; replaces the 22 Oct 2026
      // decision that anyone could). Every decision route checks it too.
      canDecide: isMine,
      decisionRefused: refused
    }
  }

  // ------------------------------------------
  // Routes behind the list's buttons and panel
  // ------------------------------------------
  //
  // One implementation for every v4 list, certificates included (3 Nov 2026).
  // What differs between sections is data, passed in config: which team works
  // a lane (teamFor), how rows are read (rowsFor), what is active work
  // (isActive), what an assign records (onAllocate), and where the routes
  // and the list live (actionBase, distributeBase, listUrl).
  //
  // routeBase        where assign, unassign, assign to me and assign by
  //                  count are mounted
  // distributeBase   where bulk assign's two steps are mounted (defaults to
  //                  routeBase)
  function register (router, routeBase, distributeBase) {
    var dBase = distributeBase || routeBase
    var dUrl = config.distributeUrlBase || config.urlBase
    var bulkKeys = {
      COUNTS: keys.BULK + '-counts',
      PROPOSED: keys.BULK + '-proposed',
      LANE: keys.BULK + '-lane',
      SHOWN: keys.BULK + '-shown-shortfall',
      ERRORS: keys.ERROR + '-distribute',
      // Set when Confirm found cases assigned elsewhere: the review shows it
      // as an error. Cleared by the review page that shows it.
      CONFIRM_ERROR: keys.ERROR + '-distribute-confirm'
    }

    function enter (req) { if (config.enter) config.enter(req) }

    function laneRows (req, value) {
      return stamp(req, config.rowsFor(req, value))
    }

    // The people a lane's work can go to, then the admin user, who can take a
    // share themselves.
    function assignable (req, value) {
      var user = req.session.data.currentUser || {}
      return pickerOrder(teamFor(req, value), { name: youName(user), id: user.id })
    }

    function settingsUrl (value) {
      return dUrl + '/distribute-settings' + (subNavParam ? '?' + subNavParam + '=' + encodeURIComponent(value) : '')
    }

    // Only the admin user allocates: a basic user who reaches any of these
    // routes (a stale admin page, say) goes back to their own list.
    function guard (base) {
      router.use(base, function (req, res, next) {
        var paths = ['/assign-to-basic-user', '/unassign', '/assign-to-me', '/assign-count', '/distribute-settings', '/distribute-review']
        var hit = paths.some(function (p) { return req.path === p || req.path.indexOf(p + '/') === 0 })
        if (hit && !isAdmin(req)) return res.redirect(listUrl(lane(req.body && req.body[subNavParam])))
        // Assign to others off on the grid: its addresses go back to the list (S14)
        var others = ['/assign-to-basic-user', '/assign-count', '/distribute-settings', '/distribute-review']
        var toOthers = others.some(function (p) { return req.path === p || req.path.indexOf(p + '/') === 0 })
        if (toOthers && gridOff(req, 'assign-others')) return res.redirect(listUrl(lane((req.body && req.body[subNavParam]) || req.query[subNavParam])))
        next()
      })
    }
    guard(routeBase)
    if (dBase !== routeBase) guard(dBase)

    // The ticked ids this lane actually has: a stale or tampered form can
    // post ids that do not exist, and they are dropped. An assign also drops
    // a decided case that cannot be taken (P1, S13); unassign keeps it, so
    // its holder can let it go.
    function knownSelection (req, value, assign) {
      var known = {}
      ;(config.knownRows ? config.knownRows(req, value) : config.allRows(req)).forEach(function (r) {
        if (!assign || takeable(req, r)) known[String(r[config.idField])] = true
      })
      return cleanSelection(req.body['selected-orgs']).filter(function (id) { return known[String(id)] })
    }

    // R06: each ticked case, sorted by whether it can be taken. A case the
    // lane no longer offers is decided since the page loaded if the section
    // still has it, otherwise not found.
    function sortSelection (req, value, userId) {
      var known = {}
      var all = {}
      ;(config.knownRows ? config.knownRows(req, value) : config.allRows(req)).forEach(function (r) {
        if (takeable(req, r)) known[String(r[config.idField])] = true
      })
      config.allRows(req).forEach(function (r) { all[String(r[config.idField])] = true })
      var bag = allocations(req)
      var out = { free: [], held: [], yours: [], decided: [], notFound: [] }
      cleanSelection(req.body['selected-orgs']).forEach(function (id) {
        if (!known[String(id)]) out[all[String(id)] ? 'decided' : 'notFound'].push(id)
        else if (!bag[id]) out.free.push(id)
        else if (bag[id] === userId) out.yours.push(id)
        else out.held.push(id)
      })
      return out
    }

    // One error line per reason, for the list's error summary. The first
    // reason is also the message by the checkboxes.
    function failures (action, sorted) {
      var parts = []
      ;[['held', 'held'], ['yours', 'yours'], ['decided', 'decided'], ['notFound', 'not-found']].forEach(function (pair) {
        var n = sorted[pair[0]].length
        if (n) parts.push({ action: action, problem: pair[1], count: n })
      })
      return parts.length ? Object.assign({}, parts[0], { parts: parts }) : null
    }

    function backToList (req, res, value, tab) {
      res.redirect(listUrl(value, encodeURIComponent(tab || 'unassigned')))
    }

    // Assign: remember the selection, then into bulk assign with the
    // selection as its pool. A new selection starts bulk assign clean.
    router.post(routeBase + '/assign-to-basic-user', function (req, res) {
      enter(req)
      var value = lane(req.body[subNavParam])
      if (config.partialAssign) {
        var sorted = sortSelection(req, value, (req.session.data.currentUser || {}).id)
        var failed = failures('assign-caseworker', sorted)
        if (!sorted.free.length) {
          req.session.data[keys.ERROR] = failed || { action: 'assign-caseworker', problem: 'empty' }
          return backToList(req, res, value, req.body.tab)
        }
        // The rest are reported beside the success banner once assigned.
        req.session.data[keys.PENDING_ASSIGN] = { ids: sorted.free, lane: value, tab: req.body.tab, failed: failed }
        delete req.session.data[bulkKeys.COUNTS]
        delete req.session.data[bulkKeys.PROPOSED]
        return res.redirect(settingsUrl(value))
      }
      var selected = knownSelection(req, value, true)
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
      delete req.session.data[bulkKeys.COUNTS]
      delete req.session.data[bulkKeys.PROPOSED]
      res.redirect(settingsUrl(value))
    })

    // Unassign: back to the pool.
    router.post(routeBase + '/unassign', function (req, res) {
      enter(req)
      var value = lane(req.body[subNavParam])
      var selected = knownSelection(req, value)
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
      held.forEach(function (id) { bag[id] = ''; record(req, id) })
      save(req, bag, held)
      req.session.data[keys.SUCCESS] = { type: 'unassign', count: held.length }
      backToList(req, res, value, req.body.tab)
    })

    // Assign to me: only cases nobody holds.
    router.post(routeBase + '/assign-to-me', function (req, res) {
      enter(req)
      var user = req.session.data.currentUser || {}
      var value = lane(req.body[subNavParam])
      var bag = allocations(req)
      if (config.partialAssign) {
        var sorted = sortSelection(req, value, user.id)
        var failed = failures('assign-me', sorted)
        if (failed) req.session.data[keys.ERROR] = failed
        else if (!sorted.free.length) req.session.data[keys.ERROR] = { action: 'assign-me', problem: 'empty' }
        if (sorted.free.length) {
          sorted.free.forEach(function (id) { bag[id] = user.id; record(req, id, user.name) })
          save(req, bag, sorted.free)
          req.session.data[keys.SUCCESS] = { type: 'self-assign', count: sorted.free.length }
        }
        return backToList(req, res, value, req.body.tab)
      }
      var selected = knownSelection(req, value, true)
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
      selected.forEach(function (id) { bag[id] = user.id; record(req, id, user.name) })
      save(req, bag, selected)
      req.session.data[keys.SUCCESS] = { type: 'self-assign', count: selected.length }
      backToList(req, res, value, req.body.tab)
    })

    // Assign a number of active cases to one person, from the Team workload
    // table (the future option).
    function countLocals (req, memberId, value) {
      var member = teamFor(req, value).filter(function (m) { return m.id === memberId })[0]
      if (!member) return null
      var rows = laneRows(req, value)
      return {
        wf: wf,
        memberId: member.id,
        memberName: member.name,
        subNavValue: value,
        poolCount: unallocatedPool(rows).length,
        currentCaseload: workloadFor(req, value, rows, [member])[0].totalAllocated || 0,
        noun: wf.copy.noun,
        formAction: config.urlBase + '/assign-count',
        cancelHref: listUrl(value, 'unassigned'),
        version: 'v4'
      }
    }

    router.get(routeBase + '/assign-count', function (req, res) {
      enter(req)
      var value = lane(req.query[subNavParam])
      var locals = countLocals(req, req.query.member, value)
      if (!locals) return res.redirect(listUrl(value))
      res.render('v4/includes/allocation/assign-count.njk', locals)
    })

    router.post(routeBase + '/assign-count', function (req, res) {
      enter(req)
      var value = lane(req.body[subNavParam])
      var locals = countLocals(req, req.body.member, value)
      if (!locals) return res.redirect(listUrl(value))
      var raw = String(req.body['assign-count'] || '').trim()
      var count = parseInt(raw, 10)
      var error = null
      var countWords = pageContent.pageContent('v4/includes/allocation/assign-count')
      var gaps = { noun: wf.copy.noun, count: locals.poolCount }
      if (raw === '' || isNaN(count)) error = pageContent.fill(countWords.errors.empty, gaps)
      else if (count < 1) error = countWords.errors.tooFew
      else if (count > locals.poolCount) {
        error = pageContent.fill(locals.poolCount === 1 ? countWords.errors.tooMany.one : countWords.errors.tooMany.many, gaps)
      }
      if (error) {
        locals.errors = { summary: [{ text: error, href: '#assign-count' }], count: { text: error } }
        locals.countValue = raw
        return res.render('v4/includes/allocation/assign-count.njk', locals)
      }
      var bag = allocations(req)
      var pool = unallocatedPool(laneRows(req, value)).slice(0, count)
      pool.forEach(function (r) { bag[r[config.idField]] = locals.memberId; record(req, r[config.idField], locals.memberName) })
      save(req, bag, pool.map(function (r) { return r[config.idField] }))
      req.session.data[keys.SUCCESS] = { type: 'assign', count: pool.length, memberName: locals.memberName }
      backToList(req, res, value, 'team')
    })

    // Bulk assign is about how many each person gets, not which cases. Matches
    // the counts set on the settings page against the pool as it is now: each
    // person keeps their proposed cases that are still unassigned and is
    // topped up from the rest of the pool. When there is nothing left to top
    // up from, whoever lost cases gets fewer, and `shortfall` says how many.
    function reconcile (req, value, members) {
      var proposed = req.session.data[bulkKeys.PROPOSED] || {}
      var counts = req.session.data[bulkKeys.COUNTS] || {}
      var freeIds = bulkPool(req, laneRows(req, value)).map(function (r) { return r[config.idField] })
      var spares = freeIds.filter(function (id) { return proposed[id] === undefined })
      var plan = []
      var perMember = {}
      var shortfall = 0
      members.forEach(function (m) {
        var want = counts[m.id] || 0
        var got = freeIds.filter(function (id) { return proposed[id] === m.id }).slice(0, want)
        while (got.length < want && spares.length > 0) got.push(spares.shift())
        shortfall += want - got.length
        perMember[m.id] = got.length
        got.forEach(function (id) { plan.push({ id: id, memberId: m.id, memberName: m.name }) })
      })
      return { plan: plan, perMember: perMember, shortfall: shortfall }
    }

    // Step 1: how many each person gets.
    router.get(dBase + '/distribute-settings', function (req, res) {
      enter(req)
      var value = lane(req.query[subNavParam] || req.session.data[bulkKeys.LANE])
      req.session.data[bulkKeys.LANE] = value
      var rows = laneRows(req, value)
      var members = assignable(req, value)
      var load = workloadFor(req, value, rows, members)
      // One-shot errors and the values entered, set by the POST when the
      // counts did not add up. Otherwise the counts from the review step, so
      // Change comes back to what was entered.
      var errors = req.session.data[bulkKeys.ERRORS] || null
      delete req.session.data[bulkKeys.ERRORS]
      var values = (errors && errors.values) || req.session.data[bulkKeys.COUNTS] || {}
      var pending = req.session.data[keys.PENDING_ASSIGN] || {}
      res.render('v4/includes/allocation/distribute-settings.njk', {
        wf: wf,
        teamMembers: members.map(function (m, i) {
          return { name: m.name, id: m.id, currentWorkload: load[i] ? load[i].totalAllocated : 0, value: values[m.id] !== undefined ? values[m.id] : 0 }
        }),
        unallocatedCount: bulkPool(req, rows).length,
        // The rows selected on the list travel with the form, so Continue
        // uses the selection this page showed even if the session moved on.
        selection: pending.ids ? pending.ids.join(',') : '',
        selectionTab: pending.tab || '',
        statusCaption: config.headlineHeading,
        noun: wf.copy.noun,
        errors: errors,
        producerType: value,
        formAction: dUrl + '/distribute-settings',
        backHref: listUrl(value, pending.tab || 'unassigned'),
        version: 'v4'
      })
    })

    router.post(dBase + '/distribute-settings', function (req, res) {
      enter(req)
      var value = lane(req.session.data[bulkKeys.LANE])
      // Put back the selection the page was showing: going back to the list
      // in another tab clears it, and Continue must not fall back to the
      // whole pool.
      var shown = String(req.body._selection || '').split(',').filter(Boolean)
      // R06: the cases that could not be taken still go beside the banner.
      var stillFailed = (req.session.data[keys.PENDING_ASSIGN] || {}).failed
      if (shown.length) req.session.data[keys.PENDING_ASSIGN] = { ids: shown, lane: value, tab: req.body['_selection-tab'] || '', failed: stillFailed }
      var members = assignable(req, value)
      var counts = {}
      var values = {}
      var fieldErrors = {}
      // The errors wait in the session for the page after the redirect.
      var settingsWords = pageContent.load('v4/includes/allocation/distribute-settings')
      var noun = wf.copy.noun
      // Each count blank (0) or a whole number, at least one in total, and no
      // more than the pool holds.
      members.forEach(function (m) {
        var raw = String(req.body['count-' + m.id] || '').trim()
        values[m.id] = raw
        if (raw !== '' && !/^\d+$/.test(raw)) fieldErrors[m.id] = pageContent.fill(settingsWords.errors.notWholeNumber, { name: m.name })
        else counts[m.id] = parseInt(raw, 10) || 0
      })
      var pool = bulkPool(req, laneRows(req, value))
      var total = Object.keys(counts).reduce(function (n, id) { return n + counts[id] }, 0)
      var fieldIds = Object.keys(fieldErrors)
      var groupError = null
      if (!fieldIds.length && total < 1) groupError = pageContent.fill(settingsWords.errors.none, { noun: noun })
      else if (!fieldIds.length && total > pool.length) groupError = pageContent.fill(settingsWords.errors.tooMany, { noun: noun, count: total - pool.length })
      if (fieldIds.length || groupError) {
        var summary = fieldIds.map(function (id) { return { text: fieldErrors[id], href: '#count-' + id } })
        if (groupError) summary.push({ text: groupError, href: '#count-' + members[0].id })
        req.session.data[bulkKeys.ERRORS] = { summary: summary, group: groupError, fields: fieldErrors, values: values }
        return res.redirect(settingsUrl(value))
      }
      var proposed = {}
      var i = 0
      members.forEach(function (m) {
        for (var n = 0; n < counts[m.id] && i < pool.length; n++, i++) proposed[pool[i][config.idField]] = m.id
      })
      req.session.data[bulkKeys.PROPOSED] = proposed
      req.session.data[bulkKeys.COUNTS] = counts
      res.redirect(dUrl + '/distribute-review')
    })

    // Step 2: what will be assigned, against the pool as it is now. A
    // shortfall shows here, before Confirm, so the counts can be changed.
    router.get(dBase + '/distribute-review', function (req, res) {
      enter(req)
      var value = lane(req.session.data[bulkKeys.LANE])
      var members = assignable(req, value)
      var reconciled = reconcile(req, value, members)
      req.session.data[bulkKeys.SHOWN] = reconciled.shortfall
      var confirmError = !!req.session.data[bulkKeys.CONFIRM_ERROR] && reconciled.shortfall > 0
      delete req.session.data[bulkKeys.CONFIRM_ERROR]
      var reviewData = members.map(function (m) { return { name: m.name, casesToAssign: reconciled.perMember[m.id] || 0 } })
      res.render('v4/includes/allocation/distribute-review.njk', {
        wf: wf,
        reviewData: reviewData,
        totalToAssign: reviewData.reduce(function (n, r) { return n + r.casesToAssign }, 0),
        shortfall: reconciled.shortfall,
        confirmError: confirmError,
        // The plan travels with the form, so Confirm still works if the list
        // was opened in another tab meanwhile (which clears it from the session).
        plan: JSON.stringify({
          proposed: req.session.data[bulkKeys.PROPOSED] || {},
          lane: value,
          pending: req.session.data[keys.PENDING_ASSIGN] || null,
          shown: reconciled.shortfall
        }),
        producerType: value,
        settingsHref: settingsUrl(value),
        noun: wf.copy.noun,
        formAction: dUrl + '/distribute-review',
        version: 'v4'
      })
    })

    router.post(dBase + '/distribute-review', function (req, res) {
      enter(req)
      // The list, opened in another tab, cleared the plan from the session:
      // take it back from the form, unless it was confirmed already (Back,
      // then Confirm again): every case in the plan is held, some by the
      // person the plan gave them to.
      if (!Object.keys(req.session.data[bulkKeys.PROPOSED] || {}).length) {
        var carried = null
        try { carried = JSON.parse(req.body._plan || 'null') } catch (e) {}
        var held = allocations(req)
        var carriedIds = Object.keys((carried && carried.proposed) || {})
        var confirmed = carriedIds.every(function (id) { return held[id] }) && carriedIds.some(function (id) { return held[id] === carried.proposed[id] })
        if (!carriedIds.length || confirmed) {
          return backToList(req, res, lane(carried && carried.lane), ((carried && carried.pending) || {}).tab === 'completed' ? 'completed' : (config.afterAssignTab || 'team'))
        }
        req.session.data[bulkKeys.PROPOSED] = carried.proposed
        // The counts are the plan's own, so a changed form cannot ask for more.
        var tally = {}
        carriedIds.forEach(function (id) { tally[carried.proposed[id]] = (tally[carried.proposed[id]] || 0) + 1 })
        req.session.data[bulkKeys.COUNTS] = tally
        req.session.data[bulkKeys.LANE] = carried.lane
        if (carried.pending) req.session.data[keys.PENDING_ASSIGN] = carried.pending
        // The shortfall the review showed, which Confirm accepts.
        req.session.data[bulkKeys.SHOWN] = carried.shown || 0
      }
      var value = lane(req.session.data[bulkKeys.LANE])
      var target = (req.session.data[keys.PENDING_ASSIGN] || {}).tab === 'completed' ? 'completed' : (config.afterAssignTab || 'team')
      // Someone may have taken cases since the review page was shown. If that
      // leaves a shortfall the user has not seen, go back to the review and
      // say so in an error summary.
      var members = assignable(req, value)
      var reconciled = reconcile(req, value, members)
      if (reconciled.shortfall > 0 && reconciled.shortfall !== req.session.data[bulkKeys.SHOWN]) {
        req.session.data[bulkKeys.CONFIRM_ERROR] = true
        return res.redirect(dUrl + '/distribute-review')
      }
      var bag = allocations(req)
      reconciled.plan.forEach(function (p) { bag[p.id] = p.memberId; record(req, p.id, nameOf(p.memberId) || p.memberName) })
      save(req, bag, reconciled.plan.map(function (p) { return p.id }))
      // Everything went to the admin user themselves: show them Assigned to me.
      var selfId = (req.session.data.currentUser || {}).id
      if (target !== 'completed' && reconciled.plan.length && reconciled.plan.every(function (p) { return p.memberId === selfId })) target = 'mine'
      var failed = (req.session.data[keys.PENDING_ASSIGN] || {}).failed
      clearBulk(req)
      req.session.data[keys.SUCCESS] = { type: 'distribute', count: reconciled.plan.length }
      if (failed) req.session.data[keys.ERROR] = failed
      backToList(req, res, value, target)
    })
  }

  // Back on the list, no assign is in flight: an abandoned selection or its
  // counts must not carry into the next bulk assign.
  function clearBulk (req) {
    ;['-counts', '-proposed', '-lane', '-shown-shortfall'].forEach(function (s) { delete req.session.data[keys.BULK + s] })
    delete req.session.data[keys.PENDING_ASSIGN]
  }

  // Assign one case from a page outside the list (the organisation view).
  // Refused when someone already holds it, as the page may be out of date.
  // Its producer's other rows follow, as an assign on the list does.
  function assignOne (req, id, userId) {
    var bag = allocations(req)
    if (bag[id]) return false
    bag[id] = userId
    record(req, id, nameOf(userId))
    save(req, bag, [id])
    return true
  }

  // Back to the pool from outside the list, as the list's Unassign does.
  function unassignOne (req, id) {
    var bag = allocations(req)
    if (!bag[id]) return false
    bag[id] = ''
    record(req, id)
    save(req, bag, [id])
    return true
  }

  // The Assign to me and Unassign links in a details page's Assigned to row,
  // as CSoC's (brief 2026-12-09-assign-to-me-on-details-pages). Links, so a
  // GET: fine in a prototype. find(req) gives { id, row, back } for the case
  // in the query, or null when there is none or it is another nation's. Only
  // the admin user, only an open case or one find marks takeable (a decided
  // case that can still be cancelled); a stale or refused click changes
  // nothing and shows no banner.
  function registerDetailRoutes (router, base, find, notFoundUrl) {
    function route (path, change, key) {
      router.get(base + path, function (req, res) {
        var c = find(req)
        if (!c) return res.redirect(notFoundUrl)
        if (isAdmin(req) && (isActive(c.row) || c.takeable) && change(req, c.id)) req.session.data[key] = String(c.id)
        res.redirect(c.back)
      })
    }
    route('/assign-case-to-me', function (req, id) { return assignOne(req, id, (req.session.data.currentUser || {}).id) }, keys.DETAIL_ASSIGNED)
    route('/unassign-case', unassignOne, keys.DETAIL_UNASSIGNED)
  }

  // Who a case can go to from outside the list, as the list's assign screen
  // offers: the lane's team, then the signed-in admin user. Each carries how
  // many active cases they hold, for the picker's hint.
  function assignees (req, laneValue) {
    var user = req.session.data.currentUser || {}
    var bag = allocations(req)
    var active = config.allRows(req).filter(isActive)
    return pickerOrder(teamFor(req, laneValue), { name: youName(user), id: user.id }).map(function (m) {
      return { id: m.id, name: m.name, awaitingReview: active.filter(function (r) { return bag[r[config.idField]] === m.id }).length }
    })
  }

  // The tab a row sits in for the signed-in user, by the same rules as
  // listLocals, so a details page's back link returns to it.
  function tabFor (req, row) {
    var holder = stamp(req, [row])[0].allocatedTo
    var isMine = !!holder && holder === (req.session.data.currentUser || {}).id
    if (config.decidedStayInCompleted && !isActive(row)) return 'completed'
    if (!isAdmin(req)) return isActive(row) || isMine ? 'to-action' : 'completed'
    if (!holder) return isActive(row) ? 'unassigned' : 'completed'
    return isMine ? 'mine' : 'team'
  }

  // Who holds each active row: the one split every list's tabs are built from.
  function byHolder (activeRows, userId) {
    return {
      unassigned: activeRows.filter(function (r) { return !r.allocatedTo }),
      team: activeRows.filter(function (r) { return r.allocatedTo && r.allocatedTo !== userId }),
      mine: activeRows.filter(function (r) { return r.allocatedTo === userId })
    }
  }

  return {
    wf: wf,
    // What a case is called on the list: 'submission' or 'application'.
    get noun () { return wf.copy.noun },
    // Admin tabs a list leaves out, by id.
    adminOmitTabs: config.adminOmitTabs || [],
    keys: keys,
    stamp: stamp,
    byHolder: byHolder,
    clearBulk: clearBulk,
    listLocals: listLocals,
    detailLocals: detailLocals,
    holds: holds,
    release: release,
    refuse: refuse,
    ownersByFamily: ownersByFamily,
    assignFamilies: assignFamilies,
    assignOne: assignOne,
    unassignOne: unassignOne,
    registerDetailRoutes: registerDetailRoutes,
    assignees: assignees,
    isActive: isActive,
    tabFor: tabFor,
    register: register
  }
}

module.exports = {
  PERSONAS: PERSONAS,
  personaMiddleware: personaMiddleware,
  isAdmin: isAdmin,
  hasNoNation: hasNoNation,
  futureView: futureView,
  LIST_VIEW_KEY: LIST_VIEW_KEY,
  basicUsers: basicUsers,
  pickerOrder: pickerOrder,
  createAllocation: createAllocation
}
