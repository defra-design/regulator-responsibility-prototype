---
# Words on the allocation panel above the tabs
# (panel.njk): the two headline figures, the
# Assign button and the team workload table. The headline heading and the
# workload columns and caption are each list's own: the CSoC list's are in
# certificates below, read by app/lib/v4/allocation-workflows.js, and the
# registration, packaging data and approved people lists' after it, read by
# app/routes/v4/cdp-migration.js.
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
registration:
  section: The registration list's heading and team workload columns
  headlineHeading: Pending submissions
  # Read out by screen readers only
  workloadCaption: Caseload by basic user and submission status
  # The column headings after Basic user, left to right
  workloadColumns:
    queried: Queried
    pending: Pending
    granted: Granted
    refused: Refused
packagingData:
  section: The packaging data list's heading and team workload columns
  headlineHeading: Pending submissions
  # Read out by screen readers only
  workloadCaption: Caseload by basic user and submission status
  # The column headings after Basic user, left to right
  workloadColumns:
    pending: Pending
    queried: Queried
    accepted: Accepted
    rejected: Rejected
approvedPersons:
  section: The approved people list's heading and team workload columns
  headlineHeading: Pending applications
  # Read out by screen readers only
  workloadCaption: Caseload by basic user and application status
  # The column headings after Basic user, left to right
  workloadColumns:
    pending: Pending
    accepted: Accepted
    rejected: Rejected
---
