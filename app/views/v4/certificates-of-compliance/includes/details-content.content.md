---
# Words on the certificate or statement details page body (details-content.njk).
# Text in curly brackets, such as {orgName}, marks where data goes.
# {docType} is Certificate or Statement; {docTypeLower} is certificate or
# statement; {producerType} is producer or compliance scheme.
section: Banners, errors, caption, Regulation 43, declaration and activity
errorSummaryTitle: There is a problem
commentError: Enter a note
saveFailed: "[Error message]"
assignBanner:
  title: Case assigned
  body: This case is now assigned to you.
acceptBanner:
  title: "{docType} accepted"
  body: "{docType} has been accepted."
cancelBanner:
  title: "{docType} cancelled"
  body: "{docType} has been cancelled and an email sent to the {producerType}."
caption: "{year} {docTypeLower} of compliance"
snapshotInset: "The information on this {docTypeLower} was correct at the time of submission."
liveInset: "This {docTypeLower} is not submitted so the information will update if changed by the {producerType}."
regulation43:
  heading: Regulation 43
  compliant: "{orgName} declared they have complied with all other requirements in regulation 43."
  notCompliant: "{orgName} declared they have not complied with all other requirements in regulation 43."
noData: No data
declaration:
  heading: Declaration
  signed: "{name} signed the declaration to verify that:"
  eligible: "they are an approved or delegated person who is eligible to submit this {docTypeLower} of compliance on behalf of {orgName}"
  accurate: the information they submitted is accurate
  enforcement: they understand that they may face enforcement action if they submit false or misleading information
recyclingObligationsHeading: Recycling obligations
currentYearHeading: Current year
previousYearsHeading: Previous years
emailLink: "View the email sent to {orgName}"
actionsLabel: Actions
# The bold lead of each event on the activity timeline, built in the route
# (app/routes/v4/certificates-of-compliance.js) for both details pages
activity:
  submitted: "{Document} of compliance submitted"
  unassigned: Unassigned
  accepted: "Accepted {document}"
  cancelled: "Cancelled {document}"
  # The words in the gaps above: a producer files a certificate, a
  # compliance scheme files a statement
  producer:
    document: certificate
    Document: Certificate
  complianceScheme:
    document: statement
    Document: Statement
---
