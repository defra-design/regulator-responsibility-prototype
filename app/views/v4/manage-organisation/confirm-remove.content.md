---
# Words on "You have selected {name} to be removed from {orgName} account"
# (confirm-remove.njk).
# Text in curly brackets marks where data goes. Do not change it:
#   {name}     the approved person being removed
#   {orgName}  the organisation's name
section: Page title, back link, heading, warning, reason, button and error title
# Before the browser tab title when the page shows an error
errorPrefix: "Error: "
pageTitle: "You have selected {name} to be removed from {orgName} account – pEPR: Regulators' Service – GOV.UK"
back: Back
errorSummaryTitle: There is a problem
heading: "You have selected {name} to be removed from {orgName} account"
warning:
  text: The organisation will not be able to submit packaging data until it has a new approved person.
  # Hidden: read out before the warning
  iconFallback: Warning
delegatedPersons: Any delegated persons linked to the organisation will receive an email telling them they are basic users and unable to submit data.
# The box asking why, shown only when the person was approved automatically
reason:
  label: "[Label]"
  hint: "[Hint]"
  # When the page is sent with no reason. Read by
  # app/routes/v4/cdp-migration.js
  error: "[Error message]"
continue: Continue
---
