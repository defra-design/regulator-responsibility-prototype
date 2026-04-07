// ============================================
// MANAGE REGISTRATION ROUTES
// ============================================
// Handles all routes related to registration management:
// - Displaying filtered lists of registration submissions (stable and experimental)
// - Processing filter form submissions
// - Clearing filters
// - Showing individual submission details
// - Granting registrations
// ============================================

const { getVersion } = require('../../utils/route-utils');
const { loadSubmissions } = require("../../data/data-loader");
const {
  findSubmissionByRef,
  clearRegistrationFilters,
  getStatusUrls,
  handleManageRegistrationGet
} = require("../../lib/registration-filtering");

// Load version configuration and data
const version = "v1";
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
// Helper function to format currency amounts with commas
function formatCurrency(amount) {
  if (typeof amount !== 'number') return amount;
  return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function handleOrgRegistrationDetails(req, res, subfolder) {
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
    
    // Check if this submission was just refused (temporary status override)
    const justRefusedRef = req.session.data && req.session.data["justRefusedRef"];
    const isJustRefused = justRefusedRef === refNumber;
    
    // If just granted, temporarily override status to "Granted"
    // If just refused, temporarily override status to "Refused"
    // Otherwise use the original status from the submission data
    let displayStatus = submission.registrationStatus || submission.status || 'Unknown';
    let displayStatusColour = submission.registrationStatusColour || submission.statusColour || 'blue';
    
    if (isJustGranted) {
      displayStatus = 'Granted';
      displayStatusColour = 'green';
    } else if (isJustRefused) {
      displayStatus = 'Refused';
      displayStatusColour = 'red';
    }
    
    // Check if we should show the grant notification banner
    const showGrantBanner = isJustGranted;
    const grantedSubmissionName = isJustGranted ? (submission.orgName || '') : '';
    
    // Check if we should show the refusal notification banner
    const showRefusalBanner = isJustRefused;
    const refusedSubmissionName = isJustRefused ? (submission.orgName || '') : '';
    const rejectionReason = isJustRefused ? (req.session.data["rejectionReason"] || '') : '';
    
    // Clear the flags after reading them (so banners don't persist on refresh)
    if (isJustGranted) {
      delete req.session.data["justGrantedRef"];
    }
    if (isJustRefused) {
      delete req.session.data["justRefusedRef"];
      delete req.session.data["rejectionReason"];
    }
    
    // Format registration fees amounts if they exist
    if (submission.registrationFees) {
      const fees = submission.registrationFees;
      
      // Format application fee breakdown
      if (fees.applicationFee && fees.applicationFee.breakdown) {
        fees.applicationFee.breakdown.forEach(item => {
          item.formattedAmount = formatCurrency(item.amount);
        });
      }
      
      // Format totals
      if (fees.applicationFee) {
        fees.applicationFee.formattedTotal = formatCurrency(fees.applicationFee.total);
      }
      if (fees.lateFees) {
        fees.lateFees.formattedTotal = formatCurrency(fees.lateFees.total);
      }
      fees.formattedSubTotal = formatCurrency(fees.subTotal);
      fees.formattedTotalOutstanding = formatCurrency(fees.totalOutstanding);
    }
    
    // Get telephone from submission or from first person if available
    let telephone = submission.telephone || null;
    if (!telephone && submission.persons && submission.persons.length > 0) {
      telephone = submission.persons[0].telephone || null;
    }
    
    // Generate file names if not present (for demo purposes)
    const orgIdShort = submission.orgId || submission.refNumber || 'unknown';
    const submissionPeriodFormatted = (submission.SubmissionPeriod || '')
      .replace(/\s+/g, '-')
      .replace(/to/g, '-')
      .toLowerCase();
    
    // Ensure all required fields exist with defaults
    const safeSubmission = {
      orgName: submission.orgName || 'Unknown',
      typeLabel: submission.typeLabel || 'Unknown',
      orgId: submission.orgId || 'Unknown',
      refNumber: submission.refNumber || refNumber || '',
      date: submission.date || '',
      time: submission.time || '',
      year: submission.year || '',
      status: displayStatus,
      statusColour: displayStatusColour,
      resubmissionStatus: submission.resubmissionStatus || null,
      resubmissionStatusColour: submission.resubmissionStatusColour || null,
      registrationFees: submission.registrationFees || null,
      email: submission.email || null,
      registeredAddress: submission.registeredAddress || null,
      companiesHouseNumber: submission.companiesHouseNumber || null,
      submittedBy: submission.submittedBy || null,
      accountRole: submission.accountRole || null,
      telephone: telephone,
      organisationDetailsFile: submission.organisationDetailsFile || `RegData_${orgIdShort}_${submissionPeriodFormatted}.csv`,
      brandDetailsFile: submission.brandDetailsFile || `BrandData_${orgIdShort}_${submissionPeriodFormatted}.csv`,
      partnerDetailsFile: submission.partnerDetailsFile || `PartnerData_${orgIdShort}_${submissionPeriodFormatted}.csv`
    }
    
    // Use unified template for all submissions
    var templatePath = subfolder
      ? `${version}/manage-registration/${subfolder}/org-registration-details`
      : `${version}/manage-registration/org-registration-details`
    res.render(templatePath, {
      version: version,
      submission: safeSubmission,
      showGrantBanner: showGrantBanner,
      grantedSubmissionName: grantedSubmissionName,
      showRefusalBanner: showRefusalBanner,
      refusedSubmissionName: refusedSubmissionName,
      rejectionReason: rejectionReason
    })
  } catch (error) {
    console.error('Error rendering org registration details:', error)
    console.error(error.stack)
    const version = getVersion(req)
    res.redirect(`/${version}/manage-registration/manage-registration`)
  }
}

/**
 * Register all manage-registration routes on the router
 * 
 * @param {object} router - Express router instance
 */
function registerManageRegistrationRoutes(router) {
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
   * GET /manage-registration/coc/org-registration-details
   *
   * CoC variant — same submission data but renders the coc template
   * which includes a closed loop packaging waste line in payment details.
   */
  router.get('/manage-registration/coc/org-registration-details', (req, res) => {
    handleOrgRegistrationDetails(req, res, 'coc')
  })

  /**
   * GET /manage-registration/grant-reg
   * 
   * Displays the grant registration confirmation page.
   * 
   * How it works:
   * 1. Requires a ?ref= parameter to identify which submission to grant
   * 2. Renders the grant-reg.njk template with the ref parameter
   * 
   * URL format: /v1/manage-registration/grant-reg?ref=REF123
   */
  router.get('/manage-registration/grant-reg', (req, res) => {
    const version = getVersion(req);
    const refNumber = req.query.ref;
    
    if (!refNumber) {
      // If no ref parameter, redirect back to list
      return res.redirect(`/${version}/manage-registration/manage-registration`);
    }
    
    res.render(`${version}/manage-registration/grant-reg`, {
      version: version,
      ref: refNumber
    });
  });

  /**
   * POST /manage-registration/grant-reg
   * 
   * Handles the "Grant registration" form submission from the details page.
   * 
   * How it works:
   * 1. Extracts the reference number from query parameter or referer URL
   * 2. Checks if user selected "yes" to grant the registration
   * 3. If yes: Sets a temporary flag in session to show notification banner on details page
   * 4. Redirects to org-registration-details page where the banner is displayed
   * 5. If no: Redirects back to the org-registration-details page
   * 
   * Flow:
   * User clicks "Grant" → Form submits here → Flag set → Redirect to details page
   * → Details page sees flag → Shows notification banner → Flag cleared
   * 
   * Note: This is a prototype - in production, this would actually update the database
   */
  router.post("/manage-registration/grant-reg", function (request, response) {
    const version = getVersion(request);
    // Extract ref from query parameter, form body, or referer URL
    let refNumber = request.query.ref || request.body.ref;
    if (!refNumber && request.headers.referer) {
      const match = request.headers.referer.match(/[?&]ref=([^&]+)/);
      refNumber = match ? match[1] : null;
    }
    var grantRegistration = request.session.data["grantRegistration"];
    if (grantRegistration == "yes") {
      // Set flag to show notification banner on the details page
      if (!request.session.data) {
        request.session.data = {};
      }
      request.session.data["justGrantedRef"] = refNumber;
      response.redirect(`/${version}/manage-registration/org-registration-details?ref=${refNumber}`);
    } else {
      // If no selected, redirect back to the details page
      response.redirect(`/${version}/manage-registration/org-registration-details?ref=${refNumber}`);
    }
  });

  /**
   * GET /manage-registration/refuse-reg
   * 
   * Displays the refuse registration page.
   * 
   * How it works:
   * 1. Requires a ?ref= parameter to identify which submission to refuse
   * 2. Renders the refuse-reg.njk template with the ref parameter
   * 
   * URL format: /v1/manage-registration/refuse-reg?ref=REF123
   */
  router.get('/manage-registration/refuse-reg', (req, res) => {
    const version = getVersion(req);
    const refNumber = req.query.ref;
    
    if (!refNumber) {
      // If no ref parameter, redirect back to list
      return res.redirect(`/${version}/manage-registration/manage-registration`);
    }
    
    res.render(`${version}/manage-registration/refuse-reg`, {
      version: version,
      ref: refNumber
    });
  });

  /**
   * POST /manage-registration/refuse-reg
   * 
   * Handles the "Refuse registration" form submission.
   * 
   * How it works:
   * 1. Extracts the reference number from query parameter, form body, or referer URL
   * 2. Gets the rejection reason from the form
   * 3. Sets a temporary flag in session to show notification banner on details page
   * 4. Redirects to org-registration-details page where the banner is displayed
   * 
   * Flow:
   * User fills form → Form submits here → Flag set → Redirect to details page
   * → Details page sees flag → Shows notification banner → Flag cleared
   * 
   * Note: This is a prototype - in production, this would actually update the database
   */
  router.post("/manage-registration/refuse-reg", function (request, response) {
    const version = getVersion(request);
    // Extract ref from query parameter, form body, or referer URL
    let refNumber = request.query.ref || request.body.ref;
    if (!refNumber && request.headers.referer) {
      const match = request.headers.referer.match(/[?&]ref=([^&]+)/);
      refNumber = match ? match[1] : null;
    }
    
    const rejectionReason = request.body.rejectionReason;
    
    // Set flag to show notification banner on the details page
    if (!request.session.data) {
      request.session.data = {};
    }
    request.session.data["justRefusedRef"] = refNumber;
    request.session.data["rejectionReason"] = rejectionReason;
    
    // Redirect to details page to show refusal notification banner
    response.redirect(`/${version}/manage-registration/org-registration-details?ref=${refNumber}`);
  });
}

module.exports = {
  registerManageRegistrationRoutes
};
