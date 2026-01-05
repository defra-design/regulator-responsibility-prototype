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
  findSubmissionByRef,
  clearRegistrationFilters,
  handleManageRegistrationGet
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
  const version = getVersion(req)
  handleManageRegistrationGet(
    req,
    res,
    `${version}/manage-registration/manage-registration`,
    `/${version}/manage-registration/manage-registration`,
    allSubmissions,
    getStatusUrls
  )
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
  clearRegistrationFilters(req.session.data)
  res.redirect(`/${version}/manage-registration/manage-registration`)
})

// GET - Show experimental submissions list with filters
// Uses same logic as stable version but renders experimental template
router.get('/manage-registration/manage-registration[EXPERIMENT]', (req, res) => {
  const version = getVersion(req)
  handleManageRegistrationGet(
    req,
    res,
    `${version}/manage-registration/manage-registration[EXPERIMENT]`,
    `/${version}/manage-registration/manage-registration[EXPERIMENT]`,
    allSubmissions,
    getStatusUrls
  )
})

// GET - Handle URL-encoded brackets for experimental version (redirect to literal version)
router.get('/manage-registration/manage-registration%5BEXPERIMENT%5D', (req, res) => {
  const version = getVersion(req)
  const query = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : ''
  res.redirect(`/${version}/manage-registration/manage-registration[EXPERIMENT]${query}`)
})

// POST - Apply filters for experimental version (form submission)
router.post('/manage-registration/manage-registration[EXPERIMENT]', (req, res) => {
  const version = getVersion(req)
  
  // The checkbox values are automatically stored in req.session.data
  // by the prototype kit, so we just redirect back to show filtered results
  
  res.redirect(`/${version}/manage-registration/manage-registration[EXPERIMENT]`)
})

// POST - Handle URL-encoded brackets from form submission
router.post('/manage-registration/manage-registration%5BEXPERIMENT%5D', (req, res) => {
  const version = getVersion(req)
  res.redirect(`/${version}/manage-registration/manage-registration[EXPERIMENT]`)
})

// Clear filters for experimental version
router.get('/manage-registration/manage-registration[EXPERIMENT]-clear', (req, res) => {
  const version = getVersion(req)
  clearRegistrationFilters(req.session.data)
  res.redirect(`/${version}/manage-registration/manage-registration[EXPERIMENT]`)
})

// Clear filters - Handle URL-encoded brackets
router.get('/manage-registration/manage-registration%5BEXPERIMENT%5D-clear', (req, res) => {
  const version = getVersion(req)
  clearRegistrationFilters(req.session.data)
  res.redirect(`/${version}/manage-registration/manage-registration[EXPERIMENT]`)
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
