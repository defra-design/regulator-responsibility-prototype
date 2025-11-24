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

// URL mapping based on submission status - easily editable here
// Change these URLs to route to different pages based on status
// Note: URLs are constructed dynamically using the version from the request
// The ref parameter will be added to identify which submission to display
function getStatusUrls(version) {
  return {
    "Pending": `/${version}/manage-registration/org-registration-details-pending`,
    "Granted": `/${version}/manage-registration/org-registration-details-granted`,
    "Refused": `/${version}/manage-registration/org-registration-details-refused`,
    "Queried": `/${version}/manage-registration/org-registration-details-queried`,
    "Updated": `/${version}/manage-registration/org-registration-details-updated`,
    "Cancelled": `/${version}/manage-registration/org-registration-details-cancelled`
  }
}

// Helper function to handle organisation registration details pages
function handleOrgRegistrationDetails(req, res, templateName) {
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
      // No ref parameter - find a default submission based on the template name
      // Special case for resubmission accepted page
      if (templateName === 'org-registration-details-granted--resubmission-accepted') {
        // Find the first submission with Granted status and Accepted resubmission status
        submission = allSubmissions.find(sub => 
          sub.status === 'Granted' && sub.resubmissionStatus === 'Accepted'
        )
      } else {
        // Map template names to status values
        const statusMap = {
          'org-registration-details-pending': 'Pending',
          'org-registration-details-granted': 'Granted',
          'org-registration-details-refused': 'Refused',
          'org-registration-details-queried': 'Queried',
          'org-registration-details-updated': 'Updated',
          'org-registration-details-cancelled': 'Cancelled'
        }
        
        const targetStatus = statusMap[templateName]
        
        if (targetStatus) {
          // Find the first submission with matching status
          submission = allSubmissions.find(sub => sub.status === targetStatus)
        }
      }
      
      // If no matching submission found, redirect back to list
      if (!submission) {
        return res.redirect(`/${version}/manage-registration/manage-registration`)
      }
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
    
    res.render(`${version}/manage-registration/${templateName}`, {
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

// Organisation registration details pages - dynamic routes based on status
router.get('/manage-registration/org-registration-details-pending', (req, res) => {
  handleOrgRegistrationDetails(req, res, 'org-registration-details-pending')
})

router.get('/manage-registration/org-registration-details-granted', (req, res) => {
  handleOrgRegistrationDetails(req, res, 'org-registration-details-granted')
})

router.get('/manage-registration/org-registration-details-refused', (req, res) => {
  handleOrgRegistrationDetails(req, res, 'org-registration-details-refused')
})

router.get('/manage-registration/org-registration-details-queried', (req, res) => {
  handleOrgRegistrationDetails(req, res, 'org-registration-details-queried')
})

router.get('/manage-registration/org-registration-details-updated', (req, res) => {
  handleOrgRegistrationDetails(req, res, 'org-registration-details-updated')
})

router.get('/manage-registration/org-registration-details-cancelled', (req, res) => {
  handleOrgRegistrationDetails(req, res, 'org-registration-details-cancelled')
})

router.get('/manage-registration/org-registration-details-granted--resubmission-accepted', (req, res) => {
  handleOrgRegistrationDetails(req, res, 'org-registration-details-granted--resubmission-accepted')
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
