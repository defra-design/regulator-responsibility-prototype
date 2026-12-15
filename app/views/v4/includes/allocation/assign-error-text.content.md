---
# Words on the message for an allocation action that had nothing selected or
# hit a case in the wrong state (assign-error-text.njk). Shown in the error
# summary and by the checkboxes on every allocation list.
# {noun} is what a case is called, {suffix} is the list's own ending.
# {a} is "a" or "an", by the first letter of {noun}.
section: Assign and unassign errors
# What a case is called when the list does not say
noun: submission
# Before a {noun} that starts with a vowel, and before any other
article:
  vowel: an
  consonant: a
empty:
  # First release: the admin user can assign to anyone, themselves included.
  assignAllUsers: "Select {a} {noun} to assign"
  assignCaseworker: "Select {a} {noun} to assign to a basic user"
  unassign: "Select {a} {noun} to unassign"
  assignToMe: "Select {a} {noun} to assign"
alreadyUnassigned:
  one: "This {noun} is already unassigned"
  many: "These {noun}s are already unassigned"
alreadyAssigned:
  one: "This {noun} is already assigned{suffix}"
  many: "These {noun}s are already assigned"
alreadyAssignedToYou:
  one: "This {noun} is already assigned to you{suffix}"
  many: "These {noun}s are already assigned to you"
mustUnassign: "You must unassign {a} {noun} before you can assign it to yourself"
# A ticked case that could not be taken, beside the cases that were (case
# management model, R06)
decided: "[Placeholder text]"
notFound: "[Placeholder text]"
---
