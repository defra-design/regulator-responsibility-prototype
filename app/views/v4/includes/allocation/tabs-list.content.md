---
# Words on the allocation tabs (tabs-list.njk, and list-tabs.njk on the CSoC
# list). Shared by the CSoC, registration, packaging data and approved people
# lists. adminTabs and ownWorkTabs are read by app/lib/v4/allocation-workflows.js:
# adminTabs are the admin user's tabs, ownWorkTabs the basic user's, and
# completed is the Completed tab, which both of them have.
# {noun} is what a case is called (submission or application), {Noun} the
# same with a capital letter. {n_s} adds an s when the count is not 1.
section: Allocation tabs
contents: Contents
# What a case is called when the list does not say
noun: submission
completed:
  label: Completed
  summaryText: "completed {noun}{n_s}"
  captionText: "Completed {noun}s"
  emptyText: "No completed {noun}s."
adminTabs:
  unassigned:
    label: Unassigned
    summaryText: "unassigned {noun}{n_s}"
    captionText: "Unassigned {noun}s"
    emptyText: "No unassigned {noun}s."
  mine:
    label: Assigned to me
    summaryText: "{noun}{n_s} assigned to you"
    captionText: "{Noun}s assigned to you"
    emptyText: "No {noun}s assigned to you."
  team:
    label: Assigned to others
    summaryText: "{noun}{n_s} assigned to others"
    captionText: "{Noun}s assigned to others"
    buttonObject: "{noun}s assigned to others"
    emptyText: "No {noun}s assigned to others."
ownWorkTabs:
  to-action:
    label: To action
    summaryText: "{noun}{n_s} to action"
    captionText: "Active {noun}s"
    emptyText: "No {noun}s to action."
---
