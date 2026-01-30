// ============================================
// SHARED REGISTRATION FILTERING LIBRARY
// ============================================
//
// This module contains all reusable filtering, sorting, and pagination logic
// for registration submissions. It's version-agnostic and can be used by
// any version (v1, v2, etc.) of the prototype.
//
// Key features:
// - Filtering with AND logic between groups, OR logic within groups
// - Sorting with Pending submissions first
// - GOV.UK Design System compatible pagination
// - Filter state management
// - Submission lookup by reference number
//
// ============================================

// ============================================
// FILTER VALUE EXTRACTION
// ============================================

/**
 * Extract filter values from session data for registration submissions
 * 
 * This function reads filter values from the session data object and returns
 * them in a structured format. Session data is automatically populated by the
 * GOV.UK Prototype Kit when forms are submitted.
 * 
 * Filter types:
 * - Checkboxes: Stored as arrays (e.g., ["Pending", "Granted"])
 * - Text inputs: Stored as strings (e.g., "Acme Corp")
 * 
 * @param {object} sessionData - Session data object from req.session.data
 * @returns {object} Object containing all filter values with defaults
 * 
 * @example
 * // Input session data:
 * {
 *   'registration-type': ['compliance-scheme'],
 *   'submission-status': ['Pending', 'Granted'],
 *   'organisation-name': 'Acme'
 * }
 * 
 * // Returns:
 * {
 *   selectedRegistrationTypes: ['compliance-scheme'],
 *   selectedProducerSizes: [],
 *   selectedStatuses: ['Pending', 'Granted'],
 *   selectedYears: [],
 *   selectedResubmissionStatuses: [],
 *   searchName: 'Acme',
 *   searchIdRef: ''
 * }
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

// ============================================
// FILTERING LOGIC
// ============================================

/**
 * Filter registration submissions based on all active filters
 * 
 * This function applies all active filters to the submissions array.
 * 
 * FILTERING LOGIC:
 * - AND logic BETWEEN filter groups: A submission must match ALL active filter groups
 *   Example: If "Compliance scheme" AND "Pending" are selected, only submissions that
 *   are BOTH compliance schemes AND pending will be shown
 * 
 * - OR logic WITHIN filter groups: A submission can match ANY value within a group
 *   Example: If "Pending" OR "Granted" are selected, submissions with EITHER status
 *   will be shown
 * 
 * FILTER ORDER:
 * Filters are applied in this order (each step further narrows the results):
 * 1. Organisation name (text search)
 * 2. Organisation ID/Reference (text search)
 * 3. Registration type (compliance-scheme OR direct-producer)
 * 4. Producer size (large OR small)
 * 5. Submission status (Pending, Granted, Refused, etc.)
 * 6. Relevant year (2025, 2026, etc.)
 * 7. Resubmission status (Pending, Accepted, Rejected)
 * 
 * TEXT SEARCH:
 * - Case-insensitive partial matching
 * - Searches within organisation names, IDs, and reference numbers
 * - Example: Searching "acme" will match "Acme Corp", "ACME Ltd", "acme-123"
 * 
 * @param {array} submissions - Array of all submission objects
 * @param {object} filterValues - Filter values object from getRegistrationFilterValues()
 * @returns {array} Filtered array of submissions
 * 
 * @example
 * // Filter for compliance schemes with Pending or Granted status
 * const filterValues = {
 *   selectedRegistrationTypes: ['compliance-scheme'],
 *   selectedStatuses: ['Pending', 'Granted'],
 *   searchName: ''
 * }
 * const filtered = filterRegistrationSubmissions(allSubmissions, filterValues)
 */
function filterRegistrationSubmissions(submissions, filterValues) {
  // Safety check: ensure submissions is an array
  if (!Array.isArray(submissions)) {
    console.warn('filterRegistrationSubmissions: submissions is not an array, returning empty array')
    return []
  }
  // Create a copy to avoid mutating the original array
  let filtered = [...submissions]
  
  const {
    selectedRegistrationTypes,
    selectedProducerSizes,
    selectedStatuses,
    selectedYears,
    selectedResubmissionStatuses,
    searchName,
    searchIdRef
  } = filterValues
  
  // ============================================
  // FILTER 1: Organisation Name (Text Search)
  // ============================================
  // Case-insensitive partial match search
  // Example: "acme" matches "Acme Corp", "ACME Ltd"
  if (searchName && searchName.trim() !== '') {
    const searchTerm = searchName.toLowerCase().trim()
    filtered = filtered.filter(submission => {
      return submission.orgName.toLowerCase().includes(searchTerm)
    })
  }
  
  // ============================================
  // FILTER 2: Organisation ID or Reference Number (Text Search)
  // ============================================
  // Searches both orgId and refNumber fields
  // Example: "123" matches orgId "12345" or refNumber "REF-123"
  if (searchIdRef && searchIdRef.trim() !== '') {
    const searchTerm = searchIdRef.toLowerCase().trim()
    filtered = filtered.filter(submission => {
      return submission.orgId.toLowerCase().includes(searchTerm) || 
             submission.refNumber.toLowerCase().includes(searchTerm)
    })
  }
  
  // ============================================
  // FILTER 3: Registration Type (OR logic within group)
  // ============================================
  // Matches ANY selected registration type
  // - "compliance-scheme": submission.type includes "compliance-scheme"
  // - "direct-producer": submission.type does NOT include "compliance-scheme"
  // 
  // Handles both single values and arrays from session data
  if (selectedRegistrationTypes && selectedRegistrationTypes.length > 0) {
    // Normalize to array (session data might be single value or array)
    const selectedRegistrationTypesArray = Array.isArray(selectedRegistrationTypes) ? selectedRegistrationTypes : [selectedRegistrationTypes]
    
    filtered = filtered.filter(submission => {
      // Use .some() for OR logic - matches if ANY selected type matches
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
  
  // ============================================
  // FILTER 4: Producer Size (OR logic within group)
  // ============================================
  // Matches ANY selected producer size
  // - "large": submission.type includes "large-producer"
  // - "small": submission.type includes "small-producer"
  if (selectedProducerSizes && selectedProducerSizes.length > 0) {
    const selectedProducerSizesArray = Array.isArray(selectedProducerSizes) ? selectedProducerSizes : [selectedProducerSizes]
    
    filtered = filtered.filter(submission => {
      // Use .some() for OR logic - matches if ANY selected size matches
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
  
  // ============================================
  // FILTER 5: Submission Status (OR logic within group)
  // ============================================
  // Matches ANY selected status
  // Statuses: Pending, Granted, Refused, Queried, Updated, Cancelled
  if (selectedStatuses && selectedStatuses.length > 0) {
    const selectedStatusesArray = Array.isArray(selectedStatuses) ? selectedStatuses : [selectedStatuses]
    
    filtered = filtered.filter(submission => {
      // Direct match - submission status must be in selected statuses array
      const statusToCheck = submission.registrationStatus || submission.status;
      return selectedStatusesArray.includes(statusToCheck)
    })
  }
  
  // ============================================
  // FILTER 6: Relevant Year (OR logic within group)
  // ============================================
  // Matches ANY selected year
  // Years: 2025, 2026, etc.
  if (selectedYears && selectedYears.length > 0) {
    const selectedYearsArray = Array.isArray(selectedYears) ? selectedYears : [selectedYears]
    
    filtered = filtered.filter(submission => {
      // Direct match - submission year must be in selected years array
      return selectedYearsArray.includes(submission.year)
    })
  }

  // ============================================
  // FILTER 7: Resubmission Status (OR logic within group)
  // ============================================
  // Matches ANY selected resubmission status
  // Only filters submissions that HAVE a resubmission status
  // Statuses: Pending, Accepted, Rejected
  if (selectedResubmissionStatuses && selectedResubmissionStatuses.length > 0) {
    const selectedResubmissionStatusesArray = Array.isArray(selectedResubmissionStatuses) ? selectedResubmissionStatuses : [selectedResubmissionStatuses]
    
    filtered = filtered.filter(submission => {
      // Must have resubmissionStatus AND it must match one of the selected statuses
      return submission.resubmissionStatus && selectedResubmissionStatusesArray.includes(submission.resubmissionStatus)
    })
  }
  
  return filtered
}

// ============================================
// SORTING LOGIC
// ============================================

/**
 * Sort registration submissions - Pending first, then others
 * 
 * This function sorts submissions so that "Pending" submissions appear at the top.
 * All other submissions maintain their original order relative to each other.
 * 
 * Sorting logic:
 * - Pending submissions → First
 * - All other submissions → After pending, in original order
 * 
 * This ensures that urgent items (pending submissions) are always visible first,
 * which is important for regulatory workflows.
 * 
 * @param {array} submissions - Array of submission objects
 * @returns {array} Sorted array with Pending submissions first
 * 
 * @example
 * // Input: [Granted, Pending, Refused, Pending]
 * // Output: [Pending, Pending, Granted, Refused]
 */
function sortRegistrationSubmissions(submissions) {
  // Create a copy to avoid mutating the original array
  const sorted = [...submissions]
  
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

// ============================================
// FILTER STATE CHECKING
// ============================================

/**
 * Check if any registration submission filters are currently active
 * 
 * This function determines whether any filters have been applied by the user.
 * It's used to:
 * - Show "Filtered submissions:" vs "Registration submissions:" in the table caption
 * - Display the "Clear filters" link
 * - Show different messaging when no results match filters
 * 
 * A filter is considered "active" if:
 * - Any checkbox group has at least one selected option
 * - Any text input has non-empty content (after trimming whitespace)
 * 
 * @param {object} filterValues - Filter values object from getRegistrationFilterValues()
 * @returns {boolean} True if any filters are active, false otherwise
 * 
 * @example
 * // No filters active
 * hasActiveRegistrationFilters({
 *   selectedRegistrationTypes: [],
 *   searchName: ''
 * }) // Returns: false
 * 
 * // Filter active
 * hasActiveRegistrationFilters({
 *   selectedRegistrationTypes: ['compliance-scheme'],
 *   searchName: ''
 * }) // Returns: true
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

// ============================================
// SUBMISSION LOOKUP
// ============================================

/**
 * Find a submission by reference number
 * 
 * Used to look up a specific submission when viewing its details page.
 * The reference number is passed as a query parameter in the URL.
 * 
 * @param {string} refNumber - Reference number to search for
 * @param {array} submissions - Array of all submission objects
 * @returns {object|undefined} Submission object if found, undefined otherwise
 * 
 * @example
 * const submission = findSubmissionByRef('REF-12345', allSubmissions)
 * if (submission) {
 *   // Display submission details
 * }
 */
function findSubmissionByRef(refNumber, submissions) {
  return submissions.find(submission => submission.refNumber === refNumber)
}

// ============================================
// URL GENERATION
// ============================================

/**
 * Get status URLs for registration submissions
 * 
 * Generates the base URL for viewing submission details based on status.
 * All statuses use the same unified template - the status is determined
 * by the submission data, not the URL.
 * 
 * The ref parameter is added by the template when generating links.
 * 
 * @param {string} version - Version string (e.g., "v1")
 * @returns {object} Object mapping status names to base URLs
 * 
 * @example
 * getStatusUrls('v1')
 * // Returns:
 * // {
 * //   "Pending": "/v1/manage-registration/org-registration-details",
 * //   "Granted": "/v1/manage-registration/org-registration-details",
 * //   ...
 * // }
 */
function getStatusUrls(version) {
  const baseUrl = `/${version}/manage-registration/org-registration-details`
  return {
    "Pending": baseUrl,
    "Granted": baseUrl,
    "Refused": baseUrl,
    "Queried": baseUrl,
    "Updated": baseUrl,
    "Cancelled": baseUrl
  }
}

// ============================================
// PAGINATION LOGIC
// ============================================

/**
 * Build pagination object for govukPagination macro
 * 
 * Creates a pagination object that follows GOV.UK Design System patterns.
 * Shows up to 5 page numbers around the current page, with ellipsis for gaps.
 * 
 * PAGINATION STRUCTURE:
 * - Previous/Next links (if applicable)
 * - Page numbers (up to 5 visible around current page)
 * - Ellipsis (...) to indicate skipped pages
 * - First and last page numbers (if not in visible range)
 * 
 * EXAMPLE OUTPUT (current page 5 of 10):
 * {
 *   previous: { href: "/v1/manage-registration/manage-registration?page=4" },
 *   next: { href: "/v1/manage-registration/manage-registration?page=6" },
 *   items: [
 *     { number: 1, href: "...?page=1" },
 *     { ellipsis: true },
 *     { number: 3, href: "...?page=3" },
 *     { number: 4, href: "...?page=4" },
 *     { number: 5, href: "...?page=5", current: true },
 *     { number: 6, href: "...?page=6" },
 *     { number: 7, href: "...?page=7" },
 *     { ellipsis: true },
 *     { number: 10, href: "...?page=10" }
 *   ]
 * }
 * 
 * @param {number} currentPage - Current page number (1-indexed)
 * @param {number} totalPages - Total number of pages
 * @param {string} baseUrl - Base URL for pagination links (e.g., "/v1/manage-registration/manage-registration")
 * @returns {object} Pagination object compatible with govukPagination macro
 */
function buildPagination(currentPage, totalPages, baseUrl) {
  // Initialize pagination object with previous/next links
  const pagination = {
    previous: currentPage > 1 ? {
      href: `${baseUrl}?page=${currentPage - 1}`
    } : null,
    next: currentPage < totalPages ? {
      href: `${baseUrl}?page=${currentPage + 1}`
    } : null,
    items: []
  }
  
  // ============================================
  // CALCULATE VISIBLE PAGE RANGE
  // ============================================
  // Show up to 5 page numbers around the current page
  const maxVisiblePages = 5
  let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2))
  let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1)
  
  // Adjust if we're near the end (ensures we always show 5 pages if possible)
  if (endPage - startPage < maxVisiblePages - 1) {
    startPage = Math.max(1, endPage - maxVisiblePages + 1)
  }
  
  // ============================================
  // ADD FIRST PAGE (if not in visible range)
  // ============================================
  if (startPage > 1) {
    pagination.items.push({
      number: 1,
      href: `${baseUrl}?page=1`
    })
    // Add ellipsis if there's a gap
    if (startPage > 2) {
      pagination.items.push({ ellipsis: true })
    }
  }
  
  // ============================================
  // ADD VISIBLE PAGE NUMBERS
  // ============================================
  for (let i = startPage; i <= endPage; i++) {
    pagination.items.push({
      number: i,
      href: `${baseUrl}?page=${i}`,
      current: i === currentPage  // Mark current page
    })
  }
  
  // ============================================
  // ADD LAST PAGE (if not in visible range)
  // ============================================
  if (endPage < totalPages) {
    // Add ellipsis if there's a gap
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

// ============================================
// FILTER MANAGEMENT
// ============================================

/**
 * Clear all registration filter values from session data
 * 
 * Removes all filter-related keys from the session data object.
 * This is called when the user clicks "Clear filters".
 * 
 * Filter keys that are removed:
 * - registration-type (checkboxes)
 * - producer-size (checkboxes)
 * - submission-status (checkboxes)
 * - relevant-year (checkboxes)
 * - resubmission-status (checkboxes)
 * - organisation-name (text input)
 * - organisation-id-ref (text input)
 * 
 * After clearing, the next GET request will show all submissions (no filters).
 * 
 * @param {object} sessionData - Express session data object (req.session.data)
 * 
 * @example
 * // Before: sessionData = { 'registration-type': ['compliance-scheme'], 'submission-status': ['Pending'] }
 * clearRegistrationFilters(sessionData)
 * // After: sessionData = {} (all filter keys removed)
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

// ============================================
// MAIN REQUEST HANDLER
// ============================================

/**
 * Handle GET request for manage registration submissions list
 * 
 * This is the main handler function that orchestrates the entire filtering,
 * sorting, and pagination process. It's shared between the stable and
 * experimental versions - only the template path differs.
 * 
 * PROCESSING FLOW:
 * 1. Extract version from request URL
 * 2. Get filter values from session data
 * 3. Filter submissions based on active filters
 * 4. Sort submissions (Pending first)
 * 5. Check if any filters are active (for UI display)
 * 6. Calculate pagination (24 items per page)
 * 7. Slice submissions for current page
 * 8. Generate status URLs for detail page links
 * 9. Build pagination object
 * 10. Render template with all data
 * 
 * PAGINATION:
 * - 24 items per page (hardcoded, can be overridden by passing itemsPerPage parameter)
 * - Page number from ?page= query parameter
 * - Defaults to page 1 if not specified or invalid
 * - Validates page number is within valid range (1 to totalPages)
 * 
 * ERROR HANDLING:
 * - Catches any errors during processing
 * - Logs error details to console
 * - Returns 500 error page to user
 * 
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 * @param {string} templatePath - Template path to render
 *   - Stable: "v1/manage-registration/manage-registration"
 *   - Experimental: "v1/manage-registration/manage-registration_experiment"
 * @param {string} routePath - Route path for pagination links
 *   - Stable: "/v1/manage-registration/manage-registration"
 *   - Experimental: "/v1/manage-registration/manage-registration_experiment"
 * @param {array} allSubmissions - All submissions data array
 * @param {function} getStatusUrls - Function to get status URLs for the version
 * @param {number} itemsPerPage - Optional: Items per page (defaults to 24)
 * 
 * @example
 * // Called from route handler:
 * handleManageRegistrationGet(
 *   req,
 *   res,
 *   'v1/manage-registration/manage-registration',
 *   '/v1/manage-registration/manage-registration',
 *   allSubmissions,
 *   getStatusUrls,
 *   24  // Optional: items per page
 * )
 */
function handleManageRegistrationGet(req, res, templatePath, routePath, allSubmissions, getStatusUrls, itemsPerPage = 24) {
  try {
    // Extract version from routePath parameter first (e.g., "v1" from "/v1/manage-registration/...")
    // Falls back to req.baseUrl, then to default 'v1' if neither is available
    const version = routePath.split('/')[1] || (req.baseUrl ? req.baseUrl.split('/')[1] : 'v1')
    
    // ============================================
    // STEP 1: EXTRACT FILTER VALUES FROM SESSION
    // ============================================
    // Session data is populated by GOV.UK Prototype Kit when forms are submitted
    const filterValues = getRegistrationFilterValues(req.session.data || {})
    
    // ============================================
    // STEP 2: FILTER AND SORT SUBMISSIONS
    // ============================================
    // Apply all active filters (AND logic between groups, OR logic within groups)
    let filtered = filterRegistrationSubmissions(allSubmissions, filterValues)
    // Sort with Pending submissions first
    filtered = sortRegistrationSubmissions(filtered)
    
    // ============================================
    // STEP 3: CHECK IF FILTERS ARE ACTIVE
    // ============================================
    // Used to show "Filtered submissions:" vs "Registration submissions:" in UI
    const filtersActive = hasActiveRegistrationFilters(filterValues)

    // ============================================
    // STEP 4: CALCULATE PAGINATION
    // ============================================
    // itemsPerPage comes from function parameter (defaults to 24)
    const totalItems = filtered.length
    const totalPages = Math.ceil(totalItems / itemsPerPage)
    
    // Get current page from query parameter, validate it's in valid range
    // Defaults to 1 if not specified, invalid, or out of range
    const currentPage = Math.max(1, Math.min(parseInt(req.query.page) || 1, totalPages || 1))
    
    // ============================================
    // STEP 5: SLICE SUBMISSIONS FOR CURRENT PAGE
    // ============================================
    // Calculate which submissions to show for this page
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    const paginatedSubmissions = filtered.slice(startIndex, endIndex)

    // ============================================
    // STEP 6: GENERATE STATUS URLs
    // ============================================
    // Used by template to create links to detail pages
    const statusUrls = getStatusUrls(version)
    
    // ============================================
    // STEP 7: BUILD PAGINATION OBJECT
    // ============================================
    // Creates pagination structure for GOV.UK Design System component
    const pagination = buildPagination(currentPage, totalPages, routePath)
    
    // ============================================
    // STEP 8: CHECK FOR GRANT NOTIFICATION BANNER
    // ============================================
    // Check if a registration was just granted (for notification banner)
    const justGrantedId = req.session.data && req.session.data['justGrantedSubmissionId'];
    
    // Get granted submission name for notification banner (before clearing flag)
    let grantedSubmissionName = '';
    if (justGrantedId) {
      const grantedSubmission = allSubmissions.find(sub => 
        sub.refNumber === justGrantedId || sub.orgId === justGrantedId
      );
      if (grantedSubmission && grantedSubmission.orgName) {
        grantedSubmissionName = grantedSubmission.orgName;
      }
      // Clear the flag after reading it (so banner doesn't persist)
      delete req.session.data['justGrantedSubmissionId'];
    }
    
    // ============================================
    // STEP 9: RENDER TEMPLATE
    // ============================================
    // Pass all data to template for rendering
    // Template handles formatting and display
    res.render(templatePath, {
      version: version,
      submissions: paginatedSubmissions,  // Only submissions for current page
      statusUrls: statusUrls,              // URLs for detail page links
      hasActiveFilters: filtersActive,      // Whether to show "Filtered" caption
      pagination: pagination,               // Pagination component data
      currentPage: currentPage,            // Current page number
      totalPages: totalPages,               // Total number of pages
      totalItems: totalItems,               // Total number of filtered submissions
      itemsPerPage: itemsPerPage,          // Items per page (for display)
      showGrantBanner: !!justGrantedId,    // Whether to show grant notification banner
      grantedSubmissionName: grantedSubmissionName  // Name for banner display
    })
  } catch (error) {
    // ============================================
    // ERROR HANDLING
    // ============================================
    console.error('Error in manage-registration route:', error)
    console.error(error.stack)
    const version = req.baseUrl ? req.baseUrl.split('/')[1] : 'v1'
    res.status(500).send('An error occurred. Please try again.')
  }
}

// ============================================
// EXPORTS
// ============================================

module.exports = {
  getRegistrationFilterValues,
  filterRegistrationSubmissions,
  sortRegistrationSubmissions,
  hasActiveRegistrationFilters,
  findSubmissionByRef,
  buildPagination,
  clearRegistrationFilters,
  getStatusUrls,
  handleManageRegistrationGet
}
