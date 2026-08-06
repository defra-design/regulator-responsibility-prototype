// ============================================
// CASEWORK ROUTES (v4.0 — unified casework workflow)
// ============================================
//
// The fourth isolated v3 module. Scaffold only (Phase 29):
// renders bare persona stubs, no feature UI, no header/nav
// shell, no data file.
//
// Isolation discipline (E2E-03):
// - Reads/writes ONLY cw-* session keys (SESSION_KEYS below
//   is the single source of truth).
// - Never imports from CoC main (main-coc), CoC allocation
//   (allocation), or the per-process allocation tools
//   (manage-*-allocation). Deep-links out only.
//
// Exports: registerCaseworkRoutes
// ============================================

var version = 'v3'

// Single source of truth for casework session keys. Every value
// MUST use the cw- prefix — the prefix IS the isolation boundary.
// Seeded thin for the scaffold; later phases (30+) extend it.
// Phase 30 added no new keys: the ?debug=cases dump is stateless
// (it reads computed data from the casework-engine lib and writes
// no session state), and the provisional thresholds config lives
// in the lib, not a session key (runtime override was deferred).
var SESSION_KEYS = {
  PERSONA: 'cw-persona',
  // Phase 31 mock-allocation seed (D-01). Phase 32's allocation UI will
  // reassign through this same key — it is the Phase 32 hand-off key.
  CASEWORKER_ASSIGNMENTS: 'cw-caseworker-assignments',
  // Phase 32 allocation keys — all cw- prefixed (E2E-03 isolation boundary).
  // ASSIGN_PENDING: the case key(s) in-flight through the picker flow
  //   (set on batch POST or single-assign GET; cleared on commit POST).
  // ASSIGN_FLASH: one-shot success banner passed to getCasesData
  //   (read-then-delete on the next cases render).
  // ASSIGN_ERROR: one-shot error flag (e.g. empty selection on batch submit).
  ASSIGN_PENDING: 'cw-assign-pending',
  ASSIGN_FLASH: 'cw-assign-flash',
  ASSIGN_ERROR: 'cw-assign-error',
  // Phase 33 caseworker work-queue keys — all cw- prefixed (E2E-03).
  // ACTIONED: array of case.key strings the caseworker has actioned this
  //   session; buildQueue excludes them so a just-done case drops out (D-11 stub).
  // ACTION_FLASH: one-shot just-actioned banner passed to getQueueData
  //   (read-then-delete on the next queue render, mirrors ASSIGN_FLASH — D-10).
  ACTIONED: 'cw-actioned-cases',
  ACTION_FLASH: 'cw-action-flash'
}

// ============================================
// PERSONAS — the two casework roles, auto-applied on entry.
// Copied from allocation.js (reduced to team-lead + caseworker;
// self-organising and allocate-by-preassigned-list dropped).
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

// Mock caseworkers — stand in until Phase 32 builds real allocation (D-01).
// cw- namespace only. cs-cw-01 matches the existing caseworker persona above.
var MOCK_CASEWORKERS = [
  { id: 'cs-cw-01', name: 'Sarah Sheridan' },
  { id: 'cs-cw-02', name: 'James Okafor' },
  { id: 'cs-cw-03', name: 'Priya Nair' }
]

// Number of NON-flagged (auto-approvable) open cases seeded per caseworker, on
// top of their flagged load (WR-03). Keeps "Open cases" genuinely larger than
// "Flagged" in the workload panel so the two columns measure different things.
var NON_FLAGGED_PER_CASEWORKER = 3

// Seed the mock caseworker-assignment map once per session (idempotent).
// The map now holds the 11 flagged cases PLUS a few non-flagged open cases per
// caseworker (WR-03) — keyed case.key => { caseworkerId, caseworkerName }:
//   - Flagged: the 11 flagged cases round-robin across the 3 MOCK_CASEWORKERS by
//     index so no caseworker holds 0 and the per-caseworker flagged split stays
//     4/4/3 (total flagged across the panel stays 11).
//   - Non-flagged: NON_FLAGGED_PER_CASEWORKER auto-approvable cases per caseworker
//     (9 total) so each caseworker's open count exceeds their flagged count and
//     the workload builder's `if (c.flagged)` branch is genuinely live.
// The cases-list split=flagged filter reads the engine's c.flagged property, NOT
// this map, so seeding non-flagged cases here does not change which cases the
// flagged drill-down shows. This map is Phase 32's allocation hand-off key.
function seedCaseworkerAssignments (req) {
  if (req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS]) return
  // Local require — same pattern as the ?debug=cases branch below. casework-engine
  // is the only cross-module import (a cw- lib); no CoC / allocation imports.
  var engine = require('../../lib/casework-engine')
  var split = engine.getSplit()
  var flagged = split.flagged
  var assignments = {}
  // Flagged cases: round-robin by index → preserves the 4/4/3 flagged split.
  flagged.forEach(function (c, i) {
    var cw = MOCK_CASEWORKERS[i % MOCK_CASEWORKERS.length]
    assignments[c.key] = { caseworkerId: cw.id, caseworkerName: cw.name }
  })
  // Non-flagged (auto-approvable) cases: deterministic slice off the top of the
  // auto-approvable list, round-robin so each caseworker gains a few open-only
  // cases. Distinct keys from the flagged set, so no flagged assignment is lost.
  var autoCount = NON_FLAGGED_PER_CASEWORKER * MOCK_CASEWORKERS.length
  split.autoApprovable.slice(0, autoCount).forEach(function (c, i) {
    var cw = MOCK_CASEWORKERS[i % MOCK_CASEWORKERS.length]
    assignments[c.key] = { caseworkerId: cw.id, caseworkerName: cw.name }
  })
  req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS] = assignments
}

// Set currentUser to a journey's persona if it isn't already set to that persona.
// Called at the start of each journey GET so any direct link (from the master
// index, a bookmark, or a snapshot) lands the user in the right persona context.
function applyPersonaForJourney (req, key) {
  var persona = PERSONAS[key]
  if (!persona) return
  var current = req.session.data['currentUser']
  // Compare role as well as id: two personas can share the same person id
  // but differ in operating model, so a stale role must be refreshed when
  // switching journeys.
  if (!current || current.id !== persona.currentUser.id || current.role !== persona.currentUser.role) {
    req.session.data['currentUser'] = persona.currentUser
  }
}

// ============================================
// DASHBOARD / CASE-LIST DATA BUILDERS
// ============================================
//
// Both builders return PLAIN DATA objects — never HTML strings (routes-vs-
// templates rule, CLAUDE.md). All figures derive from the casework-engine (the
// only cross-module require); no hard-coded counts. Each case row carries an
// assigneeName from the seeded cw-caseworker-assignments map, kept SEPARATE from
// review/risk status (D-02). Deep-links OUT to the single producer view are plain
// strings — that route is linked to, never required.

// The four processes in a stable display order, with a human label for each.
var PROCESS_META = [
  { key: 'packaging', label: 'Packaging data' },
  { key: 'registration', label: 'Registration' },
  { key: 'approved-person', label: 'Approved person' },
  { key: 'certificate', label: 'Certificate of compliance' }
]

// Look up the seeded assignee name for a case, falling back when unassigned.
function assigneeNameFor (assignments, key) {
  return (assignments && assignments[key] && assignments[key].caseworkerName) || '[Unassigned]'
}

// Build the team-lead dashboard data object shared by BOTH variant routes —
// only the headline-numbers include differs between the two views (D-06).
function getDashboardData (req) {
  // Always seed before any render so the workload panel and assignee columns
  // have data. seedCaseworkerAssignments is idempotent.
  seedCaseworkerAssignments(req)
  var engine = require('../../lib/casework-engine')
  var split = engine.getSplit()
  var allCases = engine.buildAllCases()
  var assignments = req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS]

  var flaggedCount = split.counts.flagged
  var autoCount = split.counts.autoApprovable
  var totalCount = split.counts.total
  var autoPct = Math.round((autoCount / totalCount) * 100)
  var flaggedPct = Math.round((flaggedCount / totalCount) * 100)

  // Per-process flagged breakdown, each with a drill-down into the filtered
  // case list (D-10). One entry per process, in stable order.
  var perProcess = {}
  PROCESS_META.forEach(function (p) {
    var count = split.flagged.filter(function (c) { return c.process === p.key }).length
    perProcess[p.key] = {
      label: p.label,
      flaggedCount: count,
      // Drill down to the FLAGGED subset for this process (WR-02): the row
      // shows a flagged count and the link reads "[View flagged]", so the
      // destination must carry &split=flagged or it lands on all cases for
      // the process and contradicts the figure the user clicked.
      drillDownHref: '/' + version + '/caseworking/casework/cases?process=' + p.key + '&split=flagged'
    }
  })

  // Do-next shortlist (D-07/D-08): all flagged cases are teamLeadBound; sort
  // red-first then by oldest period (year string ascending), take the top 5,
  // and enrich each with assigneeName (D-02) and a deep-link out to open it.
  var doNext = split.flagged.filter(function (c) { return c.teamLeadBound })
    .slice()
    .sort(function (a, b) {
      if (a.severity !== b.severity) return a.severity === 'red' ? -1 : 1
      return a.period < b.period ? -1 : (a.period > b.period ? 1 : 0)
    })
    .slice(0, 5)
    .map(function (c) {
      return {
        key: c.key,
        orgName: c.orgName,
        process: c.process,
        processLabel: processLabelFor(c.process),
        headlineReason: (c.signals[0] && c.signals[0].title) || '',
        tag: c.signals[0] && c.signals[0].tag,
        severity: c.severity,
        assigneeName: assigneeNameFor(assignments, c.key),
        openHref: '/' + version + '/caseworking/producer-view/version-2?org=' + c.orgId
      }
    })

  // Per-caseworker workload (DASH-06): each mock caseworker's open and flagged
  // load, counted from allCases cross-referenced with the assignments map.
  // openCount = every case assigned to the caseworker (flagged + non-flagged);
  // flaggedLoad = the flagged subset of those. The seed now assigns non-flagged
  // open cases too (WR-03), so the two figures are genuinely distinct measures.
  var caseworkers = MOCK_CASEWORKERS.map(function (cw) {
    var openCount = 0
    var flaggedLoad = 0
    allCases.forEach(function (c) {
      var a = assignments && assignments[c.key]
      if (!a || a.caseworkerId !== cw.id) return
      openCount += 1
      if (c.flagged) flaggedLoad += 1
    })
    return { id: cw.id, name: cw.name, openCount: openCount, flaggedCount: flaggedLoad }
  })

  return {
    split: split,
    perProcess: perProcess,
    flaggedCount: flaggedCount,
    autoCount: autoCount,
    totalCount: totalCount,
    autoPct: autoPct,
    flaggedPct: flaggedPct,
    doNext: doNext,
    caseworkers: caseworkers,
    activeNav: 'dashboard'
  }
}

// Human label for a process token (used by the data builders only — the route
// passes labels to the template so no label-building happens in Nunjucks).
function processLabelFor (key) {
  var found = PROCESS_META.filter(function (p) { return p.key === key })[0]
  return found ? found.label : key
}

// Build the filtered case-list data object (D-03). Reads ?process= / ?severity=
// / ?split= and filters the engine's case list before render. Each case is
// enriched with assigneeName (D-02) and a deep-link out. Unrecognised filter
// values simply match nothing (strict equality — no eval, no file access).
//
// Phase 32: also reads-then-deletes the one-shot flash and error keys so the
// cases page can render a success notification banner (ASSIGN_FLASH) or an
// error summary (ASSIGN_ERROR) after an assign/unassign POST (D-08).
function getCasesData (req) {
  seedCaseworkerAssignments(req)
  var engine = require('../../lib/casework-engine')
  var assignments = req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS]

  var process = req.query.process
  var severity = req.query.severity
  var split = req.query.split

  var cases = engine.buildAllCases().filter(function (c) {
    if (process && c.process !== process) return false
    if ((severity === 'red' || severity === 'amber') && c.severity !== severity) return false
    if (split === 'flagged' && c.flagged !== true) return false
    if (split === 'auto' && c.flagged !== false) return false
    return true
  }).map(function (c) {
    return {
      key: c.key,
      orgName: c.orgName,
      orgId: c.orgId,
      process: c.process,
      processLabel: processLabelFor(c.process),
      period: c.period,
      headlineReason: (c.signals[0] && c.signals[0].title) || '',
      tag: c.signals[0] && c.signals[0].tag,
      severity: c.severity,
      flagged: c.flagged,
      assigneeName: assigneeNameFor(assignments, c.key),
      openHref: '/' + version + '/caseworking/producer-view/version-2?org=' + c.orgId
    }
  })

  // Read-then-delete one-shot flash keys (Pattern 3 from RESEARCH.md).
  // Both keys are cleared here so they do not persist across navigations.
  var successBanner = req.session.data[SESSION_KEYS.ASSIGN_FLASH]
  delete req.session.data[SESSION_KEYS.ASSIGN_FLASH]
  var assignError = req.session.data[SESSION_KEYS.ASSIGN_ERROR]
  delete req.session.data[SESSION_KEYS.ASSIGN_ERROR]

  return {
    cases: cases,
    filterProcess: req.query.process || null,
    // Human label for the active process filter (caption display). Built from
    // the same PROCESS_META source the case rows' processLabel uses, so the
    // caption and the table column never drift (WR-04).
    filterProcessLabel: req.query.process ? processLabelFor(req.query.process) : null,
    filterSeverity: req.query.severity || null,
    filterSplit: req.query.split || null,
    successBanner: successBanner,
    assignError: assignError,
    activeNav: 'cases'
  }
}

// Build the caseworker work-queue data object (QUEUE-01/02/04/05/06). Mirrors
// getCasesData but composes the Phase 33 pure lib (casework-queue) rather than
// reimplementing the allocated / non-actioned / severity-first pipeline inline:
// buildQueue(cases, assignments, caseworkerId, actioned, processOrder) returns
// the caseworker's allocated, non-actioned cases in severity-first order, then
// filterByProcess narrows to the (whitelisted) ?process= filter (QUEUE-05).
//
// Each row carries taskLabel (QUEUE-02) and reviewHref (QUEUE-04) from the lib.
// Reads-then-deletes the one-shot ACTION_FLASH so the just-actioned banner shows
// exactly once (D-10). Returns a PLAIN DATA object — no HTML built here.
function getQueueData (req) {
  seedCaseworkerAssignments(req)
  var engine = require('../../lib/casework-engine')
  var queue = require('../../lib/casework-queue')

  var currentUser = req.session.data['currentUser']
  var assignments = req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS]
  var actioned = req.session.data[SESSION_KEYS.ACTIONED] || []

  // Allocated-to-me + non-actioned + severity-first (D-01/D-04/D-05/D-11).
  // PROCESS_META supplies the tie-break display order. Logic lives in the lib.
  var base = queue.buildQueue(
    engine.buildAllCases(),
    assignments,
    currentUser.id,
    actioned,
    PROCESS_META.map(function (p) { return p.key })
  )

  // Whitelist ?process= against PROCESS_META keys before filtering (T-33-01):
  // an unknown value is dropped (treated as no filter), never trusted.
  var processKeys = PROCESS_META.map(function (p) { return p.key })
  var filterProcess = processKeys.indexOf(req.query.process) !== -1 ? req.query.process : null
  var cases = queue.filterByProcess(base, filterProcess).map(function (c) {
    var openHref = '/' + version + '/caseworking/producer-view/version-2?org=' + c.orgId
    return {
      key: c.key,
      orgName: c.orgName,
      orgId: c.orgId,
      process: c.process,
      processLabel: processLabelFor(c.process),
      period: c.period,
      tag: c.signals[0] && c.signals[0].tag,
      severity: c.severity,
      flagged: c.flagged,
      assigneeName: assigneeNameFor(assignments, c.key),
      taskLabel: queue.taskLabelFor(c.process),
      openHref: openHref,
      // Prefer the signal's own deep-link; else build a same-origin review link
      // from the whitelisted section token (QUEUE-04, T-33-02 — no user URL).
      reviewHref: (c.signals[0] && c.signals[0].href) || (openHref + '&section=' + queue.reviewSectionFor(c.process))
    }
  })

  // Read-then-delete the one-shot just-actioned flash (mirrors ASSIGN_FLASH).
  var successBanner = req.session.data[SESSION_KEYS.ACTION_FLASH]
  delete req.session.data[SESSION_KEYS.ACTION_FLASH]

  return {
    cases: cases,
    filterProcess: filterProcess,
    filterProcessLabel: filterProcess ? processLabelFor(filterProcess) : null,
    successBanner: successBanner,
    activeNav: 'queue'
  }
}

// ============================================
// ROUTE REGISTRATION
// ============================================

function registerCaseworkRoutes (router) {

  // ------------------------------------------
  // GET /casework
  // ------------------------------------------
  // Renders a bare persona stub. ?view= flips the persona:
  // ?view=caseworker → caseworker stub; anything else (or no
  // param) → team-lead default. Persona is applied per route so
  // ?view= always wins over the v3 default-currentUser fallback.
  //
  // ?debug=cases is a dev-only verification dump (D-10): it returns
  // the computed case list + the auto-vs-flagged split as JSON to
  // prove the Phase 30 computation (SC3 + FLAG-03 team-lead routing).
  // The branch sits around the existing render, so when the param is
  // absent the persona stubs stay bare (unchanged from Phase 29). A
  // raw res.json of computed data is data, not HTML built in a route.
  router.get('/caseworking/casework', function (req, res) {
    var view = req.query.view === 'caseworker' ? 'caseworker' : 'team-lead'
    applyPersonaForJourney(req, view)
    if (req.query.debug === 'cases') {
      // Local require inside the branch keeps the bare-stub render path
      // clean. casework-engine is a cw- module (the only new import) —
      // no CoC main / CoC allocation / per-process allocation imports.
      var engine = require('../../lib/casework-engine')
      return res.json({
        cases: engine.buildAllCases(),
        split: engine.getSplit(),
        thresholds: engine.THRESHOLDS
      })
    }
    // The caseworker entry point IS the work queue (RESEARCH Open Question 2):
    // ?view=caseworker redirects to the queue route so both entry points land
    // on the same page. Version-prefixed (CLAUDE.md — a bare /path drops the mount).
    if (view === 'caseworker') {
      return res.redirect('/' + version + '/caseworking/casework/queue')
    }
    res.render(version + '/caseworking/casework/' + view, { activeView: view })
  })

  // ------------------------------------------
  // GET /casework/dashboard + /casework/dashboard--charts + /casework/cases
  // ------------------------------------------
  // Dashboard routes use the identical getDashboardData() — only the
  // headline-numbers include differs between views (D-06). applyPersonaForJourney
  // runs first in every handler so a direct link / snapshot lands in team-lead
  // context (D-09). No HTML strings — the builders return plain data objects.

  // Variant A (default landing — numeric cards + per-process table).
  router.get('/caseworking/casework/dashboard', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    res.render(version + '/caseworking/casework/dashboard', getDashboardData(req))
  })

  // Variant B (doughnut / chart split) — SAME data, different headline block (D-06).
  router.get('/caseworking/casework/dashboard--charts', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    res.render(version + '/caseworking/casework/dashboard--charts', getDashboardData(req))
  })

  // Filtered case list — pre-filtered by ?process= / ?severity= / ?split= (D-03).
  router.get('/caseworking/casework/cases', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    res.render(version + '/caseworking/casework/cases', getCasesData(req))
  })

  // ------------------------------------------
  // PHASE 33 — CASEWORKER WORK QUEUE
  // ------------------------------------------
  // The caseworker's allocated, non-actioned, severity-first queue.
  // applyPersonaForJourney(req, 'caseworker') MUST run FIRST (RESEARCH Pitfall 4):
  // getQueueData filters by currentUser.id, so a stale persona returns the wrong
  // allocated set. No HTML built here — getQueueData returns a plain data object.
  router.get('/caseworking/casework/queue', function (req, res) {
    applyPersonaForJourney(req, 'caseworker')
    res.render(version + '/caseworking/casework/caseworker', getQueueData(req))
  })

  // GET /caseworking/casework/queue/mark-actioned?case=<key>
  // STUB (D-11) — Phase 35 replaces this with the real deep-link return trip
  // (open the process review journey, complete it, come back). For the queue
  // demo it just records the case as actioned so it drops out, and sets the
  // one-shot flash banner. Whitelist-then-write-then-redirect (RESEARCH Pattern 4):
  // the tainted ?case= is filtered against real case keys BEFORE any session
  // write (T-33-01, same defence as the assign route), then a version-prefixed
  // redirect back to the queue (CLAUDE.md — bare /path drops the mount prefix).
  router.get('/caseworking/casework/queue/mark-actioned', function (req, res) {
    var engine = require('../../lib/casework-engine')
    var alloc = require('../../lib/casework-allocation')
    var queueUrl = '/' + version + '/caseworking/casework/queue'

    var knownKeys = engine.buildAllCases().map(function (c) { return c.key })
    var safe = alloc.filterKnownKeys([req.query.case], knownKeys)

    if (safe.length) {
      var actioned = req.session.data[SESSION_KEYS.ACTIONED] || []
      safe.forEach(function (key) {
        if (actioned.indexOf(key) === -1) actioned.push(key)
      })
      req.session.data[SESSION_KEYS.ACTIONED] = actioned
      req.session.data[SESSION_KEYS.ACTION_FLASH] = { key: safe[0] }
    }

    res.redirect(queueUrl)
  })

  // ------------------------------------------
  // PHASE 32 — ALLOCATION ROUTES
  //
  // Three handlers implement the assign / unassign / batch-assign
  // feature keyed on the cw-caseworker-assignments session map.
  //
  // Pattern: two-step stash-then-pick (RESEARCH.md Pattern 1)
  //   POST /assign-selected → stash keys → redirect to GET /assign
  //   GET  /assign          → render picker page from stash
  //   POST /assign          → commit assign or unassign → redirect to cases
  //
  // Pure functions from casework-allocation.js do all the logic;
  // these handlers only do I/O (session read/write + redirect/render).
  // No HTML built here — CLAUDE.md hard rule.
  // No CoC/allocation imports — E2E-03 isolation.
  // ------------------------------------------

  // POST /caseworking/casework/assign-selected
  // Batch entry: normalise and validate the selected case keys, stash them
  // in ASSIGN_PENDING, and redirect to the picker page.
  router.post('/caseworking/casework/assign-selected', function (req, res) {
    var alloc = require('../../lib/casework-allocation')
    var engine = require('../../lib/casework-engine')
    var listUrl = '/' + version + '/caseworking/casework/cases'

    var raw = req.body['selected-cases']
    var selected = alloc.stripUnchecked(raw)

    // Reject empty selection before touching the whitelist.
    if (selected.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { problem: 'empty' }
      return res.redirect(listUrl)
    }

    // Whitelist incoming case keys against the engine (T-32-02).
    var knownKeys = engine.buildAllCases().map(function (c) { return c.key })
    var safeKeys = alloc.filterKnownKeys(selected, knownKeys)

    if (safeKeys.length === 0) {
      req.session.data[SESSION_KEYS.ASSIGN_ERROR] = { problem: 'empty' }
      return res.redirect(listUrl)
    }

    req.session.data[SESSION_KEYS.ASSIGN_PENDING] = safeKeys
    res.redirect('/' + version + '/caseworking/casework/assign')
  })

  // GET /caseworking/casework/assign
  // Picker page: read the pending keys from the session (or a single ?case=
  // query param for the row-level 'Assign'/'Change' link), build locals, render.
  router.get('/caseworking/casework/assign', function (req, res) {
    applyPersonaForJourney(req, 'team-lead')
    seedCaseworkerAssignments(req)
    var alloc = require('../../lib/casework-allocation')
    var engine = require('../../lib/casework-engine')
    var listUrl = '/' + version + '/caseworking/casework/cases'

    // Single-assign path: ?case=<key> sets the pending array then falls through
    // to the same render as the batch path (RESEARCH.md Pattern 1).
    if (req.query.case) {
      var knownKeys = engine.buildAllCases().map(function (c) { return c.key })
      var safeCase = alloc.filterKnownKeys([req.query.case], knownKeys)
      req.session.data[SESSION_KEYS.ASSIGN_PENDING] = safeCase
    }

    var pending = req.session.data[SESSION_KEYS.ASSIGN_PENDING] || []
    if (pending.length === 0) {
      return res.redirect(listUrl)
    }

    var assignments = req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS] || {}
    var pickerBase = alloc.pickerLocalsFor(assignments, pending)
    var locals = Object.assign({}, pickerBase, {
      caseworkers: MOCK_CASEWORKERS,
      cancelHref: listUrl,
      version: version,
      activeNav: 'cases'
    })

    res.render(version + '/caseworking/casework/assign', locals)
  })

  // POST /caseworking/casework/assign
  // Commit handler: assign all pending keys to the chosen caseworker, OR
  // unassign them if the 'unassign' radio was selected (D-06).
  // On missing/invalid caseworker: re-render the picker with inline error.
  router.post('/caseworking/casework/assign', function (req, res) {
    var alloc = require('../../lib/casework-allocation')
    var listUrl = '/' + version + '/caseworking/casework/cases'

    var pending = req.session.data[SESSION_KEYS.ASSIGN_PENDING] || []
    if (pending.length === 0) {
      return res.redirect(listUrl)
    }

    var assignments = req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS] || {}
    var choice = req.body['assign-to']

    if (choice === 'unassign') {
      // Unassign all pending keys (applyUnassign returns a new map, no mutation).
      assignments = alloc.applyUnassign(assignments, pending)
      req.session.data[SESSION_KEYS.ASSIGN_FLASH] = { type: 'unassign', count: pending.length }
    } else {
      // Whitelist the caseworker id against the known roster (T-32-01).
      var caseworker = alloc.validCaseworker(choice, MOCK_CASEWORKERS)

      if (!caseworker) {
        // Invalid or missing selection — re-render the picker with an inline error.
        var pickerBase = alloc.pickerLocalsFor(assignments, pending)
        var locals = Object.assign({}, pickerBase, {
          caseworkers: MOCK_CASEWORKERS,
          cancelHref: listUrl,
          version: version,
          activeNav: 'cases',
          errors: {
            summary: [{ text: 'Select a caseworker', href: '#assign-to' }],
            assignTo: { text: 'Select a caseworker' }
          }
        })
        return res.render(version + '/caseworking/casework/assign', locals)
      }

      // Apply assignment to all pending keys (applyAssignment returns a new map).
      assignments = alloc.applyAssignment(assignments, pending, caseworker)
      req.session.data[SESSION_KEYS.ASSIGN_FLASH] = {
        type: 'assign',
        count: pending.length,
        caseworkerName: caseworker.name
      }
    }

    // Persist the updated map, clear the in-flight pending key, redirect.
    req.session.data[SESSION_KEYS.CASEWORKER_ASSIGNMENTS] = assignments
    delete req.session.data[SESSION_KEYS.ASSIGN_PENDING]
    res.redirect(listUrl)
  })

}

module.exports = { registerCaseworkRoutes }
