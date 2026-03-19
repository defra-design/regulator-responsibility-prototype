---
created: 2026-03-19T20:13:26.756Z
title: Add CSV export to CoC portfolio view
area: ui
files:
  - app/views/v3/certificates-of-compliance/certificates-of-compliance.njk
  - app/routes/v3/certificates-of-compliance.js
  - app/docs/COC_REQUIREMENTS.md:R18
---

## Problem

R18 requires regulators to extract CoC data for chasing, reporting, and audit. The portfolio view with filters lets regulators triage on-screen, but there is no way to download or export the filtered data. This replaces the NPWD Excel extract previously used for chasing. The requirements doc notes this could be delivered "within RPD, via Power BI, or both" — the solution is not decided.

Key data regulators need to extract:
- Contact details for each organisation (for chasing)
- Submission status (draft / submitted / not submitted)
- Obligation status (met / not met)
- Key dates (submission date, review date)
- Registration type (direct producer / compliance scheme)

## Solution

Design exploration: add an export button to the portfolio view that downloads a CSV of the currently filtered list. The export should respect active filters so regulators can extract targeted lists (e.g., all not-submitted direct producers). Consider placement near the filter controls or results count.
