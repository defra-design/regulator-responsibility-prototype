---
# Words inside the defra-internal-frontend package's components on v4 pages:
# the search button, the page links under a list, the language switcher and
# the No data status tag. The package asks for each by its name, read by
# app/lib/defra-internal-frontend.js; v3 keeps its own copy there.
# The submission status tags are in
# v4/certificates-of-compliance/includes/status-tags.content.md.
# {page} is the page number.
section: Search, page links and language switcher
common:
  search: Search
  languageSwitcher:
    english: English
    welsh: Cymraeg
    label: "[Label]"
compliance:
  components:
    statusTag:
      noData: No data
    pagination:
      previous: Previous
      next: Next
      pageAriaLabel: "Page {page}"
      navAriaLabel: Results pages
---
