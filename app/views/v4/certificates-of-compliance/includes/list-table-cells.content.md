---
# Words inside the allocation tables' cells and headers (list-table-cells.njk).
# Used by the list tabs and the search results on every list that renders the
# shared table. columns are the CSoC list's column headings, read by
# app/lib/v4/allocation-workflows.js, as are tags (the Met, Not met,
# Compliant and Not compliant tags) and noData (a cell with nothing in it).
# {name} is the organisation or person on the row.
section: Table cells and select boxes
noData: No data
dash: "—"
unassigned: Unassigned
selectAll: Select all
selectRow: "Select {name}"
columns:
  organisationName: Organisation name
  organisationId: Organisation ID
  recyclingObligations: Recycling obligations
  percentageMet: Percentage met
  regulation43: Regulation 43
  dateSubmitted: Date submitted
  submissionStatus: Submission status
  assignedTo: Assigned to
  actionedBy: Actioned by
tags:
  met: Met
  notMet: Not met
  compliant: Compliant
  notCompliant: Not compliant
---
