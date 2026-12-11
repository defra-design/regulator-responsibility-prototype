---
# Words that allocation adds to the registration, packaging data and
# approved persons tables (table-cells.njk): the buttons above a tab's
# table, the select boxes, and the Status and Assigned to columns.
# Text in curly brackets marks where data goes. Do not change it:
#   {hidden}  the words read out by screen readers only, in buttons.hidden
#   {rows}    which rows a button acts on: the tab's caption in lower case,
#             or buttons.mine on "Assigned to me"
#   {nouns}   what cases are called: submissions, or applications on
#             approved people
#   {Noun}    what a case is called, with a capital letter
#   {label}   the organisation or person on the row
section: Buttons, select boxes and allocation columns
buttons:
  assign: "Assign{hidden}"
  assignToMe: "Assign to me{hidden}"
  unassign: "Unassign{hidden}"
  # Read out by screen readers only, after the button's words
  hidden: " selected {rows}"
  mine: "{nouns} assigned to you"
  # What cases are called when the list does not say
  nouns: submissions
# Read out by screen readers only, before the error message by the boxes
errorHidden: "Error:"
# Read out by screen readers only
selectAll: Select all
select: "Select {label}"
columns:
  status: "{Noun} status"
  # What a case is called when the list does not say
  noun: submission
  assignedTo: Assigned to
  # On the Completed tab
  actionedBy: Actioned by
# In the Assigned to column, and the search results' Assigned to column
# A decision no person made, or a cancelled registration
notApplicable: Not applicable
unassigned: Unassigned
---
