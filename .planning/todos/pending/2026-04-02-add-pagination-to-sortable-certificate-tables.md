---
created: 2026-04-02T13:05:00.000Z
title: Add pagination to sortable certificate tables
area: ui
files:
  - app/views/v3/mvp/coc/includes/submissions-tabs.njk
  - app/views/v3/m2/coc/includes/submissions-tabs.njk
  - app/views/v3/m3/allocation/certificates.njk
  - app/views/v3/m3/allocation/overview.njk
  - app/routes/v3/mvp-coc.js
  - app/routes/v3/m2-notifications.js
  - app/routes/v3/m3-allocation.js
---

## Problem

Certificate tables across the prototype display large datasets (163+ awaiting review, 1665 total) without pagination. All rows render on a single page, which is slow and difficult to scan. The MoJ sortable tables work client-side but pagination needs server-side support to limit rows per page.

## Solution

Add GOV.UK-style pagination using the `govukPagination` macro below each sortable table. Implementation needs:
- Route-side: accept `page` query param, slice data array (e.g. 25 per page), calculate total pages
- Template-side: render `govukPagination` component below each table with previous/next and page numbers
- Preserve current tab and search params across page navigation
- Apply to: submissions tabs (mvp, m2), m3 certificates list, m3 overview unallocated table
