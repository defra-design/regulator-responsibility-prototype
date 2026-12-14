---
# THE REGISTRATION SUBMISSION DETAILS PAGE
# One page for the admin user and the basic user:
#   /v4/registration/registration-details?ref=…
# Drawn by registration-details.njk. Each group below is one part of the
# page, top to bottom. Change any words; keep the names before the colons.
#
# Text in curly brackets marks where data goes. Do not change it:
#   {orgName}     the organisation's name
#   {time}, {date}  when it was submitted
#   {verb}        what was done to the submission: Granted, Refused,
#                 Queried, Accepted, Rejected or Cancelled
#
# Also uses words from other files, which are not repeated here:
#   includes/organisation-summary.content.md: the summary under the heading
#   includes/payment-details-list.content.md: the fee table and offline payment
#   v4/includes/allocation/activity.content.md: "Enter a note", and the
#     Submission history section
section: Page title, back link and caption
# The browser tab
pageTitle: "{orgName} - Registration submission details - GOV.UK"
back: Back
# Above the organisation's name
caption: Manage registration submissions
# The title of the error box when a blank note is added
errorSummaryTitle: There is a problem

banners:
  section: Banners after a decision
  # Once, after the regulator grants an original or accepts a re-submission
  grant:
    title: Submission has been granted
    heading: "{orgName}'s submission has been granted"
    resubmissionTitle: Re-submission has been accepted
    resubmissionHeading: "{orgName}'s re-submission has been accepted"
    body: The organisation has been notified by email.
  # Once, after the regulator refuses an original or rejects a re-submission
  refuse:
    title: Submission has been refused
    heading: "{orgName}'s registrationsubmission has been refused"
    resubmissionTitle: Re-submission has been rejected
    resubmissionHeading: "{orgName}'s re-submission has been rejected"
    body: The organisation has been notified by email.
  # Once, after the regulator cancels
  cancel:
    title: Registration has been cancelled
    heading: "{orgName}'s registration has been cancelled"
    body: The organisation has been notified by email.
  # Once, after the regulator queries
  query:
    title: Submission has been queried
    heading: "{orgName}'s submission has been queried"
    body: The organisation has been notified by email.

submissionDetails:
  section: Submission details
  heading: Submission details
  # The row names, top to bottom
  rows:
    submissionType: Submission type
    submissionStatus: Submission status
    submitted: Submitted
    submittedOnTime: Submitted on time
    submittedBy: Submitted by
    accountRole: Account role
    telephone: Telephone
    email: Email
    declaredBy: Declared by
    # Once decided, the rows that say who did it and when
    actionedBy: "{verb} by"
    actionedDate: "{verb} date"
    reason: Reason
    organisationDetails: Organisation details
  # The Submission type row
  submissionType:
    resubmission: Re-submission
    firstSubmission: First submission
  # The Submitted row
  submittedAt: "{time} on {date}"
  # The Submitted on time row
  submittedOnTime: "Yes"
  # Where a value is missing
  notProvided: Not provided
  # The link in the Organisation details row; the words in downloadHidden
  # are read out by screen readers only
  download: Download
  downloadHidden: organisation details file

sections:
  section: Payment details and comments
  paymentDetails: Payment details
  producerComments: Producer comments
  producerComment: We have provided the latest financial reports as requested. Let us know if you need any further information.'
  regulatorComments: Regulator comments
  regulatorComment: Reviewed the provided documents and financial reports. All requirements appear to be met, but awaiting confirmation of compliance scheme membership. Please update with the latest supporting evidence if available.

actions:
  section: Decision buttons and back link
  # The word for the case in the message shown in place of the buttons
  # (v4/includes/allocation/holder-message.content.md)
  caseNoun: submission
  # While the submission is Pending or Queried. A re-submission is accepted
  # or rejected; only an original is granted or refused.
  grant: Grant registration
  accept: Accept re-submission
  query: Query registration
  refuse: Refuse registration
  reject: Reject re-submission
  # A granted original only
  cancel: Cancel registration
  # At the bottom of the page
  backToList: Go back to all submissions

# ── START feature flag: Showing previous submissions on the current submission ──
# Feature flag only: these words show only when "Showing previous submissions
# on the current submission" is ticked in the home page's feature flags
# (a21-previous-submissions).
historyFlag:
  section: "Feature flag only: Showing previous submissions on the current submission"
  # The last row of Submission details
  rowName: Submission history
  link: View submission history (opens in new tab)
  # The bold lead for each event in the Submission history section. Read by
  # app/routes/v4/cdp-migration.js
  activityEvents:
    submitted: Registration submitted
    queried: Queried registration
    granted: Granted registration
    refused: Refused registration
    cancelled: Cancelled registration
    resubmission-submitted: Re-submission submitted
    resubmission-queried: Queried re-submission
    resubmission-accepted: Accepted re-submission
    resubmission-rejected: Rejected re-submission
    # An unassign from the case (brief 2026-12-11-record-assign-and-unassign)
    unassigned: Unassigned
# ── END feature flag: Showing previous submissions on the current submission ──
---
