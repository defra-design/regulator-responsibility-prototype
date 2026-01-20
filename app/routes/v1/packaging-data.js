// ============================================
// PACKAGING DATA ROUTES
// ============================================
// Handles all routes related to packaging data submissions:
// - Displaying filtered lists of packaging data submissions
// - Processing filter form submissions
// - Clearing filters
// - Sorting submissions (pending first, then by date)
// ============================================

const fs = require('fs');
const path = require('path');
const { getVersion } = require('../../utils/route-utils');

/**
 * Register all packaging-data routes on the router
 * 
 * @param {object} router - Express router instance
 */
function registerPackagingDataRoutes(router) {
  /**
   * GET route for packaging data submissions
   * Loads submission data from JSON file and applies filters
   */
  router.get('/packaging-data/packaging-data-submissions', function (req, res) {
    // Get accepted/rejected submission IDs BEFORE clearing (for status override)
    const justAcceptedId = req.session.data && req.session.data['justAcceptedSubmissionId'];
    const justRejectedId = req.session.data && req.session.data['justRejectedSubmissionId'];
    
    // Load submissions data from JSON file (needed to get submission name for banner)
    const dataPath = path.join(__dirname, '../../data/submissions.json');
    const allSubmissions = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    // Get rejected submission name for notification banner (before clearing flag)
    let rejectedSubmissionName = '';
    if (justRejectedId) {
      const rejectedSubmission = allSubmissions.find(sub => 
        sub.orgId === justRejectedId || sub.refNumber === justRejectedId
      );
      if (rejectedSubmission && rejectedSubmission.name) {
        rejectedSubmissionName = rejectedSubmission.name;
      }
    }
    
    // Clear accepted/rejected state when returning to list (so banner doesn't persist)
    // But do this AFTER we've read the submission name for the banner
    delete req.session.data['justAcceptedSubmissionId'];
    delete req.session.data['justRejectedSubmissionId'];
    
    // Helper to ensure checkbox values are always arrays
    const ensureArray = (value) => {
      if (!value) return [];
      return Array.isArray(value) ? value : [value];
    };
    
    // Get filter values from session
    const organisationName = (req.session.data['organisation-name'] || '').trim().toLowerCase();
    const organisationId = (req.session.data['organisation-id'] || '').trim();
    const organisationType = ensureArray(req.session.data['organisation-type']);
    const submissionStatus = ensureArray(req.session.data['submission-status']);
    const submissionYear = ensureArray(req.session.data['submission-year']);
    const submissionPeriod = ensureArray(req.session.data['submission-period']);
    
    // Debug logging
    console.log('=== PACKAGING DATA FILTER DEBUG ===');
    console.log('Raw session data:', JSON.stringify({
      'organisation-name': req.session.data['organisation-name'],
      'organisation-type': req.session.data['organisation-type'],
      'submission-status': req.session.data['submission-status'],
      'submission-year': req.session.data['submission-year'],
      'submission-period': req.session.data['submission-period']
    }, null, 2));
    console.log('Parsed filters:', {
      organisationName,
      organisationType: Array.isArray(organisationType) ? organisationType : [organisationType],
      submissionStatus: Array.isArray(submissionStatus) ? submissionStatus : [submissionStatus],
      submissionYear: Array.isArray(submissionYear) ? submissionYear : [submissionYear],
      submissionPeriod: Array.isArray(submissionPeriod) ? submissionPeriod : [submissionPeriod]
    });
    console.log('Total submissions:', allSubmissions.length);
    console.log('Sample submission statuses:', allSubmissions.slice(0, 5).map(s => ({
      name: s.name,
      packagingStatus: s.packagingStatus,
      status: s.status
    })));
    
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
      
      // Submission status filter (use packagingStatus, fallback to status)
      if (submissionStatus.length > 0) {
        const statusToCheck = submission.packagingStatus || submission.status;
        // Check if the submission status matches any of the selected filter statuses
        const matches = submissionStatus.includes(statusToCheck);
        if (!matches) {
          return false;
        }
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
    
    console.log('Filtered submissions count:', filteredSubmissions.length);
    console.log('=== END DEBUG ===\n');
    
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
    
    // Override status for accepted/rejected submissions before rendering
    filteredSubmissions = filteredSubmissions.map(submission => {
      const matchesAcceptedId = justAcceptedId && (submission.orgId === justAcceptedId || submission.refNumber === justAcceptedId);
      const matchesRejectedId = justRejectedId && (submission.orgId === justRejectedId || submission.refNumber === justRejectedId);
      
      if (matchesAcceptedId) {
        return {
          ...submission,
          packagingStatus: 'Accepted',
          packagingStatusColour: 'green'
        };
      } else if (matchesRejectedId) {
        return {
          ...submission,
          packagingStatus: 'Rejected',
          packagingStatusColour: 'red'
        };
      }
      return submission;
    });
    
    // Check if any filters are active
    const hasActiveFilters = !!(
      organisationName ||
      organisationId ||
      (Array.isArray(organisationType) && organisationType.length > 0) ||
      (Array.isArray(submissionStatus) && submissionStatus.length > 0) ||
      (Array.isArray(submissionYear) && submissionYear.length > 0) ||
      (Array.isArray(submissionPeriod) && submissionPeriod.length > 0)
    );
    
    res.render('v1/packaging-data/packaging-data-submissions', {
      submissions: filteredSubmissions,
      totalSubmissions: allSubmissions.length,
      filteredCount: filteredSubmissions.length,
      hasActiveFilters: hasActiveFilters,
      showRejectionBanner: !!justRejectedId,
      rejectedSubmissionName: rejectedSubmissionName
    });
  });

  /**
   * POST route for packaging data submissions filter
   * Handles filter form submission
   * 
   * Note: The GOV.UK Prototype Kit automatically stores form values in req.session.data
   * We just need to ensure checkbox arrays are handled correctly, then redirect
   */
  router.post('/packaging-data/packaging-data-submissions', function (req, res) {
    // Ensure checkbox values are always arrays (handle single value or array)
    const ensureArray = (value) => {
      if (!value) return [];
      return Array.isArray(value) ? value : [value];
    };
    
    // Normalize checkbox values to arrays (prototype kit may store single values as strings)
    // The prototype kit stores form values in req.session.data automatically
    // We just need to ensure checkboxes are arrays
    if (req.session.data && req.session.data['organisation-type']) {
      req.session.data['organisation-type'] = ensureArray(req.session.data['organisation-type']);
    }
    if (req.session.data && req.session.data['submission-status']) {
      req.session.data['submission-status'] = ensureArray(req.session.data['submission-status']);
    }
    if (req.session.data && req.session.data['submission-year']) {
      req.session.data['submission-year'] = ensureArray(req.session.data['submission-year']);
    }
    if (req.session.data && req.session.data['submission-period']) {
      req.session.data['submission-period'] = ensureArray(req.session.data['submission-period']);
    }
    
    // Redirect back to GET route to display filtered results
    const version = getVersion(req) || 'v1';
    res.redirect(`/${version}/packaging-data/packaging-data-submissions`);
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
    
    const version = getVersion(req) || 'v1';
    res.redirect(`/${version}/packaging-data/packaging-data-submissions`);
  });

  /**
   * GET route for packaging data submission details
   * Loads specific submission data based on ID/refNumber from query parameter
   */
  router.get('/packaging-data/packaging-data-details', function (req, res) {
    // Get submission identifier from query parameter (can be orgId or refNumber)
    const submissionId = req.query.id;
    
    if (!submissionId) {
      // If no ID provided, redirect back to list
      const version = getVersion(req) || 'v1';
      return res.redirect(`/${version}/packaging-data/packaging-data-submissions`);
    }
    
    // Load submissions data from JSON file
    const dataPath = path.join(__dirname, '../../data/submissions.json');
    const allSubmissions = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    // Find the specific submission by orgId or refNumber
    const submission = allSubmissions.find(sub => 
      sub.orgId === submissionId || sub.refNumber === submissionId
    );
    
    if (!submission) {
      // If submission not found, redirect back to list
      const version = getVersion(req) || 'v1';
      return res.redirect(`/${version}/packaging-data/packaging-data-submissions`);
    }
    
    // Check if this submission was just accepted/rejected (temporary status override)
    const justAcceptedId = req.session.data && req.session.data['justAcceptedSubmissionId'];
    const justRejectedId = req.session.data && req.session.data['justRejectedSubmissionId'];
    const isAccepted = justAcceptedId === submissionId || justAcceptedId === submission.orgId || justAcceptedId === submission.refNumber;
    const isRejected = justRejectedId === submissionId || justRejectedId === submission.orgId || justRejectedId === submission.refNumber;
    
    // Format time from 24-hour to 12-hour format (e.g., "14:32:00" -> "2:32pm")
    let formattedTime = submission.time || '';
    if (formattedTime.match(/^\d{2}:\d{2}:\d{2}$/)) {
      const [hours, minutes] = formattedTime.split(':');
      const hour24 = parseInt(hours);
      const hour12 = hour24 % 12 || 12;
      const ampm = hour24 >= 12 ? 'pm' : 'am';
      formattedTime = `${hour12}:${minutes}${ampm}`;
    }
    
    // Generate packaging data filename if not present
    let packagingDataFile = submission.packagingDataFile;
    if (!packagingDataFile && submission.SubmissionPeriod && submission.year && submission.orgId) {
      // Format: "2025-January-June-pom123456.csv" or similar
      const periodFormatted = submission.SubmissionPeriod
        .replace(/\s+/g, '-')
        .replace(/to/g, '-')
        .toLowerCase();
      packagingDataFile = `${submission.year}-${periodFormatted}-pom${submission.orgId}.csv`;
    }
    
    // Use person data if available (from merged data structure)
    let submittedBy = submission.submittedBy;
    let accountRole = submission.accountRole;
    let telephone = submission.telephone;
    let email = submission.email;
    
    // If persons array exists and has data, use first person as primary contact
    if (submission.persons && submission.persons.length > 0) {
      const primaryPerson = submission.persons[0];
      if (!submittedBy) submittedBy = primaryPerson.name;
      if (!accountRole) {
        accountRole = primaryPerson.type === 'Approved person' ? 'Approved Person' : 
                     primaryPerson.type === 'Delegated person' ? 'Delegated Person' : 
                     'Approved Person';
      }
      if (!telephone && primaryPerson.telephone) telephone = primaryPerson.telephone;
      if (!email && primaryPerson.email) email = primaryPerson.email;
    }
    
    // Override status if submission was just accepted
    let packagingStatus = submission.packagingStatus || submission.status;
    let packagingStatusColour = submission.packagingStatusColour || submission.statusColour || 'blue';
    
    if (isAccepted) {
      packagingStatus = 'Accepted';
      packagingStatusColour = 'green';
    } else if (isRejected) {
      packagingStatus = 'Rejected';
      packagingStatusColour = 'red';
    }
    
    // Prepare submission data for template
    const submissionData = {
      ...submission,
      formattedTime: formattedTime,
      submissionDateFormatted: `${formattedTime} on ${submission.date}`,
      packagingDataFile: packagingDataFile,
      submittedBy: submittedBy,
      accountRole: accountRole,
      telephone: telephone,
      email: email,
      packagingStatus: packagingStatus,
      packagingStatusColour: packagingStatusColour
    };
    
    // Pass submission data and status to template
    res.render('v1/packaging-data/packaging-data-details', {
      version: getVersion(req) || 'v1',
      submission: submissionData,
      isAccepted: isAccepted,
      isRejected: isRejected
    });
  });

  /**
   * GET route for packaging data accept confirmation page
   * Shows confirmation form before accepting a submission
   */
  router.get('/packaging-data/packaging-data-accept', function (req, res) {
    const submissionId = req.query.id;
    
    if (!submissionId) {
      const version = getVersion(req) || 'v1';
      return res.redirect(`/${version}/packaging-data/packaging-data-submissions`);
    }
    
    // Load submissions data from JSON file
    const dataPath = path.join(__dirname, '../../data/submissions.json');
    const allSubmissions = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    // Find the specific submission by orgId or refNumber
    const submission = allSubmissions.find(sub => 
      sub.orgId === submissionId || sub.refNumber === submissionId
    );
    
    if (!submission) {
      const version = getVersion(req) || 'v1';
      return res.redirect(`/${version}/packaging-data/packaging-data-submissions`);
    }
    
    res.render('v1/packaging-data/packaging-data-accept', {
      version: getVersion(req) || 'v1',
      submission: submission
    });
  });

  /**
   * POST route for packaging data accept confirmation
   * Handles Yes/No selection from confirmation page
   */
  router.post('/packaging-data/packaging-data-accept', function (req, res) {
    const confirmAccept = req.body.confirmAccept; // 'yes' or 'no'
    const submissionId = req.query.id || req.body.id;
    const version = getVersion(req) || 'v1';
    
    if (confirmAccept === 'no') {
      // If No selected, return to details page
      res.redirect(`/${version}/packaging-data/packaging-data-details?id=${submissionId}`);
    } else if (confirmAccept === 'yes') {
      // If Yes selected, set flag and redirect to details page with notification banner
      if (!req.session.data) {
        req.session.data = {};
      }
      req.session.data['justAcceptedSubmissionId'] = submissionId;
      // Redirect to details page to show approval notification banner
      res.redirect(`/${version}/packaging-data/packaging-data-details?id=${submissionId}`);
    } else {
      // Fallback - redirect back to details page
      res.redirect(`/${version}/packaging-data/packaging-data-details?id=${submissionId}`);
    }
  });

  /**
   * GET route for packaging data reject confirmation page
   * Shows rejection form before rejecting a submission
   */
  router.get('/packaging-data/packaging-data-reject', function (req, res) {
    const submissionId = req.query.id;
    
    if (!submissionId) {
      const version = getVersion(req) || 'v1';
      return res.redirect(`/${version}/packaging-data/packaging-data-submissions`);
    }
    
    // Load submissions data from JSON file
    const dataPath = path.join(__dirname, '../../data/submissions.json');
    const allSubmissions = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
    
    // Find the specific submission by orgId or refNumber
    const submission = allSubmissions.find(sub => 
      sub.orgId === submissionId || sub.refNumber === submissionId
    );
    
    if (!submission) {
      // If submission not found, redirect back to list
      const version = getVersion(req) || 'v1';
      return res.redirect(`/${version}/packaging-data/packaging-data-submissions`);
    }
    
    res.render('v1/packaging-data/packaging-data-reject', {
      version: getVersion(req) || 'v1',
      submission: submission
    });
  });

  /**
   * POST route for packaging data reject confirmation
   * Handles rejection form submission
   */
  router.post('/packaging-data/packaging-data-reject', function (req, res) {
    const submissionId = req.query.id || req.body.id;
    const rejectionReason = req.body.rejectionReason;
    const requireResubmission = req.body.requireResubmission;
    const version = getVersion(req) || 'v1';
    
    // Set flag to show rejected state on the submissions list page
    if (!req.session.data) {
      req.session.data = {};
    }
    req.session.data['justRejectedSubmissionId'] = submissionId;
    
    // Store rejection reason and resubmission requirement for potential use
    req.session.data['rejectionReason'] = rejectionReason;
    req.session.data['requireResubmission'] = requireResubmission;
    
    // Redirect to submissions list page to show rejection notification banner
    res.redirect(`/${version}/packaging-data/packaging-data-submissions`);
  });
}

module.exports = {
  registerPackagingDataRoutes
};
