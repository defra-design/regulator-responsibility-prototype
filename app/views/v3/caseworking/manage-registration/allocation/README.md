# Registration allocation — two regulator personas

**Status:** Active

**Entry points:**
- `/v3/caseworking/manage-registration/allocation/admin-user/registrations` — admin user list with the allocation-first overview panel (to assign / assigned headline figures + the Team workload table, with per-person Assign and a bulk Assign button).
- `/v3/caseworking/manage-registration/allocation/basic-user/registrations` — basic user "Your tasks" list (own caseload split into To action / Completed; allocation is managed by the admin user).
- `/v3/caseworking/manage-registration/allocation/admin-user/scenario` and `/v3/caseworking/manage-registration/allocation/basic-user/scenario` — "About this scenario" interstitials.

**Route file:** `app/routes/v3/manage-registration-allocation.js`

## What this folder explores

Applies the CoC allocation working model (iteration 2 — see
`app/views/v3/certificates-of-compliance/allocation/README.md`) to the
**registration** process. How allocation works between an admin user
(oversight, distributes work) and a basic user (reviews the cases
assigned to them) when the work items are registration submissions
rather than certificates of compliance. Both personas operate against the
same dataset and the same allocation state — the difference is what they
can do.

| Persona | Sub-folder | Model |
|---------|------------|-------|
| **Admin user** | `admin-user/` | Oversees the queue. Bulk distribute work to basic users and bulk-unassign cases back into the pot. Top of list shows the allocation-first overview and the Team workload table. |
| **Basic user** | `basic-user/` | Reviews the cases assigned to them, split into To action and Completed. No self-allocation — the admin user manages allocation. Grant/refuse registrations. |

The devolved-nations **self-organising** and **allocate-by-preassigned-list**
journeys from the CoC allocation folder are NOT mirrored here — the
devolved-nations team only handles CoC work (`team-config.json` taskTypes),
so registration allocation is an EA admin/basic concern.

## Shared components

This journey renders the shared allocation set at
`app/views/v3/includes/allocation/` — the same pages the certificates,
packaging data and approved persons lists render. What makes this
registration is declared in `app/lib/allocation-workflows.js`
(`caseworkingRegistration`): the columns, the tabs, the headings, the
workload columns and the grant/refuse wording. Nothing about the list is
built in this folder.

What stays local is the **detail page**, because a registration case has a
Payment details section and a Compare data link that the shared detail body
has no slot for. It renders the shared activity timeline inside its own body.

| Piece | Where it comes from |
|---|---|
| List page, tabs, search, sub-nav, allocation panel | `v3/includes/allocation/` (shared) |
| Assign picker, assign-by-count, bulk distribute | `v3/includes/allocation/` (shared) |
| Grant / refuse screens | `v3/includes/allocation/action-confirm.njk` and `action-reason.njk`, with this journey's wording from its config |
| Activity timeline | `v3/includes/allocation/activity.njk` (shared) |
| Detail body, payment details, detail action buttons | this folder |

## CoC → registration mapping

| CoC allocation | Registration allocation |
|---|---|
| Certificate / statement, keyed by `orgId` | Registration submission, keyed by `refNumber` |
| Tabs: Assigned to me / Not submitted / Pending / Accepted | Tabs: Assigned to me / Queried / Pending / Granted / Refused |
| Pending = submitted + awaiting review | Pending tab = `registrationStatus` Pending (awaiting regulator review) |
| Not submitted = chase bucket, bulk-assignable | Queried = waiting on the producer, bulk-assignable (assign a basic user to chase/monitor) |
| Accepted — individual assignment only | Granted — individual assignment only |
| Cancelled = history, outside the tabs | Cancelled = history, outside the tabs (still shows on "Assigned to me" if assigned) |
| Accept / Cancel actions (`mvp-coc-status-overrides`) | Grant / Refuse actions (shared `registration-status-overrides`, `app/lib/state/decisions.js`) |

**Queried submissions always stay assigned** to the basic user they were
originally assigned to — a query is raised by whoever is reviewing the case.
The seed assigns every queried submission, so the queried pool never holds
unassigned work.

The data pool is the registration submissions in
`app/data/submissions.json` (Compliance scheme, Large producer, Small
producer), built by `app/lib/data/registrations.js`, the same rows CDP
migration option 2 lists. The Companies House / sole-trader records belong
to other explorations and are excluded. Every submission is its own row: a
scheme's large and small registrations are separate submissions in separate
windows. The sub-nav has option 2's four lanes — Direct producers: Large,
Direct producers: Small, Compliance schemes: Large, Compliance schemes:
Small (decided 16 Oct 2026).

## Persona switching

Each journey route auto-applies its persona on entry — same mechanism and
same people as the CoC allocation journeys. The internal `role` values stay
`team-lead` / `caseworker`, because `team-config.json` and `lib/rbac.js` look
members up by them; only the URLs and the labels say admin and basic user.

| Persona | `currentUser.id` | Name | Role label |
|---------|------------------|------|------------|
| `admin-user` | `cs-tl-01` | Rachel Adams | Admin user |
| `basic-user` | `cs-cw-01` | Sarah Sheridan | Basic user |

## Folder structure

```
allocation/
├── admin-user/                      List + details + scenario
├── basic-user/                      List + details + scenario
└── includes/
    ├── registration-details-body.njk    Shared body for both detail pages
    ├── payment-details-list.njk         Payment details section
    └── detail-action-buttons.njk        Grant / Query / Refuse buttons
```

## Session keys (all isolated to this folder)

| Key | Notes |
|-----|-------|
| `mr3-allocations`         | `{ refNumber: memberId }` allocation map |
| `mr3-allocation-success`  | One-time banner ({ type, count, ref, memberName }) |
| `mr3-assign-error`        | One-time validation error for assign/unassign actions |
| `mr3-proposed-allocations`| Bulk-distribute staging |
| `mr3-custom-counts` / `mr3-bulk-assign-status` | Bulk-distribute form state |
| `mr3-team-lead-pending-assignment` | Assign picker staging |
| `mr3-case-comments`       | `{ refNumber: [comment, …] }` append-only log |
| `mr3-unassign-events`     | `{ refNumber: [event, …] }` for the activity timeline |
| `registration-status-overrides` | Grant/refuse decisions, keyed by refNumber — shared with CDP migration options 2 and 2.1 and the registration details explorations (`app/lib/state/decisions.js`) |
| `mr3-grant-success` / `mr3-refuse-success` | One-time flags for the grant/refuse banners |
| `mr3-comment-error`       | One-time "empty note" error flag |

## Grant and refuse

The allocation pages have their own grant/refuse routes (under
`/allocation/<persona>/...`) so the journey stays inside the allocation
experience. They render the shared confirm and reason screens with this
journey's own wording, and write into the shared registration decision
store (`registration-status-overrides`, `app/lib/state/decisions.js`), so a
decision here shows in CDP migration options 2 and 2.1 and the other way
round (decided 16 Oct 2026).

**Query registration** is a button with no journey behind it yet. It is
declared as an inert action so it keeps its place between Grant and Refuse.

## List page — tab structure and default sorts

| Tab | Source data | Default sort | Action button |
|---|---|---|---|
| **Assigned to me** | All my cases at any status | Status: Pending → Queried → Granted → Refused → Cancelled. Within Pending, oldest submission date first. | Admin user only: "Unassign" |
| **Queried** | Queried across the whole producer-type pool | Submission date, oldest first | "Assign to me" |
| **Pending** | Pending across the pool | Unallocated first (oldest date), then allocated (by assignee name, oldest date) | "Assign to me" |
| **Granted** | All granted | Submission date, oldest first | "Assign to me" |
| **Refused** | All refused | Submission date, oldest first | "Assign to me" |

Sort keys are computed server-side by the shared list view
(`app/lib/allocation-list-view.js`) from the tab's declared `sortColumn` and
`sortField`, and exposed per-row so the moj-sortable-table client-side
re-sort mirrors the server order.
