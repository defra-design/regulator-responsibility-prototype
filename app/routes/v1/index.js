const govukPrototypeKit = require("govuk-prototype-kit");
const router = govukPrototypeKit.requests.setupRouter("/v1");

const version = "v1";

// Import data and filtering logic
const allSubmissions = require("../../data/registration-submissions");
const {
  getRegistrationFilterValues,
  filterRegistrationSubmissions,
  sortRegistrationSubmissions,
  hasActiveRegistrationFilters,
  formatRegistrationSubmissionsForTable
} = require("./registration-filtering");

// URL mapping based on submission status - easily editable here
// Change these URLs to route to different pages based on status
const statusUrls = {
  "Pending": `/${version}/manage-registration/manage-registration`,
  "Granted": `/${version}/manage-registration/org-registration-details-granted`,
  "Refused": `/${version}/manage-registration/manage-registration`,
  "Queried": `/${version}/manage-registration/manage-registration`,
  "Updated": `/${version}/manage-registration/manage-registration`,
  "Cancelled": `/${version}/manage-registration/manage-registration`
}

// GET - Show submissions list with filters
router.get('/manage-registration/manage-registration', (req, res) => {
  const version = req.baseUrl.split('/')[1]
  
  // Get filter values from session
  const filterValues = getRegistrationFilterValues(req.session.data)
  
  // Filter and sort submissions
  let filtered = filterRegistrationSubmissions(allSubmissions, filterValues)
  filtered = sortRegistrationSubmissions(filtered)
  
  // Check if any filters are active
  const filtersActive = hasActiveRegistrationFilters(filterValues)
  
   // Convert to table format with status-based URLs
  const filteredSubmissions = formatRegistrationSubmissionsForTable(filtered, version, statusUrls)
  
  res.render(`${version}/manage-registration/manage-registration`, {
    version: version,
    filteredSubmissions: filteredSubmissions,
    hasActiveFilters: filtersActive
  })
})

// POST - Apply filters (form submission)
router.post('/manage-registration/manage-registration', (req, res) => {
  const version = req.baseUrl.split('/')[1]
  
  // The checkbox values are automatically stored in req.session.data
  // by the prototype kit, so we just redirect back to show filtered results
  
  res.redirect(`/${version}/manage-registration/manage-registration`)
})

// Clear filters
router.get('/manage-registration/manage-registration-clear', (req, res) => {
  const version = req.baseUrl.split('/')[1]
  
  // Clear all filters from session data
  delete req.session.data['organisation-type']
  delete req.session.data['submission-status']
  delete req.session.data['relevant-year']
  delete req.session.data['resubmission-status']
  delete req.session.data['organisation-name']
  delete req.session.data['organisation-id-ref']
  
  res.redirect(`/${version}/manage-registration/manage-registration`)
})

// Submission details page (placeholder)
router.get('/submission-details', (req, res) => {
  const version = req.baseUrl.split('/')[1]
  res.render(`${version}/submission-details`)
})

// Example: adding a new page
router.get('/question', (req, res) => {
  const version = req.baseUrl.split('/')[1]
  res.render(`${version}/question`)
})

// Example POST route with branching logic
router.post('/answer', (req, res) => {
  const version = req.baseUrl.split('/')[1]
  const answer = req.session.data['your-question']
  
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
