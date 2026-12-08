---
# Words on the organisation summary under the heading, on the packaging data
# details page and its Submission history page (organisation-summary.njk).
# Text in curly brackets marks where data goes. Do not change it:
#   {link}  the "log in to Power BI" link, whose words are in packagingDataLink
section: Organisation summary
# The row names, top to bottom
rows:
  organisationType: Organisation type
  organisationId: Organisation ID
  # Not on the Submission history page, and not when "Showing previous
  # submissions on the current submission" is ticked
  packagingData: Packaging data
# Where a value is missing
notProvided: Not provided
# The Packaging data row
packagingData: "To view a summary of the packaging data and any previous submissions, {link}."
packagingDataLink: log in to Power BI

# ── START feature flag: Filtering submissions by area ──
# Feature flag only: these words show only when "Filtering submissions by
# area" is ticked in the home page's feature flags (a21-area-filter), for the
# admin user.
areaFlag:
  section: "Feature flag only: Filtering submissions by area"
  # The row after Organisation ID
  area: Area
# ── END feature flag: Filtering submissions by area ──

# ── START feature flag: Showing previous submissions on the current submission ──
# Feature flag only: these words show only when "Showing previous submissions
# on the current submission" is ticked in the home page's feature flags
# (a21-previous-submissions). They take the place of the Packaging data row.
# Not on the Submission history page.
historyFlag:
  section: "Feature flag only: Showing previous submissions on the current submission"
  rowName: Submission history
  link: View submission history (opens in new tab)
  powerBiRowName: Power BI
  powerBiLink: View (opens in new tab)
# ── END feature flag: Showing previous submissions on the current submission ──
---
