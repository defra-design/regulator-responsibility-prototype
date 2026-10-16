// ============================================
// V3 ROUTING LOGIC - Main Entry Point
// ============================================
// This file sets up the router and registers all route modules.
// Routes are organized by feature area, one module per area.
//
// Each route module exports a registration function that accepts
// the router and registers its routes.
// ============================================

const path = require('path');
const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v3");

const { findMemberById, organisationForRegion } = require('../../lib/rbac');
const { navigationMiddleware } = require('../../lib/navigation');

// Import route modules
const { registerManageRegistrationAllocationRoutes } = require('./manage-registration-allocation');
const { registerManagePackagingDataAllocationRoutes } = require('./manage-packaging-data-allocation');
const { registerManageEnrolmentAllocationRoutes } = require('./manage-enrolment-allocation');
const { registerManageAccountRoutes } = require('./manage-account');
const { registerCocRoutes } = require('./certificates-of-compliance');
const { registerMainCocRoutes } = require('./main-coc');
const { registerAutoAcceptCocRoutes } = require('./auto-accept-coc');
const { registerM2NotificationRoutes } = require('./notifications');
const { registerM3AllocationRoutes } = require('./allocation');
const { registerOrgSingleViewRoutes } = require('./org-single-view');
const { registerOrgSingleViewPocRoutes } = require('./org-single-view-poc');
const { registerScenariosRoutes } = require('./scenarios');
const { registerCaseworkRoutes } = require('./casework');
const { registerDataComparisonRoutes } = require('./data-comparison');
const { registerComplianceCheckingRoutes } = require('./compliance-checking');
const { registerBasicUserHomepageRoutes } = require('./basic-user-homepage');
const { registerSubmissionFilesRoutes } = require('./submission-files');
const { registerCdpMigrationRoutes } = require('./cdp-migration');
const { registerRegistrationDetailsTabsRoutes } = require('./registration-details-tabs');
const { registerRegistrationDetailsTasklistRoutes } = require('./registration-details-tasklist');

// Serve archived pages as static HTML snapshots (views/v3/archive/), the way
// v2 does. The snapshots are visual references: they need no data or session.
router.get('/archive/:page', function (req, res) {
  var filePath = path.join(__dirname, '..', '..', 'views', 'v3', 'archive', req.params.page + '.html')
  res.sendFile(filePath, function (err) {
    if (err && !res.headersSent) res.status(404).send('Archived page not found')
  })
})

// Set default currentUser in session for v3 so assign/activity log works
router.use(function (req, res, next) {
  if (!req.session.data['currentUser']) {
    req.session.data['currentUser'] = {
      id: 'cs-cw-01',
      name: 'Sarah Sheridan',
      role: 'caseworker',
      team: 'compliance-schemes'
    }
  }

  // The Prototype Kit exposes session data to templates as `data.*`, so the
  // bare `currentUser` a template sees is res.locals. Mirror the session user
  // there in the shape templates expect, with the organisation derived from the
  // region. The Defra-branded header reads this to show who is signed in;
  // unbranded pages ignore it.
  //
  // Personas set by the allocation and casework journeys already carry a
  // `region`, so prefer theirs; fall back to looking the id up in team-config
  // for the plainer users that only store { id, name, role, team }.
  const sessionUser = req.session.data['currentUser']
  const member = findMemberById(sessionUser.id)
  const region = sessionUser.region || (member ? member.region : null)

  res.locals.currentUser = Object.assign({}, sessionUser, {
    userName: sessionUser.name,
    region: region,
    organisation: organisationForRegion(region)
  })

  next()
})

// Certificates that moved onto an organisation's registered orgId keep their
// old orgId as an alias in certificates.json (scripts/join-organisation-data.js).
// Send any v3 link that still uses an old orgId to the same page with the new one,
// so links in docs and change records keep working.
const certificateAliases = require('../../data/certificates.json').aliases || {};
router.use(function (req, res, next) {
  const id = req.query && req.query.orgId;
  if (req.method !== 'GET' || !id || !certificateAliases[id]) return next();
  const url = new URL(req.originalUrl, 'http://localhost');
  url.searchParams.set('orgId', certificateAliases[id]);
  res.redirect(301, url.pathname + url.search);
});

// The chrome's two navigation lists, built upstream and put on res.locals the
// way the real service builds them in its Nunjucks context. See lib/navigation.js.
//
// Sits here rather than beside brandingMiddleware in routes.js because it reads
// `currentUser`, which the middleware above sets — and that runs inside this
// router, mounted near the foot of routes.js.
router.use(navigationMiddleware);

// Register scenarios middleware first so res.locals is populated for every v3 request
registerScenariosRoutes(router);

// Register all route modules
registerManageRegistrationAllocationRoutes(router);
registerManagePackagingDataAllocationRoutes(router);
registerManageEnrolmentAllocationRoutes(router);
registerManageAccountRoutes(router);
registerCocRoutes(router);
registerMainCocRoutes(router);
registerAutoAcceptCocRoutes(router);
registerM2NotificationRoutes(router);
registerM3AllocationRoutes(router);
registerOrgSingleViewRoutes(router);
registerOrgSingleViewPocRoutes(router);
registerCaseworkRoutes(router);
registerDataComparisonRoutes(router);
registerComplianceCheckingRoutes(router);
registerBasicUserHomepageRoutes(router);
registerSubmissionFilesRoutes(router);
registerCdpMigrationRoutes(router);
registerRegistrationDetailsTabsRoutes(router);
registerRegistrationDetailsTasklistRoutes(router);

// ── Legacy URL redirects ─────────────────────────────────────────────
// The registration journey lived at /v3/direct-registrants/registration/
// until it was renamed — it always covered compliance schemes as well as
// direct producers. The file-download page came out of manage-registration
// at the same time. Docs, change records and milestone prototypeUrls still
// carry the old paths, so redirect rather than break them.
//
// Registered last so a real page always wins over a redirect.
//
// That journey's per-page URLs have no equivalent in the agreed CDP design,
// so they all land on its registration list.
const CDP_REGISTRATION = '/v3/cdp-migration/registration/index';
router.get(['/direct-registrants/registration', '/direct-registrants/registration/*'], function (req, res) {
  res.redirect(301, CDP_REGISTRATION);
});

router.get('/manage-registration/file-download', function (req, res) {
  res.redirect(301, '/v3/cdp-migration/registration/file-download' + urlSuffix(req));
});

// The registration journey moved again, into cdp-migration/ — it was the
// first workflow migrated, so it belongs with the rest of the end-to-end
// journey rather than beside the exploratory folders.
router.get(['/registration', '/registration/*'], function (req, res) {
  res.redirect(301, CDP_REGISTRATION);
});

// The compliance-checks explorations moved out to their own root folder.
// cdp-migration holds the like-for-like migration; these are future-facing,
// so they are no longer nested inside the registration journey they read.
// Registered before the /registration/* catch-all, which would otherwise
// swallow them and land on a page that no longer exists.
[
  'registration-details--tabs',
  'registration-details--task-list',
  'registration-check'
].forEach(function (page) {
  router.get('/cdp-migration/registration/admin-user/' + page, function (req, res) {
    res.redirect(301, '/v3/compliance-checks/' + page + urlSuffix(req));
  });
  router.get('/registration/admin-user/' + page, function (req, res) {
    res.redirect(301, '/v3/compliance-checks/' + page + urlSuffix(req));
  });
});

// CDP migration was explored as four design options, each in its own
// cdp-migration/option-N/ folder. Option 2 was agreed and moved up to
// cdp-migration/ itself; the other three were deleted. Option 2's old URLs
// keep working, and the deleted options' land on the regulator index.
router.get(/^\/cdp-migration\/option-2(\/.*)?$/, function (req, res) {
  res.redirect(301, '/v3/cdp-migration' + (req.params[0] || '/regulator-index') + urlSuffix(req));
});
router.get(/^\/cdp-migration\/(option-[134]|admin-user|basic-user)(\/.*)?$/, function (req, res) {
  res.redirect(301, '/v3/cdp-migration/regulator-index');
});

// CDP migration Option 2.1 (option 2 with allocation) moved out of v3 to
// become v4, with its folder flattened: /v3/cdp-migration__allocation/x is
// now /v4/x. Docs, change records and the milestone still carry the old paths.
router.get(/^\/cdp-migration__allocation(\/.*)?$/, function (req, res) {
  res.redirect(301, '/v4' + (req.params[0] || '/regulator-index') + urlSuffix(req));
});

// Query strings carry the orgId, tab and producer-type these pages need,
// so a redirect that dropped them would land on the wrong view.
function urlSuffix (req) {
  const q = req.originalUrl.indexOf('?');
  return q === -1 ? '' : req.originalUrl.slice(q);
}

module.exports = router;
