---
# Words on "Why are you rejecting {name}'s application?"
# (reject-application.njk).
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
# 7 of the EA Enrolment Tracker's 8 fixed reasons, word for word (the Delegate
# reason is left out: delegated people are not decided here). The reason
# chosen is kept with the decision as it is written here. Read by
# app/routes/v4/cdp-migration.js
reasons:
  reason-1: Company details are incorrect
  reason-2: The application has been withdrawn
  reason-3: The nominated approved person does not appear on Companies House as a director or the company secretary
  reason-4: The nominated approved person name  does not match the name of any director or the company secretary on Companies House
  reason-5: The nominated approved person is not the correct authority for the organisation
  reason-6: We have not been given the evidence required to prove the nominated person can be an approved person
  reason-8: The application has been submitted to the wrong national regulator
# The last option, after the fixed reasons
other:
  option: Other
  # The box that shows when the last option is chosen
  label: Explain why you're rejecting the application
  hint: Your explanation will be sent to {name} in an email
# Goes on to the check page
continue: Continue
# The link beside the button, back to the details page
cancel: Cancel
# When the page is sent with no reason, or with Other and no words. Read by
# app/routes/v4/cdp-migration.js
errors:
  noReason: "[Error message]"
  noOther: "[Error message]"
---
