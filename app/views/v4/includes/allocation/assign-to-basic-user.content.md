---
# Words on the page that picks the basic user for the selected cases
# (assign-to-basic-user.njk). The error message comes from the route that
# shows the page. The search above the people is in
# people-search.content.md, apart from its label, which is here.
# Text in curly brackets marks where data goes. Do not change it:
#   {count}  how many: the cases a basic user already has, or the cases
#            selected; {s} adds the plural
section: Page title, back link, question, selected cases and buttons
# Before the browser tab title when the page shows an error
errorPrefix: "Error: "
pageTitle: Assign to basic user — Admin user — pEPR – GOV.UK
back: Back
errorSummaryTitle: There is a problem
# Under each basic user's name
caseCount: "{count} submission{s}"
plural: s
searchLabel: Search by basic user name
legend:
  one: Who do you want to assign this submission to?
  many: "Who do you want to assign these {count} submissions to?"
# Opens a table of the cases selected
viewSelected: "View the {count} submission{s} you're assigning"
selected:
  # Read out by screen readers only
  caption: Selected submissions
  # The column headings, when the list does not give its own
  name: Organisation name
  id: Organisation ID
# The column headings each list gives its own, read by
# app/routes/v4/cdp-migration.js
lists:
  section: Each list's column headings for the selected cases
  registration:
    name: Organisation name
    id: Reference number
  packagingData:
    name: Organisation name
    id: Organisation ID
  approvedPersons:
    name: Organisation
    id: Organisation ID
confirm: Confirm
cancel: Cancel
noBasicUsers:
  section: When the team has no basic users
  heading: Assign to basic user
  body: There are no basic users available. Add a basic user or contact your service administrator.
  link: Return to submissions
---
