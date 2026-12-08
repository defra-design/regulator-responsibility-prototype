---
# Words on the table of a submission's other submissions, on the
# registration and packaging data Submission history pages
# (history-table/template.njk).
# Text in curly brackets marks where data goes. Do not change it:
#   {label}  the row's reference number (registration) or submission
#            period (packaging data)
# ── START feature flag: Showing previous submissions on the current submission ──
# Feature flag only: the only link to the Submission history page is "View
# submission history (opens in new tab)" on a details page, which shows only
# when "Showing previous submissions on the current submission" is ticked in
# the home page's feature flags (a21-previous-submissions).
section: "Feature flag only: Showing previous submissions on the current submission"
# The column headings, left to right
columns:
  # Registration only
  relevantYear: Relevant year
  referenceNumber: Reference number
  # Packaging data only
  submissionPeriod: Submission period
  dateSubmitted: Date submitted
  submissionType: Submission type
  submissionStatus: Submission status
  # Read out by screen readers only, over the Download links
  download: Download
# The Submission type of each row
submissionType:
  resubmission: Re-submission
  first: First submission
# The link at the end of each row
download: Download
# Read out by screen readers only, after the link words
downloadHidden: " for {label}"
# Read out by screen readers only
caption: Historical data submissions
# When there are no other submissions
noData: No data
# ── END feature flag: Showing previous submissions on the current submission ──
---
