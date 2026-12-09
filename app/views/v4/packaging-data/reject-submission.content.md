---
# Words on "Reject submission" (reject-submission.njk).
# Text in curly brackets marks where data goes. Do not change it:
#   {orgName}    the organisation's name
#   {submitter}  the person who submitted it, or the words in submitter
section: Page title, back link, reason, question, buttons and error title
# Before the browser tab title when the page shows an error
errorPrefix: "Error: "
pageTitle: "Reject submission - {orgName} - GOV.UK"
back: Back
errorSummaryTitle: There is a problem
heading: Reject submission
intro: "We'll use this information in an email to {submitter} and add it to the submission details."
# In the sentence above, when no one is named as the submitter
submitter: the submitter
label: Why are you rejecting this submission?
legend: Do you require a resubmission?
options:
  yes: "Yes"
  no: "No"
continue: Continue
# The link beside Continue, back to the details page
cancel: Cancel
# When the page is sent with an answer missing. Read by
# app/routes/v4/cdp-migration.js
errors:
  reason: Enter why you are rejecting this packaging data submission
  resubmission: Select whether you require a resubmission
---
