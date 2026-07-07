// ============================================
// CASEWORK QUEUE PURE FUNCTIONS (Phase 33)
// ============================================
//
// Pure data-in, data-out utilities for the caseworker work queue.
// No Express, no session, no CoC / allocation imports — pure Node.js only.
//
// Called by:  app/routes/v3/casework.js
// Tested by:  tests/lib/casework-queue.test.js
//
// Exports: filterAssignedTo, excludeActioned, sortSeverityFirst,
//          filterByProcess, taskLabelFor, reviewSectionFor, buildQueue
// ============================================

// Per-process task-type label map (QUEUE-02, D-08/D-09). Every string is a
// bracketed PLACEHOLDER for the content designer — never invent final copy.
var TASK_LABELS = {
  packaging: '[Task label: Review packaging data]',
  registration: '[Task label: Review registration]',
  'approved-person': '[Task label: Verify approved person]',
  certificate: '[Task label: Check PRN purchases]'
}

// Per-process deep-link review-section token map (QUEUE-04). Note the
// approved-person -> approved-persons PLURAL mapping (RESEARCH Pitfall 5).
var REVIEW_SECTION = {
  packaging: 'packaging',
  registration: 'registration',
  'approved-person': 'approved-persons',
  certificate: 'certificate'
}

/**
 * Returns only the cases currently allocated to the given caseworker.
 * A case belongs to the caseworker when assignments[case.key] exists and
 * its caseworkerId matches. Pool / unassigned cases are excluded by
 * omission (QUEUE-01/03, D-01). Does not mutate the input array.
 *
 * @param {Array} cases              Case items (from buildAllCases())
 * @param {Object} assignments       Map: case.key -> { caseworkerId, caseworkerName }
 * @param {string} caseworkerId      The current caseworker's id
 * @returns {Array}                  New array of the caseworker's cases
 */
function filterAssignedTo (cases, assignments, caseworkerId) {
  var map = assignments || {}
  return cases.filter(function (c) {
    return map[c.key] && map[c.key].caseworkerId === caseworkerId
  })
}

/**
 * Returns only the cases whose key is NOT in the actioned-keys set.
 * An actioned case has been dealt with this session and drops out of the
 * queue (QUEUE-06, D-11). Does not mutate the input array.
 *
 * @param {Array} cases              Case items
 * @param {string[]} actionedKeys    Case keys actioned this session
 * @returns {Array}                  New array excluding actioned cases
 */
function excludeActioned (cases, actionedKeys) {
  var actioned = actionedKeys || []
  return cases.filter(function (c) {
    return actioned.indexOf(c.key) === -1
  })
}

/**
 * Returns a NEW array of cases ordered severity-first: red (Investigate)
 * before amber (Check), ties broken by the process display order (D-04/D-05).
 * The severity comparator is copied verbatim from getDashboardData
 * (casework.js). Sorts a .slice() copy — never mutates the input array.
 *
 * @param {Array} cases              Case items
 * @param {Array} processOrder       Process keys, or objects with a .key,
 *                                   in display order (packaging first)
 * @returns {Array}                  New, sorted array
 */
function sortSeverityFirst (cases, processOrder) {
  var order = {}
  ;(processOrder || []).forEach(function (p, i) {
    var key = (p && p.key) ? p.key : p
    order[key] = i
  })
  return cases.slice().sort(function (a, b) {
    if (a.severity !== b.severity) return a.severity === 'red' ? -1 : 1
    return order[a.process] - order[b.process]
  })
}

/**
 * Returns only the cases for the given process (QUEUE-05). A falsy process
 * returns all cases; an unknown value yields an empty set (safe rejection —
 * the route whitelists the incoming value before calling). Does not mutate
 * the input array.
 *
 * @param {Array} cases              Case items
 * @param {string} process           Process key to narrow to, or falsy for all
 * @returns {Array}                  New, filtered array
 */
function filterByProcess (cases, process) {
  if (!process) return cases.slice()
  return cases.filter(function (c) { return c.process === process })
}

/**
 * Returns the bracketed placeholder task label for a process (QUEUE-02,
 * D-08/D-09), or the generic fallback for an unknown process.
 *
 * @param {string} process           Process key
 * @returns {string}                 Bracketed placeholder task label
 */
function taskLabelFor (process) {
  return TASK_LABELS[process] || '[Task label: Review]'
}

/**
 * Returns the deep-link review-section token for a process (QUEUE-04).
 * approved-person maps to the PLURAL 'approved-persons' token. Falls back
 * to 'overview' for an unknown process.
 *
 * @param {string} process           Process key
 * @returns {string}                 Review-section token
 */
function reviewSectionFor (process) {
  return REVIEW_SECTION[process] || 'overview'
}

/**
 * Composed queue pipeline: the caseworker's allocated cases, minus any
 * actioned this session, ordered severity-first (QUEUE-01/03/06). Does NOT
 * apply the process filter — the route composes filterByProcess afterwards.
 *
 * @param {Array} cases              Case items (from buildAllCases())
 * @param {Object} assignments       Map: case.key -> { caseworkerId, caseworkerName }
 * @param {string} caseworkerId      The current caseworker's id
 * @param {string[]} actionedKeys    Case keys actioned this session
 * @param {Array} processOrder       Process display order for the tie-break
 * @returns {Array}                  New, filtered and sorted queue array
 */
function buildQueue (cases, assignments, caseworkerId, actionedKeys, processOrder) {
  return sortSeverityFirst(
    excludeActioned(
      filterAssignedTo(cases, assignments, caseworkerId),
      actionedKeys
    ),
    processOrder
  )
}

module.exports = {
  filterAssignedTo: filterAssignedTo,
  excludeActioned: excludeActioned,
  sortSeverityFirst: sortSeverityFirst,
  filterByProcess: filterByProcess,
  taskLabelFor: taskLabelFor,
  reviewSectionFor: reviewSectionFor,
  buildQueue: buildQueue
}
