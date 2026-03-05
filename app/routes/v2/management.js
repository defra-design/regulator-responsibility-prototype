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
var { allocationKey, getMemberWorkload, autoDistribute } = require('../../lib/allocation')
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

    // Filter out actioned tasks (using composite key like dashboard.js)
    var actionedRefs = (req.session.data && req.session.data['v2-actioned-refs']) || []
    var pendingTasks = tasks.filter(function (t) {
      var key = allocationKey(t)
      return actionedRefs.indexOf(key) === -1
    })

    var currentUser = res.locals.currentUser

    // Group all pending tasks (team leads see everything)
    var result = groupTasks(pendingTasks)

    // Initialise allocations as empty object on first visit
    if (req.session.data['v2-allocations'] === undefined) {
      req.session.data['v2-allocations'] = {}
    }

    // Read real allocations from session
    var allocations = req.session.data['v2-allocations']

    // Check for proposed allocations (auto-distributed but unconfirmed)
    var proposedAllocations = (req.session.data && req.session.data['v2-proposed-allocations']) || {}
    var proposedCount = Object.keys(proposedAllocations).length

    // Build team workload summary using real allocations
    var teamWorkload = []
    var teamKeys = Object.keys(teamConfig.teams)
    var allUnallocated = []

    for (var i = 0; i < teamKeys.length; i++) {
      var teamKey = teamKeys[i]
      var config = teamConfig.teams[teamKey]
      var teamTasks = filterTasksForTeam(pendingTasks, teamKey)
      var caseworkers = (config.members && config.members.caseworker) || []

      // Get real workload counts from session allocations
      var workload = getMemberWorkload(req.session.data || {}, teamTasks)

      // Split into allocated and unallocated using real allocations
      var allocatedCount = 0
      var unallocatedTasks = []
      var memberIds = caseworkers.map(function (cw) { return cw.id })

      for (var t = 0; t < teamTasks.length; t++) {
        var key = allocationKey(teamTasks[t])
        var memberId = allocations[key]
        if (memberId && memberIds.indexOf(memberId) !== -1) {
          allocatedCount++
        } else {
          unallocatedTasks.push(teamTasks[t])
        }
      }

      // Build per-member workload breakdown from real data
      var memberWorkloadList = []
      for (var m = 0; m < caseworkers.length; m++) {
        var cwId = caseworkers[m].id
        var total = workload[cwId] || 0

        // Count by type for this member
        var byType = {}
        for (var bt = 0; bt < teamTasks.length; bt++) {
          var btKey = allocationKey(teamTasks[bt])
          if (allocations[btKey] === cwId) {
            var typeKey = teamTasks[bt].taskType
            byType[typeKey] = (byType[typeKey] || 0) + 1
          }
        }

        memberWorkloadList.push({
          name: caseworkers[m].name,
          id: cwId,
          total: total,
          byType: byType
        })
      }

      // Add team leads with zero workload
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
        allocatedCount: allocatedCount,
        unallocatedCount: unallocatedTasks.length,
        memberWorkload: memberWorkloadList
      })

      // Tag unallocated tasks with their team info
      for (var j = 0; j < unallocatedTasks.length; j++) {
        var unTask = Object.assign({}, unallocatedTasks[j])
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
      var allocationData = req.session.data['v2-allocation-success']
      banner = {
        type: allocationData.isReassignment ? 'reassignment' : 'allocation',
        memberName: allocationData.memberName,
        previousMemberName: allocationData.previousMemberName || null,
        taskRef: allocationData.taskRef
      }
      delete req.session.data['v2-allocation-success']
    } else if (req.session.data && req.session.data['v2-request-sent']) {
      banner = {
        type: 'request',
        taskRef: req.session.data['v2-request-sent'].taskRef
      }
      delete req.session.data['v2-request-sent']
    } else if (req.session.data && req.session.data['v2-distribute-success']) {
      banner = {
        type: 'distribute',
        count: req.session.data['v2-distribute-success'].count
      }
      delete req.session.data['v2-distribute-success']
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
      banner: banner,
      proposedCount: proposedCount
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
      var key = allocationKey(t)
      return actionedRefs.indexOf(key) === -1
    })

    var currentUser = res.locals.currentUser
    var result = groupTasks(pendingTasks)

    // Read real allocations from session
    var allocations = (req.session.data && req.session.data['v2-allocations']) || {}

    // Build team workload and unallocated tasks per team using real allocations
    var teamWorkload = []
    var unallocatedByTeam = {}
    var teamKeys = Object.keys(teamConfig.teams)

    for (var i = 0; i < teamKeys.length; i++) {
      var teamKey = teamKeys[i]
      var config = teamConfig.teams[teamKey]
      var teamTasks = filterTasksForTeam(pendingTasks, teamKey)
      var caseworkers = (config.members && config.members.caseworker) || []
      var memberIds = caseworkers.map(function (cw) { return cw.id })

      var allocatedCount = 0
      var unallocatedTasks = []
      for (var t = 0; t < teamTasks.length; t++) {
        var key = allocationKey(teamTasks[t])
        var memberId = allocations[key]
        if (memberId && memberIds.indexOf(memberId) !== -1) {
          allocatedCount++
        } else {
          unallocatedTasks.push(teamTasks[t])
        }
      }

      teamWorkload.push({
        teamKey: teamKey,
        teamLabel: config.label,
        totalTasks: teamTasks.length,
        allocatedCount: allocatedCount,
        unallocatedCount: unallocatedTasks.length
      })

      unallocatedByTeam[teamKey] = {
        teamLabel: config.label,
        tasks: unallocatedTasks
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
    var taskType = req.query.taskType
    var personId = req.query.personId
    var returnTo = req.query.returnTo
    if (!ref) return res.redirect('/v2/management')

    var submissions = loadSubmissions('v2')
    var tasks = buildTaskList(submissions)

    // Find task matching ref, taskType, and personId if provided
    var task = tasks.find(function (t) {
      if (t.refNumber !== ref) return false
      if (taskType && t.taskType !== taskType) return false
      if (personId && t.personId !== personId) return false
      return true
    })

    if (!task) return res.redirect('/v2/management')

    // Format submission date and time for display
    if (task.submissionDate) {
      task.submissionDateFormatted = task.submissionDate.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      })
    }
    if (task.submissionTime) {
      var timeParts = task.submissionTime.split(':')
      task.submissionTimeFormatted = timeParts[0] + ':' + timeParts[1]
      task.submissionDateFormatted = task.submissionTimeFormatted + ' on ' + task.submissionDateFormatted
    }

    // Get team members for allocation
    var currentUser = res.locals.currentUser
    var teamMembers = []
    if (currentUser && currentUser.team && teamConfig.teams[currentUser.team]) {
      teamMembers = teamConfig.teams[currentUser.team].members.caseworker || []
    }

    // Get real workload counts for team members
    var teamTasks = filterTasksForTeam(
      tasks.filter(function (t) {
        var actionedRefs = (req.session.data && req.session.data['v2-actioned-refs']) || []
        return actionedRefs.indexOf(allocationKey(t)) === -1
      }),
      currentUser.team
    )
    var memberWorkload = getMemberWorkload(req.session.data || {}, teamTasks)

    res.render('v2/management/allocation', {
      task: task,
      teamMembers: teamMembers,
      memberWorkload: memberWorkload,
      currentUser: currentUser,
      typeLabel: TYPE_LABELS[task.taskType] || task.taskType,
      returnTo: returnTo || ''
    })
  })

  router.post('/management/allocate', function (req, res) {
    var memberId = req.session.data['v2-allocate-to']
    var taskRef = req.session.data['v2-allocate-ref']
    var taskType = req.session.data['v2-allocate-type']
    var personId = req.session.data['v2-allocate-personId']
    var returnTo = req.session.data['v2-allocate-returnTo']

    // Build composite key
    var compositeKey = taskRef + ':' + taskType
    if (personId) compositeKey += ':' + personId

    // Check if this task was already allocated (reassignment vs fresh allocation)
    var allocations = req.session.data['v2-allocations'] || {}
    var previousMemberId = allocations[compositeKey] || null
    var isReassignment = previousMemberId && previousMemberId !== memberId

    // Persist real allocation
    allocations[compositeKey] = memberId
    req.session.data['v2-allocations'] = allocations

    // Also update proposed allocations if this was a reassignment from distribute-review
    var proposed = req.session.data['v2-proposed-allocations']
    if (proposed && proposed[compositeKey]) {
      proposed[compositeKey] = memberId
    }

    // Resolve member names and task details for banner
    var currentUser = res.locals.currentUser
    var memberName = memberId
    var previousMemberName = previousMemberId
    if (currentUser && currentUser.team && teamConfig.teams[currentUser.team]) {
      var caseworkers = teamConfig.teams[currentUser.team].members.caseworker || []
      for (var i = 0; i < caseworkers.length; i++) {
        if (caseworkers[i].id === memberId) {
          memberName = caseworkers[i].name
        }
        if (isReassignment && caseworkers[i].id === previousMemberId) {
          previousMemberName = caseworkers[i].name
        }
      }
    }

    // Resolve org name for banner
    var submissions = loadSubmissions('v2')
    var allTasks = buildTaskList(submissions)
    var allocatedTask = allTasks.find(function (t) {
      if (t.refNumber !== taskRef) return false
      if (taskType && t.taskType !== taskType) return false
      if (personId && t.personId !== personId) return false
      return true
    })
    var taskLabel = allocatedTask ? allocatedTask.orgName : taskRef

    if (isReassignment) {
      req.session.data['v2-allocation-success'] = {
        memberName: memberName,
        previousMemberName: previousMemberName,
        taskRef: taskLabel,
        isReassignment: true
      }
    } else {
      req.session.data['v2-allocation-success'] = {
        memberName: memberName,
        taskRef: taskLabel
      }
    }

    // Clean up form data
    delete req.session.data['v2-allocate-to']
    delete req.session.data['v2-allocate-ref']
    delete req.session.data['v2-allocate-type']
    delete req.session.data['v2-allocate-personId']
    delete req.session.data['v2-allocate-returnTo']

    // Redirect based on returnTo
    if (returnTo === 'distribute-review') {
      res.redirect('/v2/management/distribute-review')
    } else {
      res.redirect('/v2/management')
    }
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

    // Format submission date and time for display
    if (task.submissionDate) {
      task.submissionDateFormatted = task.submissionDate.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      })
    }
    if (task.submissionTime) {
      var timeParts = task.submissionTime.split(':')
      task.submissionTimeFormatted = timeParts[0] + ':' + timeParts[1]
      task.submissionDateFormatted = task.submissionTimeFormatted + ' on ' + task.submissionDateFormatted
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

    // Resolve org name for banner
    var submissions = loadSubmissions('v2')
    var allTasks = buildTaskList(submissions)
    var requestedTask = allTasks.find(function (t) { return t.refNumber === taskRef })
    var taskLabel = requestedTask ? requestedTask.orgName : taskRef

    req.session.data['v2-request-sent'] = {
      taskRef: taskLabel
    }

    // Clean up form data
    delete req.session.data['v2-request-reason']
    delete req.session.data['v2-request-ref']

    res.redirect('/v2/management')
  })

  // ------------------------------------------
  // Auto-distribute flow
  // ------------------------------------------

  router.post('/management/distribute', function (req, res) {
    res.redirect('/v2/management/distribute-settings')
  })

  router.get('/management/distribute-settings', function (req, res) {
    var submissions = loadSubmissions('v2')
    var tasks = buildTaskList(submissions)
    var actionedRefs = (req.session.data && req.session.data['v2-actioned-refs']) || []
    var pendingTasks = tasks.filter(function (t) {
      return actionedRefs.indexOf(allocationKey(t)) === -1
    })

    var currentUser = res.locals.currentUser
    var teamTasks = filterTasksForTeam(pendingTasks, currentUser.team)

    var allocations = req.session.data['v2-allocations'] || {}
    var teamMembers = teamConfig.teams[currentUser.team].members.caseworker || []
    var memberIds = teamMembers.map(function (m) { return m.id })

    var unallocatedTasks = teamTasks.filter(function (t) {
      var key = allocationKey(t)
      var mid = allocations[key]
      return !mid || memberIds.indexOf(mid) === -1
    })

    var workload = getMemberWorkload(req.session.data || {}, teamTasks)
    var maxAllocation = req.session.data['v2-max-allocation'] || teamConfig.defaultMaxAllocation || 15

    res.render('v2/management/distribute-settings', {
      currentUser: currentUser,
      teamMembers: teamMembers,
      memberWorkload: workload,
      unallocatedCount: unallocatedTasks.length,
      maxAllocation: maxAllocation
    })
  })

  router.post('/management/distribute-settings', function (req, res) {
    var method = req.session.data['v2-distribute-method']

    var submissions = loadSubmissions('v2')
    var tasks = buildTaskList(submissions)
    var actionedRefs = (req.session.data && req.session.data['v2-actioned-refs']) || []
    var pendingTasks = tasks.filter(function (t) {
      return actionedRefs.indexOf(allocationKey(t)) === -1
    })

    var currentUser = res.locals.currentUser
    var teamTasks = filterTasksForTeam(pendingTasks, currentUser.team)

    var allocations = req.session.data['v2-allocations'] || {}
    var teamMembers = teamConfig.teams[currentUser.team].members.caseworker || []
    var memberIds = teamMembers.map(function (m) { return m.id })

    // Sort unallocated tasks oldest first
    var unallocatedTasks = teamTasks.filter(function (t) {
      var key = allocationKey(t)
      var mid = allocations[key]
      return !mid || memberIds.indexOf(mid) === -1
    })
    unallocatedTasks.sort(function (a, b) {
      var dateA = a.submissionDate ? a.submissionDate.getTime() : 0
      var dateB = b.submissionDate ? b.submissionDate.getTime() : 0
      return dateA - dateB
    })

    var workload = getMemberWorkload(req.session.data || {}, teamTasks)

    if (method === 'custom') {
      // Build proposed allocations from per-member custom counts
      var proposed = {}
      var taskIndex = 0
      for (var m = 0; m < teamMembers.length; m++) {
        var memberId = teamMembers[m].id
        var count = parseInt(req.session.data['v2-custom-count-' + memberId], 10) || 0
        var assigned = 0
        while (assigned < count && taskIndex < unallocatedTasks.length) {
          var key = allocationKey(unallocatedTasks[taskIndex])
          proposed[key] = memberId
          taskIndex++
          assigned++
        }
      }
      req.session.data['v2-proposed-allocations'] = proposed
    } else {
      // Evenly distribute with max cap
      var maxCap = parseInt(req.session.data['v2-max-allocation'], 10)
      if (isNaN(maxCap) || maxCap < 1) maxCap = 999
      var proposed = autoDistribute(unallocatedTasks, workload, teamMembers, maxCap, currentUser.team)
      req.session.data['v2-proposed-allocations'] = proposed
    }

    // Clean up form data
    delete req.session.data['v2-distribute-method']
    for (var c = 0; c < teamMembers.length; c++) {
      delete req.session.data['v2-custom-count-' + teamMembers[c].id]
    }

    res.redirect('/v2/management/distribute-review')
  })

  router.get('/management/distribute-review', function (req, res) {
    var proposed = (req.session.data && req.session.data['v2-proposed-allocations']) || {}
    var proposedKeys = Object.keys(proposed)

    if (proposedKeys.length === 0) {
      return res.redirect('/v2/management')
    }

    var currentUser = res.locals.currentUser
    var teamMembers = teamConfig.teams[currentUser.team].members.caseworker || []

    // Get real workload for current totals
    var submissions = loadSubmissions('v2')
    var tasks = buildTaskList(submissions)
    var actionedRefs = (req.session.data && req.session.data['v2-actioned-refs']) || []
    var pendingTasks = tasks.filter(function (t) {
      return actionedRefs.indexOf(allocationKey(t)) === -1
    })
    var teamTasks = filterTasksForTeam(pendingTasks, currentUser.team)
    var workload = getMemberWorkload(req.session.data || {}, teamTasks)

    // Group proposed by member, resolve task details
    var memberProposed = {}
    for (var i = 0; i < teamMembers.length; i++) {
      memberProposed[teamMembers[i].id] = {
        name: teamMembers[i].name,
        id: teamMembers[i].id,
        currentCount: workload[teamMembers[i].id] || 0,
        proposedTasks: []
      }
    }

    // Build task lookup from all tasks for detail resolution
    var taskLookup = {}
    for (var t = 0; t < tasks.length; t++) {
      taskLookup[allocationKey(tasks[t])] = tasks[t]
    }

    for (var k = 0; k < proposedKeys.length; k++) {
      var taskKeyStr = proposedKeys[k]
      var memberId = proposed[taskKeyStr]
      var task = taskLookup[taskKeyStr]

      if (memberProposed[memberId] && task) {
        // Format submission date and time for display
        var formattedDate = ''
        var formattedTime = ''
        if (task.submissionDate) {
          formattedDate = task.submissionDate.toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          })
        }
        if (task.submissionTime) {
          var tp = task.submissionTime.split(':')
          formattedTime = tp[0] + ':' + tp[1]
        }

        memberProposed[memberId].proposedTasks.push({
          orgName: task.orgName,
          taskType: task.taskType,
          refNumber: task.refNumber,
          personId: task.personId || '',
          typeLabel: TYPE_LABELS[task.taskType] || task.taskType,
          submissionDateFormatted: formattedDate,
          submissionTimeFormatted: formattedTime
        })
      }
    }

    // Convert to array, only include members with proposed tasks
    var memberList = []
    for (var j = 0; j < teamMembers.length; j++) {
      var mp = memberProposed[teamMembers[j].id]
      if (mp.proposedTasks.length > 0) {
        mp.proposedTotal = mp.currentCount + mp.proposedTasks.length
        memberList.push(mp)
      }
    }

    // Count remaining unallocated (tasks not proposed and not allocated)
    var allocations = req.session.data['v2-allocations'] || {}
    var memberIdsArr = teamMembers.map(function (m) { return m.id })
    var remainingUnallocated = 0
    for (var u = 0; u < teamTasks.length; u++) {
      var uKey = allocationKey(teamTasks[u])
      var uMid = allocations[uKey]
      var isAllocated = uMid && memberIdsArr.indexOf(uMid) !== -1
      var isProposed = proposed[uKey] !== undefined
      if (!isAllocated && !isProposed) {
        remainingUnallocated++
      }
    }

    res.render('v2/management/distribute-review', {
      currentUser: currentUser,
      memberList: memberList,
      totalProposed: proposedKeys.length,
      totalMembers: memberList.length,
      remainingUnallocated: remainingUnallocated
    })
  })

  router.post('/management/distribute-confirm', function (req, res) {
    var proposed = req.session.data['v2-proposed-allocations'] || {}
    var allocations = req.session.data['v2-allocations'] || {}
    Object.assign(allocations, proposed)
    req.session.data['v2-allocations'] = allocations
    delete req.session.data['v2-proposed-allocations']

    var count = Object.keys(proposed).length
    req.session.data['v2-distribute-success'] = { count: count }
    res.redirect('/v2/management')
  })

  router.get('/management/distribute-cancel', function (req, res) {
    delete req.session.data['v2-proposed-allocations']
    res.redirect('/v2/management')
  })
}

module.exports = { registerManagementRoutes }
