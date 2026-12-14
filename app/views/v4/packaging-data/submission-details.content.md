---
# THE PACKAGING DATA SUBMISSION DETAILS PAGE
# One page for the admin user and the basic user:
#   /v4/packaging-data/submission-details?ref=…
# Drawn by submission-details.njk. Each group below is one part of the
# page, top to bottom. Change any words; keep the names before the colons.
#
# Text in curly brackets marks where data goes. Do not change it:
#   {orgName}  the organisation's name
#   {verb}     what was done to the submission: Accepted, Rejected or Queried
#   {period}   the submission period, such as January to June 2025
#
# Also uses words from other files, which are not repeated here:
#   includes/organisation-summary.content.md: the summary under the heading
#   v4/includes/allocation/activity.content.md: "Enter a note", and the
#     Submission history section
section: Page title, back link and caption
# The browser tab
pageTitle: "{orgName} - Packaging data submission details - GOV.UK"
back: Back
# Above the organisation's name
caption: Manage packaging data submissions
# The title of the error box when a blank note is added
errorSummaryTitle: There is a problem

banners:
  section: Banners after a decision
  # After the regulator accepts. The decision returns to the list, whose
  # banner is in index.content.md
  accept:
    title: Submission has been accepted
    heading: "{orgName}'s packaging submission has been accepted"
    body: The organisation has been notified by email.
  # After the regulator rejects, as for accept
  reject:
    title: Submission has been rejected
    heading: "{orgName}'s packaging data submission has been rejected"
    body: An email has been sent to the organisation with the reason for rejection.
  # Once, after the regulator queries
  query:
    title: Submission has been queried
    heading: "{orgName}'s packaging data submission has been queried"
    body: The organisation has been notified by email.

submissionDetails:
  section: Submission details
  heading: Submission details
  # The heading when the submission has a submission period
  headingWithPeriod: "Submission details - {period} submission period"
  # The row names, top to bottom
  rows:
    submissionType: Submission type
    submissionStatus: Submission status
    submitted: Time and date of submission
    submittedBy: Submitted by
    accountRole: Account role
    telephone: Telephone
    email: Email
    packagingData: Packaging data
    # Once decided, the rows that say who did it and when
    actionedBy: "{verb} by"
    actionedDate: "{verb} date"
    reasonForRejection: Reason for rejection
    reasonForQuery: Reason for query
    # A rejected submission only
    resubmissionRequired: Resubmission required
  # The Submission type row
  submissionType:
    resubmission: Re-submission
    firstSubmission: First submission
  # The Resubmission required row
  resubmissionRequired:
    yes: "Yes"
    no: "No"
  # Where a value is missing
  notProvided: Not provided
  # The link in the Packaging data row; the words in downloadHidden are read
  # out by screen readers only
  download: Download
  downloadHidden: packaging data file

actions:
  section: Warning, decision buttons and back link
  # While the submission is Pending or Queried
  warning: "{orgName} cannot resubmit until this submission has been actioned."
  # Read out by screen readers in place of the warning icon
  warningIcon: Warning
  # The word for the case in the message shown in place of the buttons
  # (v4/includes/allocation/holder-message.content.md)
  caseNoun: submission
  accept: Accept
  query: Query
  reject: Reject
  # At the bottom of the page
  backToList: Go back to all submissions

# ── START feature flag: Showing previous submissions on the current submission ──
# Feature flag only: these words show only when "Showing previous submissions
# on the current submission" is ticked in the home page's feature flags
# (a21-previous-submissions).
historyFlag:
  section: "Feature flag only: Showing previous submissions on the current submission"
  # The bold lead for each event in the Submission history section. Read by
  # app/routes/v4/cdp-migration.js
  activityEvents:
    submitted: Packaging data submitted
    accepted: Accepted packaging data
    rejected: Rejected packaging data
    queried: Queried packaging data
    resubmission-submitted: Re-submission submitted
    resubmission-accepted: Accepted re-submission
    resubmission-rejected: Rejected re-submission
    resubmission-queried: Queried re-submission
    # An unassign from the case (brief 2026-12-11-record-assign-and-unassign)
    unassigned: Unassigned
# ── END feature flag: Showing previous submissions on the current submission ──
---
