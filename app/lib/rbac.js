// ============================================
// RBAC UTILITY
// ============================================
//
// Team-based filtering, user context middleware, and role guard
// for the v2 case management dashboard.
//
// Exports: filterTasksForTeam, attachCurrentUser, organisationForRegion,
//          findMemberById, requireRole
//
// ============================================

var teamConfig = require('../data/team-config.json')
var { isComplianceScheme } = require('../utils/org-types')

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
    if (!allowedTaskTypes.includes(task.taskType)) return false

    // For enrolment team, no org type filter needed
    if (config.orgTypeFilter === null) return true

    // For compliance-schemes: org type must be compliance scheme
    if (config.orgTypeFilter === 'compliance-scheme') {
      return isComplianceScheme(task)
    }

    // For direct-producers: org type must NOT be compliance scheme
    if (config.orgTypeFilter === 'producer') {
      return !isComplianceScheme(task)
    }

    return true
  })
}

// ============================================
// USER CONTEXT MIDDLEWARE
// ============================================

// The regulator each nation's members work for. Every member in
// team-config.json carries a `region`, so the organisation is derived rather
// than stored twice. Used by the Defra-branded header, which shows the signed-in
// user's organisation alongside their name.
var REGULATOR_BY_REGION = {
  England: 'Environment Agency',
  Wales: 'Natural Resources Wales',
  Scotland: 'Scottish Environment Protection Agency',
  'Northern Ireland': 'Northern Ireland Environment Agency'
}

/**
 * Resolve a member's region to the regulator they work for.
 * @param {string|null} region e.g. "Wales"
 * @returns {string|null} regulator name, or null if the region is unknown
 */
function organisationForRegion (region) {
  return REGULATOR_BY_REGION[region] || null
}

/**
 * Find a member by id across every team and role.
 * v3 stores its signed-in user in session as { id, name, role, team }; this
 * looks the id back up in team-config so the extra fields on the member —
 * currently `region` — are available without duplicating them into session.
 *
 * @param {string} id e.g. "cs-cw-01"
 * @returns {object|null} the member object, or null if the id is unknown
 */
function findMemberById (id) {
  if (!id) return null

  var teams = Object.keys(teamConfig.teams)
  for (var i = 0; i < teams.length; i++) {
    var members = teamConfig.teams[teams[i]].members || {}
    var roles = Object.keys(members)
    for (var j = 0; j < roles.length; j++) {
      var found = members[roles[j]].find(function (m) { return m.id === id })
      if (found) return found
    }
  }

  return null
}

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
    var member = (config && config.members && config.members[role] && config.members[role][0]) || null
    var userName = member ? member.name : 'Unknown User'
    var memberId = member ? member.id : null
    var region = member ? member.region : null

    res.locals.currentUser = {
      team: team,
      role: role,
      teamLabel: teamLabel,
      roleLabel: roleLabel,
      userName: userName,
      memberId: memberId,
      region: region,
      organisation: organisationForRegion(region)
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
  organisationForRegion: organisationForRegion,
  findMemberById: findMemberById,
  requireRole: requireRole
}
