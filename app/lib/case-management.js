// ============================================
// CASE MANAGEMENT UTILITY
// ============================================
//
// Transforms raw flattened submission data into a priority-sorted,
// type-normalised flat task array with urgency tiers.
//
// This is the core data transformation engine for the case management
// dashboard. Every subsequent phase depends on this utility.
//
// Exports: buildTaskList(submissions, now)
//
// ============================================

const slaConfig = require('../data/sla-config.json')

// Tier order for sorting: overdue first, then approaching, then on-track
const TIER_ORDER = {
  'overdue': 0,
  'approaching': 1,
  'on-track': 2
}

// ============================================
// DATE HELPERS
// ============================================

/**
 * Parse a submission date string into a Date object.
 * Handles formats like "15 Nov 2025" and "9 Sep 2025".
 *
 * @param {string} dateString - Date string from submissions data
 * @returns {Date|null} Parsed date or null if invalid
 */
function parseSubmissionDate (dateString) {
  if (!dateString) return null
  const parsed = new Date(dateString)
  if (isNaN(parsed.getTime())) return null
  return parsed
}

/**
 * Calculate the number of whole days between two dates.
 *
 * @param {Date} from - Start date
 * @param {Date} to - End date
 * @returns {number} Number of days (floored)
 */
function daysBetween (from, to) {
  const msPerDay = 1000 * 60 * 60 * 24
  return Math.floor((to - from) / msPerDay)
}

// ============================================
// URGENCY CALCULATIONS
// ============================================

/**
 * Calculate age-based urgency for approved-person and org-details tasks.
 * Uses a configurable SLA window with yellow/red thresholds.
 *
 * @param {Date} submissionDate - When the item was submitted
 * @param {Date} now - Current date (injected for testing)
 * @param {object} config - SLA config with slaDays and yellowPercent
 * @returns {object} Priority object with tier, colour, and label
 */
function getAgeBasedUrgency (submissionDate, now, config) {
  const age = daysBetween(submissionDate, now)
  const { slaDays, yellowPercent } = config
  const yellowThreshold = Math.floor(slaDays * yellowPercent)

  if (age >= slaDays) {
    return { tier: 'overdue', colour: 'red', label: 'Overdue' }
  } else if (age >= yellowThreshold) {
    return { tier: 'approaching', colour: 'yellow', label: 'Approaching SLA' }
  } else {
    return { tier: 'on-track', colour: 'blue', label: 'On track' }
  }
}

/**
 * Find the next deadline date that falls on or after the submission date.
 * Checks the current year of the submission and subsequent years.
 *
 * @param {Date} submissionDate - When the item was submitted
 * @param {string[]} deadlines - Array of "MM-DD" deadline strings
 * @param {Date} now - Current date
 * @returns {Date|null} Next applicable deadline
 */
function findNextDeadline (submissionDate, deadlines, now) {
  const candidates = []

  // Check deadlines in the submission year and the next two years
  for (let yearOffset = 0; yearOffset <= 2; yearOffset++) {
    const year = submissionDate.getFullYear() + yearOffset
    for (const dl of deadlines) {
      const [month, day] = dl.split('-').map(Number)
      const deadlineDate = new Date(year, month - 1, day)
      // Deadline must be after the submission date
      if (deadlineDate > submissionDate) {
        candidates.push(deadlineDate)
      }
    }
  }

  // Sort candidates chronologically and return the nearest one
  candidates.sort((a, b) => a - b)
  return candidates.length > 0 ? candidates[0] : null
}

/**
 * Calculate deadline-based urgency for registration and packaging-data tasks.
 * Urgency is derived from how much of the window between submission and
 * deadline has elapsed.
 *
 * @param {Date} submissionDate - When the item was submitted
 * @param {Date} now - Current date (injected for testing)
 * @param {object} config - Config with deadlines array and yellowPercent
 * @returns {object} Priority object with tier, colour, and label
 */
function getDeadlineBasedUrgency (submissionDate, now, config) {
  const { deadlines, yellowPercent } = config
  const nextDeadline = findNextDeadline(submissionDate, deadlines, now)

  if (!nextDeadline) {
    // Fallback: if no deadline found, treat as overdue
    return { tier: 'overdue', colour: 'red', label: 'Overdue' }
  }

  // If now is past the deadline, it is overdue
  if (now >= nextDeadline) {
    return { tier: 'overdue', colour: 'red', label: 'Overdue' }
  }

  const totalWindow = daysBetween(submissionDate, nextDeadline)
  const elapsed = daysBetween(submissionDate, now)

  if (totalWindow <= 0) {
    return { tier: 'overdue', colour: 'red', label: 'Overdue' }
  }

  const percentUsed = elapsed / totalWindow

  if (percentUsed >= yellowPercent) {
    return { tier: 'approaching', colour: 'yellow', label: 'Approaching deadline' }
  } else {
    return { tier: 'on-track', colour: 'blue', label: 'On track' }
  }
}

// ============================================
// TASK BUILDERS
// ============================================

/**
 * Derive a consistent org type label from the submission type array.
 */
function getOrgTypeLabel (sub) {
  if (sub.type && sub.type.indexOf('compliance-scheme') !== -1) {
    return 'Compliance scheme'
  }
  if (sub.type && sub.type.indexOf('producer') !== -1) {
    return 'Direct producer'
  }
  return sub.typeLabel || 'Not provided'
}

/**
 * Build a registration task from a submission.
 *
 * @param {object} sub - Flattened submission object
 * @param {Date} now - Current date
 * @returns {object} Normalised task object
 */
function buildRegistrationTask (sub, now) {
  const submissionDate = parseSubmissionDate(sub.date)
  const daysWaiting = submissionDate ? daysBetween(submissionDate, now) : 0
  const config = slaConfig.deadlineBased.registration
  const priority = submissionDate
    ? getDeadlineBasedUrgency(submissionDate, now, config)
    : { tier: 'on-track', colour: 'blue', label: 'On track' }

  return {
    taskType: 'registration',
    orgName: sub.orgName,
    orgId: sub.orgId,
    refNumber: sub.refNumber,
    submissionDate: submissionDate,
    submissionTime: sub.time || null,
    daysWaiting: daysWaiting,
    priority: priority,
    personName: null,
    personId: null,
    producerType: sub.producerType || null,
    typeLabel: getOrgTypeLabel(sub),
    isResubmission: sub.isResubmission || false,
    year: sub.year || null
  }
}

/**
 * Build a packaging-data task from a submission.
 *
 * @param {object} sub - Flattened submission object
 * @param {Date} now - Current date
 * @returns {object} Normalised task object
 */
function buildPackagingTask (sub, now) {
  const submissionDate = parseSubmissionDate(sub.date)
  const daysWaiting = submissionDate ? daysBetween(submissionDate, now) : 0
  const config = slaConfig.deadlineBased['packaging-data']
  const priority = submissionDate
    ? getDeadlineBasedUrgency(submissionDate, now, config)
    : { tier: 'on-track', colour: 'blue', label: 'On track' }

  return {
    taskType: 'packaging-data',
    orgName: sub.orgName,
    orgId: sub.orgId,
    refNumber: sub.refNumber,
    submissionDate: submissionDate,
    submissionTime: sub.time || null,
    daysWaiting: daysWaiting,
    priority: priority,
    personName: null,
    personId: null,
    producerType: sub.producerType || null,
    typeLabel: getOrgTypeLabel(sub),
    isResubmission: sub.isResubmission || false,
    submissionPeriod: sub.SubmissionPeriod || null
  }
}

/**
 * Build an approved-person task from a submission and person entry.
 *
 * @param {object} sub - Flattened submission object
 * @param {object} person - Person object from persons array
 * @param {Date} now - Current date
 * @returns {object} Normalised task object
 */
function buildApprovedPersonTask (sub, person, now) {
  // Use person's applicationDate if available, fall back to submission date
  const dateString = person.applicationDate || sub.date
  const submissionDate = parseSubmissionDate(dateString)
  const daysWaiting = submissionDate ? daysBetween(submissionDate, now) : 0
  const config = slaConfig.ageBased['approved-person']
  const priority = submissionDate
    ? getAgeBasedUrgency(submissionDate, now, config)
    : { tier: 'on-track', colour: 'blue', label: 'On track' }

  return {
    taskType: 'approved-person',
    orgName: sub.orgName,
    orgId: sub.orgId,
    refNumber: sub.refNumber,
    submissionDate: submissionDate,
    submissionTime: sub.time || null,
    daysWaiting: daysWaiting,
    priority: priority,
    personName: person.name || null,
    personId: person.id || null,
    personType: person.type || null,
    personRole: person.role || null,
    personTelephone: person.telephone || null,
    personEmail: person.email || null,
    producerType: sub.producerType || null,
    typeLabel: getOrgTypeLabel(sub)
  }
}

/**
 * Build an org-details task from a submission with pending resubmission.
 *
 * @param {object} sub - Flattened submission object
 * @param {Date} now - Current date
 * @returns {object} Normalised task object
 */
function buildOrgDetailsTask (sub, now) {
  const submissionDate = parseSubmissionDate(sub.date)
  const daysWaiting = submissionDate ? daysBetween(submissionDate, now) : 0
  const config = slaConfig.ageBased['org-details']
  const priority = submissionDate
    ? getAgeBasedUrgency(submissionDate, now, config)
    : { tier: 'on-track', colour: 'blue', label: 'On track' }

  return {
    taskType: 'org-details',
    orgName: sub.orgName,
    orgId: sub.orgId,
    refNumber: sub.refNumber,
    submissionDate: submissionDate,
    submissionTime: sub.time || null,
    daysWaiting: daysWaiting,
    priority: priority,
    personName: null,
    personId: null,
    producerType: sub.producerType || null,
    typeLabel: getOrgTypeLabel(sub),
    submissionPeriod: sub.SubmissionPeriod || null
  }
}

// ============================================
// SORTING
// ============================================

/**
 * Sort tasks by urgency tier (overdue first) then by daysWaiting descending.
 *
 * @param {object[]} tasks - Array of normalised task objects
 * @returns {object[]} Sorted array (mutates in place)
 */
function sortByUrgency (tasks) {
  return tasks.sort((a, b) => {
    const tierDiff = TIER_ORDER[a.priority.tier] - TIER_ORDER[b.priority.tier]
    if (tierDiff !== 0) return tierDiff
    // Within same tier, older tasks first (higher daysWaiting)
    return b.daysWaiting - a.daysWaiting
  })
}

// ============================================
// MAIN ENTRY POINT
// ============================================

/**
 * Transform an array of flattened submissions into a priority-sorted task list.
 *
 * This is a pure function with no side effects. It accepts the output of
 * data-loader.js loadSubmissions() and returns a flat array of normalised tasks.
 *
 * @param {object[]} submissions - Array of flattened submission objects
 * @param {Date} [now=new Date()] - Current date (inject for deterministic testing)
 * @returns {object[]} Priority-sorted array of task objects
 */
function buildTaskList (submissions, now) {
  if (!now) now = new Date()

  const tasks = []
  const seenRegistration = new Set()
  const seenPackaging = new Set()
  const seenOrgDetails = new Set()
  const seenPersons = new Set()

  for (const sub of submissions) {
    // Registration task: pending only, deduplicate by orgId
    if (sub.registrationStatus === 'Pending' && !seenRegistration.has(sub.orgId)) {
      seenRegistration.add(sub.orgId)
      tasks.push(buildRegistrationTask(sub, now))
    }

    // Packaging data task: pending only, deduplicate by orgId
    if (sub.packagingStatus === 'Pending' && !seenPackaging.has(sub.orgId)) {
      seenPackaging.add(sub.orgId)
      tasks.push(buildPackagingTask(sub, now))
    }

    // Approved person tasks: only pending approved/delegated persons, deduplicate by person id
    if (Array.isArray(sub.persons)) {
      for (const person of sub.persons) {
        if (person.applicationStatus === 'Pending' &&
            (person.type === 'Approved person' || person.type === 'Delegated person') &&
            person.id && !seenPersons.has(person.id)) {
          seenPersons.add(person.id)
          tasks.push(buildApprovedPersonTask(sub, person, now))
        }
      }
    }

    // Org details task: only when resubmissionStatus is Pending, deduplicate by orgId
    if (sub.resubmissionStatus === 'Pending' && !seenOrgDetails.has(sub.orgId)) {
      seenOrgDetails.add(sub.orgId)
      tasks.push(buildOrgDetailsTask(sub, now))
    }
  }

  return sortByUrgency(tasks)
}

// ============================================
// ORGANISATION GROUPING
// ============================================

/**
 * Group a flat sorted task array by organisation.
 * Returns an object keyed by orgId, each containing org metadata,
 * a flat tasks array, and a byType sub-grouping.
 *
 * @param {object[]} tasks - Sorted array of task objects from buildTaskList()
 * @returns {object} Object keyed by orgId
 */
function groupTasksByOrg (tasks) {
  const orgs = {}
  for (const task of tasks) {
    if (!orgs[task.orgId]) {
      orgs[task.orgId] = {
        orgId: task.orgId,
        orgName: task.orgName,
        typeLabel: task.typeLabel,
        tasks: [],
        byType: {}
      }
    }
    orgs[task.orgId].tasks.push(task)
    if (!orgs[task.orgId].byType[task.taskType]) {
      orgs[task.orgId].byType[task.taskType] = []
    }
    orgs[task.orgId].byType[task.taskType].push(task)
  }
  return orgs
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  buildTaskList,
  groupTasksByOrg,
  // Exported for testing/reuse
  parseSubmissionDate,
  daysBetween,
  getAgeBasedUrgency,
  getDeadlineBasedUrgency,
  findNextDeadline,
  sortByUrgency
}
