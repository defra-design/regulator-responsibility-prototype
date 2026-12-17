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
  # A note over the 4,000-character limit, CSoC all users only (R14)
  tooLong: "[Placeholder text]"
  button: Save note
  lead: Note added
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
# Who wrote a note or took an action, when the person is not known. Read by
# app/routes/v4/certificates-of-compliance.js and app/routes/v4/cdp-migration.js
unknownUser: Unknown user
# Who took an action in the approved people history on the organisation
# details page, when the signed-in user has no name or role. Read by
# app/routes/v4/cdp-migration.js
currentUser: Current user
# The bold lead for each event in the approved people history, on the
# organisation details page. Read by app/lib/v4/allocation-workflows.js
approvedPeopleEvents:
  section: Approved people history events
  submitted: Application submitted
  unassigned: Unassigned
  accepted: Accepted application
  rejected: Rejected application
  # The events the organisation details page adds, as placeholders. Read by
  # app/routes/v4/cdp-migration.js
  removed: "[Body]"
  # An organisation transferred to another regulator, then its name
  transferred: "[Body]"
  # A verified new application's Companies House outcome, at submission
  companiesHouseVerified: "[Body]"
  # On an accepted, rejected or auto approved event, under it: the producer
  # was notified. Read by activity.njk, which renders the <br> as HTML
  notified: "An email has been sent to the organisation.<br><br>\"Insert email content here\""

# ── START feature flag: Auto accept applications verified at Companies House ──
# Feature flag only: these words show only when "Auto accept applications
# verified at Companies House" is ticked in the home page's feature flags
# (a21-auto-accept). Read by app/routes/v4/cdp-migration.js
autoAcceptFlag:
  section: "Feature flag only: Auto accept applications verified at Companies House"
  # The approved people history event when the system accepted the application
  autoApproved: "[Body]"
# ── END feature flag: Auto accept applications verified at Companies House ──
---
