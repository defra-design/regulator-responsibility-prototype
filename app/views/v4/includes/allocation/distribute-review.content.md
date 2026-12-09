---
# Words on bulk assign, step 2: check the split before it is applied
# (distribute-review.njk). Shared by every allocation list.
# Text in curly brackets marks where data goes. Do not change it:
#   {noun}   what a case is called: submission, or application on approved
#            people
#   {name}   the basic user on the row
#   {count}  how many of the numbers set can no longer be met, because
#            others assigned those cases meanwhile; {total} how many will
#            be assigned
#   {link}   the "Change the numbers" link, whose words are in
#            shortfall.link
section: Page title, back link, heading, table and button
pageTitle: Review bulk assignment – pEPR case management – GOV.UK
back: Back
# What a case is called when the list does not say
noun: submission
heading: Check what you are assigning
# The link at the end of each row. Holds hidden text, read out by screen
# readers only, naming who the row is for
change: "Change<span class=\"govuk-visually-hidden\"> {noun}s to be assigned to {name}</span>"
table:
  # Read out by screen readers only
  caption: Proposed bulk assignment
  # The column headings, left to right
  people: People
  toAssign: To assign
  # Read out by screen readers only, over the Change links
  actions: Actions
confirm: Confirm
shortfall:
  section: Warning when some cases were assigned meanwhile
  one: "{count} {noun} has been assigned to someone else since you set the numbers, so {total} will be assigned. {link} if you need to."
  many: "{count} {noun}s have been assigned to someone else since you set the numbers, so {total} will be assigned. {link} if you need to."
  link: Change the numbers
nothingToAssign:
  section: When no numbers were set
  heading: Nothing to assign yet
  body: You haven't set a case count for any basic user. Go back and choose how many cases each person should review.
  link: Back to set case counts
---
