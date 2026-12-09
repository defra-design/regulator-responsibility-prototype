---
# Words in the allocation workflow settings that no v4 page shows today
# (app/lib/v4/allocation-workflows.js). The registration, packaging data
# and approved people workflows and the three caseworking ones were copied
# from v3 on 16 Oct 2026, and no v4 route reads them: the v4 lists take
# their words from their routes and their own words files. Only the
# approved people history's event words are shown, and they are in
# activity.content.md.
# Text in curly brackets marks where data goes. Do not change it:
#   {n_s}   adds an s when the count is not 1
#   {name}  the person or organisation the case is about
section: Allocation workflows no v4 page shows
defaults:
  section: Default column headings and button
  nameColumn: Organisation name
  statusColumn: Status
  assignedTo: Assigned to
  mineUnassignLabel: Unassign cases
registration:
  section: Registration workflow
  listHeading: Manage registration submissions
  searchLabel: Search by organisation name or ID
  searchNoResultsText: Check the spelling, or search for part of the organisation name or ID.
  columns:
    orgId: Organisation ID
    date: Date submitted
    year: Relevant year
    resubmission: Resubmission status
  searchColumns:
    name: Organisation name
    orgId: Organisation ID
    status: Submission status
  tabs:
    mine:
      label: Assigned to me
      summaryText: assigned to you
      captionText: Assigned to you
      emptyText: " "
    queried:
      label: Queried
      summaryText: "queried submission{n_s}"
      captionText: Queried submissions
      emptyText: No queried submissions.
    pending:
      label: Pending
      summaryText: "pending submission{n_s}"
      captionText: Pending submissions
      emptyText: No pending submissions.
    granted:
      label: Granted
      summaryText: "granted submission{n_s}"
      captionText: Granted submissions
      emptyText: No granted submissions.
    refused:
      label: Refused
      summaryText: "refused submission{n_s}"
      captionText: Refused submissions
      emptyText: No refused submissions.
  headlineHeading: Pending submissions
  workloadColumns:
    queried: Queried
    pending: Pending
    granted: Granted
    refused: Refused
  workloadCaption: Caseload by basic user and submission status
  activityLabels:
    submitted: Registration submitted
    unassigned: Unassigned
    granted: Granted registration
    refused: Refused registration
packagingData:
  section: Packaging data workflow
  listHeading: Manage packaging data submissions
  searchLabel: Search by organisation name or ID
  searchNoResultsText: Check the spelling, or search for part of the organisation name or ID.
  backToListText: Go back to all submissions
  columns:
    orgId: Organisation ID
    date: Date submitted
    period: Submission period
  searchColumns:
    name: Organisation name
    orgId: Organisation ID
    status: Submission status
  tabs:
    mine:
      label: Assigned to me
      summaryText: assigned to you
      captionText: Assigned to you
      emptyText: " "
    pending:
      label: Pending
      summaryText: "pending submission{n_s}"
      captionText: Pending submissions
      emptyText: No pending submissions.
    accepted:
      label: Accepted
      summaryText: "accepted submission{n_s}"
      captionText: Accepted submissions
      emptyText: No accepted submissions.
    rejected:
      label: Rejected
      summaryText: "rejected submission{n_s}"
      captionText: Rejected submissions
      emptyText: No rejected submissions.
  headlineHeading: Pending submissions
  workloadColumns:
    pending: Pending
    accepted: Accepted
    rejected: Rejected
  workloadCaption: Caseload by basic user and submission status
  activityLabels:
    submitted: Packaging data submitted
    unassigned: Unassigned
    accepted: Accepted submission
    rejected: Rejected submission
approvedPersons:
  section: Approved and delegated people workflow
  # What a case is called in the hidden text on the list's buttons
  caseNoun: applications
  nameLabel: Name
  idLabel: Application ID
  listHeading: Applications for approved and delegated people
  searchLabel: Search by name or organisation
  searchNoResultsText: Check the spelling, or search for part of the name or organisation.
  subNav:
    ariaLabel: Filter by application type
    approved-person: Approved people
    delegated-person: Delegated people
  backToListText: Go back to all applications
  columns:
    name: Name
    organisation: Organisation
    companyRole: Company role
    date: Application date
  searchColumns:
    name: Name
    organisation: Organisation
    status: Application status
  tabs:
    mine:
      label: Assigned to me
      summaryText: assigned to you
      captionText: Assigned to you
      emptyText: " "
    pending:
      label: Pending
      summaryText: "pending application{n_s}"
      captionText: Pending applications
      emptyText: No pending applications.
    accepted:
      label: Accepted
      summaryText: "accepted application{n_s}"
      captionText: Accepted applications
      emptyText: No accepted applications.
    rejected:
      label: Rejected
      summaryText: "rejected application{n_s}"
      captionText: Rejected applications
      emptyText: No rejected applications.
  headlineHeading: Pending applications
  workloadColumns:
    pending: Pending
    accepted: Accepted
    rejected: Rejected
  workloadCaption: Caseload by basic user and application status
caseworking:
  section: The caseworking workflows' Unassign button and registration lanes
  mineUnassignLabel: Unassign
  registrationLanes: Filter by producer type
caseworkingRegistration:
  section: Caseworking registration workflow
  listHeading: Manage registration submissions
  searchLabel: Search by organisation name or ID
  searchNoResultsText: Check the spelling, or search for part of the organisation name or ID.
  backToListText: Go back to all submissions
  columns:
    orgId: Organisation ID
    refNumber: Reference number
    registrationType: Registration type
    date: Date submitted
  searchColumns:
    name: Organisation name
    orgId: Organisation ID
    refNumber: Reference number
    status: Submission status
  tabs:
    mine:
      label: Assigned to me
      summaryText: assigned to you
      captionText: Assigned to you
      emptyText: " "
    queried:
      label: Queried
      summaryText: "queried submission{n_s}"
      captionText: Queried submissions
      emptyText: No queried submissions.
    pending:
      label: Pending
      summaryText: "pending submission{n_s}"
      captionText: Pending submissions
      emptyText: No pending submissions.
    granted:
      label: Granted
      summaryText: "granted submission{n_s}"
      captionText: Granted submissions
      emptyText: No granted submissions.
    refused:
      label: Refused
      summaryText: "refused submission{n_s}"
      captionText: Refused submissions
      emptyText: No refused submissions.
  headlineHeading: Pending submissions
  workloadColumns:
    queried: Queried
    pending: Pending
    granted: Granted
    refused: Refused
  workloadCaption: Caseload by basic user and submission status
  activityLabels:
    submitted: Registration submitted
    unassigned: Unassigned
    granted: Granted registration
    refused: Refused registration
  grant:
    errorText: Select yes or no
    pageTitle: Grant registration
    legend: Are you sure you want to grant this registration?
    buttonLabel: Grant registration
    successTitle: Submission has been granted
    successHeading: "'s submission has been granted"
  query:
    buttonLabel: Query registration
  # "registrationsubmission" is the wording live today, carried across as it is
  refuse:
    errorText: Enter why you are refusing this registration
    pageTitle: Refuse registration
    legend: Why are you refusing this registration submission?
    hint: If you refuse this submission, the organisation will need to re-submit their application and pay any associated fee.
    submitLabel: Refuse registration
    buttonLabel: Refuse registration
    successTitle: Submission has been refused
    successHeading: "'s registrationsubmission has been refused"
caseworkingPackagingData:
  section: Caseworking packaging data workflow
  listHeading: Manage packaging data submissions
  searchLabel: Search by organisation name or ID
  searchNoResultsText: Check the spelling, or search for part of the organisation name or ID.
  backToListText: Go back to all submissions
  columns:
    orgId: Organisation ID
    organisationType: Organisation type
    date: Date submitted
    period: Submission period
  searchColumns:
    name: Organisation name
    orgId: Organisation ID
    status: Submission status
  tabs:
    mine:
      label: Assigned to me
      summaryText: assigned to you
      captionText: Assigned to you
      emptyText: " "
    pending:
      label: Pending
      summaryText: "pending submission{n_s}"
      captionText: Pending submissions
      emptyText: No pending submissions.
    accepted:
      label: Accepted
      summaryText: "accepted submission{n_s}"
      captionText: Accepted submissions
      emptyText: No accepted submissions.
    rejected:
      label: Rejected
      summaryText: "rejected submission{n_s}"
      captionText: Rejected submissions
      emptyText: No rejected submissions.
  headlineHeading: Pending submissions
  workloadColumns:
    pending: Pending
    accepted: Accepted
    rejected: Rejected
  workloadCaption: Caseload by basic user and submission status
  activityLabels:
    submitted: Packaging data submitted
    unassigned: Unassigned
    accepted: Accepted submission
    rejected: Rejected submission
  accept:
    errorText: Select yes or no
    pageTitle: Accept submission
    legend: Are you sure you want to accept this submission?
    buttonLabel: Accept
    successTitle: Submission has been accepted
    successHeading: "'s packaging submission has been accepted"
  reject:
    errorText: Enter why you are rejecting this submission
    pageTitle: Reject submission
    legend: Why are you rejecting this submission?
    hint: "We'll use this information in an email to {name} and add it to the submission details."
    submitLabel: Reject submission
    buttonLabel: Reject
    successTitle: Submission has been rejected
    successHeading: "'s packaging data submission has been rejected"
caseworkingEnrolment:
  section: Caseworking enrolment workflow
  # What a case is called in the hidden text on the list's buttons
  caseNoun: applications
  nameLabel: Organisation
  idLabel: Type
  listHeading: Applications for approved and delegated people
  listCaption: Environment Agency
  searchLabel: Search by organisation name or ID
  searchNoResultsText: Check the spelling, or search for part of the organisation name or ID.
  subNav:
    ariaLabel: Filter by application type
    approved-person: Approved people
    delegated-person: Delegated people
  backToListText: Go back to all applications
  activityHeading: Application history
  columns:
    name: Organisation
    date: Application date
    type: Type
  searchColumns:
    name: Organisation
    orgId: Organisation ID
    status: Application status
  tabs:
    mine:
      label: Assigned to me
      summaryText: assigned to you
      captionText: Assigned to you
      emptyText: " "
    pending:
      label: Pending
      summaryText: "pending application{n_s}"
      captionText: Pending applications
      emptyText: No pending applications.
    accepted:
      label: Accepted
      summaryText: "accepted application{n_s}"
      captionText: Accepted applications
      emptyText: No accepted applications.
    rejected:
      label: Rejected
      summaryText: "rejected application{n_s}"
      captionText: Rejected applications
      emptyText: No rejected applications.
  headlineHeading: Pending applications
  workloadColumns:
    pending: Pending
    accepted: Accepted
    rejected: Rejected
  workloadCaption: Caseload by basic user and application status
  activityLabels:
    submitted: Application submitted
    unassigned: Unassigned
    accepted: Accepted application
    rejected: Rejected application
  accept:
    buttonLabel: Accept
    successTitle: Application has been accepted
    successHeading: " is now an approved person"
  reject:
    errorText: Enter why you are rejecting this application
    pageTitle: Reject application
    legend: "Why are you rejecting {name}?"
    hint: "We use this information in an email to {name}"
    submitLabel: Reject application
    buttonLabel: Reject
    successTitle: Application has been rejected
    successHeading: " has been rejected"
---
