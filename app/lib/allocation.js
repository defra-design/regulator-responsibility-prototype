// ============================================
// ALLOCATION UTILITY
// ============================================
//
// Session-persisted task allocation model for v2 case management.
// Tasks are allocated to team members via v2-allocations session map.
//
// Exports: allocationKey, getAllocation, setAllocation, removeAllocation,
//          getMemberWorkload, getMemberIdForUser, initSeedAllocations,
//          autoDistribute
//
// ============================================

var teamConfig = require('../data/team-config.json')

/**
 * Build a composite key for a task (ref:taskType or ref:taskType:personId).
 * MUST match the format used in taskKey() in dashboard.js and setActionFlags() in actions.js.
 *
 * @param {object} task - Task object with refNumber, taskType, and optionally personId
 * @returns {string} Composite key
 */
function allocationKey (task) {
  var key = task.refNumber + ':' + task.taskType
  if (task.personId) key += ':' + task.personId
  return key
}

/**
 * Get the member ID allocated to a task, or null if unallocated.
 *
 * @param {object} sessionData - req.session.data
 * @param {object} task - Task object
 * @returns {string|null} Member ID or null
 */
function getAllocation (sessionData, task) {
  var allocations = sessionData['v2-allocations']
  if (!allocations) return null
  var key = allocationKey(task)
  return allocations[key] || null
}

/**
 * Set allocation for a task key.
 *
 * @param {object} sessionData - req.session.data
 * @param {string} taskKey - Composite task key
 * @param {string} memberId - Member ID to allocate to
 */
function setAllocation (sessionData, taskKey, memberId) {
  if (!sessionData['v2-allocations']) {
    sessionData['v2-allocations'] = {}
  }
  sessionData['v2-allocations'][taskKey] = memberId
}

/**
 * Remove allocation for a task key.
 *
 * @param {object} sessionData - req.session.data
 * @param {string} taskKey - Composite task key
 */
function removeAllocation (sessionData, taskKey) {
  if (!sessionData['v2-allocations']) return
  delete sessionData['v2-allocations'][taskKey]
}

/**
 * Get workload counts per member for the given tasks.
 * Only counts allocations for tasks in the provided array.
 *
 * @param {object} sessionData - req.session.data
 * @param {object[]} tasks - Array of task objects
 * @returns {object} Map of memberId to task count
 */
function getMemberWorkload (sessionData, tasks) {
  var allocations = sessionData['v2-allocations']
  if (!allocations) return {}

  var workload = {}
  for (var i = 0; i < tasks.length; i++) {
    var key = allocationKey(tasks[i])
    var memberId = allocations[key]
    if (memberId) {
      workload[memberId] = (workload[memberId] || 0) + 1
    }
  }
  return workload
}

/**
 * Look up the member ID for the current user from team-config.
 *
 * @param {object} currentUser - Object with team, role, userName
 * @returns {string|null} Member ID or null
 */
function getMemberIdForUser (currentUser) {
  if (!currentUser || !currentUser.team || !currentUser.role) return null

  var config = teamConfig.teams[currentUser.team]
  if (!config || !config.members || !config.members[currentUser.role]) return null

  var members = config.members[currentUser.role]
  for (var i = 0; i < members.length; i++) {
    if (members[i].name === currentUser.userName) {
      return members[i].id
    }
  }

  // Fallback: return first member if no name match
  return members.length > 0 ? members[0].id : null
}

/**
 * Seed allocations deterministically on first dashboard load.
 * Only runs when v2-allocations is undefined (NOT when empty object).
 * Assigns tasks round-robin: index 0,2,4... to first caseworker, 1,3,5... to second.
 *
 * @param {object} sessionData - req.session.data
 * @param {object[]} tasks - Team-filtered pending tasks
 * @param {object[]} members - Array of { name, id } member objects (caseworkers)
 */
function initSeedAllocations (sessionData, tasks, members) {
  // Only seed when v2-allocations is undefined (first visit)
  if (sessionData['v2-allocations'] !== undefined) return

  var allocations = {}
  if (members && members.length > 0) {
    for (var i = 0; i < tasks.length; i++) {
      var key = allocationKey(tasks[i])
      var memberIndex = i % members.length
      allocations[key] = members[memberIndex].id
    }
  }
  sessionData['v2-allocations'] = allocations
}

/**
 * Auto-distribute unallocated tasks to team members using lowest-workload-first.
 * Does not mutate currentWorkload.
 *
 * @param {object[]} unallocated - Array of unallocated task objects
 * @param {object} currentWorkload - Map of memberId to current count
 * @param {object[]} members - Array of { name, id } member objects
 * @param {number} maxCap - Maximum tasks per member
 * @returns {object} Map of taskKey to memberId for new allocations
 */
function autoDistribute (unallocated, currentWorkload, members, maxCap) {
  if (!unallocated || unallocated.length === 0) return {}

  // Clone workload to avoid mutation
  var workload = {}
  for (var i = 0; i < members.length; i++) {
    workload[members[i].id] = currentWorkload[members[i].id] || 0
  }

  var result = {}
  for (var j = 0; j < unallocated.length; j++) {
    // Find member with lowest workload under cap
    var bestMember = null
    var bestCount = Infinity
    for (var k = 0; k < members.length; k++) {
      var mid = members[k].id
      if (workload[mid] < maxCap && workload[mid] < bestCount) {
        bestMember = mid
        bestCount = workload[mid]
      }
    }

    if (bestMember) {
      var key = allocationKey(unallocated[j])
      result[key] = bestMember
      workload[bestMember]++
    }
  }

  return result
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  allocationKey: allocationKey,
  getAllocation: getAllocation,
  setAllocation: setAllocation,
  removeAllocation: removeAllocation,
  getMemberWorkload: getMemberWorkload,
  getMemberIdForUser: getMemberIdForUser,
  initSeedAllocations: initSeedAllocations,
  autoDistribute: autoDistribute
}
