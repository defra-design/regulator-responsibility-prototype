---
# Words on the allocation panel above the tabs
# (allocation-panel--allocation-first.njk): the two headline figures, the
# Assign button and the team workload table. The headline heading and the
# workload columns and caption come from the workflow's own settings in
# app/lib/v4/allocation-workflows.js.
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
---
