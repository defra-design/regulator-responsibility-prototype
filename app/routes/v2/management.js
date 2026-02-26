// ============================================
// MANAGEMENT VIEW ROUTE HANDLER
// ============================================
//
// Provides the Team Lead management view with task overview
// across all workstreams, allocation interface, and cross-team
// allocation request queue.
//
// Exports: registerManagementRoutes(router)
//
// ============================================

var { loadSubmissions } = require('../../data/data-loader')
var { buildTaskList } = require('../../lib/case-management')
var { groupTasks } = require('./dashboard')
var { filterTasksForTeam } = require('../../lib/rbac')
var teamConfig = require('../../data/team-config.json')

// Detail page URL mapping by task type
var DETAIL_URLS = {
  'registration': '/v2/organisation',
  'packaging-data': '/v2/organisation',
  'approved-person': '/v2/organisation',
  'org-details': '/v2/organisation'
}

// Type labels for display
var TYPE_LABELS = {
  'registration': 'Registration',
  'packaging-data': 'Packaging data',
  'approved-person': 'Approved person',
  'org-details': 'Organisation details'
}

/**
 * Determine which team a task belongs to based on its type and typeLabel.
 *
 * @param {object} task - Task object
 * @returns {string|null} Team key or null
 */
function getTaskTeam (task) {
  var teams = teamConfig.teams
  for (var teamKey in teams) {
    var config = teams[teamKey]
    if (config.taskTypes.indexOf(task.taskType) === -1) continue

    // For enrolment team, no org type filter
    if (config.orgTypeFilter === null) return teamKey

    // For compliance-schemes: typeLabel must start with "Compliance scheme"
    if (config.orgTypeFilter === 'compliance-scheme') {
      if (task.typeLabel && task.typeLabel.indexOf('Compliance scheme') === 0) return teamKey
    }

    // For direct-producers: typeLabel must NOT start with "Compliance scheme"
    if (config.orgTypeFilter === 'producer') {
      if (!task.typeLabel || task.typeLabel.indexOf('Compliance scheme') !== 0) return teamKey
    }
  }
  return null
}

/**
 * Simulate allocation by assigning tasks deterministically.
 * Tasks at index 0,3,6... allocated to first caseworker,
 * 1,4,7... to second, rest unallocated.
 *
 * @param {object[]} tasks - Array of tasks
 * @param {object[]} caseworkers - Array of caseworker objects with name and id
 * @returns {object} { allocated: [...], unallocated: [...] }
 */
function simulateAllocation (tasks, caseworkers) {
  var allocated = []
  var unallocated = []

  for (var i = 0; i < tasks.length; i++) {
    if (caseworkers.length > 0 && i % 3 < caseworkers.length) {
      var task = Object.assign({}, tasks[i])
      task.allocatedTo = caseworkers[i % 3].name
      allocated.push(task)
    } else {
      unallocated.push(tasks[i])
    }
  }

  return { allocated: allocated, unallocated: unallocated }
}

/**
 * Build hardcoded cross-team allocation requests for prototype.
 *
 * @returns {object[]} Array of request objects
 */
function buildAllocationRequests () {
  return [
    {
      description: "Registration - Acme Ltd be assigned to your team",
      from: "Rachel Adams (Compliance Schemes)",
      date: "20 Feb 2026",
      status: "Pending",
      statusColour: "yellow"
    },
    {
      description: "Packaging data - GreenPack Solutions be reviewed by Enrolment",
      from: "Mark Wilson (Direct Producers)",
      date: "18 Feb 2026",
      status: "Pending",
      statusColour: "yellow"
    },
    {
      description: "Approved person - BioPlastics UK be reassigned",
      from: "Karen Hughes (Enrolment)",
      date: "15 Feb 2026",
      status: "Accepted",
      statusColour: "green"
    }
  ]
}

/**
 * Register management routes on the v2 router.
 *
 * @param {object} router - Express router instance
 */
function registerManagementRoutes (router) {

  // ------------------------------------------
  // Management overview
  // ------------------------------------------

  router.get('/management', function (req, res) {
    var submissions = loadSubmissions('v2')
    var tasks = buildTaskList(submissions)

    // Filter out actioned tasks
    var actionedRefs = (req.session.data && req.session.data['v2-actioned-refs']) || []
    var pendingTasks = tasks.filter(function (t) {
      return actionedRefs.indexOf(t.refNumber) === -1
    })

    var currentUser = res.locals.currentUser

    // Group all pending tasks (team leads see everything)
    var result = groupTasks(pendingTasks)

    // Build team workload summary
    var teamWorkload = []
    var teamKeys = Object.keys(teamConfig.teams)
    var allUnallocated = []

    for (var i = 0; i < teamKeys.length; i++) {
      var teamKey = teamKeys[i]
      var config = teamConfig.teams[teamKey]
      var teamTasks = filterTasksForTeam(pendingTasks, teamKey)
      var caseworkers = (config.members && config.members.caseworker) || []
      var allocation = simulateAllocation(teamTasks, caseworkers)

      // Build per-member workload breakdown
      var memberWorkload = {}
      for (var m = 0; m < caseworkers.length; m++) {
        memberWorkload[caseworkers[m].name] = {
          name: caseworkers[m].name,
          id: caseworkers[m].id,
          total: 0,
          byType: {}
        }
      }
      for (var a = 0; a < allocation.allocated.length; a++) {
        var allocTask = allocation.allocated[a]
        if (memberWorkload[allocTask.allocatedTo]) {
          memberWorkload[allocTask.allocatedTo].total++
          var typeKey = allocTask.taskType
          if (!memberWorkload[allocTask.allocatedTo].byType[typeKey]) {
            memberWorkload[allocTask.allocatedTo].byType[typeKey] = 0
          }
          memberWorkload[allocTask.allocatedTo].byType[typeKey]++
        }
      }

      // Convert to array preserving caseworker order, then add team leads
      var memberWorkloadList = caseworkers.map(function (cw) {
        return memberWorkload[cw.name] || { name: cw.name, id: cw.id, total: 0, byType: {} }
      })
      var teamLeads = (config.members && config.members['team-lead']) || []
      for (var tl = 0; tl < teamLeads.length; tl++) {
        memberWorkloadList.push({
          name: teamLeads[tl].name,
          id: teamLeads[tl].id,
          role: 'Team Lead',
          total: 0,
          byType: {}
        })
      }

      teamWorkload.push({
        teamKey: teamKey,
        teamLabel: config.label,
        totalTasks: teamTasks.length,
        allocatedCount: allocation.allocated.length,
        unallocatedCount: allocation.unallocated.length,
        memberWorkload: memberWorkloadList
      })

      // Tag unallocated tasks with their team info
      // Use a seeded hash to pseudo-randomly mark ~25% as "Queried"
      for (var j = 0; j < allocation.unallocated.length; j++) {
        var unTask = Object.assign({}, allocation.unallocated[j])
        unTask.belongsToTeam = teamKey
        unTask.belongsToTeamLabel = config.label
        // Format submission date and time for display
        if (unTask.submissionDate) {
          unTask.submissionDateFormatted = unTask.submissionDate.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          })
        }
        if (unTask.submissionTime) {
          var timeParts = unTask.submissionTime.split(':')
          unTask.submissionTimeFormatted = timeParts[0] + ':' + timeParts[1]
        }
        // Simple hash from refNumber characters to get a stable pseudo-random value
        var hash = 0
        var ref = unTask.refNumber || ''
        for (var c = 0; c < ref.length; c++) {
          hash = ((hash << 5) - hash) + ref.charCodeAt(c)
          hash = hash & hash
        }
        if (Math.abs(hash) % 4 === 0) {
          unTask.status = 'Queried'
        }
        allUnallocated.push(unTask)
      }
    }

    // Sort unallocated tasks by submission date, oldest first
    allUnallocated.sort(function (a, b) {
      var dateA = a.submissionDate ? a.submissionDate.getTime() : 0
      var dateB = b.submissionDate ? b.submissionDate.getTime() : 0
      return dateA - dateB
    })

    var allocationRequests = buildAllocationRequests()

    // Check for success banners
    var banner = null
    if (req.session.data && req.session.data['v2-allocation-success']) {
      banner = {
        type: 'allocation',
        memberName: req.session.data['v2-allocation-success'].memberName,
        taskRef: req.session.data['v2-allocation-success'].taskRef
      }
      delete req.session.data['v2-allocation-success']
    } else if (req.session.data && req.session.data['v2-request-sent']) {
      banner = {
        type: 'request',
        taskRef: req.session.data['v2-request-sent'].taskRef
      }
      delete req.session.data['v2-request-sent']
    }

    // Get team members for current user's team (for allocation)
    var currentTeamMembers = []
    if (currentUser && currentUser.team && teamConfig.teams[currentUser.team]) {
      var currentTeamConfig = teamConfig.teams[currentUser.team]
      currentTeamMembers = (currentTeamConfig.members && currentTeamConfig.members.caseworker) || []
    }

    res.render('v2/management/overview', {
      grouped: result.grouped,
      typeCounts: result.typeCounts,
      totalCount: result.totalCount,
      currentUser: currentUser,
      teamWorkload: teamWorkload,
      allUnallocated: allUnallocated,
      allocationRequests: allocationRequests,
      currentTeamMembers: currentTeamMembers,
      banner: banner
    })
  })

  // ------------------------------------------
  // Management overview experiment (alternative layout)
  // ------------------------------------------

  router.get('/management/experiment', function (req, res) {
    var submissions = loadSubmissions('v2')
    var tasks = buildTaskList(submissions)

    var actionedRefs = (req.session.data && req.session.data['v2-actioned-refs']) || []
    var pendingTasks = tasks.filter(function (t) {
      return actionedRefs.indexOf(t.refNumber) === -1
    })

    var currentUser = res.locals.currentUser
    var result = groupTasks(pendingTasks)

    // Build team workload and unallocated tasks per team
    var teamWorkload = []
    var unallocatedByTeam = {}
    var teamKeys = Object.keys(teamConfig.teams)

    for (var i = 0; i < teamKeys.length; i++) {
      var teamKey = teamKeys[i]
      var config = teamConfig.teams[teamKey]
      var teamTasks = filterTasksForTeam(pendingTasks, teamKey)
      var caseworkers = (config.members && config.members.caseworker) || []
      var allocation = simulateAllocation(teamTasks, caseworkers)

      teamWorkload.push({
        teamKey: teamKey,
        teamLabel: config.label,
        totalTasks: teamTasks.length,
        allocatedCount: allocation.allocated.length,
        unallocatedCount: allocation.unallocated.length
      })

      unallocatedByTeam[teamKey] = {
        teamLabel: config.label,
        tasks: allocation.unallocated
      }
    }

    var allocationRequests = buildAllocationRequests()

    res.render('v2/management/overview_experiment', {
      grouped: result.grouped,
      typeCounts: result.typeCounts,
      totalCount: result.totalCount,
      currentUser: currentUser,
      teamWorkload: teamWorkload,
      unallocatedByTeam: unallocatedByTeam,
      allocationRequests: allocationRequests
    })
  })

  // ------------------------------------------
  // Allocate task
  // ------------------------------------------

  router.get('/management/allocate', function (req, res) {
    var ref = req.query.ref
    if (!ref) return res.redirect('/v2/management')

    var submissions = loadSubmissions('v2')
    var tasks = buildTaskList(submissions)
    var task = tasks.find(function (t) { return t.refNumber === ref })

    if (!task) return res.redirect('/v2/management')

    // Format submission date for display
    if (task.submissionDate) {
      task.submissionDateFormatted = task.submissionDate.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      })
    }

    // Get team members for allocation
    var currentUser = res.locals.currentUser
    var teamMembers = []
    if (currentUser && currentUser.team && teamConfig.teams[currentUser.team]) {
      teamMembers = teamConfig.teams[currentUser.team].members.caseworker || []
    }

    res.render('v2/management/allocation', {
      task: task,
      teamMembers: teamMembers,
      currentUser: currentUser,
      typeLabel: TYPE_LABELS[task.taskType] || task.taskType
    })
  })

  router.post('/management/allocate', function (req, res) {
    var memberName = req.session.data['v2-allocate-to']
    var taskRef = req.session.data['v2-allocate-ref']

    req.session.data['v2-allocation-success'] = {
      memberName: memberName,
      taskRef: taskRef
    }

    // Clean up form data
    delete req.session.data['v2-allocate-to']
    delete req.session.data['v2-allocate-ref']

    res.redirect('/v2/management')
  })

  // ------------------------------------------
  // Request cross-team allocation
  // ------------------------------------------

  router.get('/management/request-allocation', function (req, res) {
    var ref = req.query.ref
    if (!ref) return res.redirect('/v2/management')

    var submissions = loadSubmissions('v2')
    var tasks = buildTaskList(submissions)
    var task = tasks.find(function (t) { return t.refNumber === ref })

    if (!task) return res.redirect('/v2/management')

    // Format submission date for display
    if (task.submissionDate) {
      task.submissionDateFormatted = task.submissionDate.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      })
    }

    // Determine which team this task belongs to
    var taskTeam = getTaskTeam(task)
    var taskTeamLabel = taskTeam && teamConfig.teams[taskTeam] ? teamConfig.teams[taskTeam].label : 'Unknown team'

    var currentUser = res.locals.currentUser

    res.render('v2/management/requests', {
      task: task,
      taskTeamLabel: taskTeamLabel,
      currentUser: currentUser,
      typeLabel: TYPE_LABELS[task.taskType] || task.taskType
    })
  })

  router.post('/management/request-allocation', function (req, res) {
    var taskRef = req.session.data['v2-request-ref']

    req.session.data['v2-request-sent'] = {
      taskRef: taskRef
    }

    // Clean up form data
    delete req.session.data['v2-request-reason']
    delete req.session.data['v2-request-ref']

    res.redirect('/v2/management')
  })
}

module.exports = { registerManagementRoutes }
