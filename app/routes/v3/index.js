// ============================================
// V3 ROUTING LOGIC - Main Entry Point
// ============================================
// This file sets up the router and registers all route modules.
// Routes are organized by feature area:
// - manage-registration.js: Registration management routes
// - manage-account.js: Account management routes
// - approved-person-applications.js: Approved person application routes
// - packaging-data.js: Packaging data submission routes
//
// Each route module exports a registration function that accepts
// the router and registers its routes.
// ============================================

const path = require('path');
const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v3");
const { findVariants } = require('../../utils/find-variants');

const VIEWS_V3_DIR = path.join(__dirname, '..', '..', 'views', 'v3');

// ============================================
// AUTO-DETECT DATED VARIANTS FOR ANY v3 PAGE
// Scans the folder of the current template for sibling files named
// "<base>--YYYY-MM-DD.njk" and exposes them to the layout, so the
// "View iterations" modal appears automatically on root and variant
// pages without per-route wiring.
// ============================================
router.use(function (req, res, next) {
  const parts = req.path.split('/').filter(Boolean);
  if (parts.length === 0) { return next(); }

  const lastSegment = parts[parts.length - 1];
  const folderSegments = parts.slice(0, -1);
  const folderAbs = path.join(VIEWS_V3_DIR, ...folderSegments);

  const datedMatch = lastSegment.match(/^(.+)--(\d{4}-\d{2}-\d{2})$/);
  const baseName = datedMatch ? datedMatch[1] : lastSegment;
  const isVariant = Boolean(datedMatch);

  const variants = findVariants(folderAbs, baseName);
  if (variants.length === 0) { return next(); }

  const urlFolderPath = '/v3/' + folderSegments.join('/') + (folderSegments.length ? '/' : '');
  const queryString = req.originalUrl.includes('?') ? '?' + req.originalUrl.split('?')[1] : '';

  res.locals.variants = variants;
  res.locals.variantsBasePath = urlFolderPath;
  res.locals.variantsRootSlug = baseName;
  res.locals.variantsRootLabel = 'Current version';
  res.locals.variantsQuery = queryString;
  res.locals.currentVariantSlug = isVariant ? lastSegment : null;

  next();
});


// Import route modules
const { registerManageRegistrationRoutes } = require('./manage-registration');
const { registerManageAccountRoutes } = require('./manage-account');
const { registerApprovedPersonApplicationsRoutes } = require('./approved-person-applications');
const { registerPackagingDataRoutes } = require('./packaging-data');
const { registerManageOrganisationDetailsRoutes } = require('./manage-organisation-details');
const { registerChangeOrgAndApprovedPersonsRoutes } = require('./change-org-and-approved-persons');
const { registerCocRoutes } = require('./certificates-of-compliance');
const { registerMvpCocRoutes } = require('./mvp-coc');
const { registerM2NotificationRoutes } = require('./notifications');
const { registerM3AllocationRoutes } = require('./allocation');
const { registerIterationRoutes } = require('./iterations');
const { registerOrgSingleViewRoutes } = require('./org-single-view');
const { registerScenariosRoutes } = require('./scenarios');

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
  next()
})

// Register scenarios middleware first so res.locals is populated for every v3 request
registerScenariosRoutes(router);

// Register all route modules
registerManageRegistrationRoutes(router);
registerManageAccountRoutes(router);
registerApprovedPersonApplicationsRoutes(router);
registerPackagingDataRoutes(router);
registerManageOrganisationDetailsRoutes(router);
registerCocRoutes(router);
registerMvpCocRoutes(router);
registerM2NotificationRoutes(router);
registerM3AllocationRoutes(router);
registerIterationRoutes(router);
registerOrgSingleViewRoutes(router);

module.exports = router;
