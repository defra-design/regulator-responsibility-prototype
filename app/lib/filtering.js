// ============================================
// FILTERING LOGIC - Reusable filtering functions
// ============================================

/**
 * Extract filter values from session data
 */
function getFilterValues(sessionData) {
  return {
    selectedTypes: sessionData['organisation-type'] || [],
    selectedStatuses: sessionData['submission-status'] || [],
    selectedYears: sessionData['relevant-year'] || [],
    selectedResubmissionStatuses: sessionData['resubmission-status'] || [],
    searchName: sessionData['organisation-name'] || '',
    searchIdRef: sessionData['organisation-id-ref'] || ''
  }
}

/**
 * Filter submissions based on all active filters
 */
function filterSubmissions(submissions, filterValues) {
  let filtered = [...submissions] // Create a copy to avoid mutating original
  
  const {
    selectedTypes,
    selectedStatuses,
    selectedYears,
    selectedResubmissionStatuses,
    searchName,
    searchIdRef
  } = filterValues
  
  // Filter by organisation name (text search - case insensitive, partial match)
  if (searchName && searchName.trim() !== '') {
    const searchTerm = searchName.toLowerCase().trim()
    filtered = filtered.filter(submission => {
      return submission.name.toLowerCase().includes(searchTerm)
    })
  }
  
  // Filter by Organisation ID or Reference number (text search - case insensitive, partial match)
  if (searchIdRef && searchIdRef.trim() !== '') {
    const searchTerm = searchIdRef.toLowerCase().trim()
    filtered = filtered.filter(submission => {
      return submission.orgId.toLowerCase().includes(searchTerm) || 
             submission.refNumber.toLowerCase().includes(searchTerm)
    })
  }
  
  // Filter by organisation type (AND logic - must match ALL selected types)
  if (selectedTypes && selectedTypes.length > 0) {
    const selectedTypesArray = Array.isArray(selectedTypes) ? selectedTypes : [selectedTypes]
    
    filtered = filtered.filter(submission => {
      return selectedTypesArray.every(selectedType => submission.type.includes(selectedType))
    })
  }
  
  // Filter by submission status (OR logic - can match ANY selected status)
  if (selectedStatuses && selectedStatuses.length > 0) {
    const selectedStatusesArray = Array.isArray(selectedStatuses) ? selectedStatuses : [selectedStatuses]
    
    filtered = filtered.filter(submission => {
      return selectedStatusesArray.includes(submission.status)
    })
  }
  
  // Filter by relevant year (OR logic - can match ANY selected year)
  if (selectedYears && selectedYears.length > 0) {
    const selectedYearsArray = Array.isArray(selectedYears) ? selectedYears : [selectedYears]
    
    filtered = filtered.filter(submission => {
      return selectedYearsArray.includes(submission.year)
    })
  }

  // Filter by re-submission status (OR logic - can match ANY selected status)
  if (selectedResubmissionStatuses && selectedResubmissionStatuses.length > 0) {
    const selectedResubmissionStatusesArray = Array.isArray(selectedResubmissionStatuses) ? selectedResubmissionStatuses : [selectedResubmissionStatuses]
    
    filtered = filtered.filter(submission => {
      return submission.resubmissionStatus && selectedResubmissionStatusesArray.includes(submission.resubmissionStatus)
    })
  }
  
  return filtered
}

/**
 * Sort submissions - Pending first, then others
 */
function sortSubmissions(submissions) {
  const sorted = [...submissions] // Create a copy to avoid mutating original
  
  sorted.sort((a, b) => {
    if (a.status === 'Pending' && b.status !== 'Pending') {
      return -1 // a comes first
    }
    if (a.status !== 'Pending' && b.status === 'Pending') {
      return 1 // b comes first
    }
    return 0 // maintain original order for items with same status
  })
  
  return sorted
}

/**
 * Check if any filters are active
 */
function hasActiveFilters(filterValues) {
  const {
    selectedTypes,
    selectedStatuses,
    selectedYears,
    selectedResubmissionStatuses,
    searchName,
    searchIdRef
  } = filterValues
  
  return (
    (selectedTypes && selectedTypes.length > 0) ||
    (selectedStatuses && selectedStatuses.length > 0) ||
    (selectedYears && selectedYears.length > 0) ||
    (selectedResubmissionStatuses && selectedResubmissionStatuses.length > 0) ||
    (searchName && searchName.trim() !== '') ||
    (searchIdRef && searchIdRef.trim() !== '')
  )
}

/**
 * Convert submissions to table format for GOV.UK table component
 */
function formatSubmissionsForTable(submissions, version) {
  return submissions.map(submission => [
    { html: `<a href="/${version}/manage-registration/manage-registration" class="govuk-link">${submission.name}</a><br>${submission.typeLabel}` },
    { html: `${submission.orgId}<br>${submission.refNumber}` },
    { text: `${submission.date} ${submission.time}` },
    { text: submission.year },
    { html: `<strong class="govuk-tag govuk-tag--${submission.statusColour}">${submission.status}</strong>` },
    { html: submission.resubmissionStatus ? `<strong class="govuk-tag govuk-tag--${submission.resubmissionStatusColour}">${submission.resubmissionStatus}</strong>` : '' }
  ])
}

module.exports = {
  getFilterValues,
  filterSubmissions,
  sortSubmissions,
  hasActiveFilters,
  formatSubmissionsForTable
}

