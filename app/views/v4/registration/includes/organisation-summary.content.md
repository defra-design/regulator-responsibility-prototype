---
# Words on the organisation summary under the heading, on the registration
# details page and its Submission history page (organisation-summary.njk).
# Text in curly brackets marks where data goes. Do not change it:
#   {link}  the "log in to Power BI" link, whose words are in powerBiLink
section: Organisation summary
# The row names, top to bottom
rows:
  registrationType: Registration type
  organisationId: Organisation ID
  applicationReference: Application reference
  registeredAddress: Registered address
  companiesHouseNumber: Companies House number
  # Not on the Submission history page
  powerBi: Power BI
# Where a value is missing
notProvided: Not provided
# Companies House number, when there is none
notListed: Not listed
# Under the company number
companiesHouseLink: View on Companies House register
# The Power BI row
powerBi: "To view a summary of the organisation, brand and partner details and any previous submissions, {link}."
powerBiLink: log in to Power BI

# ── START feature flag: Filtering submissions by area ──
# Feature flag only: these words show only when "Filtering submissions by
# area" is ticked in the home page's feature flags (a21-area-filter), for the
# admin user.
areaFlag:
  section: "Feature flag only: Filtering submissions by area"
  # The row after Companies House number
  area: Area
# ── END feature flag: Filtering submissions by area ──
---
