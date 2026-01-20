// ============================================
// APPROVED PERSON APPLICATIONS ROUTES
// ============================================
// Handles all routes related to approved person applications:
// - Displaying filtered lists of applications
// - Processing filter form submissions
// - Clearing filters
// - Showing individual application details
// - Accepting applications
// - Rejecting applications with reasons
// ============================================

const fs = require('fs');
const path = require('path');
const { getVersion } = require('../../utils/route-utils');

/**
 * Register all approved-person-applications routes on the router
 * 
 * @param {object} router - Express router instance
 */
function registerApprovedPersonApplicationsRoutes(router) {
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
    // Get rejection banner data BEFORE clearing (similar to packaging-data pattern)
    const showRejectionBanner = req.session.data && req.session.data['showRejectionBanner'] === true;
    const rejectedPersonName = req.session.data && req.session.data['rejectedPersonName'];
    const rejectedOrganisationName = req.session.data && req.session.data['rejectedOrganisationName'];
    const rejectedPersonType = req.session.data && req.session.data['rejectedPersonType'];
    
    // Clear accepted state when returning to list (for demo purposes)
    delete req.session.data['justAcceptedApplicationId'];
    
    // Clear rejection banner flags AFTER reading them (so they're only shown once)
    if (showRejectionBanner) {
      delete req.session.data['showRejectionBanner'];
      delete req.session.data['rejectedPersonName'];
      delete req.session.data['rejectedOrganisationName'];
      delete req.session.data['rejectedPersonType'];
      delete req.session.data['rejectedApplicationId'];
      delete req.session.data['rejectionReason'];
    }
    
    // Load submissions data from JSON file (now contains merged person data)
    const dataPath = path.join(__dirname, '../../data/submissions.json');
    const allSubmissions = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    // Extract all approved person applications from submissions
    const allApplications = [];
    allSubmissions.forEach(submission => {
      if (submission.persons && submission.persons.length > 0) {
        submission.persons.forEach(person => {
          allApplications.push({
            id: person.id,
            organisation: submission.name,
            organisationType: submission.organisationType || submission.typeLabel || 'Companies House Company',
            registeredAddress: submission.registeredAddress || '',
            companiesHouseNumber: submission.companiesHouseNumber || '',
            registeredNation: submission.registeredNation || 'England',
            applicationDate: person.applicationDate || submission.date || '',
            type: person.type,
            name: person.name,
            companyRole: person.role,
            telephone: person.telephone,
            email: person.email,
            submissionId: submission.orgId,
            submissionRefNumber: submission.refNumber
          });
        });
      }
    });
    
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
    
    // Pass data directly to template (banner data already read and cleared above)
    const version = getVersion(req);
    res.render('v1/approved-person-applications/approved-person-submissions', {
      version: version,
      applications: filteredApplications,
      totalApplications: allApplications.length,
      filteredApplicationsCount: filteredApplications.length,
      showRejectionBanner: showRejectionBanner || false,
      rejectedPersonName: rejectedPersonName || '',
      rejectedOrganisationName: rejectedOrganisationName || '',
      rejectedPersonType: rejectedPersonType || ''
    });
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
    
    // Load submissions data (now contains merged person data)
    const dataPath = path.join(__dirname, '../../data/submissions.json');
    const allSubmissions = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    // Find the submission that contains this person application
    let application = null;
    for (const submission of allSubmissions) {
      if (submission.persons && submission.persons.length > 0) {
        const person = submission.persons.find(p => p.id === applicationId);
        if (person) {
          application = {
            id: person.id,
            organisation: submission.name,
            organisationType: submission.organisationType || submission.typeLabel || 'Companies House Company',
            registeredAddress: submission.registeredAddress || '',
            companiesHouseNumber: submission.companiesHouseNumber || '',
            registeredNation: submission.registeredNation || 'England',
            applicationDate: person.applicationDate || submission.date || '',
            type: person.type,
            name: person.name,
            companyRole: person.role,
            telephone: person.telephone,
            email: person.email,
            submissionId: submission.orgId,
            submissionRefNumber: submission.refNumber
          };
          break;
        }
      }
    }
    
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
    
    // Load submissions data (now contains merged person data)
    const dataPath = path.join(__dirname, '../../data/submissions.json');
    const allSubmissions = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    // Find the submission that contains this person application
    let application = null;
    for (const submission of allSubmissions) {
      if (submission.persons && submission.persons.length > 0) {
        const person = submission.persons.find(p => p.id === applicationId);
        if (person) {
          application = {
            id: person.id,
            organisation: submission.name,
            organisationType: submission.organisationType || submission.typeLabel || 'Companies House Company',
            registeredAddress: submission.registeredAddress || '',
            companiesHouseNumber: submission.companiesHouseNumber || '',
            registeredNation: submission.registeredNation || 'England',
            applicationDate: person.applicationDate || submission.date || '',
            type: person.type,
            name: person.name,
            companyRole: person.role,
            telephone: person.telephone,
            email: person.email,
            submissionId: submission.orgId,
            submissionRefNumber: submission.refNumber
          };
          break;
        }
      }
    }
    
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
    
    // Load submissions data to get the person's name
    const dataPath = path.join(__dirname, '../../data/submissions.json');
    const allSubmissions = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    // Find the submission that contains this person application
    let application = null;
    for (const submission of allSubmissions) {
      if (submission.persons && submission.persons.length > 0) {
        const person = submission.persons.find(p => p.id === applicationId);
        if (person) {
          application = {
            id: person.id,
            organisation: submission.name,
            type: person.type,
            name: person.name
          };
          break;
        }
      }
    }
    
    // Store rejection info in session for notification banner
    if (!req.session.data) {
      req.session.data = {};
    }
    
    // Only set banner data if application was found (otherwise banner won't show due to empty name)
    if (application && application.name && application.organisation) {
      req.session.data['rejectedApplicationId'] = applicationId;
      req.session.data['rejectedPersonName'] = application.name;
      req.session.data['rejectedOrganisationName'] = application.organisation;
      req.session.data['rejectedPersonType'] = application.type;
      req.session.data['rejectionReason'] = reasonForRejection;
      req.session.data['showRejectionBanner'] = true;
    }
    
    // In a real application, this would:
    // 1. Update the application status in the database
    // 2. Send an email to the applicant with the rejection reason
    // 3. Log the rejection action
    
    // For prototype, just redirect back to list
    const version = getVersion(req) || 'v1';
    res.redirect(`/${version}/approved-person-applications/approved-person-submissions`);
  });
}

module.exports = {
  registerApprovedPersonApplicationsRoutes
};
