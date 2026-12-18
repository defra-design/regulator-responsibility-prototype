---
# THE ORGANISATION PAGE
# One page for the admin user and the basic user, opened from the search
# results and from the approved person applications list:
#   /v4/manage-organisation/organisation-details?id=…
# Drawn by organisation-details.njk. Each group below is one part of the
# page, top to bottom. Change any words; keep the names before the colons.
#
# Text in curly brackets marks where data goes. Do not change it:
#   {orgName}     the organisation's name
#   {name}        the person's name
#   {personType}  "an approved person" or "a delegated person", from
#                 banners.personType
#   {count}       how many applications are waiting in a tab
#   {s}           "s" when that is not 1, from tabs.plural
#   {verb}        what was done to the application: Accepted or Rejected
#
# Also uses words from other files, which are not repeated here:
#   v4/includes/allocation/activity.content.md: "Enter a note", and the
#     Application history section
#   v4/includes/allocation/holder-message.content.md: the message when
#     someone else holds the application
section: Page title, back link, error title and missing values
# The browser tab
pageTitle: "{orgName} – pEPR: Regulators' Service – GOV.UK"
back: Back
# The title of the error box when a blank note is added
errorSummaryTitle: There is a problem
# Any row, when the value is missing
notProvided: Not provided
# The Companies House number row, when there is none
notAvailable: Not available
# The Companies House number row on the new applications view, for an
# organisation that is not a Companies House company. Also the application
# history page's cells that will never have a value
notApplicable: Not applicable
# The heading of the history section, in place of activity.content.md's.
# Read by app/routes/v4/cdp-migration.js
activityHeading: Application history

banners:
  section: Banners after a change
  # Once, after the approved person is removed
  removed:
    heading: "{name} has been removed."
    body: The organisation has been notified by email.
    # Fills {name} when the person's name is not known. Read by
    # app/routes/v4/cdp-migration.js
    unknownName: Removed
  # Once, after nominating a new approved person without removing anyone
  nominated:
    heading: "{name} has been nominated as the approved person."
    body: The nomination is awaiting verification.
  # Once, after the regulator accepts an application
  accepted:
    title: Application accepted
    body: Application has been accepted.
  # Once, after the regulator rejects an application
  rejected:
    title: Application rejected
    body: Application has been rejected and an email sent to the producer.
  # Fills {personType} in the accepted heading
  personType:
    approved: an approved person
    delegated: a delegated person

summary:
  section: Organisation summary
  # The row names, top to bottom
  rows:
    orgId: Organisation ID
    organisationType: Organisation type
    registeredAddress: Registered address
    companyNumber: Companies House number
    registeredNation: Registered nation
    # Only in the new applications view (?view=new), from the application
    submittedOn: Submitted on
  # The Submitted on row
  dateAt: "{date} at {time}"
  # Under the Companies House number
  companiesHouseLink: View on Companies House register
  # Under the registered nation, when the organisation has applications
  transferLink: Transfer to another environmental regulator

tabs:
  section: Tabs
  # Hidden above the tabs: only screen readers hear it
  title: Contents
  # Each tab's name, and the words in it when it has no one
  approved:
    label: Approved person
    empty: No approved person found.
  delegated:
    label: Delegated persons
    empty: No delegated persons.
  admin:
    label: Admin users
    empty: No admin users.
  basic:
    label: Basic users
    empty: No basic users.
  # Hidden after a tab's name when applications are waiting
  pendingBadge: "({count} application{s} waiting for a decision)"
  plural: s

nomination:
  section: Approved person tab, nominating
  # The status tag on a person nominated this session
  pending: Pending
  # Shown when nobody holds or is applying for the approved person role
  link: "[Nominate a new approved person]"

person:
  section: Each person's card
  # The link beside an approved person's name, followed by their name as
  # hidden text
  remove: Remove
  # The row names, top to bottom
  rows:
    # Only in the new applications view (?view=new), where there is no card
    # to carry the name
    name: Name
    status: Status
    # In place of Status in the new applications view (?view=new)
    applicationStatus: Application status
    # Only in the new applications view (?view=new); its value is the
    # application's type, Approved person
    applicationType: Application type
    companyRole: Company role
    # Only for a delegated person
    employeeOfOrganisation: Employee of organisation
    telephone: Telephone
    email: Email
    # Once decided, the rows that say who did it and when
    actionedBy: "{verb} by"
    actionedDate: "{verb} date"
    rejectionReason: Reason for rejection
  # Under the status of an application verified at Companies House, whatever
  # its status
  verified: Verified on Companies House
  # Under the status instead, for a Companies House company the check could
  # not verify, so it was not auto accepted. Stays once it is decided.
  notVerified: Not verified on Companies House
  # On a delegated person waiting for the approved person to be decided
  heldBack: You must accept or reject the approved person first.
  # On a pending approved person, above the buttons
  rejectWarning:
    cannotSubmit: If you reject the approved person, the organisation will not be able to submit data.
    deletion: ""
    checkFirst: "Check with other nation regulators before rejecting as it could delete the organisation if the application is from a scheme in a different nation.  "
  # The word for the case in the message when someone else holds it
  holderNoun: application
  # The buttons, each followed by the person's name as hidden text
  accept: Accept
  reject: Reject

# ── START feature flag: Auto accept applications verified at Companies House ──
# Feature flag only: these words show only when "Auto accept applications
# verified at Companies House" is ticked in the home page's feature flags
# (a21-auto-accept).
autoAcceptFlag:
  section: "Feature flag only: Auto accept applications verified at Companies House"
  # The status, when the system accepted the application
  autoAccepted: Auto accepted
# ── END feature flag: Auto accept applications verified at Companies House ──

# ── START feature flag: Historical submissions ──
# Feature flag only: these words show only when "Historical submissions" is
# ticked for approved people in the home page's feature flags
# (ff-historical-submissions-approved-persons).
historyFlag:
  section: "Feature flag only: Historical submissions"
  # The last row of the organisation summary
  rowName: "[Row name]"
  # Opens the application history page in a new tab
  link: "[Link text]"
# ── END feature flag: Historical submissions ──
---
