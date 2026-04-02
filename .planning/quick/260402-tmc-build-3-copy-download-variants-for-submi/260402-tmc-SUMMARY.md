---
phase: quick
plan: 260402-tmc
subsystem: v3-mvp-coc
tags: [variants, data-transfer, clipboard, csv-export, multi-select]
dependency_graph:
  requires: [certificates--cards-submissions, getCertificatesRenderData, enrichCertificates]
  provides: [copy-button-variant, multi-select-csv-variant, clipboard-variant, export-selected-route]
  affects: [index.njk, mvp-coc.js]
tech_stack:
  added: [moj-multi-select, navigator.clipboard]
  patterns: [per-row-copy-button, checkbox-bulk-action, client-side-clipboard, server-side-csv]
key_files:
  created:
    - app/views/v3/mvp/coc/certificates--copy-button-submissions.njk
    - app/views/v3/mvp/coc/certificates--multi-select-submissions.njk
    - app/views/v3/mvp/coc/certificates--clipboard-submissions.njk
    - app/views/v3/mvp/coc/includes/submissions-tabs--copy-button.njk
    - app/views/v3/mvp/coc/includes/submissions-tabs--multi-select.njk
    - app/views/v3/mvp/coc/includes/submissions-tabs--clipboard.njk
  modified:
    - app/routes/v3/mvp-coc.js
    - app/views/index.njk
decisions:
  - Used data attributes on table rows for client-side clipboard reading rather than hidden inputs
  - Removed moj-sortable-table from multi-select variants since two data-module values conflict
metrics:
  duration: 9min
  completed: "2026-04-02T20:32:00Z"
---

# Quick Task 260402-tmc: Build 3 copy/download variants for submissions

Three data transfer variant pages for the submitted certificates tab, helping regulators copy org data into allocation spreadsheets.

## One-liner

Three submissions table variants — per-row copy button, MoJ multi-select with CSV download, and MoJ multi-select with clipboard copy as tab-separated text.

## What was built

### Variant A: Copy button (per-row)
- Small "Copy" link next to each org ID in the table
- Copies `orgName\torgId` (tab-separated) to clipboard
- Shows "Copied" feedback for 1.5 seconds
- Uses `navigator.clipboard.writeText()` inline

### Variant B: Multi-select + CSV download
- MoJ multi-select checkboxes with select-all header
- Conditional "Download selected (CSV)" button appears when rows are checked
- POSTs selected org IDs to server, which filters `enrichCertificates` and returns CSV
- CSV includes: Organisation name, Organisation ID, Type, Obligation, Submission date
- CSV escape function prevents formula injection

### Variant C: Multi-select + Copy to clipboard
- Same MoJ multi-select checkboxes as Variant B
- "Copy selected to clipboard" button instead of CSV download
- Reads data attributes from checked rows, builds tab-separated text with header row
- Copies via `navigator.clipboard.writeText()` with "Copied!" feedback

### Routes added
- `GET /mvp/coc/certificates--copy-button-submissions`
- `GET /mvp/coc/certificates--multi-select-submissions`
- `GET /mvp/coc/certificates--clipboard-submissions`
- `POST /mvp/coc/export-selected` (CSV generation for Variant B)

### Index page
- "Data transfer variants (3)" details component added between Portfolio list and Archived variants sections

## Commits

| # | Hash | Message | Files |
|---|------|---------|-------|
| 1 | 16f8fe5 | feat(quick-260402-tmc): add 3 data transfer variant templates | 6 created |
| 2 | 20f1310 | feat(quick-260402-tmc): add routes and index links for data transfer variants | 2 modified |

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED
