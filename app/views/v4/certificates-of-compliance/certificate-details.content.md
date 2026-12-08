---
# THE CERTIFICATE OR STATEMENT DETAILS PAGE
# One page for the admin user and the basic user:
#   /v4/certificates-of-compliance/admin-user/certificate-details?orgId=…
#   /v4/certificates-of-compliance/basic-user/certificate-details?orgId=…
# Drawn by certificate-details.njk. Each group below is one part of the
# page, top to bottom. Change any words; keep the names before the colons.
#
# Text in curly brackets marks where data goes. Do not change it:
#   {orgName}   the organisation's name
#   {document}  certificate (from a producer) or statement (from a
#               compliance scheme); {Document} is the same with a capital
#   {producer}  producer or compliance scheme
#   {name}      the person who signed
#   {year}      the compliance year
#   {date}, {time}  a date and a time
section: Page title and back link
# The browser tab
pageTitle: "{orgName} – {Document} of compliance – GOV.UK"
# Before the tab title when the page shows an error
errorPrefix: "Error: "
back: Back to all submissions
# The words in {document}, {Document} and {producer}, by who submitted
producer:
  document: certificate
  Document: Certificate
  producer: producer
complianceScheme:
  document: statement
  Document: Statement
  producer: compliance scheme

banners:
  section: Banners and errors
  # At the top of the page, only after something happens
  errorSummaryTitle: There is a problem
  # A case note added with nothing in it
  commentError: Enter a note
  # A decision that did not save
  saveFailed: "[Error message]"
  # Once, after Assign to me or Unassign in the Assigned to row
  assignBanner: "{orgName} submission is assigned to you"
  unassignBanner: "{orgName} submission is unassigned"
  # Once, after the regulator accepts
  acceptBanner:
    title: "{Document} accepted"
    body: "{Document} has been accepted."
  # Once, after the regulator cancels
  cancelBanner:
    title: "{Document} cancelled"
    body: "{Document} has been cancelled and an email sent to the {producer}."

heading:
  section: Caption and inset text
  # Above the organisation's name
  caption: "{year} {document} of compliance"
  # Under the heading, once submitted
  snapshotInset: "The information on this {document} was correct at the time of submission."
  # Under the heading, before it is submitted
  liveInset: "This {document} is not submitted so the information will update if changed by the {producer}."

statusAndOrganisation:
  section: Status and organisation details
  # The first list
  statusRows:
    # Compliance schemes only
    regulation43: Regulation 43
    recyclingObligations: Recycling obligations
    submissionStatus: Submission status
    submittedOn: Submitted on
    # Admin user only, while the case is open
    assignedTo: Assigned to
    # Once accepted
    acceptedBy: Accepted by
    acceptedDate: Accepted date
    # Once cancelled
    cancelledBy: Cancelled by
    cancelledDate: Cancelled date
    cancellationReason: Reason for cancellation
  # The coloured tags in the first list
  statusTags:
    met: Met
    notMet: Not met
    compliant: Compliant
    notCompliant: Not compliant
  # Assigned to, when no one has the case
  unassigned: Unassigned
  dateAt: "{date} at {time}"
  # The second list
  organisationRows:
    organisationType: Organisation type
    organisationId: Organisation ID
    companyNumber: Company number
    nameOnAccount: Name on account
    emailAddress: Email address
    phoneNumber: Phone number
  # Under the company number
  companiesHouseLink: View on Companies House (opens in new tab)
  # Where a value is not known yet
  noData: No data

regulation43:
  section: Regulation 43
  # Compliance schemes only
  heading: Regulation 43
  compliant: "{orgName} declared they have complied with all other requirements in regulation 43."
  notCompliant: "{orgName} declared they have not complied with all other requirements in regulation 43."
  # Before it is submitted
  noData: No data

declaration:
  section: Declaration
  heading: Declaration
  signed: "{name} signed the declaration to verify that:"
  # The three bullet points
  eligible: "they are an approved or delegated person who is eligible to submit this {document} of compliance on behalf of {orgName}"
  accurate: the information they submitted is accurate
  enforcement: they understand that they may face enforcement action if they submit false or misleading information
  # Before it is submitted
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

submissionHistory:
  section: Submission history table
  # Not on a cancelled certificate or statement
  heading: Current year
  columns:
    dateActioned: Date actioned
    action: Action
    by: By
    reason: Reason
    # Read out by screen readers only
    actions: Actions
  dateAt: "{date} at {time}"
  # A missing date or name
  noData: No data
  # Reason, for an acceptance
  notApplicable: Not applicable
  # The link to an earlier cancelled submission; the words in
  # viewSubmissionFrom are read out by screen readers only
  viewSubmission: View submission
  viewSubmissionFrom: " from {date}"
  opensInNewTab: " (opens in new tab)"
  # In place of the table when there is no history
  empty: No previous submissions
  # The heading above the Previous years table (the table's own words are
  # in v4/certificates-of-compliance/macros/details-previous-years/template.content.md)
  previousYearsHeading: Previous years

activity:
  section: Activity
  # The bold start of each event in the Activity table
  submitted: "{Document} of compliance submitted"
  unassigned: Unassigned
  accepted: "Accepted {document}"
  cancelled: "Cancelled {document}"

actions:
  section: Accept and cancel buttons
  # At the bottom of the page. Pending: both buttons. Accepted: Cancel only.
  accept: "Accept {document}"
  cancel: "Cancel {document}"
  # Not shown at present: the name of the strip that holds the buttons
  actionsLabel: Actions
  # A cancelled certificate or statement, in place of the buttons
  emailLink: "View the email sent to {orgName}"
---
