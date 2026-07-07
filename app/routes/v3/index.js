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
// AUTO-DETECT PAGE VARIANTS FOR ANY v3 PAGE
// Scans the folder of the current template for sibling files named
// "<base>--<suffix>.njk". Dated suffixes (YYYY-MM-DD) are exposed as
// page iterations; other suffixes as alternative layout variants.
// The v3 layout renders the "View iterations" modal automatically
// whenever either list is non-empty.
// ============================================
router.use(function (req, res, next) {
  const parts = req.path.split('/').filter(Boolean);
  if (parts.length === 0) { return next(); }

  const lastSegment = parts[parts.length - 1];
  const folderSegments = parts.slice(0, -1);
  const folderAbs = path.join(VIEWS_V3_DIR, ...folderSegments);

  const suffixMatch = lastSegment.match(/^(.+?)--(.+)$/);
  const baseName = suffixMatch ? suffixMatch[1] : lastSegment;
  const isVariant = Boolean(suffixMatch);

  // urlBasePath matches what the snapshot manifest stores (path without
  // query). req.path here is mount-relative; prefix with '/v3' so the
  // comparison lines up with manifest entries like "/v3/.../page".
  const urlBasePath = '/v3' + req.path;
  const found = findVariants(folderAbs, baseName, urlBasePath);
  if (found.iterations.length === 0 && found.layouts.length === 0) { return next(); }

  const urlFolderPath = '/v3/' + folderSegments.join('/') + (folderSegments.length ? '/' : '');
  const queryString = req.originalUrl.includes('?') ? '?' + req.originalUrl.split('?')[1] : '';

  res.locals.variantIterations = found.iterations;
  res.locals.variantLayouts = found.layouts;
  res.locals.variantsBasePath = urlFolderPath;
  res.locals.variantsRootSlug = baseName;
  res.locals.variantsRootLabel = 'Current version';
  res.locals.variantsQuery = queryString;
  res.locals.currentVariantSlug = isVariant ? lastSegment : null;

  next();
});


// Import route modules
const { registerManageRegistrationRoutes } = require('./manage-registration');
const { registerManageRegistrationAllocationRoutes } = require('./manage-registration-allocation');
const { registerManagePackagingDataAllocationRoutes } = require('./manage-packaging-data-allocation');
const { registerManageEnrolmentAllocationRoutes } = require('./manage-enrolment-allocation');
const { registerManageAccountRoutes } = require('./manage-account');
const { registerApprovedPersonApplicationsRoutes } = require('./approved-person-applications');
const { registerPackagingDataRoutes } = require('./packaging-data');
const { registerManageOrganisationDetailsRoutes } = require('./manage-organisation-details');
const { registerChangeOrgAndApprovedPersonsRoutes } = require('./change-org-and-approved-persons');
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
registerManageRegistrationAllocationRoutes(router);
registerManagePackagingDataAllocationRoutes(router);
registerManageEnrolmentAllocationRoutes(router);
registerManageAccountRoutes(router);
registerApprovedPersonApplicationsRoutes(router);
registerPackagingDataRoutes(router);
registerManageOrganisationDetailsRoutes(router);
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

module.exports = router;
