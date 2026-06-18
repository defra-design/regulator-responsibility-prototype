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
  PERSONA: 'cw-persona'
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
    res.render(version + '/caseworking/casework/' + view, { activeView: view })
  })

}

module.exports = { registerCaseworkRoutes }
