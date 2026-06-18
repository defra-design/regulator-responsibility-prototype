// ============================================
// SCENARIOS ROUTES — interactive design documentation overlay
// ============================================
// Serves the journey-level "About this scenario" interstitial per CoC feature
// and precomputes per-page modal content for the layout.
//
// Editable content lives in one scenarios.json per feature folder. See
// /docs/V3_SCENARIOS_EDIT_GUIDE for the authoring guide.
// ============================================

const fs = require('fs')
const path = require('path')
const { scaffold, COC_ROOT, CASEWORKING_ROOT, CASEWORKING_FEATURES } = require('../../../scripts/scaffold-scenarios')

const SKIP_FEATURES = new Set(['exploration'])

// Map a feature name to its on-disk view folder. The CASEWORKING_FEATURES
// (dashboard, branding, historical-certificates) moved to v3/caseworking/ but
// keep their scenario docs + "About this scenario" interstitial.
function featureViewPath (feature) {
  return CASEWORKING_FEATURES.has(feature)
    ? 'v3/caseworking/' + feature
    : 'v3/certificates-of-compliance/' + feature
}

// Run once at server boot: create/refresh scenarios.json stubs for every page.
try {
  const { scaffolded, errors } = scaffold()
  if (scaffolded.length) console.log('[scenarios] scaffolded stubs for:', scaffolded.join(', '))
  if (errors.length) {
    for (const e of errors) console.warn('[scenarios] parse error in', e.feature, '→', e.error)
  }
} catch (e) {
  console.warn('[scenarios] scaffolder failed:', e.message)
}

// Fresh read per request — edits appear on browser refresh without a restart.
function loadOne (out, dir, feature) {
  const file = path.join(dir, feature, 'scenarios.json')
  if (!fs.existsSync(file)) return
  try {
    out[feature] = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch (e) {
    console.warn('[scenarios] parse failed for', file, '→', e.message)
  }
}

function loadAll () {
  const out = {}
  if (fs.existsSync(COC_ROOT)) {
    for (const feature of fs.readdirSync(COC_ROOT, { withFileTypes: true })) {
      if (!feature.isDirectory()) continue
      if (SKIP_FEATURES.has(feature.name)) continue
      loadOne(out, COC_ROOT, feature.name)
    }
  }
  // Features that moved to caseworking/ but still use scenario docs.
  for (const feature of CASEWORKING_FEATURES) {
    loadOne(out, CASEWORKING_ROOT, feature)
  }
  return out
}

function registerScenariosRoutes (router) {

  // ------------------------------------------
  // Middleware — expose scenarios data to all v3 templates
  // ------------------------------------------
  router.use(function (req, res, next) {
    const all = loadAll()
    res.locals.scenarios = all
    res.locals.currentPath = '/v3' + req.path

    // Precompute the current page's modal content so the layout can render
    // a modal trigger link + modal markup when the page has populated content.
    res.locals.currentPageScenario = null
    res.locals.currentJourneyScenario = null
    const m = req.path.match(/^\/(?:certificates-of-compliance|caseworking)\/([^/]+)\/([^/]+)$/)
    if (m && all[m[1]]) {
      res.locals.currentJourneyScenario = all[m[1]]
      const page = all[m[1]].pages && all[m[1]].pages[m[2]]
      if (page && page._status !== 'page-removed') {
        res.locals.currentPageScenario = page
      }
    }
    next()
  })

  // ------------------------------------------
  // GET /{certificates-of-compliance|caseworking}/:feature/scenario — Interstitial
  // ------------------------------------------
  function renderInterstitial (req, res) {
    const feature = req.params.feature
    const all = loadAll()
    const data = all[feature]
    // Only serve a feature from its real home prefix so a moved feature's old
    // /certificates-of-compliance/... URL no longer resolves.
    const viaCaseworking = req.path.indexOf('/caseworking/') === 0
    if (!data || CASEWORKING_FEATURES.has(feature) !== viaCaseworking) {
      return res.redirect('/v3/regulator-index')
    }

    res.render(featureViewPath(feature) + '/scenario', {
      feature: feature,
      journey: data.journey
    })
  }

  router.get('/certificates-of-compliance/:feature/scenario', renderInterstitial)
  router.get('/caseworking/:feature/scenario', renderInterstitial)

}

module.exports = { registerScenariosRoutes }
