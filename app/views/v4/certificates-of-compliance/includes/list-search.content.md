---
# Words on the allocation list's search panel (list-search.njk): the error
# summary title, the result count, the clear link and the results table.
# {count} is how many results, {s} adds the plural, {term} is what was typed.
# The result count holds the <strong> tag round the search term.
# Also uses shared words, which are not repeated here: "There is a problem"
# and "Not applicable" (includes/common.content.md), the results table's
# Assigned to, Actioned by and Unassigned (includes/list-table-cells.content.md)
# and the plural "s" (v4/includes/allocation/list-messages.content.md).
section: Search results and clear search link
# The CSoC search box's label, the error when nothing is typed and the line
# under no results, read by app/lib/v4/allocation-workflows.js.
searchLabel: Search by organisation name or ID
searchError: Enter an organisation name or ID
noResults: Check the spelling, or search for part of the organisation name or ID.
resultsFor: "{count} result{s} for \"<strong>{term}</strong>\"."
clearSearch: Clear search
resultsCaption: Search results
---
