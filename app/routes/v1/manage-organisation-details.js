// ============================================
// MANAGE ORGANISATION DETAILS ROUTES
// ============================================
// Handles all routes related to organisation details submissions:
// - Displaying filtered lists of organisation details submissions
// - Processing filter form submissions
// - Clearing filters
// - Sorting submissions (pending first, then by date)
// ============================================

const fs = require('fs');
const path = require('path');
const { getVersion } = require('../../utils/route-utils');
const { loadSubmissions } = require("../../data/data-loader");

/**
 * Register all manage-organisation-details routes on the router
 * 
 * @param {object} router - Express router instance
 */
function registerManageOrganisationDetailsRoutes(router) {
  /**
   * GET route for organisation details submissions
   * Loads submission data from JSON file and applies filters
   */
  router.get('/manage-organisation-details/manage-organisation-submissions', function (req, res) {
    const version = getVersion(req);
    
    // Get rejected submission ID BEFORE clearing (for status override)
    const justRejectedId = req.session.data && req.session.data['justRejectedOrganisationDetailsId'];
    
    // Load submissions data from JSON file (using data-loader which flattens compliance schemes)
    const allSubmissions = loadSubmissions(version);
    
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
    
    // Clear rejected state when returning to list (so banner doesn't persist)
    // But do this AFTER we've read the submission name for the banner
    delete req.session.data['justRejectedOrganisationDetailsId'];
    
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
    
    // Apply filters
    let filteredSubmissions = allSubmissions.filter(submission => {
      // Organisation name filter (case-insensitive partial match)
      if (organisationName && !submission.name.toLowerCase().includes(organisationName)) {
        return false;
      }
      
      // Organisation ID filter (exact match)
      if (organisationId && submission.orgId !== organisationId && submission.refNumber !== organisationId) {
        return false;
      }
      
      // Organisation type filter
      if (organisationType.length > 0) {
        const matchesType = organisationType.some(type => {
          if (type === 'direct-producer') {
            return submission.type && 
                   (submission.type.includes('large-producer') || submission.type.includes('small-producer')) &&
                   !submission.type.includes('compliance-scheme');
          }
          if (type === 'compliance-scheme') {
            return submission.type && submission.type.includes('compliance-scheme');
          }
          return false;
        });
        if (!matchesType) {
          return false;
        }
      }
      
      // Submission status filter
      if (submissionStatus.length > 0) {
        const status = submission.status || 'Pending';
        if (!submissionStatus.includes(status)) {
          return false;
        }
      }
      
      // Submission year filter
      if (submissionYear.length > 0) {
        const year = submission.year || '';
        if (!submissionYear.includes(year)) {
          return false;
        }
      }
      
      // Submission period filter
      if (submissionPeriod.length > 0) {
        const period = submission.SubmissionPeriod || '';
        if (!submissionPeriod.includes(period)) {
          return false;
        }
      }
      
      return true;
    });
    
    // Sort submissions: Pending first, then by date (newest first)
    filteredSubmissions.sort((a, b) => {
      const aStatus = a.status || 'Pending';
      const bStatus = b.status || 'Pending';
      
      // Pending submissions first
      if (aStatus === 'Pending' && bStatus !== 'Pending') return -1;
      if (aStatus !== 'Pending' && bStatus === 'Pending') return 1;
      
      // Then sort by date (newest first)
      const aDate = new Date(a.date || 0);
      const bDate = new Date(b.date || 0);
      return bDate - aDate;
    });
    
    // Check if any filters are active
    const hasActiveFilters = !!(
      organisationName ||
      organisationId ||
      organisationType.length > 0 ||
      submissionStatus.length > 0 ||
      submissionYear.length > 0 ||
      submissionPeriod.length > 0
    );
    
    // Pagination setup (24 items per page)
    const itemsPerPage = 24;
    const currentPage = parseInt(req.query.page) || 1;
    const totalPages = Math.ceil(filteredSubmissions.length / itemsPerPage);
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    const paginatedSubmissions = filteredSubmissions.slice(startIndex, endIndex);
    
    // Build pagination object
    let pagination = null;
    if (totalPages > 1) {
      pagination = {
        previous: currentPage > 1 ? {
          text: "Previous",
          href: `/${version}/manage-organisation-details/manage-organisation-submissions?page=${currentPage - 1}`
        } : null,
        next: currentPage < totalPages ? {
          text: "Next",
          href: `/${version}/manage-organisation-details/manage-organisation-submissions?page=${currentPage + 1}`
        } : null,
        items: []
      };
      
      // Add page numbers
      if (totalPages <= 7) {
        // Show all pages if 7 or fewer
        for (let i = 1; i <= totalPages; i++) {
          pagination.items.push({
            number: i,
            current: i === currentPage,
            href: `/${version}/manage-organisation-details/manage-organisation-submissions?page=${i}`
          });
        }
      } else {
        // Show first page, current page, and last page with ellipsis
        pagination.items.push({
          number: 1,
          current: currentPage === 1,
          href: `/${version}/manage-organisation-details/manage-organisation-submissions?page=1`
        });
        
        if (currentPage > 2) {
          pagination.items.push({ ellipsis: true });
        }
        
        if (currentPage > 1 && currentPage < totalPages) {
          pagination.items.push({
            number: currentPage,
            current: true,
            href: `/${version}/manage-organisation-details/manage-organisation-submissions?page=${currentPage}`
          });
        }
        
        if (currentPage < totalPages - 1) {
          pagination.items.push({ ellipsis: true });
        }
        
        pagination.items.push({
          number: totalPages,
          current: currentPage === totalPages,
          href: `/${version}/manage-organisation-details/manage-organisation-submissions?page=${totalPages}`
        });
      }
    }
    
    // Render the template
    res.render(`${version}/manage-organisation-details/manage-organisation-submissions`, {
      version: version,
      submissions: paginatedSubmissions,
      totalSubmissions: allSubmissions.length,
      filteredCount: filteredSubmissions.length,
      hasActiveFilters: hasActiveFilters,
      pagination: pagination,
      totalPages: totalPages,
      data: req.session.data || {},
      showRejectionBanner: !!justRejectedId,
      rejectedSubmissionName: rejectedSubmissionName
    });
  });
  
  /**
   * POST route for applying filters
   * Form values are automatically stored in session by GOV.UK Prototype Kit
   */
  router.post('/manage-organisation-details/manage-organisation-submissions', function (req, res) {
    const version = getVersion(req);
    // Redirect back to GET route - filters are already in session
    res.redirect(`/${version}/manage-organisation-details/manage-organisation-submissions`);
  });
  
  /**
   * GET route for clearing filters
   */
  router.get('/manage-organisation-details/manage-organisation-submissions-clear', function (req, res) {
    const version = getVersion(req);
    
    // Clear filter-related session data
    if (req.session.data) {
      delete req.session.data['organisation-name'];
      delete req.session.data['organisation-id'];
      delete req.session.data['organisation-type'];
      delete req.session.data['submission-status'];
      delete req.session.data['submission-year'];
      delete req.session.data['submission-period'];
    }
    
    res.redirect(`/${version}/manage-organisation-details/manage-organisation-submissions`);
  });
  
  /**
   * GET route for organisation details page
   * Displays detailed information about a specific organisation submission
   */
  router.get('/manage-organisation-details/manage-organisation-details', function (req, res) {
    const version = getVersion(req);
    const submissionId = req.query.id;
    
    if (!submissionId) {
      return res.redirect(`/${version}/manage-organisation-details/manage-organisation-submissions`);
    }
    
    // Load submissions data
    const allSubmissions = loadSubmissions(version);
    
    // Find the specific submission by orgId or refNumber
    const submission = allSubmissions.find(sub => 
      sub.orgId === submissionId || sub.refNumber === submissionId
    );
    
    if (!submission) {
      // If submission not found, redirect back to list
      return res.redirect(`/${version}/manage-organisation-details/manage-organisation-submissions`);
    }
    
    // Format time from 24-hour to 12-hour format (e.g., "14:32:00" -> "2:32pm")
    let formattedTime = submission.time || '';
    if (formattedTime.match(/^\d{2}:\d{2}:\d{2}$/)) {
      const [hours, minutes] = formattedTime.split(':');
      const hour24 = parseInt(hours);
      const hour12 = hour24 % 12 || 12;
      const ampm = hour24 >= 12 ? 'pm' : 'am';
      formattedTime = `${hour12}:${minutes}${ampm}`;
    }
    
    // Generate file names if not present (for demo purposes)
    const orgIdShort = submission.orgId || submission.refNumber || 'unknown';
    const submissionPeriodFormatted = (submission.SubmissionPeriod || '')
      .replace(/\s+/g, '-')
      .replace(/to/g, '-')
      .toLowerCase();
    
    // Check if this submission was just accepted/rejected (temporary status override)
    const justAcceptedId = req.session.data && req.session.data['justAcceptedOrganisationDetailsId'];
    const justRejectedId = req.session.data && req.session.data['justRejectedOrganisationDetailsId'];
    const isAccepted = justAcceptedId === submissionId || justAcceptedId === submission.orgId || justAcceptedId === submission.refNumber;
    const isRejected = justRejectedId === submissionId || justRejectedId === submission.orgId || justRejectedId === submission.refNumber;
    
    // Override status if submission was just accepted/rejected
    let displayStatus = submission.status || 'Pending';
    let displayStatusColour = submission.statusColour || 'blue';
    
    if (isAccepted) {
      displayStatus = 'Accepted';
      displayStatusColour = 'green';
    } else if (isRejected) {
      displayStatus = 'Rejected';
      displayStatusColour = 'red';
    }
    
    // Prepare submission data with formatted fields
    const submissionData = {
      ...submission,
      status: displayStatus,
      statusColour: displayStatusColour,
      formattedTime: formattedTime,
      organisationDetailsFile: submission.organisationDetailsFile || `RegData_${orgIdShort}_${submissionPeriodFormatted}.csv`,
      brandDetailsFile: submission.brandDetailsFile || `BrandData_${orgIdShort}_${submissionPeriodFormatted}.csv`,
      partnerDetailsFile: submission.partnerDetailsFile || `PartnerData_${orgIdShort}_${submissionPeriodFormatted}.csv`
    };
    
    // Clear the acceptance flag after displaying (so banner doesn't persist on refresh)
    // But only if this is the accepted submission
    if (isAccepted) {
      delete req.session.data['justAcceptedOrganisationDetailsId'];
    }
    
    // Render the template
    res.render(`${version}/manage-organisation-details/manage-organisation-details`, {
      version: version,
      submission: submissionData,
      data: req.session.data || {},
      showAcceptanceBanner: isAccepted
    });
  });
  
  /**
   * GET route for organisation details accept confirmation page
   * Shows confirmation page before accepting a submission
   */
  router.get('/manage-organisation-details/manage-organisation-details-accept', function (req, res) {
    const version = getVersion(req);
    const submissionId = req.query.id;
    
    if (!submissionId) {
      return res.redirect(`/${version}/manage-organisation-details/manage-organisation-submissions`);
    }
    
    // Load submissions data
    const allSubmissions = loadSubmissions(version);
    
    // Find the specific submission by orgId or refNumber
    const submission = allSubmissions.find(sub => 
      sub.orgId === submissionId || sub.refNumber === submissionId
    );
    
    if (!submission) {
      return res.redirect(`/${version}/manage-organisation-details/manage-organisation-submissions`);
    }
    
    res.render(`${version}/manage-organisation-details/manage-organisation-details-accept`, {
      version: version,
      submission: submission
    });
  });

  /**
   * POST route for organisation details accept confirmation
   * Handles Yes/No selection from confirmation page
   */
  router.post('/manage-organisation-details/manage-organisation-details-accept', function (req, res) {
    const confirmAccept = req.body.confirmAccept; // 'yes' or 'no'
    const submissionId = req.query.id || req.body.id;
    const version = getVersion(req);
    
    if (confirmAccept === 'no') {
      // If No selected, return to details page
      res.redirect(`/${version}/manage-organisation-details/manage-organisation-details?id=${submissionId}`);
    } else if (confirmAccept === 'yes') {
      // If Yes selected, set flag and redirect to details page with notification banner
      if (!req.session.data) {
        req.session.data = {};
      }
      req.session.data['justAcceptedOrganisationDetailsId'] = submissionId;
      // Redirect to details page to show approval notification banner
      res.redirect(`/${version}/manage-organisation-details/manage-organisation-details?id=${submissionId}`);
    } else {
      // Fallback - redirect back to details page
      res.redirect(`/${version}/manage-organisation-details/manage-organisation-details?id=${submissionId}`);
    }
  });

  /**
   * GET route for organisation details reject confirmation page
   * Shows rejection form before rejecting a submission
   */
  router.get('/manage-organisation-details/manage-organisation-details-reject', function (req, res) {
    const version = getVersion(req);
    const submissionId = req.query.id;
    
    if (!submissionId) {
      return res.redirect(`/${version}/manage-organisation-details/manage-organisation-submissions`);
    }
    
    // Load submissions data
    const allSubmissions = loadSubmissions(version);
    
    // Find the specific submission by orgId or refNumber
    const submission = allSubmissions.find(sub => 
      sub.orgId === submissionId || sub.refNumber === submissionId
    );
    
    if (!submission) {
      return res.redirect(`/${version}/manage-organisation-details/manage-organisation-submissions`);
    }
    
    res.render(`${version}/manage-organisation-details/manage-organisation-details-reject`, {
      version: version,
      submission: submission
    });
  });

  /**
   * POST route for organisation details reject confirmation
   * Handles rejection form submission
   */
  router.post('/manage-organisation-details/manage-organisation-details-reject', function (req, res) {
    const submissionId = req.query.id || req.body.id;
    const rejectionReason = req.body.rejectionReason;
    const requireResubmission = req.body.requireResubmission;
    const version = getVersion(req);
    
    // Load submissions data to get submission name for banner
    const allSubmissions = loadSubmissions(version);
    const submission = allSubmissions.find(sub => 
      sub.orgId === submissionId || sub.refNumber === submissionId
    );
    
    // Set flag to show rejected state on the submissions list page
    if (!req.session.data) {
      req.session.data = {};
    }
    req.session.data['justRejectedOrganisationDetailsId'] = submissionId;
    
    // Store rejection reason and resubmission requirement for potential use
    req.session.data['rejectionReason'] = rejectionReason;
    req.session.data['requireResubmission'] = requireResubmission;
    req.session.data['rejectedOrganisationName'] = submission ? submission.name : '';
    
    // Redirect to submissions list page to show rejection notification banner
    res.redirect(`/${version}/manage-organisation-details/manage-organisation-submissions`);
  });
}

module.exports = {
  registerManageOrganisationDetailsRoutes
};
