---
# Words on "Transfer {orgName}?" (transfer-organisation.njk).
# Text in curly brackets marks where data goes. Do not change it:
#   {orgName}  the organisation's name
section: Page title, back link, question, reason, buttons and error title
# Before the browser tab title when the page shows an error
errorPrefix: "Error: "
pageTitle: "Transfer {orgName} - GOV.UK"
back: Back
errorSummaryTitle: There is a problem
legend: "Transfer {orgName}?"
hint: You can transfer this application to another agency if you need to.
# The regulators, top to bottom: label is the radio, name is how the banner
# on the list names it. The live service words NIEA differently in each.
# Read by app/routes/v4/cdp-migration.js
regulators:
  niea:
    label: Northern Ireland Environment (NIEA)
    name: Northern Ireland Environment Agency (NIEA)
  sepa:
    label: Scottish Environment Protection Agency (SEPA)
    name: Scottish Environment Protection Agency (SEPA)
  nrw:
    label: Natural Resources Wales (NRW)
    name: Natural Resources Wales (NRW)
# The box under each regulator, shown when it is chosen
reasonLabel: Tell us why you’re transferring this application
continue: Continue
# The link beside Continue, back to the details page
cancel: Cancel
# When the page is sent with an answer missing. Read by
# app/routes/v4/cdp-migration.js
errors:
  regulator: Select which regulator to transfer this application to
  reason: Enter why you’re transferring this application
---
