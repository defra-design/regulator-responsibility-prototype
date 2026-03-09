const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v2");

const path = require('path')
const { registerRoleSelectRoutes } = require('./role-select')
const { attachCurrentUser, requireRole } = require('../../lib/rbac')
const { registerDashboardRoutes } = require('./dashboard')
const { registerActionRoutes } = require('./actions')
const { registerManagementRoutes } = require('./management')
const { registerNotesRoutes } = require('./notes')
const journeys = require('../../data/journeys.json')

// Serve archive pages as static HTML (before auth middleware)
router.get('/archive/:page', function (req, res) {
  var filePath = path.join(__dirname, '..', '..', 'views', 'v2', 'archive', req.params.page + '.html')
  res.sendFile(filePath)
})

// Register role-select routes BEFORE middleware (so the page is accessible without a role)
registerRoleSelectRoutes(router)

// Entry point route — sets session data from index page and redirects to dashboard/management
router.get('/enter', function (req, res) {
  var team = req.query.team
  var role = req.query.role
  var allocated = req.query.allocated === 'true'

  // Validate against journeys.json
  var validTeam = journeys.workstreams.some(function (w) { return w.key === team })
  var validRole = ['caseworker', 'team-lead'].indexOf(role) !== -1

  if (!validTeam || !validRole) {
    return res.redirect('/v2/role-select')
  }

  // Set session data
  req.session.data['v2-team'] = team
  req.session.data['v2-role'] = role
  req.session.data['v2-allocated'] = allocated

  if (role === 'team-lead') {
    res.redirect('/v2/management')
  } else {
    res.redirect('/v2/dashboard')
  }
})

// Apply user context and role guard middleware AFTER role-select routes
router.use(attachCurrentUser)
router.use(requireRole)

// Register dashboard, management, and action routes AFTER middleware
registerDashboardRoutes(router)
registerManagementRoutes(router)
registerActionRoutes(router)
registerNotesRoutes(router)

module.exports = router;
