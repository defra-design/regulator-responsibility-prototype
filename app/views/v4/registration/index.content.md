---
# Words on the registration submissions list (index.njk), for the admin user
# and the basic user. The tabs and their table are in
# includes/submissions-tabs.content.md.
# Text in curly brackets marks where data goes. Do not change it:
#   {link}   the "log in to Power BI" link, whose words are in introLink
#   {count}  how many results, {s} adds the plural, {term} what was typed
section: Page title, heading and back link
# Before the browser tab title when the search shows an error
errorPrefix: "Error: "
pageTitle: Manage registration submissions – pEPR – GOV.UK
backToHome: Back to home
heading: Manage registration submissions
intro: "This list shows the current pending submissions and the latest actioned submissions. To view older submissions {link}."
introLink: log in to Power BI

search:
  section: Search and search results
  errorSummaryTitle: There is a problem
  label: Search by organisation name, ID or reference number
  # The result count holds the <strong> tag round the search term
  resultsFor: "{count} result{s} for \"<strong>{term}</strong>\"."
  plural: s
  clearSearch: Clear search
  resultsCaption: Search results
  noResults: Check the spelling, or search for part of the organisation name or ID.
  # The results table's column headings
  columns:
    orgName: Organisation name
    orgId: Organisation ID
    reference: Reference number
    producerType: Producer type
    submissionType: Submission type
    submissionStatus: Submission status
    # Admin user only
    assignedTo: Assigned to
  # The Submission type column
  submissionType:
    resubmission: Re-submission
    firstSubmission: First submission

producerTypeNav:
  section: Producer type navigation and download
  # Read out by screen readers only
  ariaLabel: Filter by producer type
  large: "Direct producers: Large"
  small: "Direct producers: Small"
  schemeLarge: "Compliance schemes: Large"
  schemeSmall: "Compliance schemes: Small"
  # Admin user only, above the tabs
  download: Download report (CSV)

report:
  section: The downloaded report (CSV)
  # The file's first row. Read by app/routes/v4/cdp-migration.js. {type} is
  # the producer type from the data, {date} the day it was downloaded
  title: "{type} registration submissions, {date}"
  # The column headings, left to right
  columns:
    orgName: Organisation name
    orgId: Organisation ID
    reference: Reference number
    dateSubmitted: Date submitted
    year: Relevant year
    submissionStatus: Submission status
    telephone: Telephone
    email: Email

# ── START feature flag: Filtering submissions by area ──
# Feature flag only: these words show only when "Filtering submissions by
# area" is ticked in the home page's feature flags (a21-area-filter), for the
# admin user.
areaFlag:
  section: "Feature flag only: Filtering submissions by area"
  # The search results table's extra column
  area: Area
  # The downloaded report's extra column, after Relevant year
  reportArea: Area
# ── END feature flag: Filtering submissions by area ──
---
