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
 * Find the team member with the lowest workload under the cap.
 *
 * @param {object} workload - Map of memberId to current count
 * @param {object[]} members - Array of { name, id } member objects
 * @param {number} maxCap - Maximum tasks per member
 * @returns {string|null} Member ID or null if all at cap
 */
function findLowestWorkloadMember (workload, members, maxCap) {
  var bestMember = null
  var bestCount = Infinity
  for (var k = 0; k < members.length; k++) {
    var mid = members[k].id
    if (workload[mid] < maxCap && workload[mid] < bestCount) {
      bestMember = mid
      bestCount = workload[mid]
    }
  }
  return bestMember
}

/**
 * Auto-distribute unallocated tasks to team members using lowest-workload-first.
 * For compliance-schemes and direct-producers teams, groups tasks by orgId so
 * all tasks from the same producer are assigned to the same caseworker.
 * Does not mutate currentWorkload.
 *
 * @param {object[]} unallocated - Array of unallocated task objects
 * @param {object} currentWorkload - Map of memberId to current count
 * @param {object[]} members - Array of { name, id } member objects
 * @param {number} maxCap - Maximum tasks per member
 * @param {string} [teamKey] - Optional team key (e.g. 'compliance-schemes')
 * @returns {object} Map of taskKey to memberId for new allocations
 */
function autoDistribute (unallocated, currentWorkload, members, maxCap, teamKey) {
  if (!unallocated || unallocated.length === 0) return {}

  // Clone workload to avoid mutation
  var workload = {}
  for (var i = 0; i < members.length; i++) {
    workload[members[i].id] = currentWorkload[members[i].id] || 0
  }

  var result = {}

  // For compliance-schemes and direct-producers, group by orgId so the same
  // caseworker handles all tasks from the same producer
  var groupByOrg = (teamKey === 'compliance-schemes' || teamKey === 'direct-producers')

  if (groupByOrg) {
    // Group tasks by orgId, preserving order of first appearance
    var orgOrder = []
    var orgGroups = {}
    for (var g = 0; g < unallocated.length; g++) {
      var oid = unallocated[g].orgId
      if (!orgGroups[oid]) {
        orgGroups[oid] = []
        orgOrder.push(oid)
      }
      orgGroups[oid].push(unallocated[g])
    }

    // Assign each org's tasks to the same member (lowest workload at time of assignment)
    for (var o = 0; o < orgOrder.length; o++) {
      var orgTasks = orgGroups[orgOrder[o]]
      var member = findLowestWorkloadMember(workload, members, maxCap)
      if (member) {
        for (var t = 0; t < orgTasks.length; t++) {
          var key = allocationKey(orgTasks[t])
          result[key] = member
          workload[member]++
        }
      }
    }
  } else {
    // Default: assign tasks individually using lowest-workload-first
    for (var j = 0; j < unallocated.length; j++) {
      var bestMember = findLowestWorkloadMember(workload, members, maxCap)
      if (bestMember) {
        var taskKey = allocationKey(unallocated[j])
        result[taskKey] = bestMember
        workload[bestMember]++
      }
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
