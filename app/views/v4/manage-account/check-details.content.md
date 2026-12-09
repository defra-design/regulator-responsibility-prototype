---
# Words on "Check invitation details" (check-details.njk), step 3 of
# adding a team member.
section: Page title, back link, heading, answers and button
pageTitle: Check invitation details – pEPR – GOV.UK
back: Back
heading: Check invitation details
# The answers, top to bottom. changeHidden is the hidden text after Change
# ("Change email")
rows:
  email:
    key: Email
    changeHidden: email
  userType:
    key: User type
    changeHidden: user type
change: Change
sendInvite: Send Invite
# The user type in the second row, for the radio chosen on the step before.
# The invitation keeps it, so it shows in the invitations table too. Read by
# app/routes/v4/cdp-migration.js
userTypes:
  basic: Basic user
  admin: Admin user
---
