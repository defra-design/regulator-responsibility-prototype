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

    // Clear allocations and related state when switching teams
    // so stale assignments from a previous team don't bleed through
    delete req.session.data['v2-allocations']
    delete req.session.data['v2-proposed-allocations']
    delete req.session.data['v2-allocation-success']
    delete req.session.data['v2-self-assign-success']
    delete req.session.data['v2-unassign-success']

    if (role === 'team-lead') {
      res.redirect('/v2/management')
    } else {
      res.redirect('/v2/dashboard')
    }
  })
}

module.exports = { registerRoleSelectRoutes }
