---
# Words on the allocation panel above the tabs
# (panel.njk): the two headline figures, the
# Assign button and the team workload table. The headline heading and the
# workload columns and caption are each list's own: the CSoC list's are in
# certificates below, read by app/lib/v4/allocation-workflows.js.
# {name} is the basic user the row is about.
section: Allocation panel and team workload
toAssign: To assign
assigned: Assigned
assign: Assign
workloadHeading: Team workload
columns:
  basicUser: Basic user
  action: Action
# The link carries hidden text naming the person it assigns to.
assignTo: "Assign<span class=\"govuk-visually-hidden\"> to {name}</span>"
rows:
  assignedToMe: Assigned to me
  total: Total
certificates:
  section: The CSoC list's heading and team workload columns
  headlineHeading: Pending submissions
  # Read out by screen readers only
  workloadCaption: Caseload by basic user and submission status
  # The column headings after Basic user, left to right
  workloadColumns:
    pending: Assigned
    accepted: Completed
---
