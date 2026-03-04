// ============================================
// ACTION ROUTE HANDLERS
// ============================================
//
// Provides approve, reject, and query action flows for all
// four task types in v2 case management.
//
// Exports: registerActionRoutes(router)
//
// ============================================

const { loadSubmissions } = require('../../data/data-loader')
const { buildTaskList } = require('../../lib/case-management')
const { removeAllocation } = require('../../lib/allocation')

// Human-readable labels for banner messages
var TASK_TYPE_LABELS = {
  'registration': 'registration',
  'packaging-data': 'packaging data',
  'approved-person': 'approved person application',
  'org-details': 'organisation details change'
}

/**
 * Find a task by ref (and optionally personId for approved-person).
 *
 * @param {string} ref - Task reference number
 * @param {string} taskType - Task type key
 * @param {string} [personId] - Person ID for approved-person disambiguation
 * @returns {object|null} Task object or null
 */
function findTask (ref, taskType, personId) {
  var submissions = loadSubmissions('v2')
  var tasks = buildTaskList(submissions)
  return tasks.find(function (t) {
    if (t.refNumber !== ref || t.taskType !== taskType) return false
    if (taskType === 'approved-person' && personId) return t.personId === personId
    return true
  }) || null
}

/**
 * Build the back/cancel link URL for a detail page.
 *
 * @param {string} taskType - Task type key
 * @param {string} ref - Reference number
 * @param {string} from - Origin context ('org' or null)
 * @param {string} orgId - Organisation ID
 * @param {string} [personId] - Person ID for approved-person
 * @returns {string} URL to the detail page
 */
function detailPageUrl (taskType, ref, from, orgId, personId) {
  var url = '/v2/' + taskType + '/details?ref=' + ref
  if (personId) url += '&personId=' + personId
  if (from) url += '&from=' + from
  if (orgId) url += '&orgId=' + orgId
  return url
}

/**
 * Determine the redirect URL after an action is completed.
 *
 * @param {string} from - Origin context ('org' or null)
 * @param {string} orgId - Organisation ID
 * @returns {string} Redirect URL
 */
function redirectUrl (from, orgId) {
  if (orgId) {
    return '/v2/organisation?orgId=' + orgId
  }
  return '/v2/dashboard'
}

/**
 * Set action session flags and add ref to actioned list.
 *
 * @param {object} req - Express request
 * @param {string} ref - Reference number
 * @param {string} actionType - 'approved', 'rejected', or 'queried'
 * @param {object} task - Task object
 * @param {string} taskType - Task type key
 */
// Map action types to display statuses for previous submissions
var ACTION_TO_STATUS = {
  'approved': 'Accepted',
  'rejected': 'Rejected',
  'queried': 'Queried'
}

// Map task type keys to readable submission type labels
var TASK_TYPE_SUBMISSION_LABELS = {
  'registration': 'Registration',
  'packaging-data': 'Packaging data',
  'approved-person': 'Approved person',
  'org-details': 'Organisation details'
}

function setActionFlags (req, ref, actionType, task, taskType, currentUser) {
  req.session.data['v2-action-ref'] = ref
  req.session.data['v2-action-type'] = actionType
  req.session.data['v2-action-orgName'] = task.orgName
  req.session.data['v2-action-taskType'] = TASK_TYPE_LABELS[taskType]

  // Use composite key (ref:taskType:personId) so actioning one task
  // for an org doesn't filter out other tasks sharing the same refNumber
  var taskKey = ref + ':' + taskType
  if (task.personId) taskKey += ':' + task.personId

  var actioned = req.session.data['v2-actioned-refs'] || []
  actioned.push(taskKey)
  req.session.data['v2-actioned-refs'] = actioned

  // Clean up allocation for the actioned task (prevents stale counts)
  removeAllocation(req.session.data, taskKey)

  // Store actioned submission in session so it appears in previous submissions
  var today = new Date()
  var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  var todayFormatted = today.getDate() + ' ' + months[today.getMonth()] + ' ' + today.getFullYear()

  var dateSubmitted = 'Not available'
  if (task.submissionDate) {
    dateSubmitted = task.submissionDate.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })
  }

  // Look up the original submission for submittedBy / accountRole
  var submissions = loadSubmissions('v2')
  var originalSub = submissions.find(function (s) { return s.refNumber === ref })

  var actionedSubmission = {
    id: 'session-' + taskKey.replace(/:/g, '-'),
    type: TASK_TYPE_SUBMISSION_LABELS[taskType] || taskType,
    refNumber: ref,
    submissionPeriod: taskType === 'registration'
      ? (task.year || (originalSub && originalSub.year) || 'Not provided')
      : (task.submissionPeriod || (originalSub && originalSub.SubmissionPeriod) || 'Not provided'),
    dateSubmitted: dateSubmitted,
    dateActioned: todayFormatted,
    status: ACTION_TO_STATUS[actionType] || actionType,
    submittedBy: (originalSub && originalSub.submittedBy) || task.personName || 'Not provided',
    accountRole: (originalSub && originalSub.accountRole) || 'Not provided',
    actionedBy: (currentUser && currentUser.userName) || 'Caseworker',
    notes: actionType === 'rejected' ? (req.body.rejectionReason || '') : '',
    orgId: task.orgId
  }

  var actionedSubmissions = req.session.data['v2-actioned-submissions'] || []
  actionedSubmissions.push(actionedSubmission)
  req.session.data['v2-actioned-submissions'] = actionedSubmissions

  // Store undo data for approved actions only (most recent approval is undoable)
  if (actionType === 'approved') {
    req.session.data['v2-undo-data'] = {
      ref: ref,
      taskType: taskType,
      personId: task.personId || null,
      taskKey: taskKey,
      orgId: task.orgId
    }
  }
}

/**
 * Register action routes for all four task types.
 *
 * @param {object} router - Express router instance
 */
function registerActionRoutes (router) {
  var taskTypes = ['registration', 'packaging-data', 'approved-person', 'org-details']

  taskTypes.forEach(function (taskType) {
    var label = TASK_TYPE_LABELS[taskType]

    // ----- GET: Undo approve -----
    router.get('/' + taskType + '/undo-approve', function (req, res) {
      var undoData = req.session.data['v2-undo-data']
      if (!undoData || undoData.taskType !== taskType) {
        return res.redirect('/v2/dashboard')
      }

      var orgId = undoData.orgId

      // Remove the task key from actioned refs
      var actionedRefs = req.session.data['v2-actioned-refs'] || []
      var idx = actionedRefs.indexOf(undoData.taskKey)
      if (idx !== -1) {
        actionedRefs.splice(idx, 1)
        req.session.data['v2-actioned-refs'] = actionedRefs
      }

      // Remove the corresponding actioned submission
      var actionedSubmissions = req.session.data['v2-actioned-submissions'] || []
      req.session.data['v2-actioned-submissions'] = actionedSubmissions.filter(function (s) {
        return !(s.refNumber === undoData.ref && s.orgId === orgId)
      })

      // Clear undo data (one-time use)
      delete req.session.data['v2-undo-data']

      // Clear any lingering action banner flags so the approval banner doesn't re-show
      delete req.session.data['v2-action-ref']
      delete req.session.data['v2-action-type']
      delete req.session.data['v2-action-orgName']
      delete req.session.data['v2-action-taskType']

      // Set undo-success banner flag
      req.session.data['v2-undo-success'] = true

      res.redirect('/v2/organisation?orgId=' + orgId)
    })

    // ----- GET: Reject reason page -----
    router.get('/' + taskType + '/reject', function (req, res) {
      var ref = req.query.ref
      var from = req.query.from
      var fromOrgId = req.query.orgId
      var personId = req.query.personId
      if (!ref) return res.redirect('/v2/dashboard')

      var task = findTask(ref, taskType, personId)
      if (!task) return res.redirect('/v2/dashboard')

      res.render('v2/' + taskType + '/reject', {
        ref: ref,
        from: from,
        fromOrgId: fromOrgId,
        personId: personId,
        orgName: task.orgName,
        taskTypeLabel: label
      })
    })

    // ----- GET: Query page -----
    router.get('/' + taskType + '/query', function (req, res) {
      var ref = req.query.ref
      var from = req.query.from
      var fromOrgId = req.query.orgId
      var personId = req.query.personId
      if (!ref) return res.redirect('/v2/dashboard')

      var task = findTask(ref, taskType, personId)
      if (!task) return res.redirect('/v2/dashboard')

      res.render('v2/' + taskType + '/query', {
        ref: ref,
        from: from,
        fromOrgId: fromOrgId,
        personId: personId,
        orgName: task.orgName,
        taskTypeLabel: label
      })
    })

    // ----- GET: Approve (direct action, no confirmation page) -----
    router.get('/' + taskType + '/approve', function (req, res) {
      var ref = req.query.ref
      var from = req.query.from
      var orgId = req.query.orgId
      var personId = req.query.personId

      var task = findTask(ref, taskType, personId)
      if (!task) return res.redirect('/v2/dashboard')

      setActionFlags(req, ref, 'approved', task, taskType, res.locals.currentUser)
      res.redirect(redirectUrl(from, orgId || task.orgId))
    })

    // ----- POST: Reject -----
    router.post('/' + taskType + '/reject', function (req, res) {
      var ref = req.body.ref
      var from = req.body.from
      var orgId = req.body.orgId
      var personId = req.body.personId

      var task = findTask(ref, taskType, personId)
      if (!task) return res.redirect('/v2/dashboard')

      // Store rejection reason for audit trail
      if (req.body.rejectionReason) {
        req.session.data['v2-last-rejection-reason'] = req.body.rejectionReason
      }

      setActionFlags(req, ref, 'rejected', task, taskType, res.locals.currentUser)
      res.redirect(redirectUrl(from, orgId || task.orgId))
    })

    // ----- POST: Query -----
    router.post('/' + taskType + '/query', function (req, res) {
      var ref = req.body.ref
      var from = req.body.from
      var orgId = req.body.orgId
      var personId = req.body.personId

      var task = findTask(ref, taskType, personId)
      if (!task) return res.redirect('/v2/dashboard')

      // Store query message for audit trail
      if (req.body.queryMessage) {
        req.session.data['v2-last-query-message'] = req.body.queryMessage
      }

      // Queried tasks stay in the workload — store separately from actioned refs
      var queryKey = ref + ':' + taskType
      if (task.personId) queryKey += ':' + task.personId

      var queriedRefs = req.session.data['v2-queried-refs'] || []
      if (queriedRefs.indexOf(queryKey) === -1) {
        queriedRefs.push(queryKey)
      }
      req.session.data['v2-queried-refs'] = queriedRefs

      // Set banner flags (same pattern as other actions)
      req.session.data['v2-action-ref'] = ref
      req.session.data['v2-action-type'] = 'queried'
      req.session.data['v2-action-orgName'] = task.orgName
      req.session.data['v2-action-taskType'] = TASK_TYPE_LABELS[taskType]

      res.redirect(redirectUrl(from, orgId || task.orgId))
    })
  })

  // ----- Remove approved person flow (outside taskType loop) -----
  // This targets accepted persons in Roles & permissions, not pending tasks.

  /**
   * Find an accepted approved person by orgId and personId.
   * Returns { person, orgName, acceptedApprovedCount } or null.
   */
  function findAcceptedPerson (orgId, personId) {
    var submissions = loadSubmissions('v2')
    var removedPersons = []
    var orgName = null
    var person = null
    var acceptedApproved = []

    for (var i = 0; i < submissions.length; i++) {
      var sub = submissions[i]
      if (sub.orgId !== orgId) continue
      if (!orgName) orgName = sub.orgName
      if (!Array.isArray(sub.persons)) continue

      for (var j = 0; j < sub.persons.length; j++) {
        var p = sub.persons[j]
        if (p.applicationStatus === 'Accepted' && p.type === 'Approved person') {
          acceptedApproved.push(p)
          if (p.id === personId) person = p
        }
      }
    }

    if (!person) return null
    return { person: person, orgName: orgName, acceptedApprovedCount: acceptedApproved.length }
  }

  // GET: Remove reason page
  router.get('/approved-person/remove', function (req, res) {
    var orgId = req.query.orgId
    var personId = req.query.personId
    if (!orgId || !personId) return res.redirect('/v2/dashboard')

    // Account for already-removed persons in this session
    var removedPersons = (req.session.data && req.session.data['v2-removed-persons']) || []

    var result = findAcceptedPerson(orgId, personId)
    if (!result) return res.redirect('/v2/organisation?orgId=' + orgId)

    // Count remaining (not yet removed) accepted approved persons
    var remainingCount = result.acceptedApprovedCount - removedPersons.filter(function (id) {
      return id !== personId // don't count the current person as removed yet
    }).length

    // Safety guard: cannot remove the only approved person
    if (remainingCount <= 1) return res.redirect('/v2/organisation?orgId=' + orgId)

    res.render('v2/approved-person/remove', {
      orgId: orgId,
      personId: personId,
      person: result.person,
      orgName: result.orgName
    })
  })

  // POST: Store reason, redirect to confirm
  router.post('/approved-person/remove', function (req, res) {
    var orgId = req.body.orgId
    var personId = req.body.personId

    req.session.data['v2-remove-reason'] = req.body.removeReason || ''
    req.session.data['v2-remove-orgId'] = orgId
    req.session.data['v2-remove-personId'] = personId

    res.redirect('/v2/approved-person/remove-confirm?orgId=' + orgId + '&personId=' + personId)
  })

  // GET: Confirm removal page
  router.get('/approved-person/remove-confirm', function (req, res) {
    var orgId = req.query.orgId
    var personId = req.query.personId
    if (!orgId || !personId) return res.redirect('/v2/dashboard')

    var result = findAcceptedPerson(orgId, personId)
    if (!result) return res.redirect('/v2/organisation?orgId=' + orgId)

    var reason = req.session.data['v2-remove-reason'] || ''

    res.render('v2/approved-person/remove-confirm', {
      orgId: orgId,
      personId: personId,
      person: result.person,
      orgName: result.orgName,
      reason: reason
    })
  })

  // POST: Execute removal
  router.post('/approved-person/remove-confirm', function (req, res) {
    var orgId = req.body.orgId
    var personId = req.body.personId

    var result = findAcceptedPerson(orgId, personId)
    var personName = result ? result.person.name : 'Unknown'
    var orgName = result ? result.orgName : ''

    // Track removal in session
    var removedPersons = req.session.data['v2-removed-persons'] || []
    removedPersons.push(personId)
    req.session.data['v2-removed-persons'] = removedPersons

    // Set banner flag
    req.session.data['v2-remove-banner'] = {
      personName: personName,
      orgName: orgName
    }

    // Clear temporary session data
    delete req.session.data['v2-remove-reason']
    delete req.session.data['v2-remove-orgId']
    delete req.session.data['v2-remove-personId']

    res.redirect('/v2/organisation?orgId=' + orgId)
  })
}

module.exports = { registerActionRoutes }
