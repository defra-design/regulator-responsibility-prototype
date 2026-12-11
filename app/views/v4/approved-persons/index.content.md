---
# Words on the approved person applications list (index.njk), for the admin
# user and the basic user. The tabs and their table are in
# includes/applications-tabs.content.md.
# Text in curly brackets marks where data goes. Do not change it:
#   {orgName}        the organisation's name
#   {regulatorName}  the regulator it was transferred to
#   {count}          how many results, {s} adds the plural, {term} what was typed
section: Page title, headings and back link
# Before the browser tab title when the search shows an error
errorPrefix: "Error: "
pageTitle: "View new approved person applications – pEPR – GOV.UK"
backToHome: Back to home
heading: "View new approved person applications"
# What a case is called in the shared allocation words ({noun}), such as
# "Unassigned applications". Read by app/routes/v4/cdp-migration.js
noun: application

# The results table's headings are the tabs' table's, in
# includes/applications-tabs.content.md and
# v4/includes/allocation/table-cells.content.md.
search:
  section: Search and search results
  errorSummaryTitle: There is a problem
  label: Search by organisation name or ID
  # When nothing is typed. Read by app/routes/v4/cdp-migration.js
  error: Enter an organisation name or ID
  # The result count holds the <strong> tag round the search term
  resultsFor: "{count} result{s} for \"<strong>{term}</strong>\"."
  plural: s
  clearSearch: Clear search
  resultsCaption: Search results
  noResults: Check the spelling, or search for part of the organisation name or ID.

banners:
  section: Banner after a transfer
  # Once, after the regulator transfers an organisation
  transferred: "You’ve transferred {orgName} to the {regulatorName}"
---
