---
# Words on the previous submissions under a re-submission row, in the
# packaging data list and its search results (previous-submissions.njk).
# Text in curly brackets marks where data goes. Do not change it:
#   {orgName}  the organisation's name
#   {date}     the date of the previous submission
# ── START feature flag: Use tree view to display re-submissions and previous submissions ──
# Feature flag only: every word in this file shows only when "Use tree view
# to display re-submissions and previous submissions" is ticked in the home
# page's feature flags (a21-resubmission-view, or ?resubmissions=tree).
section: "Feature flag only: Use tree view to display re-submissions and previous submissions"
# Under the organisation name of a re-submission
marker:
  resubmission: Re-submission
  # Hidden from screen readers: each previous submission row names itself
  previousSubmissions: Previous submissions
# Each previous submission's row
rows:
  # Read out by screen readers only, before and after the link words
  hiddenBefore: "Previous submissions, {orgName}: "
  view: View submission
  hiddenAfter: " from {date}"
# ── END feature flag: Use tree view to display re-submissions and previous submissions ──
---
