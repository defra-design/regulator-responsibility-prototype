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

// Labels for each task type
const TYPE_LABELS = {
  'registration': 'Registrations',
  'packaging-data': 'Packaging data',
  'approved-person': 'Approved persons',
  'org-details': 'Organisation details'
}

/**
 * Group a flat, already-sorted array of tasks by taskType.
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
        tasks: []
      }
      typeCounts[type] = 0
    }

    grouped[type].tasks.push(task)
    typeCounts[type]++
  }

  return {
    grouped: grouped,
    totalCount: tasks.length,
    typeCounts: typeCounts,
    groupCount: Object.keys(grouped).length
  }
}

module.exports = { groupTasks }
