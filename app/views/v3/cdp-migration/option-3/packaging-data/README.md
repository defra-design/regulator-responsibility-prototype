# packaging-data

Part of the `cdp-migration/option-3/` end-to-end journey — see
`app/views/v3/cdp-migration/option-3/README.md`.

**Status:** Active.

**Entry points:**
- `/v3/cdp-migration/option-3/packaging-data/admin-user/submissions` — admin list:
  allocation-first overview (To assign / Assigned + Team workload), search,
  producer-type sub-nav, status tabs with multi-select assign.
- `/v3/cdp-migration/option-3/packaging-data/basic-user/submissions` — basic user
  "Your tasks": their own caseload split into to-action and completed.
- `/v3/cdp-migration/option-3/packaging-data/admin-user/scenario` — what each role can do.

**Route file:** `app/routes/v3/cdp-packaging-data.js`

## What is in this folder

Almost nothing, and that is the point. The pages are
`app/views/v3/includes/allocation/` — the same list body, table, search panel,
sub-nav, allocation panel, activity timeline and detail page the certificates,
registration and approved-persons journeys render. These four files only name
the shared body and set the journey's own base path.

| Where | What it holds |
|-------|---------------|
| `app/lib/allocation-workflows.js` (`packagingData`) | columns, tabs, headings, status vocabulary |
| `app/lib/allocation-journey.js` | the allocation model and every route |
| `app/routes/v3/cdp-packaging-data.js` | the data adapter and this workflow's wording |

## Data

`app/data/submissions.json` — the same records the v1 packaging data list shows,
read through their packaging fields (`packagingStatus`, `SubmissionPeriod`)
rather than their registration ones. Keyed by `refNumber`, which is unique per
submission.

Only organisations classified as a small producer, large producer or compliance
scheme are in the pool. A record carrying a registration-stage org type
("Companies House Company", "Sole Trader") describes how the organisation was
identified at registration, not a packaging-data classification.

**Statuses:** Pending, Accepted, Rejected. Only Pending is open to a decision.

## Session keys

All `cdp-pd-*`, isolated from every other allocation feature — including the
earlier packaging-data exploration under `caseworking/manage-packaging-data/`,
which keeps its own `pd3-*` keys and is untouched.
