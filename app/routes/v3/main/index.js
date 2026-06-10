// ============================================
// V3/MAIN ROUTING — LIVE SOURCE OF TRUTH
// ============================================
// Dedicated, isolated router for the live tier. Mounted at /v3/main,
// completely separate from the /v3 exploration router so feature/
// exploration route changes can never affect live pages.
//
// As features are promoted, add their route module here:
//   const { registerCocRoutes } = require('./certificates-of-compliance');
//   registerCocRoutes(router);
//
// Rules for live route modules:
// - Only res.render('v3/main/<feature>/<page>') paths.
// - Register on this router (mounted at /v3/main) — do NOT touch the
//   /v3 router in routes/v3/index.js.
// - Shared lib/, data/, utils/ may be required; presentation must not
//   reference v3/<feature> exploration views or includes.
// ============================================

const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v3/main");

// Landing page listing promoted live features.
router.get('/', function (req, res) {
  res.render('v3/main/index', {
    // Populated as features are promoted, e.g.
    // { slug: 'certificates-of-compliance', name: 'Certificates of compliance' }
    liveFeatures: []
  });
});

// ── Live feature route modules (added on promotion) ──────────────────
// (none yet — scaffold)

module.exports = router;
