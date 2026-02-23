// ============================================
// V1 ROUTING LOGIC - Main Entry Point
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
const router = govukPrototypeKit.requests.setupRouter("/v1");

// Import route modules
const { registerManageRegistrationRoutes } = require('./manage-registration');
const { registerManageAccountRoutes } = require('./manage-account');
const { registerApprovedPersonApplicationsRoutes } = require('./approved-person-applications');
const { registerPackagingDataRoutes } = require('./packaging-data');
const { registerManageOrganisationDetailsRoutes } = require('./manage-organisation-details');
const { registerChangeOrgAndApprovedPersonsRoutes } = require('./change-org-and-approved-persons');

// Register all route modules
registerManageRegistrationRoutes(router);
registerManageAccountRoutes(router);
registerApprovedPersonApplicationsRoutes(router);
registerPackagingDataRoutes(router);
registerManageOrganisationDetailsRoutes(router);
registerChangeOrgAndApprovedPersonsRoutes(router);

module.exports = router;
