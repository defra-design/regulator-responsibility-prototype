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
const { buildTaskList } = require('../../lib/case-management')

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
    const submissions = loadSubmissions('v2').slice(0, 10)
    const tasks = buildTaskList(submissions)
    const result = groupTasks(tasks)

    // TODO: Phase 5 will make userName dynamic based on logged-in user
    const userName = 'Sarah'

    res.render('v2/dashboard', {
      grouped: result.grouped,
      totalCount: result.totalCount,
      typeCounts: result.typeCounts,
      groupCount: result.groupCount,
      userName: userName
    })
  })

  // ------------------------------------------
  // Detail page routes for each task type
  // ------------------------------------------

  router.get('/registration/details', function (req, res) {
    const ref = req.query.ref
    if (!ref) return res.redirect('/v2/dashboard')

    const submissions = loadSubmissions('v2')
    const tasks = buildTaskList(submissions)
    const task = tasks.find(function (t) { return t.refNumber === ref && t.taskType === 'registration' })

    if (!task) return res.redirect('/v2/dashboard')
    res.render('v2/registration/details', { task: task })
  })

  router.get('/packaging-data/details', function (req, res) {
    const ref = req.query.ref
    if (!ref) return res.redirect('/v2/dashboard')

    const submissions = loadSubmissions('v2')
    const tasks = buildTaskList(submissions)
    const task = tasks.find(function (t) { return t.refNumber === ref && t.taskType === 'packaging-data' })

    if (!task) return res.redirect('/v2/dashboard')
    res.render('v2/packaging-data/details', { task: task })
  })

  router.get('/approved-person/details', function (req, res) {
    const ref = req.query.ref
    const personId = req.query.personId
    if (!ref) return res.redirect('/v2/dashboard')

    const submissions = loadSubmissions('v2')
    const tasks = buildTaskList(submissions)
    const task = tasks.find(function (t) {
      if (t.refNumber !== ref || t.taskType !== 'approved-person') return false
      if (personId) return t.personId === personId
      return true
    })

    if (!task) return res.redirect('/v2/dashboard')
    res.render('v2/approved-person/details', { task: task })
  })

  router.get('/org-details/details', function (req, res) {
    const ref = req.query.ref
    if (!ref) return res.redirect('/v2/dashboard')

    const submissions = loadSubmissions('v2')
    const tasks = buildTaskList(submissions)
    const task = tasks.find(function (t) { return t.refNumber === ref && t.taskType === 'org-details' })

    if (!task) return res.redirect('/v2/dashboard')
    res.render('v2/org-details/details', { task: task })
  })
}

module.exports = { registerDashboardRoutes, groupTasks }
