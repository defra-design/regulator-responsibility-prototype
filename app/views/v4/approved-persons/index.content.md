---
# Words on the approved person applications list (index.njk), for the admin
# user and the basic user. The tabs and their table are in
# includes/applications-tabs.content.md.
# Text in curly brackets marks where data goes. Do not change it:
#   {orgName}        the organisation's name
#   {regulatorName}  the regulator it was transferred to
section: Page title, headings and back link
pageTitle: "[Heading] – pEPR – GOV.UK"
backToHome: Back to home
heading: "[Heading]"
# Under the heading, on every tab but Completed: everything not auto
# accepted needs verifying by hand
verifyManually: "[Placeholder text]"
# Above the tabs
tabsHeading: Applications
# What a case is called in the shared allocation words ({noun}), such as
# "Unassigned applications". Read by app/routes/v4/cdp-migration.js
noun: application

banners:
  section: Banner after a transfer
  # Once, after the regulator transfers an organisation
  transferred: "You’ve transferred {orgName} to the {regulatorName}"
---
