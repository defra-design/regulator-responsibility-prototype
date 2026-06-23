# MVP empty states

Reference guide to every empty state in the MVP, with screenshots. Two kinds
are covered:

- **Empty-state messages** — when a whole list, tab or section has nothing in it.
- **Empty table cells** — when a single cell in a row has no value.

Each row links to a page where you can see the state, plus a screenshot.

Last updated: 2026-06-23.

## Empty-state messages

A tab with no submissions shows a count line only (for example
**0 pending submissions**).

| Section | View it | Message | Screenshot |
| --- | --- | --- | --- |
| Certificates list — Pending tab | [Open page](/v3/certificates-of-compliance/main/certificates?showEmpty=pending#pending) | "0 pending submissions" | ![Pending tab empty state](/public/images/empty-states/pending-tab-empty.png) |
| Certificates list — Accepted tab | [Open page](/v3/certificates-of-compliance/main/certificates?showEmpty=accepted#accepted) | "0 accepted submissions" | ![Accepted tab empty state](/public/images/empty-states/accepted-tab-empty.png) |
| Certificates list — Not submitted tab | [Open page](/v3/certificates-of-compliance/main/certificates?showEmpty=not-submitted#not-submitted) | "0 not submitted" | ![Not submitted tab empty state](/public/images/empty-states/not-submitted-tab-empty.png) |
| Certificate details — Recycling obligations | [Open page](/v3/certificates-of-compliance/main/certificate-details?orgId=101411&showEmpty=materials) | "No material data available." | ![Material data empty state](/public/images/empty-states/material-data-empty.png) |
| Certificate details — Current year | [Open page](/v3/certificates-of-compliance/main/certificate-details?orgId=101411&showEmpty=submission-history) | "No data" | ![Current year empty state](/public/images/empty-states/submission-history-empty.png) |
| Certificate details — Previous years | [Open page](/v3/certificates-of-compliance/main/certificate-details?orgId=101411&showEmpty=previous-certificates) | "No data" | ![Previous years empty state](/public/images/empty-states/previous-certificates-empty.png) |

## Empty table cells

When a single cell in a table row has no value, it shows one of two tokens:

- **Not applicable** — the value is not relevant to this row.
- **No data** — the value is not available.

| Table — cell | When it shows | Token | View it | Screenshot |
| --- | --- | --- | --- | --- |
| Previous years — Date submitted | The year was not submitted, so there is no submission date | "Not applicable" | [Open page](/v3/certificates-of-compliance/main/certificate-details?orgId=100032) | ![Previous years 'Not applicable' date](/public/images/empty-states/previous-years-not-applicable.png) |
| Current year — Reason | The action has no reason (for example, an acceptance) | "Not applicable" | [Open page](/v3/certificates-of-compliance/main/certificate-details?orgId=100167) | ![Current year 'Not applicable' reason](/public/images/empty-states/submission-history-not-applicable.png) |
| Previous years — Regulation 43 | A statement year has no Regulation 43 status recorded | "Not applicable" | — | No example in the current data |
| Certificates list — Date submitted | A submitted item has no submission date | "No data" | — | No example in the current data |
