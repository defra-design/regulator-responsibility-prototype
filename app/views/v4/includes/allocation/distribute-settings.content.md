---
# Words on bulk assign, step 1: how many pending cases each basic user gets
# (distribute-settings.njk). Shared by every allocation list. The error
# messages come from app/lib/v4/allocation-layer.js. The search above the
# table is in people-search.content.md, apart from its label, which is here.
# Text in curly brackets marks where data goes. Do not change it:
#   {noun}   what a case is called: submission, or application on approved
#            people; {Noun} is the same with a capital letter
#   {count}  how many are left to assign, {total} how many there are
#   {name}   the basic user on the row
section: Page title, back link, heading, table and button
# Before the browser tab title when the page shows an error
errorPrefix: "Error: "
pageTitle: "Assign {noun}s – pEPR case management – GOV.UK"
back: Back
# What a case is called when the list does not say
noun: submission
errorSummaryTitle: There is a problem
heading: "Assign {noun}s"
# Changes as the numbers are typed. Holds the <strong> tag round the number
counter: "<strong>{count}</strong> of {total} to assign"
# Read out by screen readers only, before an error message
errorHidden: "Error:"
searchLabel: Search by person's name
table:
  # Read out by screen readers only
  caption: "Assign {noun}s"
  # The column headings, left to right
  people: People
  workload: Workload
  toAssign: To assign
  # Read out by screen readers only, for each row's box
  inputLabel: "{Noun}s to assign to {name}"
continue: Continue
allAssigned:
  section: When every case is assigned
  heading: "All {noun}s are assigned"
  body: "There are no unassigned {noun}s to distribute."
noBasicUsers:
  section: When the team has no basic users
  heading: No basic users available
  body: "You need at least one basic user on your team before you can bulk assign {noun}s. Add a basic user, or contact your service administrator."
---
