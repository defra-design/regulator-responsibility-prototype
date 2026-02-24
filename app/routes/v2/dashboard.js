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

const { loadSubmissions } = require('../../data/data-loader')
const { buildTaskList, groupTasksByOrg } = require('../../lib/case-management')

// Labels for each task type
const TYPE_LABELS = {
  'registration': 'Registrations',
  'packaging-data': 'Packaging data',
  'approved-person': 'Approved persons',
  'org-details': 'Organisation details'
}

// Submission categories for registration and packaging-data tabs
const SUBMISSION_CATEGORIES = ['direct-producer', 'compliance-scheme', 'mid-year-changes']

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
  var categoryCounters = { 'registration': 0, 'packaging-data': 0 }

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i]

    // Format submissionDate for display
    if (task.submissionDate) {
      task.submissionDateFormatted = task.submissionDate.toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      })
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

    // Assign submission category for registration and packaging-data
    if (type === 'registration' || type === 'packaging-data') {
      var catIndex = categoryCounters[type] % SUBMISSION_CATEGORIES.length
      var category = SUBMISSION_CATEGORIES[catIndex]
      task.submissionCategory = category
      categoryCounters[type]++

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
    const result = groupTasks(tasks)

    // TODO: Phase 5 will make userName dynamic based on logged-in user
    const userName = 'Sarah'

    // Search functionality
    const searchTerm = (req.query.search || '').trim()
    var searchResults = null

    if (searchTerm) {
      const orgMap = groupTasksByOrg(tasks)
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

    res.render('v2/dashboard', {
      grouped: result.grouped,
      totalCount: result.totalCount,
      typeCounts: result.typeCounts,
      groupCount: result.groupCount,
      userName: userName,
      searchTerm: searchTerm,
      searchResults: searchResults
    })
  })

  // ------------------------------------------
  // Organisation view route
  // ------------------------------------------

  router.get('/organisation', function (req, res) {
    const orgId = req.query.orgId
    if (!orgId) return res.redirect('/v2/dashboard')

    const submissions = loadSubmissions('v2')
    const tasks = buildTaskList(submissions)
    const orgTasks = tasks.filter(function (t) { return t.orgId === orgId })

    if (orgTasks.length === 0) return res.redirect('/v2/dashboard')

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

    // Group by type
    var byType = {}
    for (var j = 0; j < orgTasks.length; j++) {
      var t = orgTasks[j]
      if (!byType[t.taskType]) {
        byType[t.taskType] = []
      }
      byType[t.taskType].push(t)
    }

    var org = {
      orgId: orgTasks[0].orgId,
      orgName: orgTasks[0].orgName,
      typeLabel: orgTasks[0].typeLabel
    }

    res.render('v2/organisation', {
      org: org,
      byType: byType,
      taskCount: orgTasks.length
    })
  })

  // ------------------------------------------
  // Detail page routes for each task type
  // ------------------------------------------

  router.get('/registration/details', function (req, res) {
    const ref = req.query.ref
    const from = req.query.from
    const fromOrgId = req.query.orgId
    if (!ref) return res.redirect('/v2/dashboard')

    const submissions = loadSubmissions('v2')
    const tasks = buildTaskList(submissions)
    const task = tasks.find(function (t) { return t.refNumber === ref && t.taskType === 'registration' })

    if (!task) return res.redirect('/v2/dashboard')

    // Find raw submission for additional detail fields
    const submission = submissions.find(function (s) { return s.refNumber === ref })

    res.render('v2/registration/details', { task: task, submission: submission, from: from, fromOrgId: fromOrgId })
  })

  router.get('/packaging-data/details', function (req, res) {
    const ref = req.query.ref
    const from = req.query.from
    const fromOrgId = req.query.orgId
    if (!ref) return res.redirect('/v2/dashboard')

    const submissions = loadSubmissions('v2')
    const tasks = buildTaskList(submissions)
    const task = tasks.find(function (t) { return t.refNumber === ref && t.taskType === 'packaging-data' })

    if (!task) return res.redirect('/v2/dashboard')

    // Find raw submission for additional detail fields
    const submission = submissions.find(function (s) { return s.refNumber === ref })

    res.render('v2/packaging-data/details', { task: task, submission: submission, from: from, fromOrgId: fromOrgId })
  })

  router.get('/approved-person/details', function (req, res) {
    const ref = req.query.ref
    const personId = req.query.personId
    const from = req.query.from
    const fromOrgId = req.query.orgId
    if (!ref) return res.redirect('/v2/dashboard')

    const submissions = loadSubmissions('v2')
    const tasks = buildTaskList(submissions)
    const task = tasks.find(function (t) {
      if (t.refNumber !== ref || t.taskType !== 'approved-person') return false
      if (personId) return t.personId === personId
      return true
    })

    if (!task) return res.redirect('/v2/dashboard')

    // Find raw submission for additional detail fields
    const submission = submissions.find(function (s) { return s.refNumber === ref })

    // Find the specific person object from the submission
    var person = null
    if (submission && submission.persons) {
      person = submission.persons.find(function (p) { return p.id === (personId || task.personId) })
    }

    res.render('v2/approved-person/details', { task: task, submission: submission, person: person, from: from, fromOrgId: fromOrgId })
  })

  router.get('/org-details/details', function (req, res) {
    const ref = req.query.ref
    const from = req.query.from
    const fromOrgId = req.query.orgId
    if (!ref) return res.redirect('/v2/dashboard')

    const submissions = loadSubmissions('v2')
    const tasks = buildTaskList(submissions)
    const task = tasks.find(function (t) { return t.refNumber === ref && t.taskType === 'org-details' })

    if (!task) return res.redirect('/v2/dashboard')

    // Find raw submission for additional detail fields
    const submission = submissions.find(function (s) { return s.refNumber === ref })

    res.render('v2/org-details/details', { task: task, submission: submission, from: from, fromOrgId: fromOrgId })
  })
}

module.exports = { registerDashboardRoutes, groupTasks }
