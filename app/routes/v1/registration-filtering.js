// ============================================
// REGISTRATION SUBMISSIONS FILTERING LOGIC - V1 specific
// ============================================

/**
 * Extract filter values from session data for registration submissions
 */
function getRegistrationFilterValues(sessionData) {
  return {
    selectedRegistrationTypes: sessionData['registration-type'] || [],
    selectedProducerSizes: sessionData['producer-size'] || [],
    selectedStatuses: sessionData['submission-status'] || [],
    selectedYears: sessionData['relevant-year'] || [],
    selectedResubmissionStatuses: sessionData['resubmission-status'] || [],
    searchName: sessionData['organisation-name'] || '',
    searchIdRef: sessionData['organisation-id-ref'] || ''
  }
}

/**
 * Filter registration submissions based on all active filters
 */
function filterRegistrationSubmissions(submissions, filterValues) {

    // Safety check: ensure submissions is an array
  if (!Array.isArray(submissions)) {
    console.warn('filterRegistrationSubmissions: submissions is not an array, returning empty array')
    return []
  }
  let filtered = [...submissions] // Create a copy to avoid mutating original
  
  const {
    selectedRegistrationTypes,
    selectedProducerSizes,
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
  
  // Filter by registration type (OR logic within group - matches ANY selected registration type)
  if (selectedRegistrationTypes && selectedRegistrationTypes.length > 0) {
    const selectedRegistrationTypesArray = Array.isArray(selectedRegistrationTypes) ? selectedRegistrationTypes : [selectedRegistrationTypes]
    
    filtered = filtered.filter(submission => {
      return selectedRegistrationTypesArray.some(selectedType => {
        if (selectedType === 'compliance-scheme') {
          return submission.type.includes('compliance-scheme')
        } else if (selectedType === 'direct-producer') {
          return !submission.type.includes('compliance-scheme')
        }
        return false
      })
    })
  }
  
  // Filter by producer size (OR logic within group - matches ANY selected producer size)
  if (selectedProducerSizes && selectedProducerSizes.length > 0) {
    const selectedProducerSizesArray = Array.isArray(selectedProducerSizes) ? selectedProducerSizes : [selectedProducerSizes]
    
    filtered = filtered.filter(submission => {
      return selectedProducerSizesArray.some(selectedSize => {
        if (selectedSize === 'large') {
          return submission.type.includes('large-producer')
        } else if (selectedSize === 'small') {
          return submission.type.includes('small-producer')
        }
        return false
      })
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
 * Sort registration submissions - Pending first, then others
 */
function sortRegistrationSubmissions(submissions) {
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
 * Check if any registration submission filters are active
 */
function hasActiveRegistrationFilters(filterValues) {
  const {
    selectedRegistrationTypes,
    selectedProducerSizes,
    selectedStatuses,
    selectedYears,
    selectedResubmissionStatuses,
    searchName,
    searchIdRef
  } = filterValues
  
  return (
    (selectedRegistrationTypes && selectedRegistrationTypes.length > 0) ||
    (selectedProducerSizes && selectedProducerSizes.length > 0) ||
    (selectedStatuses && selectedStatuses.length > 0) ||
    (selectedYears && selectedYears.length > 0) ||
    (selectedResubmissionStatuses && selectedResubmissionStatuses.length > 0) ||
    (searchName && searchName.trim() !== '') ||
    (searchIdRef && searchIdRef.trim() !== '')
  )
}

/**
 * Convert registration submissions to table format for GOV.UK table component
 * @param {Array} submissions - Array of submission objects
 * @param {string} version - Version path (e.g., 'v1')
 * @param {Object} statusUrls - Optional mapping of status to URL. If not provided, uses default URL
 */
function formatRegistrationSubmissionsForTable(submissions, version, statusUrls = {}) {
  const defaultUrl = `/${version}/manage-registration/manage-registration`
  
  return submissions.map(submission => {
    // All submissions use the unified template
    // Get URL based on status, fallback to default
    const baseUrl = statusUrls[submission.status] || defaultUrl
    
    // Add ref parameter to identify which submission to display
    const url = `${baseUrl}?ref=${encodeURIComponent(submission.refNumber)}`
    
    return [
      { html: `<div class="govuk-!-font-size-16"><a href="${url}" class="govuk-link">${submission.name}</a></div>` },
      { html: `<div class="govuk-!-font-size-16">${submission.typeLabel}</div>` },
      { html: `<div class="govuk-!-font-size-16">${submission.orgId}<br>${submission.refNumber}</div>` },
      { html: `<div class="govuk-!-font-size-16">${submission.date} ${submission.time}</div>` },
      { html: `<div class="govuk-!-font-size-16"> ${submission.year}</div>` },
      { html: `<strong class="govuk-tag govuk-!-font-size-16 govuk-tag--${submission.statusColour}">${submission.status}</strong>` },
      { html: submission.resubmissionStatus ? `<strong class="govuk-tag govuk-!-font-size-16 govuk-tag--${submission.resubmissionStatusColour}">${submission.resubmissionStatus}</strong>` : '' }
    ]
  })
}

/**
 * Find a submission by reference number
 */
function findSubmissionByRef(refNumber, submissions) {
  return submissions.find(submission => submission.refNumber === refNumber)
}


module.exports = {
    getRegistrationFilterValues,
    filterRegistrationSubmissions,
    sortRegistrationSubmissions,
    hasActiveRegistrationFilters,
    formatRegistrationSubmissionsForTable,
    findSubmissionByRef
}

