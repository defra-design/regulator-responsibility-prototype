const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v2");

const { registerRoleSelectRoutes } = require('./role-select')
const { attachCurrentUser, requireRole } = require('../../lib/rbac')
const { registerDashboardRoutes } = require('./dashboard')
const { registerActionRoutes } = require('./actions')
const { registerManagementRoutes } = require('./management')
const { registerNotesRoutes } = require('./notes')

// Register role-select routes BEFORE middleware (so the page is accessible without a role)
registerRoleSelectRoutes(router)

// Apply user context and role guard middleware AFTER role-select routes
router.use(attachCurrentUser)
router.use(requireRole)

// Register dashboard, management, and action routes AFTER middleware
registerDashboardRoutes(router)
registerManagementRoutes(router)
registerActionRoutes(router)
registerNotesRoutes(router)

module.exports = router;
