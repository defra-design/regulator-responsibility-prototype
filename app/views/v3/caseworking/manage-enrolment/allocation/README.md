# Enrolment allocation — two regulator personas

**Status:** Active

**Entry points:**
- `/v3/caseworking/manage-enrolment/allocation/team-lead/applications` — team-lead list with the allocation-first overview panel (to assign / in progress headline figures + caseworker active-caseload breakdown, with per-caseworker Assign and a Bulk assign button).
- `/v3/caseworking/manage-enrolment/allocation/caseworker/applications` — caseworker "Your tasks" list (own caseload split into Applications to action / Completed applications; allocation is managed by the team lead).
- `/v3/caseworking/manage-enrolment/allocation/team-lead/scenario` and `/v3/caseworking/manage-enrolment/allocation/caseworker/scenario` — "About this scenario" interstitials.

**Route file:** `app/routes/v3/manage-enrolment-allocation.js`

## What this folder explores

Applies the CoC allocation working model (iteration 2) to **enrolment** — approving the approved and delegated person applications on an account. Mirrors the registration and packaging data allocation features (see their READMEs under `manage-registration/allocation` and `manage-packaging-data/allocation`) with the work item changed to person applications. The list and detail content is carried verbatim from the v1 `approved-person-applications` pages — the allocation framework is only the wrapper.

| Persona | Sub-folder | Model |
|---------|------------|-------|
| **Team lead** | `team-lead/` | Oversees the queue. Bulk distribute work to caseworkers and bulk-unassign cases back into the pot. Top of list shows the allocation-first overview. |
| **Caseworker** | `caseworker/` | Reviews the cases assigned to them, split into Applications to action and Completed applications. No self-allocation — the team lead manages allocation. Accept/reject applications. |

## Packaging data allocation → enrolment allocation mapping

| Packaging data allocation | Enrolment allocation |
|---|---|
| Packaging data submission, keyed by `refNumber` | Person application, keyed by the person's `id` (e.g. `app-1000`) |
| Tabs: Assigned to me / Pending / Accepted / Rejected | Same |
| Pending = `packagingStatus` Pending | Pending = `applicationStatus` Pending |
| Producer-type sub-nav (Direct producers / Compliance schemes) | Application-type sub-nav (Approved people / Delegated people) |
| Accept via yes/no confirm page | Accept posts directly from the details page (matching v1 — no confirm step) |
| Reject page with reason textarea | Reject page reusing the v1 `reject-person-details` character-count content verbatim (reason optional, as in v1) |

**Application pool:** every `Approved person` and `Delegated person` entry in the `persons[]` arrays of `app/data/submissions.json`, flattened one row per person — the same population and field mapping as the v1 approved-person-applications routes. `Admin user` / `Basic user` person records are excluded. `applicationStatus` on each person record (Pending/Accepted) drives the tabs; Rejected only exists via session overrides.

## Persona switching

Each journey route auto-applies its persona on entry — same mechanism and same people as the other allocation journeys:

| Persona | `currentUser.id` | Name |
|---------|------------------|------|
| `team-lead`  | `cs-tl-01` | Rachel Adams |
| `caseworker` | `cs-cw-01` | Sarah Sheridan |

## Folder structure

```
allocation/
├── team-lead/                       List + details + assign-to-caseworker picker + assign-count + scenario
├── caseworker/                      List + details + scenario
├── reject-application.njk           Reject journey (v1 content, shared by both personas)
├── distribute-settings.njk          Team-lead bulk distribute (step 1, Pending only)
├── distribute-review.njk            Team-lead bulk distribute (step 2)
└── includes/
    ├── team-lead-list-body.njk          Shared body for the team-lead list page
    ├── application-details-body.njk     Shared body for both detail pages (v1 content verbatim)
    ├── application-type-sub-nav.njk     Approved people / Delegated people tabs
    ├── activity.njk                     Activity timeline — system events + append-only case notes
    ├── allocation-panel-block--allocation-first.njk  To assign / in progress + caseworker breakdown
    ├── allocation-panel-block--by-status.njk  Progress + status × allocation table (alternative)
    ├── caseworker-allocation-details.njk      Allocation-by-caseworker details component
    ├── search-panel.njk                 Organisation search (server-side)
    └── applications-tabs--allocation.njk  Tabs with "Assigned to" column + checkboxes
```

## Session keys (all isolated to this folder)

| Key | Notes |
|-----|-------|
| `ap3-allocations`         | `{ personId: memberId }` allocation map |
| `ap3-allocation-success`  | One-time banner ({ type, count, memberName }) |
| `ap3-assign-error`        | One-time validation error for assign/unassign actions |
| `ap3-proposed-allocations`| Bulk-distribute staging |
| `ap3-custom-counts` / `ap3-bulk-assign-status` | Bulk-distribute form state |
| `ap3-team-lead-pending-assignment` | Assign-to-caseworker picker staging |
| `ap3-case-comments`       | `{ personId: [comment, …] }` append-only log |
| `ap3-unassign-events`     | `{ personId: [event, …] }` for the activity timeline |
| `ap3-status-overrides`    | Accept/reject status overrides — this feature's own bag, NOT shared with the v1 approved-person-applications pages or any other allocation folder |
| `ap3-accept-success` / `ap3-reject-success` | One-time flags for the accept/reject banners |
| `ap3-comment-error`       | One-time "empty note" error flag |

## Accept and reject

The allocation pages have their own accept/reject routes (under `/allocation/<persona>/...`) so the journey stays inside the allocation experience. Accept posts directly from the details page (no confirm step) and Reject goes via the reject page — both matching the v1 approved-person-applications behaviour and content, but writing into this feature's own `ap3-status-overrides` bag so demoing this folder never disturbs the v1 journey.

## Caseworker list page — tab structure and default sorts

| Tab | Source data | Default sort | Action button |
|---|---|---|---|
| **Assigned to me** | All my cases at any status | Status: Pending → Accepted → Rejected. Within Pending, oldest application date first. | Team lead only: "Unassign cases" |
| **Pending** | Pending across the whole application-type pool | Unallocated first (oldest date), then allocated (by assignee name, oldest date) | "Assign to me" |
| **Accepted** | All accepted | Application date, oldest first | "Assign to me" |
| **Rejected** | All rejected | Application date, oldest first | "Assign to me" |

## Bulk distribute

Enrolment has no "queried" concept, so bulk distribute operates on the **Pending** pool only. The distribute-settings page always shows the pending unallocated count.
