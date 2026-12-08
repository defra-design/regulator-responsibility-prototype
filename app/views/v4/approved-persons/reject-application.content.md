---
# Words on "Why are you rejecting {name}'s application?"
# (reject-application.njk). The 8 fixed reasons and the error messages come
# from app/routes/v4/cdp-migration.js.
# Text in curly brackets marks where data goes. Do not change it:
#   {orgName}  the organisation's name
#   {name}     the name of the person applying
section: Page title, back link, reason, buttons and error title
# Before the browser tab title when the page shows an error
errorPrefix: "Error: "
pageTitle: "Reject application - {orgName} - GOV.UK"
back: Back
errorSummaryTitle: There is a problem
legend: "Why are you rejecting {name}'s application?"
# The last option, after the 8 fixed reasons
other:
  option: "[Radio 9]"
  # The box that shows when the last option is chosen
  label: "[Label]"
  hint: "We use this information in an email to {name}"
rejectButton: Reject application
# The link beside the button, back to the details page
cancel: Cancel
---
