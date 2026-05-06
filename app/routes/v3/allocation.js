// ============================================
// V3 ALLOCATION ROUTES — iteration 2 (in progress)
// ============================================
//
// Currently exposes only the team-lead distribute and assign flows.
// The three-journey structure (EA team lead, EA caseworker, devolved
// nations) is being added in subsequent commits.
//
// Exports: registerM3AllocationRoutes
// ============================================

var certificatesData = require('../../data/certificates.json')
var cocUtils = require('../../lib/coc-utils')
var teamConfig = require('../../data/team-config.json')
var getObligationStatus = cocUtils.getObligationStatus
var getMaterialBreakdown = cocUtils.getMaterialBreakdown
var getObligationPercent = cocUtils.getObligationPercent
var version = 'v3'

var SESSION_KEYS = {
  ALLOCATIONS: 'm3-allocations',
  PROPOSED: 'm3-proposed-allocations',
  SUCCESS_BANNER: 'm3-allocation-success',
  STATUS_OVERRIDES: 'mvp-coc-status-overrides'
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
// PERSONAS — three regulator personas the iter2 regulator-index switches between
// ============================================

var PERSONAS = {
  'ea-team-lead': {
    currentUser: {
      id: 'cs-tl-01',
      name: 'Rachel Adams',
      role: 'team-lead',
      team: 'compliance-schemes',
      teamLabel: 'Environment Agency',
      roleLabel: 'Team Lead'
    },
    landing: '/certificates-of-compliance/allocation/ea-team-lead/certificates'
  },
  'ea-caseworker': {
    currentUser: {
      id: 'cs-cw-01',
      name: 'Sarah Sheridan',
      role: 'caseworker',
      team: 'compliance-schemes',
      teamLabel: 'Environment Agency',
      roleLabel: 'Caseworker'
    },
    landing: '/certificates-of-compliance/allocation/ea-caseworker/certificates'
  },
  'devolved': {
    currentUser: {
      id: 'dn-cw-01',
      name: 'Bethan Williams',
      role: 'caseworker',
      team: 'devolved-nations',
      teamLabel: 'Devolved nations regulator',
      roleLabel: 'Caseworker',
      region: 'Wales'
    },
    landing: '/certificates-of-compliance/allocation/devolved/certificates'
  }
}

// ============================================
// ROUTE REGISTRATION
// ============================================

function registerM3AllocationRoutes (router) {

  // ------------------------------------------
  // POST /allocation/set-persona — switch persona from regulator-index cards
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/set-persona', function (req, res) {
    var key = req.body.persona
    var persona = PERSONAS[key]
    if (!persona) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/regulator-index')
    }
    req.session.data['currentUser'] = persona.currentUser
    res.redirect('/' + version + persona.landing)
  })

  // ------------------------------------------
  // GET /m3/distribute-settings
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/distribute-settings', function (req, res) {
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

    res.render(version + '/certificates-of-compliance/allocation/distribute-settings', {
      teamMembers: teamMembers,
      unallocatedCount: unallocated.length,
      unallocatedCerts: unallocated,
      version: version
    })
  })

  // ------------------------------------------
  // POST /m3/distribute-settings
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/distribute-settings', function (req, res) {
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

    res.redirect('/' + version + '/certificates-of-compliance/allocation/distribute-review')
  })

  // ------------------------------------------
  // GET /m3/distribute-review
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/distribute-review', function (req, res) {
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

    res.render(version + '/certificates-of-compliance/allocation/distribute-review', {
      reviewData: reviewData,
      totalToAssign: totalToAssign,
      version: version
    })
  })

  // ------------------------------------------
  // POST /m3/distribute-review
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/distribute-review', function (req, res) {
    var proposed = req.session.data[SESSION_KEYS.PROPOSED] || {}
    var existing = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    Object.assign(existing, proposed)
    req.session.data[SESSION_KEYS.ALLOCATIONS] = existing

    var count = Object.keys(proposed).length
    delete req.session.data[SESSION_KEYS.PROPOSED]
    delete req.session.data['m3-custom-counts']

    req.session.data[SESSION_KEYS.SUCCESS_BANNER] = { type: 'distribute', count: count }
    res.redirect('/' + version + '/certificates-of-compliance/allocation/overview')
  })

  // ------------------------------------------
  // GET /m3/assign
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/assign', function (req, res) {
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var unallocatedCerts = allCerts.filter(function (cert) {
      return cert.submissionStatus !== 'Not submitted' &&
             cert.submissionStatus !== 'Late' &&
             cert.reviewStatus === 'Pending' &&
             !cert.allocatedTo
    })

    res.render(version + '/certificates-of-compliance/allocation/assign', {
      unallocatedCerts: unallocatedCerts,
      teamMembers: getTeamMembers(),
      version: version
    })
  })

  // ------------------------------------------
  // POST /m3/assign
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/assign', function (req, res) {
    var selectedOrgs = req.body['m3-selected-orgs']
    var memberId = req.body['m3-assign-to']

    // Validate — redirect back to overview with error flags
    if (!memberId || !selectedOrgs) {
      var errors = []
      if (!memberId) errors.push('no-member')
      if (!selectedOrgs) errors.push('no-selection')
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/overview?assignError=' + errors.join(','))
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
    res.redirect('/' + version + '/certificates-of-compliance/allocation/overview')
  })

}

module.exports = { registerM3AllocationRoutes }
