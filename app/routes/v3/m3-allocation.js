// ============================================
// M3 ALLOCATION ROUTES
// ============================================
//
// Case allocation and resource planning for team leads.
// Overview with stats panel and workload table,
// distribute settings with custom per-person counts,
// distribute review and confirm, individual assign,
// caseworker my-certs view, and cert list/detail
// variants with allocation data.
//
// Exports: registerM3AllocationRoutes
// ============================================

var certificatesData = require('../../data/certificates.json')
var cocUtils = require('../../lib/coc-utils')
var teamConfig = require('../../data/team-config.json')
var dateUtils = require('../../utils/date-utils')
var getObligationStatus = cocUtils.getObligationStatus
var getMaterialBreakdown = cocUtils.getMaterialBreakdown
var getObligationPercent = cocUtils.getObligationPercent
var filterBySearch = cocUtils.filterBySearch
var formatDisplayDate = dateUtils.formatDisplayDate
var version = 'v3'

var SESSION_KEYS = {
  ALLOCATIONS: 'm3-allocations',
  PROPOSED: 'm3-proposed-allocations',
  SUCCESS_BANNER: 'm3-allocation-success',
  STATUS_OVERRIDES: 'mvp-coc-status-overrides',
  TAB: 'mvp-coc-tab',
  SEARCH: 'mvp-coc-search',
  DEADLINE_PASSED: 'mvp-coc-deadline-passed',
  SENT_HISTORY: 'm2-notification-sent-history',
  SEND_SUCCESS: 'm2-notification-send-success'
}

// ============================================
// NOTIFICATION SCENARIOS (duplicated from m2 per milestone architecture)
// ============================================

var SCENARIOS = {
  'obligation-met-not-submitted': {
    label: 'Obligations met but certificate not submitted',
    templatePath: 'email-obligation-met-not-submitted',
    filter: function (cert) {
      return cert.submissionStatus === 'Not submitted' && cert.obligationStatus === 'met'
    }
  },
  'prns-not-accepted': {
    label: 'PRNs purchased but not accepted',
    templatePath: 'email-prns-not-accepted',
    filter: function (cert) {
      return cert.submissionStatus === 'Not submitted' &&
             cert.obligationStatus === 'not-met' &&
             cert.obligationPercent >= 50
    }
  },
  'near-deadline': {
    label: 'Near deadline \u2014 need to purchase PRNs',
    templatePath: 'email-nearly-met-deadline',
    filter: function (cert) {
      return cert.submissionStatus === 'Not submitted' &&
             cert.obligationStatus === 'not-met' &&
             cert.obligationPercent >= 75
    }
  },
  'reminder-prn-purchase': {
    label: 'Reminder to purchase PRNs',
    templatePath: 'email-reminder-prn-purchase',
    filter: function (cert) {
      return cert.submissionStatus === 'Not submitted' &&
             cert.obligationStatus === 'not-met' &&
             cert.obligationPercent < 50
    }
  }
}

function getScenarioCounts (allCerts) {
  var counts = {}
  Object.keys(SCENARIOS).forEach(function (key) {
    counts[key] = allCerts.filter(SCENARIOS[key].filter).length
  })
  return counts
}

// ============================================
// HELPER: Enrich certificates with obligation data
// ============================================

function enrichCertificates (sessionOverrides) {
  var overrides = sessionOverrides || {}
  var certs = Object.values(certificatesData.certificates)

  // Apply session overrides (actioned certificates)
  certs = certs.map(function (c) {
    var override = overrides[c.orgId]
    if (override) {
      var merged = Object.assign({}, c, {
        reviewStatus: override.reviewStatus || c.reviewStatus,
        reviewedBy: override.reviewedBy || c.reviewedBy,
        reviewDate: override.actionDate || c.reviewDate,
        actionTime: override.actionTime || null,
        cancelReason: override.cancelReason || null,
        cancelNote: override.cancelNote || null,
        resubmission: override.resubmission || c.resubmission || false,
        previousCancellation: override.previousCancellation || c.previousCancellation || null
      })
      if (override.submissionStatus) {
        merged.submissionStatus = override.submissionStatus
      }
      if (override.submissionDate) {
        merged.submissionDate = override.submissionDate
      }
      return merged
    }
    return c
  })

  // Enrich each certificate with obligation status and breakdown
  return certs.map(function (cert) {
    var obligationStatus = getObligationStatus(cert.materials)
    var breakdown = getMaterialBreakdown(cert.materials)
    var obligationPercent = getObligationPercent(breakdown, obligationStatus)

    // Apply obligation overrides from session
    var override = overrides[cert.orgId]
    if (override && override.obligationStatus) {
      obligationStatus = override.obligationStatus
      obligationPercent = override.obligationPercent
    }

    return Object.assign({}, cert, {
      obligationStatus: obligationStatus,
      obligationPercent: obligationPercent,
      breakdown: breakdown
    })
  })
}

// ============================================
// HELPER: Add allocation data to certificates
// ============================================

function addAllocationData (certs, allocations, teamMembers) {
  var memberLookup = {}
  for (var i = 0; i < teamMembers.length; i++) {
    memberLookup[teamMembers[i].id] = teamMembers[i].name
  }

  return certs.map(function (cert) {
    var memberId = allocations[cert.orgId] || null
    return Object.assign({}, cert, {
      allocatedTo: memberId,
      allocatedToName: memberId ? (memberLookup[memberId] || null) : null
    })
  })
}

// ============================================
// HELPER: Get compliance-schemes caseworkers
// ============================================

function getTeamMembers () {
  return teamConfig.teams['compliance-schemes'].members.caseworker
}

// ============================================
// HELPER: Workload breakdown per caseworker
// ============================================

function getWorkloadBreakdown (certs, allocations, teamMembers) {
  return teamMembers.map(function (member) {
    var allocated = certs.filter(function (c) {
      return allocations[c.orgId] === member.id
    })

    var awaitingReview = allocated.filter(function (c) {
      return c.reviewStatus === 'Pending' && c.submissionStatus !== 'Not submitted'
    }).length

    var accepted = allocated.filter(function (c) {
      return c.reviewStatus === 'Accepted'
    }).length

    var cancelled = allocated.filter(function (c) {
      return c.reviewStatus === 'Cancelled'
    }).length

    return {
      id: member.id,
      name: member.name,
      totalAllocated: allocated.length,
      awaitingReview: awaitingReview,
      accepted: accepted,
      cancelled: cancelled
    }
  })
}

// ============================================
// HELPER: Distribute by custom per-person counts
// ============================================

function distributeByCustomCounts (unallocatedOrgIds, teamMembers, customCounts) {
  var result = {}
  var pool = unallocatedOrgIds.slice()
  var poolIndex = 0

  for (var i = 0; i < teamMembers.length; i++) {
    var count = customCounts[teamMembers[i].id] || 0
    for (var j = 0; j < count && poolIndex < pool.length; j++) {
      result[pool[poolIndex]] = teamMembers[i].id
      poolIndex++
    }
  }

  return result
}

// ============================================
// HELPER: Get certificates render data (tab/filter/sort)
// ============================================

function getCertificatesRenderData (req, allCerts) {
  var activeTab = req.query[SESSION_KEYS.TAB] || 'submitted'
  var searchTerm = (req.query[SESSION_KEYS.SEARCH] || '').trim()

  // Clean up session keys
  delete req.session.data[SESSION_KEYS.TAB]
  delete req.session.data[SESSION_KEYS.SEARCH]

  var searchResults = searchTerm ? filterBySearch(allCerts, searchTerm) : []

  var submittedData = allCerts.filter(function (cert) {
    return cert.submissionStatus !== 'Not submitted' &&
           cert.submissionStatus !== 'Late' &&
           cert.reviewStatus === 'Pending'
  }).sort(function (a, b) {
    return new Date(a.submissionDate) - new Date(b.submissionDate)
  })

  var compliantData = allCerts.filter(function (cert) {
    return cert.reviewStatus === 'Accepted' && cert.obligationStatus === 'met'
  }).sort(function (a, b) {
    return new Date(b.submissionDate) - new Date(a.submissionDate)
  })

  var nonCompliantData = allCerts.filter(function (cert) {
    return cert.reviewStatus === 'Accepted' && cert.obligationStatus !== 'met'
  }).sort(function (a, b) {
    return new Date(b.submissionDate) - new Date(a.submissionDate)
  })

  var cancelledData = allCerts.filter(function (cert) {
    return cert.reviewStatus === 'Cancelled'
  }).sort(function (a, b) {
    return new Date(b.submissionDate) - new Date(a.submissionDate)
  })

  var notSubmittedData = allCerts.filter(function (cert) {
    return cert.submissionStatus === 'Not submitted' ||
           cert.submissionStatus === 'Late'
  }).sort(function (a, b) {
    return (b.obligationPercent || 0) - (a.obligationPercent || 0)
  })

  var tabData
  if (activeTab === 'compliant') {
    tabData = compliantData
  } else if (activeTab === 'non-compliant') {
    tabData = nonCompliantData
  } else if (activeTab === 'cancelled') {
    tabData = cancelledData
  } else if (activeTab === 'not-submitted') {
    tabData = notSubmittedData
  } else {
    tabData = submittedData
  }

  // Enrich search results with display status
  searchResults = searchResults.map(function (cert) {
    var statusLabel, statusClass
    if (cert.reviewStatus === 'Cancelled') {
      statusLabel = 'Cancelled'
      statusClass = 'govuk-tag--red'
    } else if (cert.reviewStatus === 'Accepted' && cert.obligationStatus === 'met') {
      statusLabel = 'Compliant'
      statusClass = 'govuk-tag--green'
    } else if (cert.reviewStatus === 'Accepted') {
      statusLabel = 'Non-compliant'
      statusClass = 'govuk-tag--red'
    } else if (cert.submissionStatus === 'Not submitted') {
      statusLabel = 'Not submitted'
      statusClass = 'govuk-tag--grey'
    } else if (cert.submissionStatus === 'Late') {
      statusLabel = 'Late'
      statusClass = 'govuk-tag--orange'
    } else {
      statusLabel = 'Submitted'
      statusClass = 'govuk-tag--blue'
    }
    return Object.assign({}, cert, {
      displayStatus: statusLabel,
      displayStatusClass: statusClass
    })
  })

  var totalOrgs = submittedData.length + compliantData.length + nonCompliantData.length + cancelledData.length + notSubmittedData.length

  // Pagination
  var perPage = 50
  var currentPage = parseInt(req.query.page, 10) || 1
  var totalItems = tabData.length
  var totalPages = Math.ceil(totalItems / perPage)
  if (currentPage > totalPages) currentPage = totalPages
  if (currentPage < 1) currentPage = 1
  var paginatedData = tabData.slice((currentPage - 1) * perPage, currentPage * perPage)

  delete req.session.data['page']

  return {
    tabData: paginatedData,
    activeTab: activeTab,
    submittedCount: submittedData.length,
    compliantCount: compliantData.length,
    nonCompliantCount: nonCompliantData.length,
    cancelledCount: cancelledData.length,
    notSubmittedCount: notSubmittedData.length,
    totalOrgs: totalOrgs,
    totalItems: totalItems,
    searchTerm: searchTerm,
    searchResults: searchResults,
    deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
    version: version,
    pageNumber: currentPage,
    totalPages: totalPages
  }
}

// ============================================
// ROUTE REGISTRATION
// ============================================

function registerM3AllocationRoutes (router) {

  // ------------------------------------------
  // GET /m3/allocation/overview
  // ------------------------------------------
  router.get('/certificates-of-compliance/m3/allocation/overview', function (req, res) {
    // Set currentUser to team lead for m3 allocation routes
    req.session.data['currentUser'] = {
      id: 'cs-tl-01',
      name: 'Rachel Adams',
      role: 'team-lead',
      team: 'compliance-schemes',
      teamLabel: 'Compliance Schemes',
      roleLabel: 'Team Lead'
    }

    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    // Filter awaiting review: submitted and pending
    var awaitingReview = allCerts.filter(function (cert) {
      return cert.submissionStatus !== 'Not submitted' &&
             cert.submissionStatus !== 'Late' &&
             cert.reviewStatus === 'Pending'
    })

    var totalAwaitingReview = awaitingReview.length
    var allocatedCount = awaitingReview.filter(function (c) { return !!c.allocatedTo }).length
    var unallocatedCount = totalAwaitingReview - allocatedCount

    var unallocatedCerts = awaitingReview.filter(function (c) { return !c.allocatedTo })

    var caseworkers = getWorkloadBreakdown(allCerts, allocations, getTeamMembers())

    var successBanner = req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    delete req.session.data[SESSION_KEYS.SUCCESS_BANNER]

    var assignError = req.query.assignError || null

    res.render(version + '/certificates-of-compliance/m3/allocation/overview', {
      caseworkers: caseworkers,
      teamMembers: getTeamMembers(),
      totalAwaitingReview: totalAwaitingReview,
      allocatedCount: allocatedCount,
      unallocatedCount: unallocatedCount,
      unallocatedCerts: unallocatedCerts,
      successBanner: successBanner,
      assignError: assignError,
      version: version
    })
  })

  // ------------------------------------------
  // GET /m3/allocation/distribute-settings
  // ------------------------------------------
  router.get('/certificates-of-compliance/m3/allocation/distribute-settings', function (req, res) {
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var unallocated = allCerts.filter(function (cert) {
      return cert.submissionStatus !== 'Not submitted' &&
             cert.submissionStatus !== 'Late' &&
             cert.reviewStatus === 'Pending' &&
             !cert.allocatedTo
    })

    var members = getTeamMembers()
    var workload = getWorkloadBreakdown(allCerts, allocations, members)

    var teamMembers = members.map(function (m, i) {
      return {
        name: m.name,
        id: m.id,
        currentWorkload: workload[i] ? workload[i].totalAllocated : 0
      }
    })

    res.render(version + '/certificates-of-compliance/m3/allocation/distribute-settings', {
      teamMembers: teamMembers,
      unallocatedCount: unallocated.length,
      unallocatedCerts: unallocated,
      version: version
    })
  })

  // ------------------------------------------
  // POST /m3/allocation/distribute-settings
  // ------------------------------------------
  router.post('/certificates-of-compliance/m3/allocation/distribute-settings', function (req, res) {
    var members = getTeamMembers()
    var customCounts = {}
    for (var i = 0; i < members.length; i++) {
      customCounts[members[i].id] = parseInt(req.body['count-' + members[i].id], 10) || 0
    }

    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var unallocatedOrgIds = allCerts.filter(function (cert) {
      return cert.submissionStatus !== 'Not submitted' &&
             cert.submissionStatus !== 'Late' &&
             cert.reviewStatus === 'Pending' &&
             !cert.allocatedTo
    }).map(function (c) { return c.orgId })

    var proposed = distributeByCustomCounts(unallocatedOrgIds, members, customCounts)
    req.session.data[SESSION_KEYS.PROPOSED] = proposed
    req.session.data['m3-custom-counts'] = customCounts

    res.redirect('/' + version + '/certificates-of-compliance/m3/allocation/distribute-review')
  })

  // ------------------------------------------
  // GET /m3/allocation/distribute-review
  // ------------------------------------------
  router.get('/certificates-of-compliance/m3/allocation/distribute-review', function (req, res) {
    var proposed = req.session.data[SESSION_KEYS.PROPOSED] || {}
    var customCounts = req.session.data['m3-custom-counts'] || {}
    var members = getTeamMembers()

    var reviewData = members.map(function (m) {
      return {
        name: m.name,
        casesToAssign: customCounts[m.id] || 0
      }
    })

    var totalToAssign = 0
    for (var i = 0; i < reviewData.length; i++) {
      totalToAssign += reviewData[i].casesToAssign
    }

    res.render(version + '/certificates-of-compliance/m3/allocation/distribute-review', {
      reviewData: reviewData,
      totalToAssign: totalToAssign,
      version: version
    })
  })

  // ------------------------------------------
  // POST /m3/allocation/distribute-review
  // ------------------------------------------
  router.post('/certificates-of-compliance/m3/allocation/distribute-review', function (req, res) {
    var proposed = req.session.data[SESSION_KEYS.PROPOSED] || {}
    var existing = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    Object.assign(existing, proposed)
    req.session.data[SESSION_KEYS.ALLOCATIONS] = existing

    var count = Object.keys(proposed).length
    delete req.session.data[SESSION_KEYS.PROPOSED]
    delete req.session.data['m3-custom-counts']

    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'distribute', count: count }
    res.redirect('/' + version + '/certificates-of-compliance/m3/allocation/overview')
  })

  // ------------------------------------------
  // GET /m3/allocation/assign
  // ------------------------------------------
  router.get('/certificates-of-compliance/m3/allocation/assign', function (req, res) {
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var unallocatedCerts = allCerts.filter(function (cert) {
      return cert.submissionStatus !== 'Not submitted' &&
             cert.submissionStatus !== 'Late' &&
             cert.reviewStatus === 'Pending' &&
             !cert.allocatedTo
    })

    res.render(version + '/certificates-of-compliance/m3/allocation/assign', {
      unallocatedCerts: unallocatedCerts,
      teamMembers: getTeamMembers(),
      version: version
    })
  })

  // ------------------------------------------
  // POST /m3/allocation/assign
  // ------------------------------------------
  router.post('/certificates-of-compliance/m3/allocation/assign', function (req, res) {
    var selectedOrgs = req.body['m3-selected-orgs']
    var memberId = req.body['m3-assign-to']

    // Validate — redirect back to overview with error flags
    if (!memberId || !selectedOrgs) {
      var errors = []
      if (!memberId) errors.push('no-member')
      if (!selectedOrgs) errors.push('no-selection')
      return res.redirect('/' + version + '/certificates-of-compliance/m3/allocation/overview?assignError=' + errors.join(','))
    }

    // Normalize to array
    if (!Array.isArray(selectedOrgs)) {
      selectedOrgs = [selectedOrgs]
    }

    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    for (var i = 0; i < selectedOrgs.length; i++) {
      allocations[selectedOrgs[i]] = memberId
    }
    req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations

    // Get caseworker name for banner
    var members = getTeamMembers()
    var caseworkerName = memberId
    for (var j = 0; j < members.length; j++) {
      if (members[j].id === memberId) {
        caseworkerName = members[j].name
        break
      }
    }

    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
      type: 'assign',
      count: selectedOrgs.length,
      memberName: caseworkerName
    }
    res.redirect('/' + version + '/certificates-of-compliance/m3/allocation/overview')
  })

  // ------------------------------------------
  // GET /m3/allocation/my-certs
  // ------------------------------------------
  router.get('/certificates-of-compliance/m3/allocation/my-certs', function (req, res) {
    // Switch to caseworker view
    req.session.data['currentUser'] = {
      id: 'cs-cw-01',
      name: 'Sarah Sheridan',
      role: 'caseworker',
      team: 'compliance-schemes',
      teamLabel: 'Compliance Schemes',
      roleLabel: 'Caseworker'
    }

    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var myCerts = allCerts.filter(function (cert) {
      return cert.allocatedTo === 'cs-cw-01'
    })

    res.render(version + '/certificates-of-compliance/m3/allocation/my-certs', {
      myCerts: myCerts,
      version: version
    })
  })

  // ------------------------------------------
  // GET /m3/allocation/certificates
  // ------------------------------------------
  router.get('/certificates-of-compliance/m3/allocation/certificates', function (req, res) {
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var data = getCertificatesRenderData(req, allCerts)
    data.allCerts = allCerts

    res.render(version + '/certificates-of-compliance/m3/allocation/certificates', data)
  })

  // ------------------------------------------
  // GET /m3/allocation/certificate-details
  // ------------------------------------------
  router.get('/certificates-of-compliance/m3/allocation/certificate-details', function (req, res) {
    var orgId = req.query.orgId
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return res.redirect('/' + version + '/certificates-of-compliance/m3/allocation/overview')
    }

    var activeTab = req.query['mvp-coc-tab'] || 'submitted'
    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
    var deadlinePassed = !!req.session.data[SESSION_KEYS.DEADLINE_PASSED]

    res.render(version + '/certificates-of-compliance/m3/allocation/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      version: version,
      activeTab: activeTab,
      isMonitoring: isMonitoring,
      deadlinePassed: deadlinePassed
    })
  })

  // ------------------------------------------
  // GET /m3/allocation/dashboard (Overview tab)
  // ------------------------------------------
  router.get('/certificates-of-compliance/m3/allocation/dashboard', function (req, res) {
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())
    var data = getCertificatesRenderData(req, allCerts)
    res.render(version + '/certificates-of-compliance/m3/allocation/dashboard', data)
  })

  // ------------------------------------------
  // GET /m3/allocation/notifications (Notifications tab)
  // ------------------------------------------
  router.get('/certificates-of-compliance/m3/allocation/notifications', function (req, res) {
    var sentHistory = req.session.data[SESSION_KEYS.SENT_HISTORY] || []
    var sendSuccess = req.session.data[SESSION_KEYS.SEND_SUCCESS]
    delete req.session.data[SESSION_KEYS.SEND_SUCCESS]

    res.render(version + '/certificates-of-compliance/m3/allocation/notifications', {
      sentHistory: sentHistory,
      sendSuccess: sendSuccess,
      deadlinePassed: !!req.session.data[SESSION_KEYS.DEADLINE_PASSED],
      version: version
    })
  })

  // ------------------------------------------
  // GET /m3/allocation/notifications/select-scenario
  // ------------------------------------------
  router.get('/certificates-of-compliance/m3/allocation/notifications/select-scenario', function (req, res) {
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var scenarioCounts = getScenarioCounts(allCerts)

    res.render(version + '/certificates-of-compliance/m3/allocation/notifications/select-scenario', {
      scenarioCounts: scenarioCounts,
      error: req.query.error === 'true',
      version: version
    })
  })

  // ------------------------------------------
  // POST /m3/allocation/notifications/select-scenario
  // ------------------------------------------
  router.post('/certificates-of-compliance/m3/allocation/notifications/select-scenario', function (req, res) {
    var scenario = req.body['notification-scenario']
    if (!scenario) {
      return res.redirect('/' + version + '/certificates-of-compliance/m3/allocation/notifications/select-scenario?error=true')
    }
    req.session.data['m2-notification-scenario'] = scenario
    res.redirect('/' + version + '/certificates-of-compliance/m3/allocation/notifications/review-send')
  })

  // ------------------------------------------
  // GET /m3/allocation/notifications/review-send
  // ------------------------------------------
  router.get('/certificates-of-compliance/m3/allocation/notifications/review-send', function (req, res) {
    var scenarioKey = req.session.data['m2-notification-scenario']
    if (!scenarioKey || !SCENARIOS[scenarioKey]) {
      return res.redirect('/' + version + '/certificates-of-compliance/m3/allocation/notifications/select-scenario')
    }

    var scenario = SCENARIOS[scenarioKey]
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var matchingCerts = allCerts.filter(scenario.filter)

    res.render(version + '/certificates-of-compliance/m3/allocation/notifications/review-send', {
      scenarioLabel: scenario.label,
      recipientCount: matchingCerts.length,
      templatePath: scenario.templatePath,
      version: version
    })
  })

  // ------------------------------------------
  // POST /m3/allocation/notifications/send
  // ------------------------------------------
  router.post('/certificates-of-compliance/m3/allocation/notifications/send', function (req, res) {
    var scenarioKey = req.session.data['m2-notification-scenario']
    if (!scenarioKey || !SCENARIOS[scenarioKey]) {
      return res.redirect('/' + version + '/certificates-of-compliance/m3/allocation/notifications/select-scenario')
    }

    var scenario = SCENARIOS[scenarioKey]
    var overrides = req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {}
    var allCerts = enrichCertificates(overrides)
    var matchingCerts = allCerts.filter(scenario.filter)
    var count = matchingCerts.length

    // Mark each matching cert as contacted
    matchingCerts.forEach(function (cert) {
      var existingOverride = overrides[cert.orgId] || {}
      overrides[cert.orgId] = Object.assign({}, existingOverride, {
        contacted: true,
        contactedDate: formatDisplayDate(new Date().toISOString().split('T')[0]),
        contactedScenario: scenarioKey
      })
    })
    req.session.data[SESSION_KEYS.STATUS_OVERRIDES] = overrides

    // Add to sent history
    var currentUser = req.session.data['currentUser']
    var sentHistory = req.session.data[SESSION_KEYS.SENT_HISTORY] || []
    sentHistory.unshift({
      scenario: scenario.label,
      recipientCount: count,
      dateSent: formatDisplayDate(new Date().toISOString().split('T')[0]),
      sentBy: (currentUser && currentUser.name) || 'Current user'
    })
    req.session.data[SESSION_KEYS.SENT_HISTORY] = sentHistory

    // Set success banner and clear scenario selection
    req.session.data[SESSION_KEYS.SEND_SUCCESS] = 'Email sent to ' + count + ' producers'
    delete req.session.data['m2-notification-scenario']

    res.redirect('/' + version + '/certificates-of-compliance/m3/allocation/notifications')
  })
}

module.exports = { registerM3AllocationRoutes }
