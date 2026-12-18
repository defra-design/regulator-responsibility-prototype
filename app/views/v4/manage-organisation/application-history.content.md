---
# THE APPLICATION HISTORY PAGE
# The people who can act for an organisation now, then every approved person
# and delegated person application it has made:
#   /v4/manage-organisation/application-history?id=…
# Drawn by application-history.njk. Change any words; keep the names before
# the colons. Words in square brackets are placeholders.
#
# Also uses words from other files, which are not repeated here:
#   organisation-details.content.md: "Back", the other column headings,
#     "Not applicable" and the Submitted on date
# ── START feature flag: Historical submissions ──
# Feature flag only: the only link to this page is on the organisation page,
# and shows only when "Historical submissions" is ticked for approved people
# in the home page's feature flags (ff-historical-submissions-approved-persons).
section: "Feature flag only: Historical submissions"
# The browser tab
pageTitle: "[Page title]"
# Under the organisation's name
heading: "[Heading]"
# The people who can act for the organisation now
active:
  heading: "[Heading]"
  caption: "[Table caption]"
  # Approved person or Delegated person
  personType: "[Column 1]"
  # When there is no one
  empty: "[Body]"
# Every application, newest first
applications:
  heading: "[Heading]"
  caption: "[Table caption]"
  # Who decided the application
  decidedBy: "[Column 2]"
  # When they decided it
  decidedOn: "[Column 3]"
# A value still to come, on a pending application, or no applications yet
noData: No data
# ── END feature flag: Historical submissions ──
---
