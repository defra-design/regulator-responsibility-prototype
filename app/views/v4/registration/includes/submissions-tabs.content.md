---
# Words on the registration list's tabs and table (submissions-tabs.njk).
# The tab names, captions, counts and empty messages come from
# app/lib/v4/allocation-workflows.js; the buttons from the shared allocation
# parts (v4/includes/allocation/).
# Text in curly brackets marks where data goes. Do not change it:
#   {link}  the "organisation details page" link, whose words are in
#           completedNoticeLink
section: Completed tab notice and table
# Above the Completed tab's table
completedNotice: "Showing submissions from the last 12 months. Find historical submissions on the {link}."
completedNoticeLink: organisation details page
# The word for the rows in the hidden text of the Assigned to me tab's
# Unassign button ("selected submissions assigned to you")
buttonsNoun: submissions
# The table's column headings
columns:
  orgName: Organisation name
  orgId: Organisation ID
  reference: Reference number
  dateSubmitted: Date submitted
  relevantYear: Relevant year
  # Completed tab only
  resubmissionStatus: Re-submission status
  submissionType: Submission type
# The Submission type column
submissionType:
  resubmission: Re-submission
  firstSubmission: First submission

# ── START feature flag: Filtering submissions by area ──
# Feature flag only: these words show only when "Filtering submissions by
# area" is ticked in the home page's feature flags (a21-area-filter), for the
# admin user.
areaFlag:
  section: "Feature flag only: Filtering submissions by area"
  # The table's extra column
  area: Area
# ── END feature flag: Filtering submissions by area ──
---
