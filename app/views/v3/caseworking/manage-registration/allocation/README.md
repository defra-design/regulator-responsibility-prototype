# Registration allocation — two regulator personas

**Status:** Active

**Entry points:**
- `/v3/caseworking/manage-registration/allocation/team-lead/registrations` — team-lead list with the allocation-first overview panel (to assign / in progress headline figures + caseworker active-caseload breakdown, with per-caseworker Assign and a Bulk assign button).
- `/v3/caseworking/manage-registration/allocation/caseworker/registrations` — caseworker "Your tasks" list (own caseload split into Submissions to action / Completed submissions; allocation is managed by the team lead).
- `/v3/caseworking/manage-registration/allocation/team-lead/scenario` and `/v3/caseworking/manage-registration/allocation/caseworker/scenario` — "About this scenario" interstitials.

**Route file:** `app/routes/v3/manage-registration-allocation.js`

## What this folder explores

Applies the CoC allocation working model (iteration 2 — see
`app/views/v3/certificates-of-compliance/allocation/README.md`) to the
**registration** process. How allocation works between a team lead
(oversight, distributes work) and a caseworker (reviews the cases
assigned to them) when the work items are registration submissions
rather than certificates of compliance. Both personas operate against the
same dataset and the same allocation state — the difference is what they
can do.

| Persona | Sub-folder | Model |
|---------|------------|-------|
| **Team lead** | `team-lead/` | Oversees the queue. Bulk distribute work to caseworkers and bulk-unassign cases back into the pot. Top of list shows submission progress + allocation split by status. |
| **Caseworker** | `caseworker/` | Reviews the cases assigned to them, split into Submissions to action and Completed submissions. No self-allocation — the team lead manages allocation. Grant/refuse registrations. |

The devolved-nations **self-organising** and **allocate-by-preassigned-list**
journeys from the CoC allocation folder are NOT mirrored here — the
devolved-nations team only handles CoC work (`team-config.json` taskTypes),
so registration allocation is an EA team-lead/caseworker concern.

## CoC → registration mapping

| CoC allocation | Registration allocation |
|---|---|
| Certificate / statement, keyed by `orgId` | Registration submission, keyed by `refNumber` |
| Tabs: Assigned to me / Not submitted / Pending / Accepted | Tabs: Assigned to me / Queried / Pending / Granted / Refused |
| Pending = submitted + awaiting review | Pending tab = `registrationStatus` Pending or Updated (both await regulator review) |
| Not submitted = chase bucket, bulk-assignable | Queried = waiting on the producer, bulk-assignable (assign a caseworker to chase/monitor) |
| Accepted — individual assignment only | Granted — individual assignment only |
| Cancelled = history, outside the tabs | Cancelled = history, outside the tabs (still shows on "Assigned to me" if assigned) |
| Accept / Cancel actions (`mvp-coc-status-overrides`) | Grant / Refuse actions (own `mr3-reg-status-overrides` bag) — reuses the existing grant-reg / refuse-reg page content |

**Queried submissions always stay assigned** to the caseworker they were
originally assigned to — a query is raised by whoever is reviewing the case.
The seed assigns every queried submission, so the queried pool never holds
unassigned work.

The data pool is the 76 registration submissions in
`app/data/submissions.json` (Compliance scheme, Large producer, Small
producer). The Companies House / sole-trader records belong to other
explorations and are excluded. The producer-type sub-nav splits direct
producers (large + small) from compliance schemes, mirroring the CoC
pattern.

## Persona switching

Each journey route auto-applies its persona on entry — same mechanism and
same people as the CoC allocation journeys:

| Persona | `currentUser.id` | Name |
|---------|------------------|------|
| `team-lead`  | `cs-tl-01` | Rachel Adams |
| `caseworker` | `cs-cw-01` | Sarah Sheridan |

## Folder structure

```
allocation/
├── team-lead/                       List + details + assign-to-caseworker picker + scenario
├── caseworker/                      List + details + scenario
├── grant-registration.njk           Grant journey (yes/no confirm, shared by both personas)
├── refuse-registration.njk          Refuse journey (reason, shared by both personas)
├── distribute-settings.njk          Team-lead bulk distribute (step 1)
├── distribute-review.njk            Team-lead bulk distribute (step 2)
└── includes/
    ├── team-lead-list-body.njk          Shared body for the team-lead list page
    ├── registration-details-body.njk    Shared body for both detail pages
    ├── producer-type-sub-nav.njk        Direct producers / Compliance schemes tabs
    ├── activity.njk                     Activity timeline — system events + append-only case notes
    ├── detail-action-buttons.njk        Grant / Query / Refuse buttons (allocation flow)
    ├── allocation-panel-block--by-status.njk  Progress + status × allocation table
    ├── caseworker-allocation-details.njk      Allocation-by-caseworker details component
    ├── search-panel.njk                 Organisation search (server-side)
    └── registrations-tabs--allocation.njk  Tabs with "Assigned to" column + checkboxes
```

## Session keys (all isolated to this folder)

| Key | Notes |
|-----|-------|
| `mr3-allocations`         | `{ refNumber: memberId }` allocation map |
| `mr3-allocation-success`  | One-time banner ({ type, count, ref, memberName }) |
| `mr3-assign-error`        | One-time validation error for assign/unassign actions |
| `mr3-proposed-allocations`| Bulk-distribute staging |
| `mr3-custom-counts` / `mr3-bulk-assign-status` | Bulk-distribute form state |
| `mr3-team-lead-pending-assignment` | Assign-to-caseworker picker staging |
| `mr3-case-comments`       | `{ refNumber: [comment, …] }` append-only log |
| `mr3-unassign-events`     | `{ refNumber: [event, …] }` for the activity timeline |
| `mr3-reg-status-overrides`| Grant/refuse status overrides — this feature's own bag, NOT shared with the main manage-registration pages or any CoC folder |
| `mr3-grant-success` / `mr3-refuse-success` | One-time flags for the grant/refuse banners |
| `mr3-comment-error`       | One-time "empty note" error flag |

## Grant and refuse

The allocation pages have their own grant/refuse routes (under
`/allocation/<persona>/...`) so the journey stays inside the allocation
experience. They reuse the existing `grant-reg.njk` / `refuse-reg.njk`
content but write into this feature's own `mr3-reg-status-overrides` bag —
deliberately NOT the main pages' `justGrantedRef` / `justRefusedRef` flow,
so demoing this folder never disturbs the main manage-registration journey.

## Caseworker list page — tab structure and default sorts

| Tab | Source data | Default sort | Action button |
|---|---|---|---|
| **Assigned to me** | All my cases at any status | Status: Pending → Updated → Queried → Granted → Refused → Cancelled. Within Pending, oldest submission date first. | Team lead only: "Unassign cases" |
| **Queried** | Queried across the whole producer-type pool | Submission date, oldest first | "Assign to me" |
| **Pending** | Pending + Updated across the pool | Unallocated first (oldest date), then allocated (by assignee name, oldest date) | "Assign to me" |
| **Granted** | All granted | Submission date, oldest first | "Assign to me" |
| **Refused** | All refused | Submission date, oldest first | "Assign to me" |

Sort keys are computed server-side in `buildListPageData`
(`app/routes/v3/manage-registration-allocation.js`) and exposed per-row as
`reg.<tab>SortKey` so the moj-sortable-table client-side re-sort mirrors
the server order.
