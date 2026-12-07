---
# Words on the admin user's certificate details page (admin-user/certificate-details.njk).
# The activity words below are also used by the basic user's details page
# (basic-user/certificate-details.njk), which reads them from this file.
# The rest of the page is in the shared include v4/includes/detail-body.njk.
# Text in curly brackets, such as {orgName}, marks where data goes.
errorPrefix: "Error: "
pageTitle: "{orgName} – {Document} of compliance – GOV.UK"
back: Back to all submissions
# The bold lead of each event on the activity timeline
activity:
  submitted: "{Document} of compliance submitted"
  unassigned: Unassigned
  accepted: "Accepted {document}"
  cancelled: "Cancelled {document}"
# The words in the gaps above, by who submitted: a producer files a
# certificate, a compliance scheme files a statement
producer:
  document: certificate
  Document: Certificate
complianceScheme:
  document: statement
  Document: Statement
---
