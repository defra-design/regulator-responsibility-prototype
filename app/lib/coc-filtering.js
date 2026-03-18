// ============================================
// COC FILTERING LIBRARY
// ============================================
//
// Unified filtering for the certificate of compliance list page.
// Single filter set covering all organisations and statuses.
//
// Structure mirrors registration-filtering.js with:
// - AND logic between filter groups
// - OR logic within filter groups
// - Checkbox values normalised to arrays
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
// UNIFIED FILTERS (session prefix: coc-)
// ============================================

/**
 * Extract filter values from session data.
 *
 * Session keys:
 * - coc-organisation-name: text search
 * - coc-submission-status: checkboxes (Submitted, Not submitted, Late)
 * - coc-obligation-status: checkboxes (met, partial, not-met)
 * - coc-review-status: checkboxes (Pending, Approved, Queried, Cancelled)
 * - coc-org-type: checkboxes (compliance-scheme, direct-producer)
 * - coc-assigned-to: checkboxes (regulator IDs or "unassigned")
 *
 * @param {object} sessionData - req.session.data
 * @returns {object} Structured filter values
 */
function getCocFilterValues (sessionData) {
  return {
    searchName: sessionData['coc-organisation-name'] || '',
    selectedSubmissionStatuses: normalise(sessionData['coc-submission-status']),
    selectedObligationStatuses: normalise(sessionData['coc-obligation-status']),
    selectedReviewStatuses: normalise(sessionData['coc-review-status']),
    selectedOrgTypes: normalise(sessionData['coc-org-type']),
    selectedAssignedTo: normalise(sessionData['coc-assigned-to'])
  }
}

/**
 * Filter certificates based on active filters.
 * AND between groups, OR within groups.
 *
 * @param {Array} certificates - Array of enriched certificate objects
 * @param {object} filterValues - From getCocFilterValues
 * @returns {Array} Filtered certificates
 */
function filterCocCertificates (certificates, filterValues) {
  if (!Array.isArray(certificates)) return []

  let filtered = [...certificates]

  const {
    searchName,
    selectedSubmissionStatuses,
    selectedObligationStatuses,
    selectedReviewStatuses,
    selectedOrgTypes,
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

  // Filter 2: Submission status (Submitted / Not submitted / Late)
  if (selectedSubmissionStatuses.length > 0) {
    filtered = filtered.filter(cert =>
      selectedSubmissionStatuses.includes(cert.submissionStatus)
    )
  }

  // Filter 3: Obligation status (met / partial / not-met)
  if (selectedObligationStatuses.length > 0) {
    filtered = filtered.filter(cert =>
      selectedObligationStatuses.includes(cert.obligationStatus)
    )
  }

  // Filter 4: Review status (Pending / Approved / Queried / Cancelled)
  if (selectedReviewStatuses.length > 0) {
    filtered = filtered.filter(cert =>
      selectedReviewStatuses.includes(cert.reviewStatus)
    )
  }

  // Filter 5: Organisation type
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

  // Filter 6: Assigned to (regulator ID or "unassigned")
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
 * Check if any filters are active.
 *
 * @param {object} filterValues - From getCocFilterValues
 * @returns {boolean} True if any filter has values
 */
function hasActiveCocFilters (filterValues) {
  const {
    searchName,
    selectedSubmissionStatuses,
    selectedObligationStatuses,
    selectedReviewStatuses,
    selectedOrgTypes,
    selectedAssignedTo
  } = filterValues

  return (
    (searchName && searchName.trim() !== '') ||
    selectedSubmissionStatuses.length > 0 ||
    selectedObligationStatuses.length > 0 ||
    selectedReviewStatuses.length > 0 ||
    selectedOrgTypes.length > 0 ||
    selectedAssignedTo.length > 0
  )
}

/**
 * Clear all filters from session data.
 *
 * @param {object} sessionData - req.session.data
 */
function clearCocFilters (sessionData) {
  if (!sessionData) return
  delete sessionData['coc-organisation-name']
  delete sessionData['coc-submission-status']
  delete sessionData['coc-obligation-status']
  delete sessionData['coc-review-status']
  delete sessionData['coc-org-type']
  delete sessionData['coc-assigned-to']
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  getCocFilterValues,
  filterCocCertificates,
  hasActiveCocFilters,
  clearCocFilters
}
