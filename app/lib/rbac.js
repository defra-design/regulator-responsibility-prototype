// ============================================
// RBAC UTILITY
// ============================================
//
// Team-based filtering, user context middleware, and role guard
// for the v2 case management dashboard.
//
// Exports: filterTasksForTeam, attachCurrentUser, requireRole
//
// ============================================

var teamConfig = require('../data/team-config.json')

// ============================================
// TEAM-BASED TASK FILTERING
// ============================================

/**
 * Filter a flat task array based on the user's team.
 * Compliance Schemes: registration + packaging-data where typeLabel starts with "Compliance scheme"
 * Direct Producers: registration + packaging-data where typeLabel does NOT start with "Compliance scheme"
 * Enrolment: approved-person + org-details (no org type filter)
 * Null/unrecognised team: return all tasks (team-lead fallback)
 *
 * @param {object[]} tasks - Array of task objects from buildTaskList()
 * @param {string|null} team - Team key (e.g. 'compliance-schemes')
 * @returns {object[]} Filtered array of tasks
 */
function filterTasksForTeam (tasks, team) {
  if (!team) return tasks

  var config = teamConfig.teams[team]
  if (!config) return tasks

  var allowedTaskTypes = config.taskTypes

  return tasks.filter(function (task) {
    // Task type must be in the team's allowed list
    if (allowedTaskTypes.indexOf(task.taskType) === -1) return false

    // For enrolment team, no org type filter needed
    if (config.orgTypeFilter === null) return true

    // For compliance-schemes: typeLabel must start with "Compliance scheme"
    if (config.orgTypeFilter === 'compliance-scheme') {
      return task.typeLabel && task.typeLabel.indexOf('Compliance scheme') === 0
    }

    // For direct-producers: typeLabel must NOT start with "Compliance scheme"
    if (config.orgTypeFilter === 'producer') {
      return !task.typeLabel || task.typeLabel.indexOf('Compliance scheme') !== 0
    }

    return true
  })
}

// ============================================
// USER CONTEXT MIDDLEWARE
// ============================================

/**
 * Middleware that reads team/role from session and attaches a currentUser
 * object to res.locals for use in templates.
 */
function attachCurrentUser (req, res, next) {
  var team = req.session.data && req.session.data['v2-team']
  var role = req.session.data && req.session.data['v2-role']

  if (team && role) {
    var config = teamConfig.teams[team]
    var teamLabel = config ? config.label : team
    var roleLabel = teamConfig.roleLabels[role] || role

    // Look up the first member matching this role in the team
    var userName = 'Unknown User'
    if (config && config.members && config.members[role] && config.members[role].length > 0) {
      userName = config.members[role][0].name
    }

    // Look up member ID for allocation
    var memberId = null
    if (config && config.members && config.members[role] && config.members[role].length > 0) {
      memberId = config.members[role][0].id
    }

    res.locals.currentUser = {
      team: team,
      role: role,
      teamLabel: teamLabel,
      roleLabel: roleLabel,
      userName: userName,
      memberId: memberId
    }
  }

  next()
}

// ============================================
// ROLE GUARD MIDDLEWARE
// ============================================

/**
 * Middleware that redirects to /v2/role-select if no team/role is set in session.
 * Skips check for role-select and regulator-index pages.
 */
function requireRole (req, res, next) {
  // Skip for role-select and regulator-index pages
  if (req.path.endsWith('/role-select') || req.path.endsWith('/regulator-index')) {
    return next()
  }

  var team = req.session.data && req.session.data['v2-team']
  var role = req.session.data && req.session.data['v2-role']

  if (!team || !role) {
    return res.redirect('/v2/role-select')
  }

  next()
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  filterTasksForTeam: filterTasksForTeam,
  attachCurrentUser: attachCurrentUser,
  requireRole: requireRole
}
