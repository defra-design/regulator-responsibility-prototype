---
# Words on "Results" (search-results.njk), the organisations that match
# the search.
section: Page title, back link, heading and table
pageTitle: "Results – pEPR: Regulators' Service – GOV.UK"
back: Back
heading: Results
table:
  # Hidden: only screen readers hear it
  caption: "[Table caption]"
  # The table's column headings
  columns:
    organisation: Organisation
    orgId: Organisation ID
    companyNumber: Companies House number
# The Companies House number column, when the organisation has none
notAvailable: Not available
# Instead of the table, when nothing matches
noResults: No results found.
# The line under each organisation's name: a compliance scheme, or any
# other organisation. Also on the organisation page, when the record has no
# organisation type. Read by app/routes/v4/cdp-migration.js
organisationTypes:
  complianceScheme: Compliance scheme
  directProducer: Direct producer
---
