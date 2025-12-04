const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v1");

const version = "v1";

// Helper function to get version from request, falling back to default
function getVersion(req) {
  return req.baseUrl ? req.baseUrl.split('/')[1] : version;
}

// Import data and filtering logic
const allSubmissions = require("./registration-submissions-data");
const {
  getRegistrationFilterValues,
  filterRegistrationSubmissions,
  sortRegistrationSubmissions,
  hasActiveRegistrationFilters,
  formatRegistrationSubmissionsForTable,
  findSubmissionByRef
} = require("./registration-filtering");

// URL mapping based on submission status - all statuses use the unified template
// The ref parameter will be added to identify which submission to display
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

// Helper function to handle organisation registration details pages
// Uses a single unified template for all statuses
function handleOrgRegistrationDetails(req, res) {
  try {
    const version = getVersion(req)
    const refNumber = req.query.ref
    
    let submission = null
    
    // If ref parameter provided, find that specific submission
    if (refNumber) {
      submission = findSubmissionByRef(refNumber, allSubmissions)
      
      // If submission not found, redirect back to list
      if (!submission) {
        return res.redirect(`/${version}/manage-registration/manage-registration`)
      }
    } else {
      // No ref parameter - redirect back to list (ref is required)
      return res.redirect(`/${version}/manage-registration/manage-registration`)
    }
    
    // Check if this submission was just granted (temporary status override)
    const justGrantedRef = req.session.data && req.session.data["justGrantedRef"];
    const isJustGranted = justGrantedRef === refNumber;
    
    // If just granted, temporarily override status to "Granted"
    // Otherwise use the original status from the submission data
    let displayStatus = submission.status || 'Unknown';
    let displayStatusColour = submission.statusColour || 'blue';
    
    if (isJustGranted) {
      displayStatus = 'Granted';
      displayStatusColour = 'green';
      // Clear the flag after using it (so it only persists for this view)
      delete req.session.data["justGrantedRef"];
    }
    
    // Ensure all required fields exist with defaults
    const safeSubmission = {
      name: submission.name || 'Unknown',
      typeLabel: submission.typeLabel || 'Unknown',
      orgId: submission.orgId || 'Unknown',
      refNumber: submission.refNumber || refNumber || '',
      date: submission.date || '',
      time: submission.time || '',
      year: submission.year || '',
      status: displayStatus,
      statusColour: displayStatusColour,
      resubmissionStatus: submission.resubmissionStatus || null,
      resubmissionStatusColour: submission.resubmissionStatusColour || null
    }
    
    // Use unified template for all submissions
    res.render(`${version}/manage-registration/org-registration-details`, {
      version: version,
      submission: safeSubmission
    })
  } catch (error) {
    console.error('Error rendering org registration details:', error)
    console.error(error.stack)
    const version = getVersion(req)
    res.redirect(`/${version}/manage-registration/manage-registration`)
  }
}

// GET - Show submissions list with filters
router.get('/manage-registration/manage-registration', (req, res) => {
  try {
  const version = getVersion(req)
  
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
  
  // Build pagination object for govukPagination macro
  const pagination = {
    previous: currentPage > 1 ? {
      href: `/${version}/manage-registration/manage-registration?page=${currentPage - 1}`
    } : null,
    next: currentPage < totalPages ? {
      href: `/${version}/manage-registration/manage-registration?page=${currentPage + 1}`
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
      href: `/${version}/manage-registration/manage-registration?page=1`
    })
    if (startPage > 2) {
      pagination.items.push({ ellipsis: true })
    }
  }
  
  // Add visible page numbers
  for (let i = startPage; i <= endPage; i++) {
    pagination.items.push({
      number: i,
      href: `/${version}/manage-registration/manage-registration?page=${i}`,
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
      href: `/${version}/manage-registration/manage-registration?page=${totalPages}`
    })
  }
  
  // Pass raw submissions to template - formatting happens in template for versioning
  res.render(`${version}/manage-registration/manage-registration`, {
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
    const version = getVersion(req)
    res.status(500).send('An error occurred. Please try again.')
  }
})

// POST - Apply filters (form submission)
router.post('/manage-registration/manage-registration', (req, res) => {
  const version = getVersion(req)
  
  // The checkbox values are automatically stored in req.session.data
  // by the prototype kit, so we just redirect back to show filtered results
  
  res.redirect(`/${version}/manage-registration/manage-registration`)
})

// Clear filters
router.get('/manage-registration/manage-registration-clear', (req, res) => {
  const version = getVersion(req)
  
  // Clear all filters from session data
  if (req.session && req.session.data) {
    delete req.session.data['registration-type']
    delete req.session.data['producer-size']
    delete req.session.data['submission-status']
    delete req.session.data['relevant-year']
    delete req.session.data['resubmission-status']
    delete req.session.data['organisation-name']
    delete req.session.data['organisation-id-ref']
  }
  
  res.redirect(`/${version}/manage-registration/manage-registration`)
})

// Organisation registration details page - unified route for all statuses
router.get('/manage-registration/org-registration-details', (req, res) => {
  handleOrgRegistrationDetails(req, res)
})

// Example POST route with branching logic
router.post('/answer', (req, res) => {
  const version = getVersion(req)
  const answer = req.session && req.session.data ? req.session.data['your-question'] : null
  
  // Example branching
  if (answer === 'yes') {
    res.redirect(`/${version}/yes-page`)
  } else {
    res.redirect(`/${version}/no-page`)
  }
})



// POST - Handle grant registration form submission
router.post("/manage-registration/grant-reg", function (request, response) {
  // Extract ref from query parameter or referer URL
  let refNumber = request.query.ref;
  if (!refNumber && request.headers.referer) {
    const match = request.headers.referer.match(/[?&]ref=([^&]+)/);
    refNumber = match ? match[1] : null;
  }
  var grantRegistration = request.session.data["grantRegistration"];
  if (grantRegistration == "yes") {
    // Set flag to temporarily show as granted on the details page
    if (!request.session.data) {
      request.session.data = {};
    }
    request.session.data["justGrantedRef"] = refNumber;
    response.redirect(`org-registration-details?ref=${refNumber}`);
  } else {
    response.redirect(`manage-registration`);
  }
});

module.exports = router
