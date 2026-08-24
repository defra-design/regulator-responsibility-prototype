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

const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v3");

const { findMemberById, organisationForRegion } = require('../../lib/rbac');
const { navigationMiddleware } = require('../../lib/navigation');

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
const { registerDirectRegistrantsRegistrationRoutes } = require('./direct-registrants-registration');
const { registerDirectRegistrantsDetailsTabsRoutes } = require('./direct-registrants-details-tabs');
const { registerDirectRegistrantsDetailsTasklistRoutes } = require('./direct-registrants-details-tasklist');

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
registerDirectRegistrantsRegistrationRoutes(router);
registerDirectRegistrantsDetailsTabsRoutes(router);
registerDirectRegistrantsDetailsTasklistRoutes(router);

module.exports = router;
