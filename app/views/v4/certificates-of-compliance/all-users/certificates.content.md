---
# Words on the admin user's list of certificates and statements of compliance
# (all-users/certificates.njk; the exploration admin user shows it too). Most of the list's own words are in the shared
# list files; the words below are the ones this page adds.
# Also uses the shared words in includes/common.content.md: "Error: ", Back to
# home, and the deadline notice.
# Text in curly brackets, such as {year}, marks where data goes. {n_s} is
# filled in later with "s" when there is more than one.
section: Page title
pageTitle: Certificates and statements of compliance — Admin user — pEPR – GOV.UK
# First release: everyone has the same access, so the title names no role
pageTitleFirstRelease: Certificates and statements of compliance — pEPR – GOV.UK
# ── START feature flag: Re-introduce the cancelled tab for CSoC ──
# Feature flag only: these words show only when "Re-introduce the cancelled
# tab for CSoC" is ticked in the home page's feature flags (a21-cancelled-tab).
# Only the words the flag adds are here. The tab names come from other files:
# Cancelled and Accepted from the status tags (includes/status-tags.content.md),
# Assigned from the allocation panel (v4/includes/allocation/panel.content.md),
# and the Assigned to me and Assigned to others tables from the normal tabs
# (v4/includes/allocation/tabs-list.content.md).
cancelledTabFlag:
  section: "Feature flag only: Re-introduce the cancelled tab for CSoC"
  assignedTab:
    summaryText: "assigned submission{n_s}"
  acceptedTab:
    summaryText: "accepted submission{n_s}"
    caption: Accepted submissions
    empty: No accepted submissions.
# ── END feature flag: Re-introduce the cancelled tab for CSoC ──
---
