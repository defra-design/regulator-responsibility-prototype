# Packaging data allocation — two regulator personas

**Status:** Active

**Entry points:**
- `/v3/caseworking/manage-packaging-data/allocation/team-lead/submissions` — team-lead list with the allocation-first overview panel (to assign / in progress headline figures + caseworker active-caseload breakdown, with per-caseworker Assign and a Bulk assign button).
- `/v3/caseworking/manage-packaging-data/allocation/caseworker/submissions` — caseworker "Your tasks" list (own caseload split into Submissions to action / Completed submissions; allocation is managed by the team lead).
- `/v3/caseworking/manage-packaging-data/allocation/team-lead/scenario` and `/v3/caseworking/manage-packaging-data/allocation/caseworker/scenario` — "About this scenario" interstitials.

**Route file:** `app/routes/v3/manage-packaging-data-allocation.js`

## What this folder explores

Applies the CoC allocation working model (iteration 2) to the **packaging data** process. Mirrors the registration allocation feature (see `app/views/v3/manage-registration/allocation/README.md`) with the submission type changed to packaging data submissions. How allocation works between a team lead (oversight, distributes work) and a caseworker (reviews the cases assigned to them) when the work items are packaging data submissions.

| Persona | Sub-folder | Model |
|---------|------------|-------|
| **Team lead** | `team-lead/` | Oversees the queue. Bulk distribute work to caseworkers and bulk-unassign cases back into the pot. Top of list shows submission progress + allocation split by status. |
| **Caseworker** | `caseworker/` | Reviews the cases assigned to them, split into Submissions to action and Completed submissions. No self-allocation — the team lead manages allocation. Accept/reject submissions. |

## Registration allocation → packaging data allocation mapping

| Registration allocation | Packaging data allocation |
|---|---|
| Registration submission, keyed by `refNumber` | Packaging data submission, keyed by `refNumber` |
| Tabs: Assigned to me / Queried / Pending / Granted / Refused | Tabs: Assigned to me / Pending / Accepted / Rejected |
| Pending = `registrationStatus` Pending or Updated | Pending = `packagingStatus` Pending |
| Queried = waiting on the producer | (no queried concept in packaging data) |
| Granted = registration approved | Accepted = submission accepted |
| Refused = registration declined | Rejected = submission rejected |
| Grant / Refuse actions | Accept / Reject actions |
| Payment details section | Packaging data submission card (from v1 packaging-data-details) |

**Submission pool:** Records in `app/data/submissions.json` whose `typeLabel` is `Compliance scheme`, `Large producer` or `Small producer` — the only org types that submit packaging data. Registration-stage org types (`Companies House Company`, `Sole Trader`) are excluded. The producer-type sub-nav splits the view between direct producers (large + small) and compliance schemes.

**Submission period:** Shown as a `Submission period` column in the submissions table (sourced from each record's `SubmissionPeriod`), so the period is visible alongside every row.

## Persona switching

Each journey route auto-applies its persona on entry — same mechanism and same people as the registration allocation journeys:

| Persona | `currentUser.id` | Name |
|---------|------------------|------|
| `team-lead`  | `cs-tl-01` | Rachel Adams |
| `caseworker` | `cs-cw-01` | Sarah Sheridan |

## Folder structure

```
allocation/
├── team-lead/                       List + details + assign-to-caseworker picker + scenario
├── caseworker/                      List + details + scenario
├── accept-submission.njk            Accept journey (yes/no confirm, shared by both personas)
├── reject-submission.njk            Reject journey (reason, shared by both personas)
├── distribute-settings.njk          Team-lead bulk distribute (step 1, Pending only)
├── distribute-review.njk            Team-lead bulk distribute (step 2)
└── includes/
    ├── team-lead-list-body.njk          Shared body for the team-lead list page
    ├── submission-details-body.njk      Shared body for both detail pages
    ├── producer-type-sub-nav.njk        Direct producers / Compliance schemes tabs
    ├── activity.njk                     Activity timeline — system events + append-only case notes
    ├── detail-action-buttons.njk        Accept / Reject buttons (allocation flow, Pending only)
    ├── allocation-panel-block--by-status.njk  Progress + status × allocation table
    ├── caseworker-allocation-details.njk      Allocation-by-caseworker details component
    ├── search-panel.njk                 Organisation search (server-side)
    └── submissions-tabs--allocation.njk  Tabs with "Assigned to" column + checkboxes
```

## Session keys (all isolated to this folder)

| Key | Notes |
|-----|-------|
| `pd3-allocations`         | `{ refNumber: memberId }` allocation map |
| `pd3-allocation-success`  | One-time banner ({ type, count, ref, memberName }) |
| `pd3-assign-error`        | One-time validation error for assign/unassign actions |
| `pd3-proposed-allocations`| Bulk-distribute staging |
| `pd3-custom-counts` / `pd3-bulk-assign-status` | Bulk-distribute form state |
| `pd3-team-lead-pending-assignment` | Assign-to-caseworker picker staging |
| `pd3-case-comments`       | `{ refNumber: [comment, …] }` append-only log |
| `pd3-unassign-events`     | `{ refNumber: [event, …] }` for the activity timeline |
| `pd3-status-overrides`    | Accept/reject status overrides — this feature's own bag, NOT shared with the main packaging-data pages or any CoC folder |
| `pd3-accept-success` / `pd3-reject-success` | One-time flags for the accept/reject banners |
| `pd3-comment-error`       | One-time "empty note" error flag |

## Accept and reject

The allocation pages have their own accept/reject routes (under `/allocation/<persona>/...`) so the journey stays inside the allocation experience. Content is sourced from `v1/packaging-data/packaging-data-accept.njk` and `v1/packaging-data/packaging-data-reject.njk` but writes into this feature's own `pd3-status-overrides` bag — deliberately NOT the main packaging-data pages' session flags, so demoing this folder never disturbs the main packaging-data journey.

## Caseworker list page — tab structure and default sorts

| Tab | Source data | Default sort | Action button |
|---|---|---|---|
| **Assigned to me** | All my cases at any status | Status: Pending → Accepted → Rejected. Within Pending, oldest submission date first. | Team lead only: "Unassign cases" |
| **Pending** | Pending across the whole producer-type pool | Unallocated first (oldest date), then allocated (by assignee name, oldest date) | "Assign to me" |
| **Accepted** | All accepted | Submission date, oldest first | "Assign to me" |
| **Rejected** | All rejected | Submission date, oldest first | "Assign to me" |

## Bulk distribute

Packaging data has no "queried" concept, so bulk distribute operates on the **Pending** pool only. The distribute-settings page always shows the pending unallocated count.
