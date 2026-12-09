---
# Words on the page that assigns a number of pending cases to one basic user
# (assign-count.njk), reached from the Assign link in the Team workload
# table. Shared by every allocation list. The error message comes from
# app/lib/v4/allocation-layer.js.
# Text in curly brackets marks where data goes. Do not change it:
#   {noun}        what a case is called: submission, or application on
#                 approved people; {Noun} is the same with a capital letter
#   {memberName}  the basic user the cases go to
#   {count}       how many are left to assign, {total} how many there are
#   {max}         how many can be assigned, {current} how many the basic
#                 user already has
section: Page title, back link, heading, question and buttons
# Before the browser tab title when the page shows an error
errorPrefix: "Error: "
pageTitle: "Assign {noun}s — Admin user — pEPR – GOV.UK"
back: Back
# What a case is called when the list does not say
noun: submission
errorSummaryTitle: There is a problem
heading: "Assign pending {noun}s to {memberName}"
# Changes as the number is typed. Holds the <strong> tag round the number
counter: "<strong>{count}</strong> of {total} left to assign"
label: "{Noun}s to assign"
hint: "You can assign up to {max}. {memberName} currently has {current} {noun}s."
button: "Assign {noun}s"
cancel: Cancel
---
