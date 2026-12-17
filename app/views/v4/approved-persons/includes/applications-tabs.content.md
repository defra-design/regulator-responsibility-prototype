---
# Words on the approved person applications list's tabs and table
# (applications-tabs.njk). The tab names, captions, counts and empty messages
# come from app/lib/v4/allocation-workflows.js; the buttons from the shared
# allocation parts (v4/includes/allocation/).
section: Completed tab notice and table
# The word for the rows in the hidden text of the Assigned to me tab's
# Unassign button ("selected applications assigned to you")
buttonsNoun: applications
# The table's column headings
columns:
  orgName: Organisation
  orgId: Organisation ID
  organisationType: Organisation type
  companiesHouseCheck: Companies House check
  dateSubmitted: Date submitted
# The Organisation type column, when the application has none
notProvided: Not provided
# The Companies House check column's cell for each kind of check. Read by
# app/routes/v4/cdp-migration.js
checkTags:
  verified: Verified
  not-on-companies-house: Other company type
  entered-by-hand: Unverified
  review: Unverified
---
