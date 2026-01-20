// ============================================
// V1 ROUTING LOGIC - Registration Management
// ============================================
// This file defines all routes for version 1 of the prototype.
// It handles:
// - Displaying filtered lists of registration submissions (stable and experimental)
// - Processing filter form submissions
// - Clearing filters
// - Showing individual submission details
// - Granting registrations
//
// All filtering logic is consolidated in registration-filtering.js
// ============================================

const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v1");

const version = "v1";

/**
 * Helper function to extract version from request URL
 * Falls back to default "v1" if not found in baseUrl
 * @param {object} req - Express request object
 * @returns {string} Version string (e.g., "v1")
 */
function getVersion(req) {
  return req.baseUrl ? req.baseUrl.split('/')[1] : version;
}

// Import submission data from centralized location
const { loadSubmissions } = require("../../data/data-loader");
const config = require("../../config.json");
const fs = require('fs');
const path = require('path');

// Import filtering logic from shared library
const {
  findSubmissionByRef,
  clearRegistrationFilters,
  getStatusUrls,
  handleManageRegistrationGet
} = require("../../lib/registration-filtering");

// Load version configuration and data
const versionConfig = config.versions[version];
const allSubmissions = loadSubmissions(version);

/**
 * Handle organisation registration details page
 * 
 * This function displays the details page for a specific submission.
 * It uses a unified template for all submission statuses (Pending, Granted, Refused, etc.)
 * 
 * Flow:
 * 1. Extracts ref number from query parameter
 * 2. Finds the submission in the data
 * 3. Checks if submission was just granted (temporary status override)
 * 4. Renders the details template with submission data
 * 
 * Special handling:
 * - If submission was just granted via the grant form, temporarily shows "Granted" status
 * - This allows users to see the updated status immediately after granting
 * - The flag is cleared after display so it doesn't persist
 * 
 * @param {object} req - Express request object
 * @param {object} res - Express response object
 */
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
    let displayStatus = submission.registrationStatus || submission.status || 'Unknown';
    let displayStatusColour = submission.registrationStatusColour || submission.statusColour || 'blue';
    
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

// ============================================
// STABLE VERSION ROUTES
// ============================================
// These routes handle the production-ready version of the registration management page
// The page uses filter_r17.njk for filtering UI
// ============================================

/**
 * GET /manage-registration/manage-registration
 * 
 * Displays the list of registration submissions with filtering and pagination.
 * 
 * How it works:
 * 1. Reads filter values from session data (set by POST route when form is submitted)
 * 2. Filters submissions based on active filters (registration type, producer size, status, etc.)
 * 3. Sorts submissions (Pending first, then others)
 * 4. Paginates results (24 per page)
 * 5. Renders the manage-registration.njk template with filtered, paginated data
 * 
 * Filter values are stored in session, so they persist across page navigation
 * and pagination clicks.
 */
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

/**
 * POST /manage-registration/manage-registration
 * 
 * Handles form submission when user applies filters.
 * 
 * How it works:
 * 1. User fills out filter form (checkboxes, text inputs) and clicks "Apply filters"
 * 2. GOV.UK Prototype Kit automatically stores form values in req.session.data
 * 3. This route simply redirects back to the GET route
 * 4. The GET route reads the session data and displays filtered results
 * 
 * Note: No manual data extraction needed - the prototype kit handles it automatically
 */
router.post('/manage-registration/manage-registration', (req, res) => {
  const version = getVersion(req)
  
  // The checkbox values are automatically stored in req.session.data
  // by the prototype kit, so we just redirect back to show filtered results
  
  res.redirect(`/${version}/manage-registration/manage-registration`)
})

/**
 * GET /manage-registration/manage-registration-clear
 * 
 * Clears all active filters and redirects back to the list page.
 * 
 * How it works:
 * 1. Removes all filter-related keys from session data
 * 2. Redirects to the GET route
 * 3. GET route displays all submissions (no filters active)
 * 
 * Filter keys cleared:
 * - registration-type
 * - producer-size
 * - submission-status
 * - relevant-year
 * - resubmission-status
 * - organisation-name
 * - organisation-id-ref
 */
router.get('/manage-registration/manage-registration-clear', (req, res) => {
  const version = getVersion(req)
  clearRegistrationFilters(req.session.data)
  res.redirect(`/${version}/manage-registration/manage-registration`)
})

// ============================================
// EXPERIMENTAL VERSION ROUTES
// ============================================
// These routes handle the experimental version of the registration management page
// The page uses filter_experiment.njk for filtering UI (new designs being tested)
// 
// IMPORTANT: These routes use the SAME filtering logic as the stable version
// The only difference is which template is rendered and which filter component is used
// ============================================

/**
 * GET /manage-registration/manage-registration_experiment
 * 
 * Displays the experimental version of the registration submissions list.
 * 
 * How it works:
 * - Uses the exact same filtering, sorting, and pagination logic as the stable version
 * - The only difference is it renders manage-registration_experiment.njk instead of manage-registration.njk
 * - This allows testing new UI designs while maintaining the same functionality
 * 
 * Filter values are shared with the stable version (same session data)
 * This means filters set on one version don't affect the other
 */
router.get('/manage-registration/manage-registration_experiment', (req, res) => {
  const version = getVersion(req)
  handleManageRegistrationGet(
    req,
    res,
    `${version}/manage-registration/manage-registration_experiment`,
    `/${version}/manage-registration/manage-registration_experiment`,
    allSubmissions,
    getStatusUrls
  )
})

/**
 * POST /manage-registration/manage-registration_experiment
 * 
 * Handles form submission for the experimental version's filter form.
 * 
 * How it works:
 * - Same as stable version POST route
 * - Form values stored in session by prototype kit
 * - Redirects back to experimental GET route
 * 
 * Note: Filter values are stored in the same session keys as stable version
 * but the routes are separate, so they don't interfere with each other
 */
router.post('/manage-registration/manage-registration_experiment', (req, res) => {
  const version = getVersion(req)
  // The checkbox values are automatically stored in req.session.data
  // by the prototype kit, so we just redirect back to show filtered results
  res.redirect(`/${version}/manage-registration/manage-registration_experiment`)
})

/**
 * GET /manage-registration/manage-registration_experiment-clear
 * 
 * Clears all filters for the experimental version.
 * 
 * How it works:
 * - Same as stable version clear route
 * - Removes all filter keys from session
 * - Redirects to experimental GET route
 */
router.get('/manage-registration/manage-registration_experiment-clear', (req, res) => {
  const version = getVersion(req)
  clearRegistrationFilters(req.session.data)
  res.redirect(`/${version}/manage-registration/manage-registration_experiment`)
})

// ============================================
// SUBMISSION DETAILS ROUTES
// ============================================
// These routes handle viewing and updating individual submission details
// ============================================

/**
 * GET /manage-registration/org-registration-details
 * 
 * Displays the details page for a specific registration submission.
 * 
 * How it works:
 * 1. Requires a ?ref= parameter to identify which submission to display
 * 2. Looks up the submission in the data by reference number
 * 3. Checks if this submission was just granted (temporary status override)
 * 4. Renders the org-registration-details.njk template
 * 
 * URL format: /v1/manage-registration/org-registration-details?ref=REF123
 * 
 * Special feature:
 * - If a submission was just granted via the grant form, it temporarily shows
 *   "Granted" status even if the data hasn't been updated yet
 * - This provides immediate feedback to the user
 * - The flag is cleared after display
 */
router.get('/manage-registration/org-registration-details', (req, res) => {
  handleOrgRegistrationDetails(req, res)
})

/**
 * POST /manage-registration/grant-reg
 * 
 * Handles the "Grant registration" form submission from the details page.
 * 
 * How it works:
 * 1. Extracts the reference number from query parameter or referer URL
 * 2. Checks if user selected "yes" to grant the registration
 * 3. If yes: Sets a temporary flag in session to show "Granted" status
 * 4. Redirects back to details page where the flag is used to override status
 * 5. If no: Redirects back to the submissions list
 * 
 * Flow:
 * User clicks "Grant" → Form submits here → Flag set → Redirect to details page
 * → Details page sees flag → Shows "Granted" status → Flag cleared
 * 
 * Note: This is a prototype - in production, this would actually update the database
 */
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

// ============================================
// MANAGE ACCOUNT ROUTES
// ============================================

/**
 * POST route for add team member email
 * Captures the email address and redirects to account type selection
 */
router.post('/manage-account/add-team-member', function (req, res) {
  // Email is automatically stored in session by prototype kit
  // Redirect to account type selection page
  res.redirect('add-account-type');
});

/**
 * POST route for account type selection
 * Captures the account type and redirects to check details page
 */
router.post('/manage-account/add-account-type', function (req, res) {
  // Account type is automatically stored in session by prototype kit
  // Redirect to check details page
  res.redirect('check-details');
});

/**
 * POST route for check details (Send invite)
 * Processes the invitation and redirects back to manage account with success message
 */
router.post('/manage-account/check-details', function (req, res) {
  // Set flag to show success banner
  req.session.data['invitationSent'] = true;
  
  // Get the invitation details
  const email = req.session.data['teamMemberEmail'];
  const accountType = req.session.data['accountType'];
  
  // Initialize invitations array if it doesn't exist
  if (!req.session.data['invitations']) {
    req.session.data['invitations'] = [];
  }
  
  // Add the new invitation to the array
  req.session.data['invitations'].push({
    email: email,
    accountType: accountType,
    status: 'pending'
  });
  
  // In a real application, this would send the invitation email
  // Redirect back to manage account (success banner will show)
  res.redirect('manage-account');
});

/**
 * GET route for manage account
 * Clears the success banner flag after displaying
 */
router.get('/manage-account/manage-account', function (req, res) {
  const invitationSent = req.session.data['invitationSent'];
  const teamMemberEmail = req.session.data['teamMemberEmail'];
  
  // Render the page with the banner if flag is set
  res.render('v1/manage-account/manage-account', {
    invitationSent: invitationSent,
    teamMemberEmail: teamMemberEmail
  });
  
  // Clear the flag after displaying so it doesn't show on refresh
  delete req.session.data['invitationSent'];
});

/**
 * GET route for approved person applications
 * Loads application data from JSON file and applies filters
 * 
 * FILTERING LOGIC:
 * - Name filter: Case-insensitive partial text match
 * - Type filter: OR logic (show approved OR delegated OR both)
 * - Filters work independently or together with AND logic between groups
 * 
 * EXAMPLES:
 * 1. No filters → show all 20 applications
 * 2. Name only → filter by name, show all types
 * 3. Approved only → show only approved person applications
 * 4. Delegated only → show only delegated person applications
 * 5. Both types → show all applications (OR logic)
 * 6. Name + Approved → show approved applications matching name (AND logic)
 * 
 * Also clears accepted state when returning to list (for demo purposes)
 */
router.get('/approved-person-applications/approved-person-submissions', function (req, res) {
  // Clear accepted state when returning to list (for demo purposes)
  delete req.session.data['justAcceptedApplicationId'];
  // Load applications data from JSON file
  const dataPath = path.join(__dirname, '../../data/approved-person-applications.json');
  const allApplications = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  
  // Get filter values from session
  const organisationName = (req.session.data['organisation-name'] || '').trim();
  
  // Ensure application types is always an array (handle single value or array)
  let applicationTypes = req.session.data['application-type'] || [];
  if (typeof applicationTypes === 'string') {
    applicationTypes = [applicationTypes];
  }
  
  // Start with all applications
  let filteredApplications = [...allApplications];
  
  // FILTER 1: Organisation name (case-insensitive partial match)
  if (organisationName !== '') {
    const searchTerm = organisationName.toLowerCase();
    filteredApplications = filteredApplications.filter(app => 
      app.organisation.toLowerCase().includes(searchTerm)
    );
  }
  
  // FILTER 2: Application type (OR logic - show if matches any selected type)
  // If no types selected, show all types
  if (Array.isArray(applicationTypes) && applicationTypes.length > 0) {
    console.log('=== FILTERING DEBUG ===');
    console.log('Selected applicationTypes from filter:', applicationTypes);
    
    filteredApplications = filteredApplications.filter(app => {
      // Convert display type to filter value
      // Data has: "Approved person" or "Delegated person"
      // Filter sends: "approved-person" or "delegated-person"
      let appTypeValue;
      if (app.type === 'Approved person') {
        appTypeValue = 'approved-person';
      } else if (app.type === 'Delegated person') {
        appTypeValue = 'delegated-person';
      } else {
        console.warn('Unknown app type:', app.type);
        appTypeValue = 'unknown';
      }
      
      const matches = applicationTypes.includes(appTypeValue);
      console.log(`App: ${app.organisation} | Type: "${app.type}" | Converted: "${appTypeValue}" | Selected: [${applicationTypes}] | Match: ${matches}`);
      
      return matches;
    });
    
    console.log('Filtered count:', filteredApplications.length);
    console.log('=== END DEBUG ===');
  }
  
  // Store filtered results in session data so it's accessible in the template
  req.session.data['applications'] = filteredApplications;
  req.session.data['totalApplications'] = allApplications.length;
  req.session.data['filteredApplicationsCount'] = filteredApplications.length;
  
  // Store active filters for debugging/display
  req.session.data['activeFilters'] = {
    organisationName: organisationName,
    applicationTypes: applicationTypes
  };
  
  // Check if rejection banner should be shown
  const showRejectionBanner = req.session.data && req.session.data['showRejectionBanner'];
  const rejectedPersonName = req.session.data && req.session.data['rejectedPersonName'];
  const rejectedOrganisationName = req.session.data && req.session.data['rejectedOrganisationName'];
  const rejectedPersonType = req.session.data && req.session.data['rejectedPersonType'];
  
  // Pass data directly to template to avoid session caching issues
  const version = getVersion(req);
  res.render('v1/approved-person-applications/approved-person-submissions', {
    version: version,
    applications: filteredApplications,
    totalApplications: allApplications.length,
    filteredApplicationsCount: filteredApplications.length,
    showRejectionBanner: showRejectionBanner,
    rejectedPersonName: rejectedPersonName,
    rejectedOrganisationName: rejectedOrganisationName,
    rejectedPersonType: rejectedPersonType
  });
  
  // Clear the banner flag after displaying so it doesn't persist
  if (showRejectionBanner) {
    delete req.session.data['showRejectionBanner'];
    delete req.session.data['rejectedPersonName'];
    delete req.session.data['rejectedOrganisationName'];
    delete req.session.data['rejectedPersonType'];
    delete req.session.data['rejectedApplicationId'];
    delete req.session.data['rejectionReason'];
  }
});

/**
 * POST route for approved person applications filter
 * Processes filter form and redirects back to display results
 */
router.post('/approved-person-applications/approved-person-submissions', function (req, res) {
  // Filter values are automatically stored in req.session.data
  // Redirect back to the GET route to display filtered results
  res.redirect('/v1/approved-person-applications/approved-person-submissions');
});

/**
 * GET route to clear approved person applications filters
 */
router.get('/approved-person-applications/approved-person-submissions-clear', function (req, res) {
  // Clear filter values
  delete req.session.data['organisation-name'];
  delete req.session.data['application-type'];
  
  res.redirect('/v1/approved-person-applications/approved-person-submissions');
});

/**
 * GET route for approved person application details
 * Loads specific application data based on ID from query parameter
 */
router.get('/approved-person-applications/approved-person-details', function (req, res) {
  // Get application ID from query parameter
  const applicationId = req.query.id;
  
  // Load all applications data
  const dataPath = path.join(__dirname, '../../data/approved-person-applications.json');
  const allApplications = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  
  // Find the specific application
  const application = allApplications.find(app => app.id === applicationId);
  
  if (!application) {
    // If application not found, redirect back to list
    return res.redirect('/v1/approved-person-applications/approved-person-submissions');
  }
  
  // Check if this application was just accepted
  const justAcceptedId = req.session.data && req.session.data['justAcceptedApplicationId'];
  const isJustAccepted = justAcceptedId === applicationId;
  
  // Pass application data and accepted state to template
  res.render('v1/approved-person-applications/approved-person-details', {
    application: application,
    isAccepted: isJustAccepted
  });
  
  // Clear the flag after displaying so it doesn't persist on refresh
  // But keep it for the current page load
  if (isJustAccepted) {
    // Don't delete immediately - let it persist for this page view
    // It will be cleared when user navigates away
  }
});

/**
 * POST route for approved person application actions (Accept only)
 * Reject action is now handled via separate reject-person-details page
 */
router.post('/approved-person-applications/approved-person-details', function (req, res) {
  const action = req.body.action; // 'accept'
  const applicationId = req.query.id || req.body.id;
  
  if (action === 'accept') {
    // Set flag to show accepted state on the details page
    if (!req.session.data) {
      req.session.data = {};
    }
    req.session.data['justAcceptedApplicationId'] = applicationId;
    // Redirect back to details page to show success banner and accepted state
    res.redirect(`/v1/approved-person-applications/approved-person-details?id=${applicationId}`);
  } else {
    // Fallback - should not happen as Reject button is now a link
    res.redirect('/v1/approved-person-applications/approved-person-submissions');
  }
});

/**
 * GET route for reject person details page
 * Shows the form to collect reason for rejection
 */
router.get('/approved-person-applications/reject-person-details', function (req, res) {
  // Get application ID from query parameter
  const applicationId = req.query.id;
  
  // Load all applications data
  const dataPath = path.join(__dirname, '../../data/approved-person-applications.json');
  const allApplications = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  
  // Find the specific application
  const application = allApplications.find(app => app.id === applicationId);
  
  if (!application) {
    // If application not found, redirect back to list
    return res.redirect('/v1/approved-person-applications/approved-person-submissions');
  }
  
  // Pass application data to template
  res.render('v1/approved-person-applications/reject-person-details', {
    application: application,
    version: getVersion(req)
  });
});

/**
 * POST route for reject person details form submission
 * Processes the rejection reason and redirects back to list
 */
router.post('/approved-person-applications/reject-person-details', function (req, res) {
  const applicationId = req.query.id || req.body.id;
  const reasonForRejection = req.body.reasonForRejection;
  
  // Load application data to get the person's name
  const dataPath = path.join(__dirname, '../../data/approved-person-applications.json');
  const allApplications = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  const application = allApplications.find(app => app.id === applicationId);
  
  // Store rejection info in session for notification banner
  if (!req.session.data) {
    req.session.data = {};
  }
  req.session.data['rejectedApplicationId'] = applicationId;
  req.session.data['rejectedPersonName'] = application ? application.name : '';
  req.session.data['rejectedOrganisationName'] = application ? application.organisation : '';
  req.session.data['rejectedPersonType'] = application ? application.type : '';
  req.session.data['rejectionReason'] = reasonForRejection;
  req.session.data['showRejectionBanner'] = true;
  
  // In a real application, this would:
  // 1. Update the application status in the database
  // 2. Send an email to the applicant with the rejection reason
  // 3. Log the rejection action
  
  // For prototype, just redirect back to list
  res.redirect('/v1/approved-person-applications/approved-person-submissions');
});

/**
 * GET route for packaging data submissions
 * Loads submission data from JSON file and applies filters
 */
router.get('/packaging-data/packaging-data-submissions', function (req, res) {
  // Load submissions data from JSON file
  const dataPath = path.join(__dirname, '../../data/submissions.json');
  const allSubmissions = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  
  // Get filter values from session
  const organisationName = (req.session.data['organisation-name'] || '').trim().toLowerCase();
  const organisationId = (req.session.data['organisation-id'] || '').trim();
  const organisationType = req.session.data['organisation-type'] || [];
  const submissionStatus = req.session.data['submission-status'] || [];
  const submissionYear = req.session.data['submission-year'] || [];
  const submissionPeriod = req.session.data['submission-period'] || [];
  
  // Apply filters
  let filteredSubmissions = allSubmissions.filter(submission => {
    // Organisation name filter (case-insensitive partial match)
    if (organisationName && !submission.name.toLowerCase().includes(organisationName)) {
      return false;
    }
    
    // Organisation ID filter (exact match)
    if (organisationId && submission.orgId !== organisationId) {
      return false;
    }
    
    // Organisation type filter
    if (organisationType.length > 0) {
      const hasComplianceScheme = organisationType.includes('compliance-scheme') && submission.type.includes('compliance-scheme');
      const hasDirectProducer = organisationType.includes('direct-producer') && 
        !submission.type.includes('compliance-scheme') && 
        (submission.type.includes('large-producer') || submission.type.includes('small-producer'));
      
      // If neither type matches, filter out
      if (!hasComplianceScheme && !hasDirectProducer) {
        return false;
      }
    }
    
    // Submission status filter (use packagingStatus)
    const statusToCheck = submission.packagingStatus || submission.status;
    if (submissionStatus.length > 0 && !submissionStatus.includes(statusToCheck)) {
      return false;
    }
    
    // Submission year filter
    if (submissionYear.length > 0 && !submissionYear.includes(submission.year)) {
      return false;
    }
    
    // Submission period filter
    if (submissionPeriod.length > 0 && !submissionPeriod.includes(submission.SubmissionPeriod)) {
      return false;
    }
    
    return true;
  });
  
  // Sort submissions: pending items first, then by date (newest first)
  filteredSubmissions.sort((a, b) => {
    const statusA = (a.packagingStatus || a.status || '').toLowerCase();
    const statusB = (b.packagingStatus || b.status || '').toLowerCase();
    
    // If one is pending and the other isn't, pending comes first
    if (statusA === 'pending' && statusB !== 'pending') {
      return -1;
    }
    if (statusA !== 'pending' && statusB === 'pending') {
      return 1;
    }
    
    // If both are pending or both are not pending, sort by date (newest first)
    // Parse date strings (format: "15 Nov 2025 14:32:00")
    // Convert to comparable format: "15 Nov 2025" -> Date object
    const parseDate = (dateStr, timeStr) => {
      // Format: "15 Nov 2025" + "14:32:00"
      const dateTimeStr = dateStr + ' ' + timeStr;
      return new Date(dateTimeStr);
    };
    
    const dateA = parseDate(a.date, a.time);
    const dateB = parseDate(b.date, b.time);
    
    // Sort newest first (descending)
    return dateB - dateA;
  });
  
  res.render('v1/packaging-data/packaging-data-submissions', {
    submissions: filteredSubmissions
  });
});

/**
 * POST route for packaging data submissions filter
 * Handles filter form submission
 */
router.post('/packaging-data/packaging-data-submissions', function (req, res) {
  // Store filter values in session
  req.session.data['organisation-name'] = req.body['organisation-name'];
  req.session.data['organisation-id'] = req.body['organisation-id'];
  req.session.data['organisation-type'] = req.body['organisation-type'];
  req.session.data['submission-status'] = req.body['submission-status'];
  req.session.data['submission-year'] = req.body['submission-year'];
  req.session.data['submission-period'] = req.body['submission-period'];
  
  // Redirect back to GET route to display filtered results
  res.redirect('/v1/packaging-data/packaging-data-submissions');
});

/**
 * GET route to clear packaging data submissions filters
 */
router.get('/packaging-data/packaging-data-submissions-clear', function (req, res) {
  // Clear filter values
  delete req.session.data['organisation-name'];
  delete req.session.data['organisation-id'];
  delete req.session.data['organisation-type'];
  delete req.session.data['submission-status'];
  delete req.session.data['submission-year'];
  delete req.session.data['submission-period'];
  
  res.redirect('/v1/packaging-data/packaging-data-submissions');
});

module.exports = router
