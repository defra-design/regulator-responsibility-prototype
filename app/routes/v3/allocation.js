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
var filterBySearch = cocUtils.filterBySearch
var version = 'v3'

var SESSION_KEYS = {
  ALLOCATIONS: 'm3-allocations',
  PROPOSED: 'm3-proposed-allocations',
  SUCCESS_BANNER: 'm3-allocation-success',
  STATUS_OVERRIDES: 'mvp-coc-status-overrides',
  COMMENTS: 'm3-case-comments'
}

// ============================================
// HELPER: Case comments (shared across all 3 personas)
// ============================================
//
// Append-only log of case notes per orgId. Visible to all personas.
// Each entry: { id, author, roleLabel, teamLabel, region, timestamp, text }

function getCommentsFor (req, orgId) {
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  var list = bag[orgId] || []
  // Newest first for display.
  return list.slice().sort(function (a, b) {
    return new Date(b.timestamp) - new Date(a.timestamp)
  })
}

function addCommentForUser (req, orgId, text, currentUser) {
  var trimmed = (text || '').trim()
  if (!trimmed || !orgId) return false
  var bag = req.session.data[SESSION_KEYS.COMMENTS] || {}
  if (!bag[orgId]) bag[orgId] = []
  bag[orgId].push({
    id: 'c-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    author: currentUser.name || 'Unknown user',
    roleLabel: currentUser.roleLabel || '',
    teamLabel: currentUser.teamLabel || '',
    region: currentUser.region || '',
    timestamp: new Date().toISOString(),
    text: trimmed
  })
  req.session.data[SESSION_KEYS.COMMENTS] = bag
  return true
}

// ============================================
// HELPER: Build previous-3-years history for a cert
// ============================================
//
// Duplicated from mvp-coc.js so the allocation pages can render the same
// "Previous years" block as the mvp detail page without coupling to the
// mvp routes. The seeding is deterministic per orgId — both pages will
// show identical history for the same producer.

function _orgHash (str) {
  var h = 0
  for (var i = 0; i < str.length; i++) {
    h = ((h << 5) - h) + str.charCodeAt(i)
    h = h & h
  }
  return h
}

function _historicalDate (orgId, year) {
  var h = _orgHash(orgId + '-date-' + year)
  var month = Math.abs(h % 11) + 1
  var day = Math.abs((h >> 4) % 28) + 1
  var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  return day + ' ' + months[month] + ' ' + (year + 1)
}

function _historicalRef (orgId, year) {
  var h = _orgHash(orgId + '-ref-' + year)
  var num = Math.abs(h % 9000000) + 1000000
  return 'C' + (year % 100) + 'EP' + num
}

function buildPreviousCertificates (cert) {
  var complianceYear = parseInt(cert.complianceYear, 10) || 2026
  var detailBase = '/' + version + '/certificates-of-compliance/mvp/historical-certificate-details'
  var previous = []
  var orgHash = _orgHash(cert.orgId)
  var patterns = [
    ['submitted-met',     'submitted-met',     'submitted-met'],
    ['submitted-not-met', 'submitted-met',     'submitted-met'],
    ['submitted-met',     'submitted-met',     'submitted-not-met'],
    ['submitted-met',     'submitted-not-met', 'submitted-met'],
    ['not-submitted',     'submitted-met',     'submitted-met'],
    ['submitted-met',     'not-submitted',     'submitted-met'],
    ['submitted-met',     'submitted-not-met', 'not-submitted'],
    ['submitted-not-met', 'submitted-not-met', 'submitted-met']
  ]
  var pattern = patterns[Math.abs(orgHash) % patterns.length]

  for (var offset = 3; offset >= 1; offset--) {
    var year = complianceYear - offset
    var state = pattern[3 - offset]
    var entry = { year: year }
    if (state === 'not-submitted') {
      entry.submissionStatus = 'Not submitted'
      entry.submissionStatusClass = 'govuk-tag--grey'
      entry.obligationStatus = 'Not met'
      entry.obligationStatusClass = 'govuk-tag--red'
      entry.submissionDate = null
      entry.reference = '–'
      entry.linkUrl = null
    } else {
      var isMet = state === 'submitted-met'
      entry.submissionStatus = 'Submitted'
      entry.submissionStatusClass = 'govuk-tag--blue'
      entry.obligationStatus = isMet ? 'Met' : 'Not met'
      entry.obligationStatusClass = isMet ? 'govuk-tag--green' : 'govuk-tag--red'
      entry.submissionDate = _historicalDate(cert.orgId, year)
      entry.reference = _historicalRef(cert.orgId, year)
      entry.linkUrl = detailBase + '?orgId=' + encodeURIComponent(cert.orgId) + '&year=' + year
    }
    previous.push(entry)
  }
  return previous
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
// HELPER: Seed prototype allocations on first visit
// ============================================
//
// Gives the EA caseworker (cs-cw-01) a realistic starting state:
// 10 cases assigned to them, 50 distributed across the other 9
// compliance-schemes caseworkers. Runs once per session — won't
// overwrite once the user has clicked Distribute or Assign.
function seedAllocationsIfEmpty (req) {
  if (req.session.data[SESSION_KEYS.ALLOCATIONS]) return
  var caseworkers = getTeamMembers()
  if (!caseworkers || caseworkers.length === 0) return

  // Use only certs that are still in flight (Pending review, submitted) —
  // seeding allocations onto Accepted/Cancelled cases is meaningless.
  var certs = enrichCertificates({}).filter(function (c) {
    return c.reviewStatus === 'Pending' &&
      c.submissionStatus !== 'Not submitted' &&
      c.submissionStatus !== 'Late'
  })

  // Stable order: alphabetical by orgName so the seed is deterministic.
  certs.sort(function (a, b) { return a.orgName.localeCompare(b.orgName) })

  var allocations = {}
  var i = 0
  // 10 to the current EA caseworker persona (cs-cw-01).
  for (; i < 10 && i < certs.length; i++) {
    allocations[certs[i].orgId] = caseworkers[0].id
  }
  // 50 round-robined across the other 9 caseworkers.
  var others = caseworkers.slice(1)
  for (var j = 0; j < 50 && i < certs.length && others.length > 0; j++, i++) {
    allocations[certs[i].orgId] = others[j % others.length].id
  }

  req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations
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
// HELPER: Build per-tab data + stat panels for an allocation list page
// ============================================
//
// Takes the full enriched+allocation-stamped cert list and returns
// everything needed to render submissions-tabs--allocation +
// allocation-stats + compliance-progress-stats.
//
// Tab definitions:
//   Pending       reviewStatus Pending, submission status not "Not submitted"
//   Accepted      reviewStatus Accepted
//   Not submitted submission status "Not submitted" or "Late"

function buildListPageData (allCerts, currentUserId) {
  // Default DOM order is alphabetical by orgName. The "Assigned to"
  // column header carries aria-sort="ascending" so the MoJ sortable-table
  // module re-sorts on init to put unallocated rows first; ties (within
  // unallocated, or within an assignee) fall back to the orgName order
  // we set here.
  var byOrgName = function (a, b) { return a.orgName.localeCompare(b.orgName) }

  var pending = allCerts.filter(function (c) {
    return c.submissionStatus !== 'Not submitted' &&
           c.submissionStatus !== 'Late' &&
           c.reviewStatus === 'Pending'
  }).sort(byOrgName)

  var accepted = allCerts.filter(function (c) {
    return c.reviewStatus === 'Accepted'
  }).sort(byOrgName)

  var notSubmitted = allCerts.filter(function (c) {
    return c.submissionStatus === 'Not submitted' || c.submissionStatus === 'Late'
  }).sort(byOrgName)

  // Allocation stats — based on submitted+pending (the "live" pile of work).
  // Completed = anything Accepted/Cancelled that was at some point assigned.
  var awaiting = pending
  var allocatedCount = awaiting.filter(function (c) { return !!c.allocatedTo }).length
  var unallocatedCount = awaiting.length - allocatedCount
  var completedCount = allCerts.filter(function (c) {
    return (c.reviewStatus === 'Accepted' || c.reviewStatus === 'Cancelled') && c.allocatedTo
  }).length

  // Compliance progress stats — across all certs.
  var metSubmitted = accepted.filter(function (c) { return c.obligationStatus === 'met' }).length
  var notMetSubmitted = accepted.filter(function (c) { return c.obligationStatus !== 'met' }).length

  // Mine vs all count (used by view toggle).
  var mineCount = currentUserId
    ? allCerts.filter(function (c) { return c.allocatedTo === currentUserId }).length
    : 0

  return {
    pendingTab: { data: pending, count: pending.length },
    acceptedTab: { data: accepted, count: accepted.length },
    notSubmittedTab: { data: notSubmitted, count: notSubmitted.length },
    pendingCount: pending.length,
    acceptedCount: accepted.length,
    notSubmittedCount: notSubmitted.length,
    allocationStats: {
      allocated: allocatedCount,
      unallocated: unallocatedCount,
      completed: completedCount
    },
    complianceStats: {
      metSubmitted: metSubmitted,
      notMetSubmitted: notMetSubmitted,
      notSubmitted: notSubmitted.length,
      pending: pending.length
    },
    mineCount: mineCount,
    allCount: allCerts.length
  }
}

// Filter cert list to only those assigned to a specific caseworker.
function filterToMine (allCerts, currentUserId) {
  return allCerts.filter(function (c) { return c.allocatedTo === currentUserId })
}

// ============================================
// HELPER: Derive a region from orgId for the devolved-nations journey
// ============================================
//
// The prototype doesn't carry region data on certs, so we derive
// it deterministically by hashing orgId. Real data would come from
// the producer's registered nation.

var DEVOLVED_REGIONS = ['Wales', 'Scotland', 'Northern Ireland']

function regionForOrgId (orgId) {
  var s = String(orgId || '')
  var sum = 0
  for (var i = 0; i < s.length; i++) sum += s.charCodeAt(i)
  return DEVOLVED_REGIONS[sum % DEVOLVED_REGIONS.length]
}

function tagCertsWithRegion (certs) {
  return certs.map(function (c) {
    return Object.assign({}, c, { region: regionForOrgId(c.orgId) })
  })
}

function filterToRegion (certs, region) {
  if (!region) return certs
  return certs.filter(function (c) { return c.region === region })
}

// ============================================
// HELPER: Derive submission display status (used by search-results table)
// ============================================

function deriveDisplayStatus (cert) {
  if (cert.reviewStatus === 'Cancelled') {
    return { displayStatus: 'Cancelled', displayStatusClass: 'govuk-tag--grey' }
  }
  if (cert.reviewStatus === 'Accepted') {
    return { displayStatus: 'Accepted', displayStatusClass: 'govuk-tag--blue' }
  }
  if (cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late') {
    return { displayStatus: 'Not submitted', displayStatusClass: 'govuk-tag--grey' }
  }
  return { displayStatus: 'Pending', displayStatusClass: 'govuk-tag--dark-grey' }
}

// ============================================
// HELPER: Build search variables for list pages
// ============================================
//
// Reads ?mvp-coc-search=, runs a substring filter against the scoped
// cert list (already filtered to producer-type / region as relevant),
// and returns the term + enriched server-side results + the trimmed
// JSON dataset the client-side v3-search module uses for live results.

function buildSearchVars (req, scopedCerts) {
  var searchTerm = String(req.query['mvp-coc-search'] || '').trim()
  var searchResults = []
  if (searchTerm) {
    searchResults = filterBySearch(scopedCerts, searchTerm).map(function (cert) {
      return Object.assign({}, cert, deriveDisplayStatus(cert))
    })
  }
  var searchData = scopedCerts.map(function (cert) {
    var d = deriveDisplayStatus(cert)
    return {
      orgId: cert.orgId,
      orgName: cert.orgName,
      displayStatus: d.displayStatus,
      displayStatusClass: d.displayStatusClass,
      obligationStatus: cert.obligationStatus
    }
  })
  return { searchTerm: searchTerm, searchResults: searchResults, searchData: searchData }
}

// ============================================
// PERSONAS — three regulator personas the iter2 journeys auto-apply on entry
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
    }
  },
  'ea-caseworker': {
    currentUser: {
      id: 'cs-cw-01',
      name: 'Sarah Sheridan',
      role: 'caseworker',
      team: 'compliance-schemes',
      teamLabel: 'Environment Agency',
      roleLabel: 'Caseworker'
    }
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
    }
  }
}

// Set currentUser to a journey's persona if it isn't already set to that persona.
// Called at the start of each journey GET so any direct link (from the master
// index, a bookmark, or a snapshot) lands the user in the right persona context.
function applyPersonaForJourney (req, key) {
  var persona = PERSONAS[key]
  if (!persona) return
  var current = req.session.data['currentUser']
  if (!current || current.id !== persona.currentUser.id) {
    req.session.data['currentUser'] = persona.currentUser
  }
}

// ============================================
// ROUTE REGISTRATION
// ============================================

function registerM3AllocationRoutes (router) {

  // ============================================
  // EA TEAM LEAD JOURNEY
  // ============================================

  // ------------------------------------------
  // GET /allocation/ea-team-lead/certificates
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/ea-team-lead/certificates', function (req, res) {
    applyPersonaForJourney(req, 'ea-team-lead')
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var activeView = req.query.view === 'mine' ? 'mine' : 'all'
    var visibleCerts = activeView === 'mine'
      ? filterToMine(allCerts, currentUser.id)
      : allCerts

    var data = buildListPageData(visibleCerts, currentUser.id)
    data.allCount = allCerts.length
    data.mineCount = filterToMine(allCerts, currentUser.id).length

    var search = buildSearchVars(req, allCerts)

    var successBanner = req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    delete req.session.data[SESSION_KEYS.SUCCESS_BANNER]

    res.render(version + '/certificates-of-compliance/allocation/ea-team-lead/certificates', Object.assign(data, search, {
      activeView: activeView,
      activeTab: req.query.tab || 'pending',
      currentUserId: currentUser.id,
      successBanner: successBanner,
      version: version
    }))
  })

  // ------------------------------------------
  // GET /allocation/ea-team-lead/certificate-details
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/ea-team-lead/certificate-details', function (req, res) {
    applyPersonaForJourney(req, 'ea-team-lead')
    var orgId = req.query.orgId
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/ea-team-lead/certificates')
    }

    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'

    res.render(version + '/certificates-of-compliance/allocation/ea-team-lead/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      isMonitoring: isMonitoring,
      previousCertificates: buildPreviousCertificates(cert),
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      comments: getCommentsFor(req, orgId),
      addCommentUrl: '/' + version + '/certificates-of-compliance/allocation/ea-team-lead/add-comment',
      version: version
    })
  })

  // ------------------------------------------
  // POST /allocation/ea-team-lead/add-comment
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/ea-team-lead/add-comment', function (req, res) {
    var orgId = req.body.orgId
    var text = req.body['comment-text']
    var currentUser = req.session.data['currentUser'] || {}
    addCommentForUser(req, orgId, text, currentUser)
    res.redirect('/' + version + '/certificates-of-compliance/allocation/ea-team-lead/certificate-details?orgId=' + encodeURIComponent(orgId) + '#case-notes')
  })

  // ============================================
  // EA CASEWORKER JOURNEY
  // ============================================

  // ------------------------------------------
  // GET /allocation/ea-caseworker/certificates
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/ea-caseworker/certificates', function (req, res) {
    applyPersonaForJourney(req, 'ea-caseworker')
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var producerType = req.query['producer-type'] === 'compliance-scheme' ? 'compliance-scheme' : 'direct-producer'
    var directProducerCount = allCerts.filter(function (c) { return c.type === 'direct-producer' }).length
    var complianceSchemeCount = allCerts.filter(function (c) { return c.type === 'compliance-scheme' }).length

    var typeFilteredCerts = allCerts.filter(function (c) { return c.type === producerType })

    var activeView = req.query.view === 'mine' ? 'mine' : 'all'
    var visibleCerts = activeView === 'mine'
      ? filterToMine(typeFilteredCerts, currentUser.id)
      : typeFilteredCerts

    var data = buildListPageData(visibleCerts, currentUser.id)
    data.allCount = typeFilteredCerts.length
    data.mineCount = filterToMine(typeFilteredCerts, currentUser.id).length

    var search = buildSearchVars(req, typeFilteredCerts)

    var successBanner = req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    delete req.session.data[SESSION_KEYS.SUCCESS_BANNER]

    res.render(version + '/certificates-of-compliance/allocation/ea-caseworker/certificates', Object.assign(data, search, {
      activeView: activeView,
      activeTab: req.query.tab || 'pending',
      currentUserId: currentUser.id,
      producerType: producerType,
      directProducerCount: directProducerCount,
      complianceSchemeCount: complianceSchemeCount,
      successBanner: successBanner,
      version: version
    }))
  })

  // ------------------------------------------
  // GET /allocation/ea-caseworker/certificate-details
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/ea-caseworker/certificate-details', function (req, res) {
    applyPersonaForJourney(req, 'ea-caseworker')
    var orgId = req.query.orgId
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers())

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/ea-caseworker/certificates')
    }

    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
    var isMine = cert.allocatedTo === currentUser.id
    var isUnallocated = !cert.allocatedTo

    // One-time "Case assigned to you" banner after a self-assign POST.
    var banner = req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    var assignSuccess = !!(banner && banner.type === 'self-assign' && banner.orgId === orgId)
    if (assignSuccess) {
      delete req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    }

    res.render(version + '/certificates-of-compliance/allocation/ea-caseworker/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      isMonitoring: isMonitoring,
      isMine: isMine,
      isUnallocated: isUnallocated,
      assignSuccess: assignSuccess,
      previousCertificates: buildPreviousCertificates(cert),
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      comments: getCommentsFor(req, orgId),
      addCommentUrl: '/' + version + '/certificates-of-compliance/allocation/ea-caseworker/add-comment',
      version: version
    })
  })

  // ------------------------------------------
  // POST /allocation/ea-caseworker/add-comment
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/ea-caseworker/add-comment', function (req, res) {
    var orgId = req.body.orgId
    var text = req.body['comment-text']
    var currentUser = req.session.data['currentUser'] || {}
    addCommentForUser(req, orgId, text, currentUser)
    res.redirect('/' + version + '/certificates-of-compliance/allocation/ea-caseworker/certificate-details?orgId=' + encodeURIComponent(orgId) + '#case-notes')
  })

  // ------------------------------------------
  // POST /allocation/ea-caseworker/assign-to-me
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/ea-caseworker/assign-to-me', function (req, res) {
    var currentUser = req.session.data['currentUser'] || {}
    if (!currentUser.id) {
      return res.redirect('/')
    }

    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]

    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var assigned = 0
    selected.forEach(function (orgId) {
      // Only allow self-assigning unallocated cases.
      if (!allocations[orgId]) {
        allocations[orgId] = currentUser.id
        assigned++
      }
    })
    req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations

    if (assigned > 0) {
      req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
        type: 'self-assign',
        count: assigned,
        orgId: selected[0]
      }
    }

    // When triggered from the certificate-details page, return there so the
    // user sees the in-context confirmation rather than being bounced to the list.
    if (req.body['return-to'] === 'detail' && selected[0]) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/ea-caseworker/certificate-details?orgId=' + encodeURIComponent(selected[0]))
    }
    res.redirect('/' + version + '/certificates-of-compliance/allocation/ea-caseworker/certificates?view=mine')
  })

  // ------------------------------------------
  // GET /allocation/ea-caseworker/assign-self?orgId=X
  // Link-style self-assign — used by the "Assign to me" action in the
  // certificate-details summary list. Performs the same effect as the
  // POST /assign-to-me handler but accepts a single orgId in the query
  // string so it can sit inside a govukSummaryList actions item.
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/ea-caseworker/assign-self', function (req, res) {
    applyPersonaForJourney(req, 'ea-caseworker')
    var currentUser = req.session.data['currentUser'] || {}
    var orgId = req.query.orgId
    if (!currentUser.id || !orgId) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/ea-caseworker/certificates')
    }
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    if (!allocations[orgId]) {
      allocations[orgId] = currentUser.id
      req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations
      req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
        type: 'self-assign',
        count: 1,
        orgId: orgId
      }
    }
    res.redirect('/' + version + '/certificates-of-compliance/allocation/ea-caseworker/certificate-details?orgId=' + encodeURIComponent(orgId))
  })

  // ------------------------------------------
  // GET /allocation/ea-caseworker/unassign-self?orgId=X
  // Link-style unassign — only unassigns when the case is currently the
  // caller's, never another caseworker's.
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/ea-caseworker/unassign-self', function (req, res) {
    applyPersonaForJourney(req, 'ea-caseworker')
    var currentUser = req.session.data['currentUser'] || {}
    var orgId = req.query.orgId
    if (!currentUser.id || !orgId) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/ea-caseworker/certificates')
    }
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    if (allocations[orgId] === currentUser.id) {
      delete allocations[orgId]
      req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations
      req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
        type: 'self-unassign',
        count: 1,
        orgId: orgId
      }
    }
    res.redirect('/' + version + '/certificates-of-compliance/allocation/ea-caseworker/certificate-details?orgId=' + encodeURIComponent(orgId))
  })

  // ------------------------------------------
  // POST /allocation/ea-caseworker/unassign
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/ea-caseworker/unassign', function (req, res) {
    var currentUser = req.session.data['currentUser'] || {}
    if (!currentUser.id) {
      return res.redirect('/')
    }

    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]

    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var unassigned = 0
    selected.forEach(function (orgId) {
      // Only allow unassigning own cases — never others'.
      if (allocations[orgId] === currentUser.id) {
        delete allocations[orgId]
        unassigned++
      }
    })
    req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations

    if (unassigned > 0) {
      req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
        type: 'unassign',
        count: unassigned
      }
    }
    res.redirect('/' + version + '/certificates-of-compliance/allocation/ea-caseworker/certificates?view=mine')
  })

  // ============================================
  // DEVOLVED NATIONS JOURNEY
  // ============================================

  // ------------------------------------------
  // GET /allocation/devolved/certificates
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/devolved/certificates', function (req, res) {
    applyPersonaForJourney(req, 'devolved')
    seedAllocationsIfEmpty(req)
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers().concat(
      teamConfig.teams['devolved-nations'].members.caseworker
    ))
    allCerts = tagCertsWithRegion(allCerts)

    // Devolved persona only sees cases in their region.
    var regionCerts = filterToRegion(allCerts, currentUser.region)

    var activeView = req.query.view === 'mine' ? 'mine' : 'all'
    var visibleCerts = activeView === 'mine'
      ? filterToMine(regionCerts, currentUser.id)
      : regionCerts

    var data = buildListPageData(visibleCerts, currentUser.id)
    data.allCount = regionCerts.length
    data.mineCount = filterToMine(regionCerts, currentUser.id).length

    var search = buildSearchVars(req, regionCerts)

    var successBanner = req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    delete req.session.data[SESSION_KEYS.SUCCESS_BANNER]

    res.render(version + '/certificates-of-compliance/allocation/devolved/certificates', Object.assign(data, search, {
      activeView: activeView,
      activeTab: req.query.tab || 'pending',
      currentUserId: currentUser.id,
      region: currentUser.region,
      successBanner: successBanner,
      version: version
    }))
  })

  // ------------------------------------------
  // GET /allocation/devolved/certificate-details
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/devolved/certificate-details', function (req, res) {
    applyPersonaForJourney(req, 'devolved')
    var orgId = req.query.orgId
    var currentUser = req.session.data['currentUser'] || {}
    var allCerts = enrichCertificates(req.session.data[SESSION_KEYS.STATUS_OVERRIDES] || {})
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    allCerts = addAllocationData(allCerts, allocations, getTeamMembers().concat(
      teamConfig.teams['devolved-nations'].members.caseworker
    ))
    allCerts = tagCertsWithRegion(allCerts)

    var cert = allCerts.find(function (c) { return c.orgId === orgId })
    if (!cert) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/devolved/certificates')
    }

    var isMonitoring = cert.submissionStatus === 'Not submitted' || cert.submissionStatus === 'Late'
    var isMine = cert.allocatedTo === currentUser.id
    var isUnallocated = !cert.allocatedTo

    var banner = req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    var assignSuccess = !!(banner && banner.type === 'self-assign' && banner.orgId === orgId)
    if (assignSuccess) {
      delete req.session.data[SESSION_KEYS.SUCCESS_BANNER]
    }

    res.render(version + '/certificates-of-compliance/allocation/devolved/certificate-details', {
      cert: cert,
      obligationStatus: cert.obligationStatus,
      breakdown: cert.breakdown,
      isMonitoring: isMonitoring,
      isMine: isMine,
      isUnallocated: isUnallocated,
      assignSuccess: assignSuccess,
      region: currentUser.region,
      previousCertificates: buildPreviousCertificates(cert),
      deadlinePassed: !!req.session.data['mvp-coc-deadline-passed'],
      comments: getCommentsFor(req, orgId),
      addCommentUrl: '/' + version + '/certificates-of-compliance/allocation/devolved/add-comment',
      version: version
    })
  })

  // ------------------------------------------
  // POST /allocation/devolved/add-comment
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/devolved/add-comment', function (req, res) {
    var orgId = req.body.orgId
    var text = req.body['comment-text']
    var currentUser = req.session.data['currentUser'] || {}
    addCommentForUser(req, orgId, text, currentUser)
    res.redirect('/' + version + '/certificates-of-compliance/allocation/devolved/certificate-details?orgId=' + encodeURIComponent(orgId) + '#case-notes')
  })

  // ------------------------------------------
  // POST /allocation/devolved/assign-to-me
  // ------------------------------------------
  router.post('/certificates-of-compliance/allocation/devolved/assign-to-me', function (req, res) {
    var currentUser = req.session.data['currentUser'] || {}
    if (!currentUser.id) {
      return res.redirect('/')
    }

    var selected = req.body['selected-orgs']
    if (!selected) selected = []
    if (!Array.isArray(selected)) selected = [selected]

    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    var assigned = 0
    selected.forEach(function (orgId) {
      // Only allow self-assigning unallocated cases inside the current user's region.
      if (!allocations[orgId] && regionForOrgId(orgId) === currentUser.region) {
        allocations[orgId] = currentUser.id
        assigned++
      }
    })
    req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations

    if (assigned > 0) {
      req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
        type: 'self-assign',
        count: assigned,
        orgId: selected[0]
      }
    }

    if (req.body['return-to'] === 'detail' && selected[0]) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/devolved/certificate-details?orgId=' + encodeURIComponent(selected[0]))
    }
    res.redirect('/' + version + '/certificates-of-compliance/allocation/devolved/certificates?view=mine')
  })

  // ------------------------------------------
  // GET /allocation/devolved/assign-self?orgId=X
  // Link-style self-assign for the certificate-details summary list.
  // ------------------------------------------
  router.get('/certificates-of-compliance/allocation/devolved/assign-self', function (req, res) {
    applyPersonaForJourney(req, 'devolved')
    var currentUser = req.session.data['currentUser'] || {}
    var orgId = req.query.orgId
    if (!currentUser.id || !orgId) {
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/devolved/certificates')
    }
    var allocations = req.session.data[SESSION_KEYS.ALLOCATIONS] || {}
    if (!allocations[orgId] && regionForOrgId(orgId) === currentUser.region) {
      allocations[orgId] = currentUser.id
      req.session.data[SESSION_KEYS.ALLOCATIONS] = allocations
      req.session.data[SESSION_KEYS.SUCCESS_BANNER] = {
        type: 'self-assign',
        count: 1,
        orgId: orgId
      }
    }
    res.redirect('/' + version + '/certificates-of-compliance/allocation/devolved/certificate-details?orgId=' + encodeURIComponent(orgId))
  })

  // ============================================
  // TEAM-LEAD DISTRIBUTE & ASSIGN (kept at original URLs, used by EA team lead)
  // ============================================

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
    res.redirect('/' + version + '/certificates-of-compliance/allocation/ea-team-lead/certificates')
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

    // Validate — redirect back to assign page with error flags
    if (!memberId || !selectedOrgs) {
      var errors = []
      if (!memberId) errors.push('no-member')
      if (!selectedOrgs) errors.push('no-selection')
      return res.redirect('/' + version + '/certificates-of-compliance/allocation/assign?assignError=' + errors.join(','))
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
    res.redirect('/' + version + '/certificates-of-compliance/allocation/ea-team-lead/certificates')
  })

}

module.exports = { registerM3AllocationRoutes }
