---
# THE SUBMISSION HISTORY PAGE
# One page for registration and packaging data, for the admin user and the
# basic user:
#   /v4/registration/historical-submissions?ref=…
#   /v4/packaging-data/historical-submissions?ref=…
# Drawn by historical-submissions.njk. Change any words; keep the names
# before the colons.
#
# Also uses words from other files, which are not repeated here:
#   v4/registration/includes/organisation-summary.content.md or
#   v4/packaging-data/includes/organisation-summary.content.md: the summary
#     under the heading
#   macros/history-table/template.content.md: the table
# ── START feature flag: Showing previous submissions on the current submission ──
# Feature flag only: the only link to this page is "View submission history
# (opens in new tab)" on a details page, which shows only when "Showing
# previous submissions on the current submission" is ticked in the home
# page's feature flags (a21-previous-submissions).
section: "Feature flag only: Showing previous submissions on the current submission"
# The browser tab
pageTitle: Submission history - GOV.UK
back: Back
# Under the organisation's name
heading: Submission history
# Above the table
tableHeading: Historical data submissions
# ── END feature flag: Showing previous submissions on the current submission ──
---
