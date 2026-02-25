// ============================================
// ROLE SELECT ROUTE HANDLER
// ============================================
//
// POST handler for the team/role selection landing page.
// Redirects caseworkers to dashboard and team leads to management view.
//
// Exports: registerRoleSelectRoutes(router)
//
// ============================================

/**
 * Register role-select routes on the v2 router.
 *
 * @param {object} router - Express router instance
 */
function registerRoleSelectRoutes (router) {
  router.get('/role-select', function (req, res) {
    var currentTeam = (req.session.data && req.session.data['v2-team']) || null
    var currentRole = (req.session.data && req.session.data['v2-role']) || null

    res.render('v2/role-select', {
      currentTeam: currentTeam,
      currentRole: currentRole
    })
  })

  router.post('/role-select', function (req, res) {
    var role = req.session.data['v2-role']

    if (role === 'team-lead') {
      res.redirect('/v2/management')
    } else {
      res.redirect('/v2/dashboard')
    }
  })
}

module.exports = { registerRoleSelectRoutes }
