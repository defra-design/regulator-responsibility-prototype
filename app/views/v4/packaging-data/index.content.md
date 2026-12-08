---
# Words on the packaging data submissions list (index.njk), for the admin
# user and the basic user. The tabs and their table are in
# includes/submissions-tabs.content.md. The producer type names in the
# navigation come from the route (PD_LANES).
# Text in curly brackets marks where data goes. Do not change it:
#   {action}   what was done: accepted or rejected
#   {orgName}  the organisation's name
#   {count}    how many results, {s} adds the plural, {term} what was typed
section: Page title, heading and back link
# Before the browser tab title when the search shows an error
errorPrefix: "Error: "
pageTitle: Manage packaging data submissions – pEPR – GOV.UK
backToHome: Back to home
heading: Manage packaging data submissions

banners:
  section: Banner after a decision
  # Once, after the regulator accepts or rejects a submission
  decision: "You have {action} {orgName}'s packaging data submission."

search:
  section: Search and search results
  errorSummaryTitle: There is a problem
  label: Search by organisation name or ID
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
    producerType: Producer type
    dateSubmitted: Date submitted
    submissionPeriod: Submission period
    submissionStatus: Submission status
    # Admin user only
    assignedTo: Assigned to

producerTypeNav:
  section: Producer type navigation and download
  # Read out by screen readers only
  ariaLabel: Filter by producer type
  # Admin user only, above the tabs
  download: Download report (CSV)

# ── START feature flag: Filtering submissions by area ──
# Feature flag only: these words show only when "Filtering submissions by
# area" is ticked in the home page's feature flags (a21-area-filter), for the
# admin user.
areaFlag:
  section: "Feature flag only: Filtering submissions by area"
  # The search results table's extra column
  area: Area
# ── END feature flag: Filtering submissions by area ──
---
