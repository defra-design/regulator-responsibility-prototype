// ============================================
// COC FILTERING LIBRARY
// ============================================
//
// Per-tab filtering functions for the certificate of compliance list page.
// Each tab (review, tracking, completed) has its own session key namespace
// to prevent filter state leaking between tabs.
//
// Structure mirrors registration-filtering.js with:
// - AND logic between filter groups
// - OR logic within filter groups
// - Checkbox values normalised to arrays
//
// Exports: 12 functions (4 per tab)
//
// ============================================

// ============================================
// HELPER: Normalise checkbox values to array
// ============================================

/**
 * Normalise session data value to an array.
 * GOV.UK Prototype Kit stores single checkbox selections as a string
 * and multiple selections as an array. This ensures we always work
 * with arrays for consistent filtering.
 *
 * @param {*} value - Session data value (string, array, or undefined)
 * @returns {Array} Normalised array
 */
function normalise (value) {
  if (!value) return []
  return Array.isArray(value) ? value : [value]
}

// ============================================
// REVIEW TAB FILTERS (session prefix: coc-)
// ============================================

/**
 * Extract review tab filter values from session data.
 *
 * Session keys:
 * - coc-obligation-status: checkboxes (met, partial, not-met)
 * - coc-submission-status: checkboxes (Submitted, Late)
 * - coc-org-type: checkboxes (compliance-scheme, direct-producer)
 * - coc-organisation-name: text search
 *
 * @param {object} sessionData - req.session.data
 * @returns {object} Structured filter values
 */
function getCocReviewFilterValues (sessionData) {
  return {
    selectedObligationStatuses: normalise(sessionData['coc-obligation-status']),
    selectedSubmissionStatuses: normalise(sessionData['coc-submission-status']),
    selectedOrgTypes: normalise(sessionData['coc-org-type']),
    searchName: sessionData['coc-organisation-name'] || '',
    selectedAssignedTo: normalise(sessionData['coc-assigned-to'])
  }
}

/**
 * Filter review certificates based on active filters.
 * AND between groups, OR within groups.
 *
 * @param {Array} certificates - Array of enriched certificate objects
 * @param {object} filterValues - From getCocReviewFilterValues
 * @returns {Array} Filtered certificates
 */
function filterCocReviewCertificates (certificates, filterValues) {
  if (!Array.isArray(certificates)) return []

  let filtered = [...certificates]

  const {
    selectedObligationStatuses,
    selectedSubmissionStatuses,
    selectedOrgTypes,
    searchName,
    selectedAssignedTo
  } = filterValues

  // Filter 1: Organisation name / ID search (case-insensitive partial match)
  if (searchName && searchName.trim() !== '') {
    const term = searchName.toLowerCase().trim()
    filtered = filtered.filter(cert =>
      cert.orgName.toLowerCase().includes(term) ||
      cert.orgId.toLowerCase().includes(term)
    )
  }

  // Filter 2: Obligation status (met / partial / not-met)
  if (selectedObligationStatuses.length > 0) {
    filtered = filtered.filter(cert =>
      selectedObligationStatuses.includes(cert.obligationStatus)
    )
  }

  // Filter 3: Submission status (Submitted / Late)
  if (selectedSubmissionStatuses.length > 0) {
    filtered = filtered.filter(cert =>
      selectedSubmissionStatuses.includes(cert.submissionStatus)
    )
  }

  // Filter 4: Organisation type
  if (selectedOrgTypes.length > 0) {
    filtered = filtered.filter(cert =>
      selectedOrgTypes.some(selectedType => {
        if (selectedType === 'compliance-scheme') {
          return cert.type === 'compliance-scheme'
        } else if (selectedType === 'direct-producer') {
          return cert.type !== 'compliance-scheme'
        }
        return false
      })
    )
  }

  // Filter 5: Assigned to (regulator ID or "unassigned")
  if (selectedAssignedTo.length > 0) {
    filtered = filtered.filter(cert => {
      if (!cert.assignedToId) {
        return selectedAssignedTo.includes('unassigned')
      }
      return selectedAssignedTo.includes(cert.assignedToId)
    })
  }

  return filtered
}

/**
 * Check if any review tab filters are active.
 *
 * @param {object} filterValues - From getCocReviewFilterValues
 * @returns {boolean} True if any filter has values
 */
function hasActiveCocReviewFilters (filterValues) {
  const {
    selectedObligationStatuses,
    selectedSubmissionStatuses,
    selectedOrgTypes,
    searchName,
    selectedAssignedTo
  } = filterValues

  return (
    selectedObligationStatuses.length > 0 ||
    selectedSubmissionStatuses.length > 0 ||
    selectedOrgTypes.length > 0 ||
    (searchName && searchName.trim() !== '') ||
    selectedAssignedTo.length > 0
  )
}

/**
 * Clear all review tab filters from session data.
 *
 * @param {object} sessionData - req.session.data
 */
function clearCocReviewFilters (sessionData) {
  if (!sessionData) return
  delete sessionData['coc-obligation-status']
  delete sessionData['coc-submission-status']
  delete sessionData['coc-org-type']
  delete sessionData['coc-organisation-name']
  delete sessionData['coc-assigned-to']
}

// ============================================
// TRACKING TAB FILTERS (session prefix: coc-tracking-)
// ============================================

/**
 * Extract tracking tab filter values from session data.
 *
 * Session keys:
 * - coc-tracking-rag-status: checkboxes (red, amber, green)
 * - coc-tracking-org-type: checkboxes (compliance-scheme, direct-producer)
 * - coc-tracking-organisation-name: text search
 *
 * @param {object} sessionData - req.session.data
 * @returns {object} Structured filter values
 */
function getCocTrackingFilterValues (sessionData) {
  return {
    selectedRagStatuses: normalise(sessionData['coc-tracking-rag-status']),
    selectedOrgTypes: normalise(sessionData['coc-tracking-org-type']),
    searchName: sessionData['coc-tracking-organisation-name'] || '',
    selectedSubmissionStatuses: normalise(sessionData['coc-tracking-submission-status']),
    selectedNeedsAttention: normalise(sessionData['coc-tracking-needs-attention'])
  }
}

/**
 * Filter tracking orgs based on active filters.
 * AND between groups, OR within groups.
 *
 * @param {Array} orgs - Array of org obligation objects with worstStatus
 * @param {object} filterValues - From getCocTrackingFilterValues
 * @returns {Array} Filtered orgs
 */
function filterCocTrackingOrgs (orgs, filterValues) {
  if (!Array.isArray(orgs)) return []

  let filtered = [...orgs]

  const {
    selectedRagStatuses,
    selectedOrgTypes,
    searchName,
    selectedSubmissionStatuses,
    selectedNeedsAttention
  } = filterValues

  // Filter 1: Organisation name / ID search
  if (searchName && searchName.trim() !== '') {
    const term = searchName.toLowerCase().trim()
    filtered = filtered.filter(org =>
      org.orgName.toLowerCase().includes(term) ||
      org.orgId.toLowerCase().includes(term)
    )
  }

  // Filter 2: RAG status (red / amber / green)
  if (selectedRagStatuses.length > 0) {
    filtered = filtered.filter(org =>
      selectedRagStatuses.includes(org.worstStatus)
    )
  }

  // Filter 3: Organisation type
  if (selectedOrgTypes.length > 0) {
    filtered = filtered.filter(org =>
      selectedOrgTypes.some(selectedType => {
        if (selectedType === 'compliance-scheme') {
          return org.producerSize === 'compliance-scheme'
        } else if (selectedType === 'direct-producer') {
          return org.producerSize !== 'compliance-scheme'
        }
        return false
      })
    )
  }

  // Filter 4: Submission status (submitted / not-submitted / late)
  if (selectedSubmissionStatuses.length > 0) {
    var statusMap = { 'submitted': 'Submitted', 'not-submitted': 'Not submitted', 'late': 'Late' }
    var mappedStatuses = selectedSubmissionStatuses.map(function (s) { return statusMap[s] || s })
    filtered = filtered.filter(org => mappedStatuses.includes(org.submissionStatus))
  }

  // Filter 5: Needs attention flag
  if (selectedNeedsAttention.length > 0 && selectedNeedsAttention.includes('needs-attention')) {
    filtered = filtered.filter(org => org.needsAttention === true)
  }

  return filtered
}

/**
 * Check if any tracking tab filters are active.
 *
 * @param {object} filterValues - From getCocTrackingFilterValues
 * @returns {boolean} True if any filter has values
 */
function hasActiveCocTrackingFilters (filterValues) {
  const {
    selectedRagStatuses,
    selectedOrgTypes,
    searchName,
    selectedSubmissionStatuses,
    selectedNeedsAttention
  } = filterValues

  return (
    selectedRagStatuses.length > 0 ||
    selectedOrgTypes.length > 0 ||
    (searchName && searchName.trim() !== '') ||
    selectedSubmissionStatuses.length > 0 ||
    selectedNeedsAttention.length > 0
  )
}

/**
 * Clear all tracking tab filters from session data.
 *
 * @param {object} sessionData - req.session.data
 */
function clearCocTrackingFilters (sessionData) {
  if (!sessionData) return
  delete sessionData['coc-tracking-rag-status']
  delete sessionData['coc-tracking-org-type']
  delete sessionData['coc-tracking-organisation-name']
  delete sessionData['coc-tracking-submission-status']
  delete sessionData['coc-tracking-needs-attention']
}

// ============================================
// COMPLETED TAB FILTERS (session prefix: coc-completed-)
// ============================================

/**
 * Extract completed tab filter values from session data.
 *
 * Session keys:
 * - coc-completed-outcome: checkboxes (Approved, Queried, Cancelled)
 * - coc-completed-organisation-name: text search
 *
 * @param {object} sessionData - req.session.data
 * @returns {object} Structured filter values
 */
function getCocCompletedFilterValues (sessionData) {
  return {
    selectedOutcomes: normalise(sessionData['coc-completed-outcome']),
    searchName: sessionData['coc-completed-organisation-name'] || ''
  }
}

/**
 * Filter completed certificates based on active filters.
 * AND between groups, OR within groups.
 *
 * @param {Array} certificates - Array of enriched completed certificate objects
 * @param {object} filterValues - From getCocCompletedFilterValues
 * @returns {Array} Filtered certificates
 */
function filterCocCompletedCertificates (certificates, filterValues) {
  if (!Array.isArray(certificates)) return []

  let filtered = [...certificates]

  const {
    selectedOutcomes,
    searchName
  } = filterValues

  // Filter 1: Organisation name / ID search
  if (searchName && searchName.trim() !== '') {
    const term = searchName.toLowerCase().trim()
    filtered = filtered.filter(cert =>
      cert.orgName.toLowerCase().includes(term) ||
      cert.orgId.toLowerCase().includes(term)
    )
  }

  // Filter 2: Review outcome (Approved / Queried / Cancelled)
  if (selectedOutcomes.length > 0) {
    filtered = filtered.filter(cert =>
      selectedOutcomes.includes(cert.reviewOutcome)
    )
  }

  return filtered
}

/**
 * Check if any completed tab filters are active.
 *
 * @param {object} filterValues - From getCocCompletedFilterValues
 * @returns {boolean} True if any filter has values
 */
function hasActiveCocCompletedFilters (filterValues) {
  const {
    selectedOutcomes,
    searchName
  } = filterValues

  return (
    selectedOutcomes.length > 0 ||
    (searchName && searchName.trim() !== '')
  )
}

/**
 * Clear all completed tab filters from session data.
 *
 * @param {object} sessionData - req.session.data
 */
function clearCocCompletedFilters (sessionData) {
  if (!sessionData) return
  delete sessionData['coc-completed-outcome']
  delete sessionData['coc-completed-organisation-name']
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  getCocReviewFilterValues,
  filterCocReviewCertificates,
  hasActiveCocReviewFilters,
  clearCocReviewFilters,
  getCocTrackingFilterValues,
  filterCocTrackingOrgs,
  hasActiveCocTrackingFilters,
  clearCocTrackingFilters,
  getCocCompletedFilterValues,
  filterCocCompletedCertificates,
  hasActiveCocCompletedFilters,
  clearCocCompletedFilters
}
