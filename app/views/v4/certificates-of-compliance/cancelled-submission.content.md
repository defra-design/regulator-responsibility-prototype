---
# THE CANCELLED SUBMISSION PAGE
# A certificate or statement as it was when it was cancelled. It opens in a
# new tab from the details page's submission history:
#   /v4/certificates-of-compliance/basic-user/cancelled-submission?orgId=…&cancellation=0
# Drawn by cancelled-submission.njk. Each group below is one part of the
# page, top to bottom. Change any words; keep the names before the colons.
#
# Some words here are also on the details page
# (certificate-details.content.md). Change them in both if they should match.
#
# Text in curly brackets marks where data goes. Do not change it:
#   {orgName}   the organisation's name
#   {document}  certificate (from a producer) or statement (from a
#               compliance scheme)
#   {name}      the person who signed
#   {year}      the compliance year
#   {date}, {time}  a date and a time
section: Page title and back link
# The browser tab
pageTitle: "Cancelled submission – {orgName} – GOV.UK"
back: Back to all submissions
# The word in {document}, by who submitted
producer:
  document: certificate
complianceScheme:
  document: statement

heading:
  section: Caption and inset text
  # Above the organisation's name
  caption: "{year} {document} of compliance"
  # Under the heading
  snapshotInset: "The information on this {document} was correct at the time of submission."

statusAndOrganisation:
  section: Status and organisation details
  # The first list
  statusRows:
    # Compliance schemes only
    regulation43: Regulation 43
    recyclingObligations: Recycling obligations
    submissionStatus: Submission status
    submittedOn: Submitted on
    cancelledBy: Cancelled by
    cancelledDate: Cancelled date
    cancellationReason: Reason for cancellation
  # The coloured tags in the first list
  statusTags:
    met: Met
    notMet: Not met
    compliant: Compliant
    notCompliant: Not compliant
  dateAt: "{date} at {time}"
  # The second list. The row with the signer's name is labelled with their
  # role, which comes from the data.
  organisationRows:
    organisationType: Organisation type
    organisationId: Organisation ID
    companyNumber: Company number
    emailAddress: Email address
    phoneNumber: Phone number
  # Under the company number
  companiesHouseLink: View on Companies House (opens in new tab)
  # Where a value is missing
  noData: No data

declaration:
  section: Declaration
  heading: Declaration
  signed: "{name} signed the declaration to verify that:"
  # The three bullet points
  eligible: "they are an approved or delegated person who is eligible to submit this {document} of compliance on behalf of {orgName}"
  accurate: the information they submitted is accurate
  enforcement: they understand that they may face enforcement action if they submit false or misleading information
  # Shown only before a certificate or statement is submitted, so never on
  # this page. The Declaration is shared with the details page.
  noData: No data

recyclingObligations:
  section: Recycling obligations tables
  heading: Recycling obligations
  valuesInTonnes: All values are in tonnes.
  # The table's column headings (the glass table has the same ones)
  columns:
    material: Material
    obligation: Recycling obligations to meet
    awaiting: Tonnage awaiting acceptance
    accepted: Tonnage accepted
    outstanding: Tonnage outstanding
    status: Status
  # The last row of each table
  totals: Totals
  # The coloured tags in the Status column
  status:
    met: Met
    notMet: Not met
  # The second table, for glass
  glass:
    heading: Glass recycling obligation breakdown
    remelt: Glass remelt
    remaining: Remaining glass
  # In place of the tables when there are no figures
  noData: No data
---
