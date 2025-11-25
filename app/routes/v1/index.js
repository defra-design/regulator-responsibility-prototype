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
    
    // Ensure all required fields exist with defaults
    const safeSubmission = {
      name: submission.name || 'Unknown',
      typeLabel: submission.typeLabel || 'Unknown',
      orgId: submission.orgId || 'Unknown',
      refNumber: submission.refNumber || refNumber || '',
      date: submission.date || '',
      time: submission.time || '',
      year: submission.year || '',
      status: submission.status || 'Unknown',
      statusColour: submission.statusColour || 'blue',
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

  // Get status URLs for this version
  const statusUrls = getStatusUrls(version)
  
  // Convert to table format with status-based URLs
  const filteredSubmissions = formatRegistrationSubmissionsForTable(filtered, version, statusUrls)
  
  res.render(`${version}/manage-registration/manage-registration`, {
    version: version,
    filteredSubmissions: filteredSubmissions,
    hasActiveFilters: filtersActive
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
    delete req.session.data['organisation-type']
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

// Legacy routes - redirect to unified route for backwards compatibility
router.get('/manage-registration/org-registration-details-pending', (req, res) => {
  const version = getVersion(req)
  const ref = req.query.ref
  res.redirect(`/${version}/manage-registration/org-registration-details${ref ? '?ref=' + encodeURIComponent(ref) : ''}`)
})

router.get('/manage-registration/org-registration-details-granted', (req, res) => {
  const version = getVersion(req)
  const ref = req.query.ref
  res.redirect(`/${version}/manage-registration/org-registration-details${ref ? '?ref=' + encodeURIComponent(ref) : ''}`)
})

router.get('/manage-registration/org-registration-details-refused', (req, res) => {
  const version = getVersion(req)
  const ref = req.query.ref
  res.redirect(`/${version}/manage-registration/org-registration-details${ref ? '?ref=' + encodeURIComponent(ref) : ''}`)
})

router.get('/manage-registration/org-registration-details-queried', (req, res) => {
  const version = getVersion(req)
  const ref = req.query.ref
  res.redirect(`/${version}/manage-registration/org-registration-details${ref ? '?ref=' + encodeURIComponent(ref) : ''}`)
})

router.get('/manage-registration/org-registration-details-updated', (req, res) => {
  const version = getVersion(req)
  const ref = req.query.ref
  res.redirect(`/${version}/manage-registration/org-registration-details${ref ? '?ref=' + encodeURIComponent(ref) : ''}`)
})

router.get('/manage-registration/org-registration-details-cancelled', (req, res) => {
  const version = getVersion(req)
  const ref = req.query.ref
  res.redirect(`/${version}/manage-registration/org-registration-details${ref ? '?ref=' + encodeURIComponent(ref) : ''}`)
})

router.get('/manage-registration/org-registration-details--resubmission', (req, res) => {
  const version = getVersion(req)
  const ref = req.query.ref
  res.redirect(`/${version}/manage-registration/org-registration-details${ref ? '?ref=' + encodeURIComponent(ref) : ''}`)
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

// Add your routes here
// Remember: they're automatically prefixed with your version path

module.exports = router
