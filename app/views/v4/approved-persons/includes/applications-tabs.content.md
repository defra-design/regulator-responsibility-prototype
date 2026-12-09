---
# Words on the approved person applications list's tabs and table
# (applications-tabs.njk). The tab names, captions, counts and empty messages
# come from app/lib/v4/allocation-workflows.js; the buttons from the shared
# allocation parts (v4/includes/allocation/).
section: Completed tab notice and table
# Above the Completed tab's table: how long an application stays in this tab
completedNotice: "[Placeholder text]"
# The word for the rows in the hidden text of the Assigned to me tab's
# Unassign button ("selected applications assigned to you")
buttonsNoun: applications
# The table's column headings
columns:
  orgName: Organisation
  orgId: Organisation ID
  organisationType: Organisation type
  dateSubmitted: Date submitted
# The Organisation type column, when the application has none
notProvided: Not provided
# The Companies House check tag for each kind of check. No page shows them
# today. Read by app/routes/v4/cdp-migration.js
checkTags:
  verified: Verified
  not-on-companies-house: Other company type
  entered-by-hand: Unverified
  review: Unverified
---
