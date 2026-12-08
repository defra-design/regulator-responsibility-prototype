---
# Words on "Why are you cancelling …?" (cancel-certificate.njk).
# Text in curly brackets, such as {orgName}, marks where data goes.
# Also uses the shared words in includes/common.content.md: "Error: ", "There is a problem", Back, Continue, and the words in {document}, {Document} and {Producer}.
section: Cancel reasons, button and error
pageTitle: "Cancel {document} - {orgName} - GOV.UK"
legend: "Why are you cancelling {orgName}'s {document}?"
hint: ""
options:
  incorrect-signer:
    label: Not signed by correct person
    hint: Name entered is not an approved or delegated person
  obligations-changed:
    label: Recycling obligations changed
    hint: For example, the {producer} resubmitted packaging data
  submitted-early:
    label: "{Producer} can meet recycling obligations"
    hint: "{Document} submitted {notMet} with time to acquire PRNs or PERNs"
  producer-request:
    label: "{Producer} requested to cancel"
    hint: For example, to update information and resubmit
errors:
  required: "Select why you are cancelling this {document}"
# The words in {notMet} above, by who submitted
notMet:
  producer: as not met
  complianceScheme: ""
---
