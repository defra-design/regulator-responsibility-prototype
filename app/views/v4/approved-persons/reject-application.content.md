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
# The 8 fixed reasons, the EA Enrolment Tracker's, word for word. The reason
# chosen is kept with the decision as it is written here. Read by
# app/routes/v4/cdp-migration.js
reasons:
  reason-1: The company details are incorrect.
  reason-2: The application has been withdrawn.
  reason-3: We are unable to approve the nominated Approved Person as they do not appear on Companies House as a Director or the Company Secretary.
  reason-4: We are unable to approve the nominated Approved Person as the name submitted does not match that of any Director or the Company Secretary listed on Companies House.
  reason-5: We are unable to approve the nominated Approved Person because they are not the correct authority for the organisation to fulfil this role.
  reason-6: We are unable to approve the nominated Approved Person because we have not been provided with evidence required to establish that they satisfy this role.
  reason-7: We are unable to approve the nominated Delegate because we have not been provided with evidence required to establish that they satisfy this role.
  reason-8: The application has been submitted to the incorrect National Regulator.
# The last option, after the 8 fixed reasons
other:
  option: Other
  # The box that shows when the last option is chosen
  label: Details of the reason
  hint: "We use this information in an email to {name}"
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
