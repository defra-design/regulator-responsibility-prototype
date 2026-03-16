// ============================================
// DASHBOARD ROUTE HANDLER
// ============================================
//
// Provides the main dashboard page for v2 case management.
// Groups tasks by type, calculates summary counts, and
// renders the dashboard template.
//
// Exports: registerDashboardRoutes(router), groupTasks(tasks)
//
// ============================================

const path = require('path')
const { loadSubmissions } = require('../../data/data-loader')
const { buildTaskList, groupTasksByOrg } = require('../../lib/case-management')
const { filterTasksForTeam } = require('../../lib/rbac')
const { allocationKey, getAllocation, getMemberIdForUser, getMemberWorkload, setAllocation, removeAllocation, initSeedAllocations, autoDistribute } = require('../../lib/allocation')
const previousSubmissionsData = require('../../data/previous-submissions.json')
const notesData = require('../../data/notes.json')
const { getCompanyProfile, getCompanyOfficers } = require('../../lib/companies-house')
const { validateSubmission } = require('../../lib/person-validator')
const { getObligationSummary, getOrgObligationsList, getOrgObligations, filterPrnOrgsForTeam } = require('../../lib/prn-obligations')
const teamConfig = require('../../data/team-config.json')
const slaConfig = require('../../data/sla-config.json')

/**
 * Build a composite key for a task (ref:taskType:personId).
 * Must match the key format used in actions.js setActionFlags.
 */
function taskKey (t) {
  var key = t.refNumber + ':' + t.taskType
  if (t.personId) key += ':' + t.personId
  return key
}

// Labels for each task type
const TYPE_LABELS = {
  'registration': 'Registration submissions',
  'packaging-data': 'Packaging data submissions',
  'approved-person': 'Approved and delegated person applications',
  'org-details': 'Manage organisation details',
  'prn-evidence': 'PRN obligations'
}

/**
 * Format a Companies House officer name from "SURNAME, Forename" to "Forename Surname".
 *
 * @param {string} chName - Officer name in CH format
 * @returns {string} Readable name
 */
function formatOfficerName (chName) {
  if (!chName) return ''
  var parts = chName.split(',')
  if (parts.length < 2) return chName
  var surname = parts[0].trim()
  var forename = parts[1].trim()
  surname = surname.charAt(0).toUpperCase() + surname.slice(1).toLowerCase()
  return forename + ' ' + surname
}

/**
 * Group a flat, already-sorted array of tasks by taskType,
 * then sub-group by priority tier (approved-person, org-details)
 * or submission category (registration, packaging-data) for tab display.
 * Preserves sort order within each group.
 *
 * Also formats each task's submissionDate to a display string.
 *
 * @param {object[]} tasks - Sorted array of task objects from buildTaskList()
 * @returns {object} { grouped, totalCount, typeCounts, groupCount }
 */
function groupTasks (tasks) {
  const grouped = {}
  const typeCounts = {}

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i]

    // Format submissionDate for display (include time if available)
    if (task.submissionDate) {
      var dateStr = task.submissionDate.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      })
      if (task.submissionTime) {
        var timeParts = task.submissionTime.split(':')
        task.submissionDateFormatted = timeParts[0] + ':' + timeParts[1] + ' on ' + dateStr
      } else {
        task.submissionDateFormatted = dateStr
      }
    } else {
      task.submissionDateFormatted = 'Date not available'
    }

    const type = task.taskType

    if (!grouped[type]) {
      grouped[type] = {
        label: TYPE_LABELS[type] || type,
        tasks: [],
        byTier: {},
        byCategory: {}
      }
      typeCounts[type] = 0
    }

    grouped[type].tasks.push(task)
    typeCounts[type]++

    // Sub-group by priority tier (for approved-person and org-details)
    var tier = task.priority.tier
    if (!grouped[type].byTier[tier]) {
      grouped[type].byTier[tier] = []
    }
    grouped[type].byTier[tier].push(task)

    // Assign submission category based on typeLabel
    if (type === 'registration' || type === 'packaging-data') {
      var category
      if (task.typeLabel && task.typeLabel.indexOf('Compliance scheme') === 0) {
        category = 'compliance-scheme'
      } else {
        category = 'direct-producer'
      }
      task.submissionCategory = category

      if (!grouped[type].byCategory[category]) {
        grouped[type].byCategory[category] = []
      }
      grouped[type].byCategory[category].push(task)
    }
  }

  return {
    grouped: grouped,
    totalCount: tasks.length,
    typeCounts: typeCounts,
    groupCount: Object.keys(grouped).length
  }
}

/**
 * Register dashboard routes on the v2 router.
 *
 * @param {object} router - Express router instance
 */
function registerDashboardRoutes (router) {
  router.get('/dashboard', function (req, res) {
    const submissions = loadSubmissions('v2')
    const tasks = buildTaskList(submissions)

    // Filter out actioned tasks and separate queried tasks
    var actionedRefs = (req.session.data && req.session.data['v2-actioned-refs']) || []
    var queriedRefs = (req.session.data && req.session.data['v2-queried-refs']) || []
    var pendingTasks = tasks.filter(function (t) {
      var key = taskKey(t)
      return actionedRefs.indexOf(key) === -1 && queriedRefs.indexOf(key) === -1
    })
    var queriedTasks = tasks.filter(function (t) {
      return queriedRefs.indexOf(taskKey(t)) !== -1
    })

    // Apply team filter for caseworkers; team leads see all
    var currentUser = res.locals.currentUser
    if (currentUser && currentUser.role === 'caseworker') {
      pendingTasks = filterTasksForTeam(pendingTasks, currentUser.team)
      queriedTasks = filterTasksForTeam(queriedTasks, currentUser.team)
    }

    // Allocation: split tasks for caseworkers into myTasks and unallocatedTasks
    var myTasks = []
    var unallocatedTasks = []
    var myTypeCounts = {}

    if (currentUser && currentUser.role === 'caseworker') {
      // Seed allocations on first visit so caseworker workqueue is pre-populated
      // Enrolment team starts with no allocations — team lead allocates or caseworkers self-assign
      if (req.session.data['v2-allocations'] === undefined) {
        // Initialise empty allocations map — team lead allocates or caseworkers self-assign
        req.session.data['v2-allocations'] = {}
      }

      var memberId = currentUser.memberId
      for (var i = 0; i < pendingTasks.length; i++) {
        var allocatedTo = getAllocation(req.session.data, pendingTasks[i])
        if (allocatedTo === memberId) {
          myTasks.push(pendingTasks[i])
          var tt = pendingTasks[i].taskType
          myTypeCounts[tt] = (myTypeCounts[tt] || 0) + 1
        } else if (!allocatedTo) {
          // Format submission date for unallocated tasks (not processed by groupTasks)
          var task = pendingTasks[i]
          if (task.submissionDate) {
            var dateStr = task.submissionDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
            if (task.submissionTime) {
              var timeParts = task.submissionTime.split(':')
              task.submissionDateFormatted = timeParts[0] + ':' + timeParts[1] + ' on ' + dateStr
            } else {
              task.submissionDateFormatted = dateStr
            }
          } else {
            task.submissionDateFormatted = 'Date not available'
          }
          unallocatedTasks.push(task)
        }
      }
    }

    // For caseworkers, filter queried tasks to only show their allocated ones
    var myQueriedTasks = []
    if (currentUser && currentUser.role === 'caseworker') {
      var memberId = currentUser.memberId
      for (var q = 0; q < queriedTasks.length; q++) {
        var allocatedToQ = getAllocation(req.session.data, queriedTasks[q])
        if (allocatedToQ === memberId) {
          myQueriedTasks.push(queriedTasks[q])
        }
      }
    } else {
      myQueriedTasks = queriedTasks
    }

    // Format dates on queried tasks
    for (var qd = 0; qd < myQueriedTasks.length; qd++) {
      var qt = myQueriedTasks[qd]
      if (qt.submissionDate) {
        var qDateStr = qt.submissionDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
        if (qt.submissionTime) {
          var qTimeParts = qt.submissionTime.split(':')
          qt.submissionDateFormatted = qTimeParts[0] + ':' + qTimeParts[1] + ' on ' + qDateStr
        } else {
          qt.submissionDateFormatted = qDateStr
        }
      } else {
        qt.submissionDateFormatted = 'Date not available'
      }
    }

    const result = groupTasks(currentUser && currentUser.role === 'caseworker' ? myTasks : pendingTasks)

    // Dynamic userName from session-based role selection
    const userName = currentUser ? currentUser.userName : 'Sarah Sheridan'

    // Read and clear self-assign success banner
    var selfAssignBanner = false
    if (req.session.data && req.session.data['v2-self-assign-success']) {
      selfAssignBanner = true
      delete req.session.data['v2-self-assign-success']
    }

    // Read and clear unassign success banner
    var unassignBanner = false
    if (req.session.data && req.session.data['v2-unassign-success']) {
      unassignBanner = true
      delete req.session.data['v2-unassign-success']
    }

    // Read and clear PRN assign success banner
    var prnAssignBanner = req.session.data['v2-prn-assign-success'] || false
    delete req.session.data['v2-prn-assign-success']
    var prnDistributeBanner = req.session.data['v2-prn-distribute-success'] || false
    var prnDistributeCount = req.session.data['v2-prn-distribute-count'] || 0
    delete req.session.data['v2-prn-distribute-success']
    delete req.session.data['v2-prn-distribute-count']

    // Get team members for PRN assign dropdown (team lead only, non-enrolment)
    var prnTeamMembers = []
    if (currentUser && currentUser.role === 'team-lead' && currentUser.team !== 'enrolment') {
      prnTeamMembers = (teamConfig.teams[currentUser.team] && teamConfig.teams[currentUser.team].members && teamConfig.teams[currentUser.team].members.caseworker) || []
    }

    // Active view for caseworker sub-navigation (allocated or unallocated)
    var activeView = req.query.view || 'allocated'

    // Search functionality
    const searchTerm = (req.query.search || '').trim()
    var searchResults = null
    var searchAllTeams = (req.query['search-all-teams'] === 'yes') ? 'yes' : ''

    if (searchTerm) {
      // For caseworkers, filter search results by team unless searching all teams
      var searchableTasks = pendingTasks
      if (currentUser && currentUser.role === 'caseworker' && searchAllTeams === 'yes') {
        // Re-derive unfiltered pending tasks for cross-team search
        searchableTasks = tasks.filter(function (t) {
          var key = taskKey(t)
          return actionedRefs.indexOf(key) === -1 && queriedRefs.indexOf(key) === -1
        })
      }

      const orgMap = groupTasksByOrg(searchableTasks)
      const term = searchTerm.toLowerCase()
      searchResults = Object.values(orgMap).filter(function (org) {
        if (org.orgName.toLowerCase().includes(term)) return true
        if (org.orgId.toLowerCase().includes(term)) return true
        // Check if any task's refNumber matches
        for (var i = 0; i < org.tasks.length; i++) {
          if (org.tasks[i].refNumber && org.tasks[i].refNumber.toLowerCase().includes(term)) {
            return true
          }
        }
        return false
      })
    }

    // PRN obligation data (skip for enrolment team)
    var prnSummary = null
    var prnOrgs = []

    if (!currentUser || currentUser.team !== 'enrolment') {
      prnSummary = getObligationSummary(new Date())
      prnOrgs = getOrgObligationsList(new Date())

      // Filter for caseworker's team
      if (currentUser && currentUser.role === 'caseworker') {
        prnOrgs = filterPrnOrgsForTeam(prnOrgs, currentUser.team)
      }

      // Enrich PRN orgs with chase status
      var chaseHistory = req.session.data['v2-chase-history'] || {}
      prnOrgs.forEach(function (org) {
        org.hasBeenChased = !!(chaseHistory[org.orgId] && chaseHistory[org.orgId].length > 0)
        if (org.hasBeenChased) {
          org.lastChase = chaseHistory[org.orgId][chaseHistory[org.orgId].length - 1]
        }
      })

      // Apply chase filter
      var chaseFilter = req.query['chase-filter'] || 'all'
      if (chaseFilter === 'chased') {
        prnOrgs = prnOrgs.filter(function (o) { return o.hasBeenChased === true })
      } else if (chaseFilter === 'not-chased') {
        prnOrgs = prnOrgs.filter(function (o) { return o.hasBeenChased === false })
      }
    }

    // Read and clear chase banner
    var chaseBanner = req.session.data['v2-chase-banner'] || false
    if (chaseBanner) {
      delete req.session.data['v2-chase-banner']
    }
    var chaseUndo = req.session.data['v2-chase-undo'] || false

    res.render('v2/dashboard', {
      grouped: result.grouped,
      totalCount: result.totalCount,
      typeCounts: result.typeCounts,
      groupCount: result.groupCount,
      userName: userName,
      searchTerm: searchTerm,
      searchResults: searchResults,
      searchAllTeams: searchAllTeams,
      currentUser: currentUser,
      myTasks: myTasks,
      unallocatedTasks: unallocatedTasks,
      myTypeCounts: myTypeCounts,
      queriedTasks: myQueriedTasks,
      selfAssignBanner: selfAssignBanner,
      unassignBanner: unassignBanner,
      activeView: activeView,
      prnSummary: prnSummary,
      prnOrgs: prnOrgs,
      prnAssignBanner: prnAssignBanner,
      prnDistributeBanner: prnDistributeBanner,
      prnDistributeCount: prnDistributeCount,
      prnTeamMembers: prnTeamMembers,
      chaseBanner: chaseBanner,
      chaseUndo: chaseUndo,
      chaseFilter: chaseFilter || 'all'
    })
  })

  // ------------------------------------------
  // Self-assign route
  // ------------------------------------------

  router.post('/self-assign', function (req, res) {
    var rawKeys = req.body['task-key']
    var currentUser = res.locals.currentUser
    if (!rawKeys || !currentUser || !currentUser.memberId) {
      // No tasks selected or no user — redirect back to unallocated view
      return res.redirect('/v2/dashboard?view=unallocated')
    }

    // Normalise to array (single checkbox sends string, multiple sends array)
    var taskKeys = Array.isArray(rawKeys) ? rawKeys : [rawKeys]

    // Ensure allocations map exists
    if (!req.session.data['v2-allocations']) {
      req.session.data['v2-allocations'] = {}
    }

    // Assign all selected tasks
    for (var j = 0; j < taskKeys.length; j++) {
      setAllocation(req.session.data, taskKeys[j], currentUser.memberId)
    }

    if (taskKeys.length > 0) {
      req.session.data['v2-self-assign-success'] = true
    }

    // Clear auto-stored form fields to prevent session pollution
    delete req.session.data['task-key']
    delete req.session.data['from-org']
    delete req.session.data['from-page']

    // Redirect back to org page if self-assigned from there
    var fromOrg = req.body['from-org']
    if (fromOrg) {
      var fromPage = req.body['from-page']
      var validVariants = ['organisation--v2', 'organisation--tabbed_experiment']
      if (fromPage && validVariants.indexOf(fromPage) !== -1) {
        res.redirect('/v2/' + fromPage + '?orgId=' + fromOrg)
      } else {
        res.redirect('/v2/organisation?orgId=' + fromOrg)
      }
    } else {
      // Redirect to allocated view to show the newly assigned tasks
      res.redirect('/v2/dashboard?view=allocated')
    }
  })

  // ------------------------------------------
  // Unassign routes
  // ------------------------------------------

  router.get('/unassign', function (req, res) {
    var ref = req.query.ref
    var taskType = req.query.taskType
    var orgId = req.query.orgId
    var personId = req.query.personId
    if (!ref || !taskType || !orgId) return res.redirect('/v2/dashboard')

    var currentUser = res.locals.currentUser
    if (!currentUser || !currentUser.memberId) return res.redirect('/v2/dashboard')

    // Find the task
    var submissions = loadSubmissions('v2')
    var tasks = buildTaskList(submissions)
    var task = tasks.find(function (t) {
      if (t.refNumber !== ref || t.taskType !== taskType) return false
      if (taskType === 'approved-person' && personId) return t.personId === personId
      return true
    })

    // Validate from-page against allowlist
    var fromPage = req.query['from-page']
    var validVariants = ['organisation--v2', 'organisation--tabbed_experiment']
    if (fromPage && validVariants.indexOf(fromPage) === -1) {
      fromPage = null
    }

    if (!task) {
      var taskRedirect = fromPage ? '/v2/' + fromPage + '?orgId=' + orgId : '/v2/organisation?orgId=' + orgId
      return res.redirect(taskRedirect)
    }

    // Verify task is allocated to current user
    var allocated = getAllocation(req.session.data, task)
    if (allocated !== currentUser.memberId) {
      var allocRedirect = fromPage ? '/v2/' + fromPage + '?orgId=' + orgId : '/v2/organisation?orgId=' + orgId
      return res.redirect(allocRedirect)
    }

    var taskKeyValue = allocationKey(task)
    var taskTypeLabels = {
      'registration': 'Registration submission',
      'packaging-data': 'Packaging data submission',
      'approved-person': 'Approved person application',
      'org-details': 'Organisation details change'
    }

    // Track where the user came from (dashboard or org page)
    var from = req.query.from || ''

    res.render('v2/unassign', {
      ref: ref,
      taskType: taskType,
      taskKey: taskKeyValue,
      orgId: orgId,
      orgName: task.orgName,
      taskTypeLabel: taskTypeLabels[taskType] || taskType,
      fromPage: fromPage || '',
      from: from
    })
  })

  router.post('/unassign', function (req, res) {
    var taskKeyValue = req.body['task-key']
    var orgId = req.body['org-id']
    if (!taskKeyValue || !orgId) return res.redirect('/v2/dashboard')

    var currentUser = res.locals.currentUser
    if (!currentUser || !currentUser.memberId) return res.redirect('/v2/dashboard')

    // Remove the allocation
    removeAllocation(req.session.data, taskKeyValue)

    // Clear auto-stored form fields to prevent session pollution
    delete req.session.data['task-key']
    delete req.session.data['org-id']
    delete req.session.data['from-page']
    delete req.session.data['from']

    req.session.data['v2-unassign-success'] = true

    // If user came from the dashboard, always return there
    var from = req.body['from']
    if (from === 'dashboard') {
      return res.redirect('/v2/dashboard')
    }

    // Determine redirect: check if user still has tasks for this org
    var allocations = req.session.data['v2-allocations'] || {}
    var memberId = currentUser.memberId
    var remainingForOrg = 0

    // Load tasks to check which allocations belong to this org
    var submissions = loadSubmissions('v2')
    var tasks = buildTaskList(submissions)
    var actionedRefs = (req.session.data && req.session.data['v2-actioned-refs']) || []

    for (var i = 0; i < tasks.length; i++) {
      var t = tasks[i]
      if (t.orgId !== orgId) continue
      var key = allocationKey(t)
      if (actionedRefs.indexOf(key) !== -1) continue
      if (allocations[key] === memberId) {
        remainingForOrg++
      }
    }

    // Validate from-page against allowlist
    var fromPage = req.body['from-page']
    var validVariants = ['organisation--v2', 'organisation--tabbed_experiment']
    if (fromPage && validVariants.indexOf(fromPage) === -1) {
      fromPage = null
    }

    if (remainingForOrg > 0) {
      if (fromPage) {
        res.redirect('/v2/' + fromPage + '?orgId=' + orgId)
      } else {
        res.redirect('/v2/organisation?orgId=' + orgId)
      }
    } else {
      res.redirect('/v2/dashboard')
    }
  })

  // ------------------------------------------
  // PRN assign route (team lead: single org)
  // ------------------------------------------

  router.post('/prn-assign', function (req, res) {
    var orgId = req.body['prn-org-id']
    var memberId = req.body['prn-assign-to']
    var refNumber = req.body['prn-ref-number']

    if (!orgId || !memberId || !refNumber) {
      return res.redirect('/v2/dashboard#prn-obligations')
    }

    var taskKey = refNumber + ':prn-evidence'
    setAllocation(req.session.data, taskKey, memberId)

    // Clean up form data
    delete req.session.data['prn-org-id']
    delete req.session.data['prn-assign-to']
    delete req.session.data['prn-ref-number']

    // Set success banner flag
    req.session.data['v2-prn-assign-success'] = true
    res.redirect('/v2/dashboard#prn-obligations')
  })

  // ------------------------------------------
  // PRN auto-distribute route (team lead: bulk red RAG)
  // ------------------------------------------

  router.post('/prn-auto-distribute', function (req, res) {
    // Get current user's team
    var currentUser = res.locals.currentUser
    if (!currentUser || currentUser.role !== 'team-lead') {
      return res.redirect('/v2/dashboard')
    }

    // Get all red PRN orgs (auto-distribute is red only, per CONTEXT.md)
    var allPrnOrgs = getOrgObligationsList(new Date())
    var teamPrnOrgs = filterPrnOrgsForTeam(allPrnOrgs, currentUser.team)
    var redOrgs = teamPrnOrgs.filter(function (o) { return o.worstStatus === 'red' })

    if (redOrgs.length === 0) {
      return res.redirect('/v2/dashboard#prn-obligations')
    }

    // Get team members (caseworkers only)
    var teamKey = currentUser.team
    var members = (teamConfig.teams[teamKey] && teamConfig.teams[teamKey].members && teamConfig.teams[teamKey].members.caseworker) || []

    if (members.length === 0) {
      return res.redirect('/v2/dashboard#prn-obligations')
    }

    // Shape red orgs as task-like objects for autoDistribute compatibility
    var taskLikeOrgs = redOrgs.map(function (org) {
      return {
        refNumber: org.refNumber,
        taskType: 'prn-evidence',
        orgId: org.orgId,
        orgName: org.orgName
      }
    })

    // Build current workload from existing allocations
    var allocations = req.session.data['v2-allocations'] || {}
    var workload = {}
    for (var i = 0; i < members.length; i++) {
      workload[members[i].id] = 0
    }
    // Count existing PRN allocations per member
    for (var key in allocations) {
      if (key.indexOf(':prn-evidence') !== -1) {
        var mid = allocations[key]
        if (workload[mid] !== undefined) {
          workload[mid]++
        }
      }
    }

    // Use autoDistribute with no max cap (999)
    var proposed = autoDistribute(taskLikeOrgs, workload, members, 999, teamKey)

    // Apply all proposed allocations
    for (var proposedKey in proposed) {
      setAllocation(req.session.data, proposedKey, proposed[proposedKey])
    }

    // Set success banner flag with count
    req.session.data['v2-prn-distribute-success'] = true
    req.session.data['v2-prn-distribute-count'] = Object.keys(proposed).length

    res.redirect('/v2/dashboard#prn-obligations')
  })

  // ------------------------------------------
  // Organisation view route
  // ------------------------------------------

  router.get(['/organisation', '/organisation--v2', '/organisation--tabbed_experiment', '/organisation-OLD'], async function (req, res) {
    const orgId = req.query.orgId || '123456'
    if (!req.query.orgId && req.path.indexOf('_experiment') === -1 && req.path.indexOf('organisation-OLD') === -1) return res.redirect('/v2/dashboard')

    const submissions = loadSubmissions('v2')
    const tasks = buildTaskList(submissions)
    const allOrgTasks = tasks.filter(function (t) { return t.orgId === orgId })

    if (allOrgTasks.length === 0) return res.redirect('/v2/dashboard')

    // Filter out actioned tasks (but keep queried tasks)
    var actionedRefs = (req.session.data && req.session.data['v2-actioned-refs']) || []
    var queriedRefs = (req.session.data && req.session.data['v2-queried-refs']) || []
    var orgTasks = allOrgTasks.filter(function (t) {
      return actionedRefs.indexOf(taskKey(t)) === -1
    })

    // Apply team filter for caseworkers; team leads see all task types
    var currentUser = res.locals.currentUser
    if (currentUser && currentUser.role === 'caseworker') {
      orgTasks = filterTasksForTeam(orgTasks, currentUser.team)
    }

    // Check for action banner session flags
    var actionBanner = null
    if (req.session.data && req.session.data['v2-action-ref']) {
      actionBanner = {
        ref: req.session.data['v2-action-ref'],
        type: req.session.data['v2-action-type'],
        orgName: req.session.data['v2-action-orgName'],
        taskLabel: req.session.data['v2-action-taskType']
      }
      // Clear immediately after reading
      delete req.session.data['v2-action-ref']
      delete req.session.data['v2-action-type']
      delete req.session.data['v2-action-orgName']
      delete req.session.data['v2-action-taskType']
    }

    // Check if undo is available for this approval
    var undoAvailable = false
    var undoData = req.session.data['v2-undo-data']
    if (actionBanner && actionBanner.type === 'approved' && undoData) {
      undoAvailable = true
      actionBanner.undoTaskType = undoData.taskType
    }

    // Check for remove banner session flag
    var removeBanner = null
    if (req.session.data && req.session.data['v2-remove-banner']) {
      removeBanner = req.session.data['v2-remove-banner']
      delete req.session.data['v2-remove-banner']
    }

    // Check for self-assign success banner (when self-assigned from org page)
    var selfAssignBanner = false
    if (req.session.data && req.session.data['v2-self-assign-success']) {
      selfAssignBanner = true
      delete req.session.data['v2-self-assign-success']
    }

    // Check for unassign success banner
    var unassignBanner = false
    if (req.session.data && req.session.data['v2-unassign-success']) {
      unassignBanner = true
      delete req.session.data['v2-unassign-success']
    }

    // Check for undo success banner
    var undoSuccessBanner = false
    if (req.session.data && req.session.data['v2-undo-success']) {
      undoSuccessBanner = true
      delete req.session.data['v2-undo-success']
    }

    // Load previous submissions early so we can check before redirecting
    var previousSubmissions = (previousSubmissionsData[orgId] || []).slice()
    var actionedSubmissions = (req.session.data && req.session.data['v2-actioned-submissions']) || []
    for (var a = 0; a < actionedSubmissions.length; a++) {
      if (actionedSubmissions[a].orgId === orgId) {
        previousSubmissions.unshift(actionedSubmissions[a])
      }
    }

    // If all tasks for this org have been actioned or filtered out, redirect to dashboard
    // (unless we have a banner to show or previous submissions to display)
    if (orgTasks.length === 0 && !actionBanner && !removeBanner && previousSubmissions.length === 0) {
      return res.redirect('/v2/dashboard')
    }

    // Format submission dates for display
    for (var i = 0; i < orgTasks.length; i++) {
      var task = orgTasks[i]
      if (task.submissionDate) {
        task.submissionDateFormatted = task.submissionDate.toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        })
      } else {
        task.submissionDateFormatted = 'Date not available'
      }
    }

    // Mark queried tasks and tasks allocated to current caseworker
    for (var m = 0; m < orgTasks.length; m++) {
      orgTasks[m].isQueried = (queriedRefs.indexOf(taskKey(orgTasks[m])) !== -1)
      if (currentUser && currentUser.role === 'caseworker' && currentUser.memberId) {
        var allocatedTo = getAllocation(req.session.data, orgTasks[m])
        orgTasks[m].isMyTask = (allocatedTo === currentUser.memberId)
      }
    }

    // Group by type — for caseworkers, split into assigned (myTasks) and unassigned
    var byType = {}
    var unassignedByType = {}
    for (var j = 0; j < orgTasks.length; j++) {
      var t = orgTasks[j]
      if (currentUser && currentUser.role === 'caseworker' && !t.isMyTask) {
        // Unassigned task for caseworker view
        if (!unassignedByType[t.taskType]) {
          unassignedByType[t.taskType] = []
        }
        unassignedByType[t.taskType].push(t)
      } else {
        if (!byType[t.taskType]) {
          byType[t.taskType] = []
        }
        byType[t.taskType].push(t)
      }
    }

    // Build submission and person lookups for inline detail display
    var submissionsByRef = {}
    var personsByTaskKey = {}
    for (var k = 0; k < orgTasks.length; k++) {
      var task = orgTasks[k]
      var sub = submissions.find(function (s) { return s.refNumber === task.refNumber })
      if (sub) {
        // Generate packaging data filename if not present
        if (task.taskType === 'packaging-data' && !sub.packagingDataFile && sub.SubmissionPeriod && sub.year && sub.orgId) {
          var periodFormatted = sub.SubmissionPeriod
            .replace(/\s+/g, '-')
            .replace(/to/g, '-')
            .toLowerCase()
          sub.packagingDataFile = sub.year + '-' + periodFormatted + '-pom' + sub.orgId + '.csv'
        }
        submissionsByRef[task.refNumber] = sub
        if (task.taskType === 'approved-person' && sub.persons) {
          var person = sub.persons.find(function (p) { return p.id === task.personId })
          if (person) {
            personsByTaskKey[task.refNumber + '-' + task.personId] = person
          }
        }
      }
    }

    // Derive org type label from the submission type array for consistency
    var firstSub = submissions.find(function (s) { return s.orgId === orgId })
    var orgTypeLabel = 'Not provided'
    if (firstSub && firstSub.type) {
      if (firstSub.type.indexOf('compliance-scheme') !== -1) {
        orgTypeLabel = 'Compliance scheme'
      } else if (firstSub.type.indexOf('producer') !== -1) {
        orgTypeLabel = 'Direct producer'
      }
    }
    // Collect unique accepted persons for this org (deduplicate by person id)
    // Only accepted persons appear in the People section; pending ones show as tasks
    var removedPersons = req.session.data['v2-removed-persons'] || []
    var seenPersonIds = {}
    var orgPersons = []
    for (var p = 0; p < submissions.length; p++) {
      if (submissions[p].orgId === orgId && Array.isArray(submissions[p].persons)) {
        for (var q = 0; q < submissions[p].persons.length; q++) {
          var person = submissions[p].persons[q]
          if (person.id && !seenPersonIds[person.id] && person.applicationStatus === 'Accepted' && removedPersons.indexOf(person.id) === -1) {
            seenPersonIds[person.id] = true
            orgPersons.push(person)
          }
        }
      }
    }

    // Count accepted approved persons (for conditional Remove button)
    var approvedPersonCount = 0
    for (var r = 0; r < orgPersons.length; r++) {
      if (orgPersons[r].type === 'Approved person') {
        approvedPersonCount++
      }
    }

    // Companies House validation for approved-person tasks
    var validationResult = null
    var formattedOfficers = []

    var hasApprovedPersonTasks = byType['approved-person'] && byType['approved-person'].length > 0
    var companyNumber = firstSub ? firstSub.companiesHouseNumber : null

    if (hasApprovedPersonTasks && companyNumber) {
      try {
        var cachedResults = req.session.data['v2-validation-results'] || {}

        if (cachedResults[orgId]) {
          // Cache hit
          validationResult = cachedResults[orgId].validation
          formattedOfficers = cachedResults[orgId].officers
        } else {
          // Cache miss — fetch from CH API
          var profileResult = await getCompanyProfile(companyNumber)
          var officersResult = await getCompanyOfficers(companyNumber)

          validationResult = validateSubmission(firstSub, profileResult, officersResult)

          // Format officers for template display
          var rawOfficers = (officersResult.success && officersResult.data && officersResult.data.officers) ? officersResult.data.officers : []
          for (var fo = 0; fo < rawOfficers.length; fo++) {
            formattedOfficers.push({
              formattedName: formatOfficerName(rawOfficers[fo].name),
              role: rawOfficers[fo].role,
              appointedOn: rawOfficers[fo].appointedOn
            })
          }

          // Cache both validation result and formatted officers
          if (!req.session.data['v2-validation-results']) {
            req.session.data['v2-validation-results'] = {}
          }
          req.session.data['v2-validation-results'][orgId] = {
            validation: validationResult,
            officers: formattedOfficers
          }
        }

        // Add formattedMatchedName to each personResult for template use
        if (validationResult && validationResult.personResults) {
          for (var pr = 0; pr < validationResult.personResults.length; pr++) {
            if (validationResult.personResults[pr].matchedOfficer) {
              validationResult.personResults[pr].formattedMatchedName =
                formatOfficerName(validationResult.personResults[pr].matchedOfficer.name)
            }
          }
        }
      } catch (validationErr) {
        // Validation failed — page still renders without validation data
        console.error('Companies House validation error:', validationErr.message)
        validationResult = null
        formattedOfficers = []
      }
    }

    var org = {
      orgId: allOrgTasks[0].orgId,
      orgName: allOrgTasks[0].orgName,
      typeLabel: orgTypeLabel,
      registeredAddress: firstSub ? firstSub.registeredAddress : null,
      companiesHouseNumber: firstSub ? firstSub.companiesHouseNumber : null
    }

    // Load notes for this org
    var staticNotes = notesData[orgId] || []
    var sessionNotes = (req.session.data && req.session.data['v2-session-notes'] || []).filter(function (n) { return n.orgId === orgId })
    var allNotes = staticNotes.concat(sessionNotes)
    // Sort newest first
    allNotes.sort(function (a, b) {
      if (a.date !== b.date) return b.date.localeCompare(a.date)
      return (b.time || '').localeCompare(a.time || '')
    })

    // Check for note success banner
    var noteBanner = req.session.data && req.session.data['v2-note-banner']
    if (noteBanner) {
      delete req.session.data['v2-note-banner']
    }

    // PRN obligation data for organisation
    var orgObligations = getOrgObligations(orgId, new Date())

    // Chase data for organisation
    var orgChaseHistoryData = (req.session.data['v2-chase-history'] && req.session.data['v2-chase-history'][orgId]) || []
    var orgHasBeenChased = orgChaseHistoryData.length > 0
    var orgLastChase = orgHasBeenChased ? orgChaseHistoryData[orgChaseHistoryData.length - 1] : null

    // Read and clear chase banner for org page
    var orgChaseBanner = req.session.data['v2-chase-banner'] || false
    if (orgChaseBanner) {
      delete req.session.data['v2-chase-banner']
    }
    var orgChaseUndo = req.session.data['v2-chase-undo'] || false

    // Compute deadline info from sla-config
    var prnConfig = slaConfig.prnBased
    var obligationYear = parseInt(prnConfig.obligationYear)
    var deadlineMonth = parseInt(prnConfig.deadline.split('-')[0])
    var deadlineDay = parseInt(prnConfig.deadline.split('-')[1])
    var deadlineDate = new Date(obligationYear + 1, deadlineMonth - 1, deadlineDay)
    var now = new Date()
    var daysRemaining = Math.max(0, Math.ceil((deadlineDate - now) / (1000 * 60 * 60 * 24)))
    var prnDeadline = {
      year: prnConfig.obligationYear,
      dateFormatted: deadlineDay + ' January ' + (obligationYear + 1),
      daysRemaining: daysRemaining
    }

    var template = 'v2/organisation'
    if (req.path.indexOf('organisation--tabbed_experiment') !== -1) template = 'v2/organisation--tabbed_experiment'
    else if (req.path.indexOf('organisation--v2') !== -1) template = 'v2/organisation--v2'
    else if (req.path.indexOf('organisation-OLD') !== -1) template = 'v2/organisation-OLD'

    res.render(template, {
      org: org,
      byType: byType,
      unassignedByType: unassignedByType,
      submissionsByRef: submissionsByRef,
      personsByTaskKey: personsByTaskKey,
      orgPersons: orgPersons,
      approvedPersonCount: approvedPersonCount,
      taskCount: orgTasks.length,
      actionBanner: actionBanner,
      removeBanner: removeBanner,
      unassignBanner: unassignBanner,
      selfAssignBanner: selfAssignBanner,
      undoAvailable: undoAvailable,
      undoSuccessBanner: undoSuccessBanner,
      activeTab: req.query.tab || null,
      activeSection: req.query.section || 'submissions',
      previousSubmissions: previousSubmissions,
      validationResult: validationResult,
      formattedOfficers: formattedOfficers,
      notes: allNotes,
      noteBanner: noteBanner,
      orgObligations: orgObligations,
      prnDeadline: prnDeadline,
      orgChaseHistory: orgChaseHistoryData,
      hasBeenChased: orgHasBeenChased,
      lastChase: orgLastChase,
      chaseBanner: orgChaseBanner,
      chaseUndo: orgChaseUndo
    })
  })

  // ------------------------------------------
  // Previous submission detail page
  // ------------------------------------------

  router.get('/previous-submission', function (req, res) {
    var orgId = req.query.orgId
    var submissionId = req.query.id
    if (!orgId || !submissionId) return res.redirect('/v2/dashboard')

    // Check static data first, then session-actioned submissions
    var orgPreviousSubmissions = previousSubmissionsData[orgId] || []
    var submission = orgPreviousSubmissions.find(function (s) { return s.id === submissionId })
    if (!submission) {
      var actionedSubmissions = (req.session.data && req.session.data['v2-actioned-submissions']) || []
      submission = actionedSubmissions.find(function (s) { return s.id === submissionId && s.orgId === orgId })
    }
    if (!submission) return res.redirect('/v2/organisation?orgId=' + orgId)

    // Get org name from submissions data
    var submissions = loadSubmissions('v2')
    var firstSub = submissions.find(function (s) { return s.orgId === orgId })
    var orgName = firstSub ? firstSub.orgName : 'Unknown organisation'

    res.render('v2/previous-submission', {
      submission: submission,
      orgId: orgId,
      orgName: orgName
    })
  })

  // ------------------------------------------
  // Chase routes
  // ------------------------------------------

  router.get('/chase', function (req, res) {
    var orgId = req.query.orgId
    var from = req.query.from || 'dashboard'
    if (!orgId) return res.redirect('/v2/dashboard#prn-obligations')

    var orgObligations = getOrgObligations(orgId, new Date())
    if (!orgObligations) return res.redirect('/v2/dashboard#prn-obligations')

    // Filter to red/amber materials only
    var materials = orgObligations.materials.filter(function (m) {
      return m.status === 'red' || m.status === 'amber'
    })

    res.render('v2/chase/chase', {
      orgId: orgId,
      orgName: orgObligations.orgName,
      materials: materials,
      from: from
    })
  })

  router.post('/chase', function (req, res) {
    var orgId = req.body['chase-org-id']
    var orgName = req.body['chase-org-name']
    var from = req.body['chase-from'] || 'dashboard'
    var reason = req.body['chase-reason']
    var message = req.body['chase-message']

    // Format current date
    var now = new Date()
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    var dateFormatted = now.getDate() + ' ' + months[now.getMonth()] + ' ' + now.getFullYear()

    var currentUser = res.locals.currentUser
    var userName = currentUser ? currentUser.userName : 'Caseworker'

    var chaseRecord = {
      orgId: orgId,
      orgName: orgName,
      date: dateFormatted,
      user: userName,
      reason: reason,
      message: message
    }

    // Store in session keyed by orgId
    if (!req.session.data['v2-chase-history']) {
      req.session.data['v2-chase-history'] = {}
    }
    if (!req.session.data['v2-chase-history'][orgId]) {
      req.session.data['v2-chase-history'][orgId] = []
    }
    req.session.data['v2-chase-history'][orgId].push(chaseRecord)

    // Set undo data
    req.session.data['v2-chase-undo'] = { orgId: orgId }

    // Set banner data
    req.session.data['v2-chase-banner'] = { orgName: orgName, count: 1 }

    // Clean up auto-stored form fields
    delete req.session.data['chase-org-id']
    delete req.session.data['chase-org-name']
    delete req.session.data['chase-from']
    delete req.session.data['chase-reason']
    delete req.session.data['chase-message']

    if (from === 'org') {
      res.redirect('/v2/organisation?orgId=' + orgId + '&section=obligations')
    } else {
      res.redirect('/v2/dashboard#prn-obligations')
    }
  })

  router.get('/chase-undo', function (req, res) {
    var undoData = req.session.data['v2-chase-undo']
    if (undoData) {
      var chaseHistory = req.session.data['v2-chase-history'] || {}

      if (undoData.orgId) {
        // Single chase undo
        if (chaseHistory[undoData.orgId] && chaseHistory[undoData.orgId].length > 0) {
          chaseHistory[undoData.orgId].pop()
          // Clean up empty arrays
          if (chaseHistory[undoData.orgId].length === 0) {
            delete chaseHistory[undoData.orgId]
          }
        }
      } else if (undoData.orgIds) {
        // Bulk chase undo (for Plan 02)
        for (var i = 0; i < undoData.orgIds.length; i++) {
          var oid = undoData.orgIds[i]
          if (chaseHistory[oid] && chaseHistory[oid].length > 0) {
            chaseHistory[oid].pop()
            if (chaseHistory[oid].length === 0) {
              delete chaseHistory[oid]
            }
          }
        }
      }

      delete req.session.data['v2-chase-undo']
    }
    delete req.session.data['v2-chase-banner']

    res.redirect('/v2/dashboard#prn-obligations')
  })

  router.get('/chase-history', function (req, res) {
    var orgId = req.query.orgId
    if (!orgId) return res.redirect('/v2/dashboard')

    var chaseHistory = (req.session.data['v2-chase-history'] && req.session.data['v2-chase-history'][orgId]) || []
    // Reverse so newest first
    var reversed = chaseHistory.slice().reverse()

    var orgObligations = getOrgObligations(orgId, new Date())
    var orgName = orgObligations ? orgObligations.orgName : 'Unknown organisation'

    res.render('v2/chase/chase-history', {
      orgId: orgId,
      orgName: orgName,
      chaseHistory: reversed
    })
  })

  // ------------------------------------------
  // Bulk chase routes
  // ------------------------------------------

  router.post('/chase-bulk-select', function (req, res) {
    var selected = req.body['chase-select']
    if (!selected) return res.redirect('/v2/dashboard#prn-obligations')
    // Normalise to array (single checkbox submits as string)
    if (typeof selected === 'string') selected = [selected]
    if (selected.length === 0) return res.redirect('/v2/dashboard#prn-obligations')

    req.session.data['v2-chase-pending'] = selected
    // Clean up auto-stored form field
    delete req.session.data['chase-select']
    res.redirect('/v2/chase/bulk-review')
  })

  router.get('/chase-all-red', function (req, res) {
    var currentUser = res.locals.currentUser
    var prnOrgs = getOrgObligationsList(new Date())

    // Filter for team lead's team
    if (currentUser) {
      prnOrgs = filterPrnOrgsForTeam(prnOrgs, currentUser.team)
    }

    // Filter to red orgs only
    var redOrgs = prnOrgs.filter(function (o) { return o.worstStatus === 'red' })

    // Exclude already-chased orgs
    var chaseHistory = req.session.data['v2-chase-history'] || {}
    var unchasedRed = redOrgs.filter(function (o) {
      return !(chaseHistory[o.orgId] && chaseHistory[o.orgId].length > 0)
    })

    if (unchasedRed.length === 0) {
      return res.redirect('/v2/dashboard#prn-obligations')
    }

    var orgIds = unchasedRed.map(function (o) { return o.orgId })
    req.session.data['v2-chase-pending'] = orgIds
    res.redirect('/v2/chase/bulk-review')
  })

  router.get('/chase/bulk-review', function (req, res) {
    var pending = req.session.data['v2-chase-pending']
    if (!pending || pending.length === 0) return res.redirect('/v2/dashboard#prn-obligations')
    if (typeof pending === 'string') pending = [pending]

    var allOrgs = getOrgObligationsList(new Date())
    var selectedOrgs = allOrgs.filter(function (o) {
      return pending.indexOf(o.orgId) !== -1
    })

    res.render('v2/chase/bulk-review', {
      selectedOrgs: selectedOrgs
    })
  })

  router.get('/chase/bulk-chase', function (req, res) {
    var pending = req.session.data['v2-chase-pending']
    if (!pending || pending.length === 0) return res.redirect('/v2/dashboard#prn-obligations')
    if (typeof pending === 'string') pending = [pending]

    res.render('v2/chase/bulk-chase', {
      count: pending.length
    })
  })

  router.post('/chase-bulk', function (req, res) {
    var pending = req.session.data['v2-chase-pending']
    if (!pending || pending.length === 0) return res.redirect('/v2/dashboard#prn-obligations')
    if (typeof pending === 'string') pending = [pending]

    var reason = req.body['chase-reason']
    var message = req.body['chase-message']

    // Format current date
    var now = new Date()
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    var dateFormatted = now.getDate() + ' ' + months[now.getMonth()] + ' ' + now.getFullYear()

    var currentUser = res.locals.currentUser
    var userName = currentUser ? currentUser.userName : 'Team lead'

    // Build org name lookup
    var allOrgs = getOrgObligationsList(new Date())
    var orgNameMap = {}
    allOrgs.forEach(function (o) { orgNameMap[o.orgId] = o.orgName })

    // Initialise chase history if needed
    if (!req.session.data['v2-chase-history']) {
      req.session.data['v2-chase-history'] = {}
    }

    // Create chase record for each selected org
    for (var i = 0; i < pending.length; i++) {
      var orgId = pending[i]
      var chaseRecord = {
        orgId: orgId,
        orgName: orgNameMap[orgId] || 'Unknown',
        date: dateFormatted,
        user: userName,
        reason: reason,
        message: message
      }
      if (!req.session.data['v2-chase-history'][orgId]) {
        req.session.data['v2-chase-history'][orgId] = []
      }
      req.session.data['v2-chase-history'][orgId].push(chaseRecord)
    }

    // Set undo data for bulk
    req.session.data['v2-chase-undo'] = { orgIds: pending }

    // Set banner data
    req.session.data['v2-chase-banner'] = { orgName: pending.length + ' organisations', count: pending.length }

    // Clean up
    delete req.session.data['v2-chase-pending']
    delete req.session.data['chase-select']
    delete req.session.data['chase-reason']
    delete req.session.data['chase-message']

    res.redirect('/v2/dashboard#prn-obligations')
  })

  // ------------------------------------------
  // Detail page routes — redirect to org view
  // ------------------------------------------

  var detailTypes = ['registration', 'packaging-data', 'approved-person', 'org-details']
  detailTypes.forEach(function (type) {
    router.get('/' + type + '/details', function (req, res) {
      const ref = req.query.ref
      if (!ref) return res.redirect('/v2/dashboard')

      const submissions = loadSubmissions('v2')
      const tasks = buildTaskList(submissions)
      const task = tasks.find(function (t) { return t.refNumber === ref && t.taskType === type })

      if (!task) return res.redirect('/v2/dashboard')

      res.redirect('/v2/organisation?orgId=' + task.orgId)
    })
  })
}

module.exports = { registerDashboardRoutes, groupTasks }
