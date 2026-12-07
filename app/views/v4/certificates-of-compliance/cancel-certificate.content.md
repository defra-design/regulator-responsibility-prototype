---
# Words on "Why are you cancelling …?" (cancel-certificate.njk).
# Text in curly brackets, such as {orgName}, marks where data goes.
section: Cancel reasons, button and error
pageTitle: "Cancel {document} - {orgName} - GOV.UK"
errorPrefix: "Error: "
back: Back
errorSummaryTitle: There is a problem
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
button: Continue
errors:
  required: "Select why you are cancelling this {document}"
# The words in the gaps above, by who submitted: a producer files a
# certificate, a compliance scheme files a statement
producer:
  document: certificate
  Document: Certificate
  producer: producer
  Producer: Producer
  notMet: as not met
complianceScheme:
  document: statement
  Document: Statement
  producer: compliance scheme
  Producer: Compliance scheme
  notMet: ""
---
