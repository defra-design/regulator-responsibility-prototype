---
# Words on the activity section of a detail page (activity.njk): the add-note
# form and the history table. Shared by the certificate, registration,
# packaging data and organisation detail pages. A workflow can override the
# heading, the note label and the note lead (wf.activityHeading, wf.noteLabel,
# wf.noteLead); the words here are what it falls back to.
# On the certificate, registration and packaging data details pages this
# section only shows when the "Showing previous submissions on the current
# submission" feature flag is on (a21-previous-submissions). On the
# organisation details page it always shows.
section: "Activity section: add note form and activity table"
heading: Submission history
note:
  label: Add a note
  error: Enter a note
  button: Add note
  lead: Case note added
assignedTo: "Assigned to {name}"
by: "by {name}"
reason: "Reason: {reason}"
at: "at {time}"
# {date} is the date of the submission the event was taken on
viewSubmission: "View submission<span class=\"govuk-visually-hidden\"> from {date}</span> (opens in new tab)"
table:
  caption: Activity
  date: Date
  description: Description
  actions: Actions
empty: No data
# The bold lead for each event in the approved people history, on the
# organisation details page. Read by app/lib/v4/allocation-workflows.js
approvedPeopleEvents:
  section: Approved people history events
  submitted: Application submitted
  unassigned: Unassigned
  accepted: Accepted application
  rejected: Rejected application
---
