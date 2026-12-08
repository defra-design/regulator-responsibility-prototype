---
# Words on the admin user's list of certificates and statements of compliance
# (admin-user/certificates.njk). Most of the list's own words are in the shared
# list files; the words below are the ones this page adds.
# Text in curly brackets, such as {year}, marks where data goes. {n_s} is
# filled in later with "s" when there is more than one.
section: Page title and deadline notice
errorPrefix: "Error: "
pageTitle: Certificates and statements of compliance — Admin user — pEPR – GOV.UK
back: Back to home
deadlineNotice: The submission deadline of 31 January 2027 has passed.
# ── START feature flag: Re-introduce the cancelled tab for CSoC ──
# Feature flag only: these words show only when "Re-introduce the cancelled
# tab for CSoC" is ticked in the home page's feature flags (a21-cancelled-tab).
cancelledTabFlag:
  section: "Feature flag only: Re-introduce the cancelled tab for CSoC"
  cancelledTab:
    label: Cancelled
  assignedTab:
    label: Assigned
    summaryText: "assigned submission{n_s}"
  acceptedTab:
    label: Accepted
    summaryText: "accepted submission{n_s}"
    caption: Accepted submissions
    empty: No accepted submissions.
  assignedToMe:
    heading: Assigned to me
    buttonObject: submissions assigned to you
    empty: You have no submissions assigned to you.
  assignedToOthers:
    heading: Assigned to others
    buttonObject: submissions assigned to others
    empty: No submissions assigned to others.
# ── END feature flag: Re-introduce the cancelled tab for CSoC ──
---
