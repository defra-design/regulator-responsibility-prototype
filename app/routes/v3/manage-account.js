// ============================================
// MANAGE ACCOUNT ROUTES
// ============================================
// Handles all routes related to account management:
// - Adding team members
// - Selecting account types
// - Checking and confirming invitation details
// - Displaying the manage account page with success banners
// ============================================

/**
 * Register all manage-account routes on the router
 * 
 * @param {object} router - Express router instance
 */
function registerManageAccountRoutes(router) {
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
    res.render('v3/manage-account/manage-account', {
      invitationSent: invitationSent,
      teamMemberEmail: teamMemberEmail
    });
    
    // Clear the flag after displaying so it doesn't show on refresh
    delete req.session.data['invitationSent'];
  });
}

module.exports = {
  registerManageAccountRoutes
};
