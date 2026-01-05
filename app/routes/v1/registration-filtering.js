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
  
  // Filter by Organisation ID or reference number (text search - case insensitive, partial match)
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
 * Find a submission by reference number
 */
function findSubmissionByRef(refNumber, submissions) {
  return submissions.find(submission => submission.refNumber === refNumber)
}

/**
 * Build pagination object for govukPagination macro
 * @param {number} currentPage - Current page number (1-indexed)
 * @param {number} totalPages - Total number of pages
 * @param {string} baseUrl - Base URL for pagination links (e.g., "/v1/manage-registration/manage-registration")
 * @returns {object} Pagination object for govukPagination macro
 */
function buildPagination(currentPage, totalPages, baseUrl) {
  const pagination = {
    previous: currentPage > 1 ? {
      href: `${baseUrl}?page=${currentPage - 1}`
    } : null,
    next: currentPage < totalPages ? {
      href: `${baseUrl}?page=${currentPage + 1}`
    } : null,
    items: []
  }
  
  // Build pagination items (page numbers)
  // Show up to 5 page numbers around current page
  const maxVisiblePages = 5
  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2))
  let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1)
  
  // Adjust if we're near the end
  if (endPage - startPage < maxVisiblePages - 1) {
    startPage = Math.max(1, endPage - maxVisiblePages + 1)
  }
  
  // Add first page if not visible
  if (startPage > 1) {
    pagination.items.push({
      number: 1,
      href: `${baseUrl}?page=1`
    })
    if (startPage > 2) {
      pagination.items.push({ ellipsis: true })
    }
  }
  
  // Add visible page numbers
  for (let i = startPage; i <= endPage; i++) {
    pagination.items.push({
      number: i,
      href: `${baseUrl}?page=${i}`,
      current: i === currentPage
    })
  }
  
  // Add last page if not visible
  if (endPage < totalPages) {
    if (endPage < totalPages - 1) {
      pagination.items.push({ ellipsis: true })
    }
    pagination.items.push({
      number: totalPages,
      href: `${baseUrl}?page=${totalPages}`
    })
  }
  
  return pagination
}

/**
 * Clear all registration filter values from session data
 * @param {object} sessionData - Express session data object
 */
function clearRegistrationFilters(sessionData) {
  if (sessionData) {
    delete sessionData['registration-type']
    delete sessionData['producer-size']
    delete sessionData['submission-status']
    delete sessionData['relevant-year']
    delete sessionData['resubmission-status']
    delete sessionData['organisation-name']
    delete sessionData['organisation-id-ref']
  }
}

/**
 * Handle GET request for manage registration submissions list
 * Shared logic for both stable and experimental versions
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 * @param {string} templatePath - Template path to render (e.g., "v1/manage-registration/manage-registration" or "v1/manage-registration/manage-registration[EXPERIMENT]")
 * @param {string} routePath - Route path for pagination links (e.g., "/v1/manage-registration/manage-registration" or "/v1/manage-registration/manage-registration[EXPERIMENT]")
 * @param {array} allSubmissions - All submissions data
 * @param {function} getStatusUrls - Function to get status URLs for the version
 */
function handleManageRegistrationGet(req, res, templatePath, routePath, allSubmissions, getStatusUrls) {
  try {
    const version = req.baseUrl ? req.baseUrl.split('/')[1] : 'v1'
    
    // Get filter values from session
    const filterValues = getRegistrationFilterValues(req.session.data || {})
    
    // Filter and sort submissions
    let filtered = filterRegistrationSubmissions(allSubmissions, filterValues)
    filtered = sortRegistrationSubmissions(filtered)
    
    // Check if any filters are active
    const filtersActive = hasActiveRegistrationFilters(filterValues)

    // Pagination settings
    const itemsPerPage = 24
    const totalItems = filtered.length
    const totalPages = Math.ceil(totalItems / itemsPerPage)
    
    // Get current page from query parameter, default to 1
    const currentPage = Math.max(1, Math.min(parseInt(req.query.page) || 1, totalPages || 1))
    
    // Calculate pagination slice
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    const paginatedSubmissions = filtered.slice(startIndex, endIndex)

    // Get status URLs for this version
    const statusUrls = getStatusUrls(version)
    
    // Build pagination object
    const pagination = buildPagination(currentPage, totalPages, routePath)
    
    // Pass raw submissions to template - formatting happens in template for versioning
    res.render(templatePath, {
      version: version,
      submissions: paginatedSubmissions,
      statusUrls: statusUrls,
      hasActiveFilters: filtersActive,
      pagination: pagination,
      currentPage: currentPage,
      totalPages: totalPages,
      totalItems: totalItems,
      itemsPerPage: itemsPerPage
    })
  } catch (error) {
    console.error('Error in manage-registration route:', error)
    console.error(error.stack)
    const version = req.baseUrl ? req.baseUrl.split('/')[1] : 'v1'
    res.status(500).send('An error occurred. Please try again.')
  }
}

module.exports = {
    getRegistrationFilterValues,
    filterRegistrationSubmissions,
    sortRegistrationSubmissions,
    hasActiveRegistrationFilters,
    findSubmissionByRef,
    buildPagination,
    clearRegistrationFilters,
    handleManageRegistrationGet
}

