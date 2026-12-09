---
# Words on bulk assign, step 1: how many pending cases each basic user gets
# (distribute-settings.njk). Shared by every allocation list. The error
# messages are read by app/lib/v4/allocation-layer.js. The search above the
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
# The signed-in admin user, last in the list of people. Also on bulk
# assign's review and the organisation view's assign picker. Read by
# app/lib/v4/allocation-layer.js
you: "{name} (you)"
# When the signed-in user has no name
unknownUser: Unknown user
errors:
  section: Error messages
  # A box with something other than a whole number in it
  notWholeNumber: "Enter a whole number of 0 or more for {name}"
  # Every box 0 or empty
  none: "Assign one or more {noun}s"
  # More than there are: {count} is how many too many
  tooMany: "You have assigned {count} too many {noun}s"
allAssigned:
  section: When every case is assigned
  heading: "All {noun}s are assigned"
  body: "There are no unassigned {noun}s to distribute."
noBasicUsers:
  section: When the team has no basic users
  heading: No basic users available
  body: "You need at least one basic user on your team before you can bulk assign {noun}s. Add a basic user, or contact your service administrator."
---
