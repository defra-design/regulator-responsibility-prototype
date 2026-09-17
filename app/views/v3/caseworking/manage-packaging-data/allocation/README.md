# Packaging data allocation — two regulator personas

**Status:** Active

**Entry points:**
- `/v3/caseworking/manage-packaging-data/allocation/admin-user/submissions` — admin user list with the allocation-first overview panel (to assign / assigned headline figures + the Team workload table, with per-person Assign and a bulk Assign button).
- `/v3/caseworking/manage-packaging-data/allocation/basic-user/submissions` — basic user "Your tasks" list (own caseload split into Submissions to action / Completed submissions; allocation is managed by the admin user).
- `/v3/caseworking/manage-packaging-data/allocation/admin-user/scenario` and `/v3/caseworking/manage-packaging-data/allocation/basic-user/scenario` — "About this scenario" interstitials.

**Route file:** `app/routes/v3/manage-packaging-data-allocation.js`

## What this folder explores

Applies the CoC allocation working model (iteration 2) to the **packaging
data** process. Mirrors the registration allocation feature with the
submission type changed to packaging data submissions: how allocation works
between an admin user (oversight, distributes work) and a basic user (reviews
the cases assigned to them).

| Persona | Sub-folder | Model |
|---------|------------|-------|
| **Admin user** | `admin-user/` | Oversees the queue. Bulk distribute work to basic users and bulk-unassign cases back into the pot. Top of list shows the allocation-first overview and the Team workload table. |
| **Basic user** | `basic-user/` | Reviews the cases assigned to them, split into Submissions to action and Completed submissions. No self-allocation. Accept/reject submissions. |

## Shared components

This journey renders the shared allocation set at
`app/views/v3/includes/allocation/` — the same pages the certificates,
registration and approved persons lists render. What makes this packaging data
is declared in `app/lib/allocation-workflows.js`
(`caseworkingPackagingData`): the columns, the tabs, the headings, the workload
columns and the accept/reject wording.

What stays local is the **detail page**, because a packaging case has a
Compare data link and a packaging-data file row that the shared detail body has
no slot for. It renders the shared activity timeline inside its own body.

| Piece | Where it comes from |
|---|---|
| List page, tabs, search, sub-nav, allocation panel | `v3/includes/allocation/` (shared) |
| Assign picker, assign-by-count, bulk distribute | `v3/includes/allocation/` (shared) |
| Accept / reject screens | `v3/includes/allocation/action-confirm.njk` and `action-reason.njk`, with this journey's wording from its config |
| Activity timeline | `v3/includes/allocation/activity.njk` (shared) |
| Detail body, detail action buttons | this folder |

## Registration → packaging data mapping

| Registration allocation | Packaging data allocation |
|---|---|
| Registration submission, keyed by `refNumber` | Packaging data submission, keyed by `refNumber` |
| Tabs: Assigned to me / Queried / Pending / Granted / Refused | Tabs: Assigned to me / Pending / Accepted / Rejected |
| Pending = `registrationStatus` Pending | Pending = `packagingStatus` Pending |
| Queried = waiting on the producer | (no queried concept in packaging data) |
| Grant / Refuse actions | Accept / Reject actions |
| Payment details section | Packaging data submission card (from v1 packaging-data-details) |

**Submission pool:** records in `app/data/submissions.json` whose `typeLabel`
is `Compliance scheme`, `Large producer` or `Small producer` — the only org
types that submit packaging data. Registration-stage org types (`Companies
House Company`, `Sole Trader`) are excluded. The producer-type sub-nav splits
direct producers (large + small) from compliance schemes.

**Submission period** shows as its own column, sourced from each record's
`SubmissionPeriod`, so the period is visible alongside every row.

## Persona switching

Each journey route auto-applies its persona on entry. The internal `role`
values stay `team-lead` / `caseworker`, because `team-config.json` and
`lib/rbac.js` look members up by them; only the URLs and the labels say admin
and basic user.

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
    ├── submission-details-body.njk      Shared body for both detail pages
    └── detail-action-buttons.njk        Accept / Reject buttons (Pending only)
```

## Session keys (all isolated to this folder)

| Key | Notes |
|-----|-------|
| `pd3-allocations`         | `{ refNumber: memberId }` allocation map |
| `pd3-allocation-success`  | One-time banner ({ type, count, memberName }) |
| `pd3-assign-error`        | One-time validation error for assign/unassign actions |
| `pd3-proposed-allocations`| Bulk-distribute staging |
| `pd3-custom-counts` / `pd3-bulk-assign-status` | Bulk-distribute form state |
| `pd3-team-lead-pending-assignment` | Assign picker staging |
| `pd3-case-comments`       | `{ refNumber: [comment, …] }` append-only log |
| `pd3-unassign-events`     | `{ refNumber: [event, …] }` for the activity timeline |
| `pd3-status-overrides`    | Accept/reject status overrides — this feature's own bag |
| `pd3-accept-success` / `pd3-reject-success` | One-time flags for the accept/reject banners |
| `pd3-comment-error`       | One-time "empty note" error flag |

## List page — tab structure and default sorts

| Tab | Source data | Default sort | Action button |
|---|---|---|---|
| **Assigned to me** | All my cases at any status | Status: Pending → Accepted → Rejected | Admin user only: "Unassign" |
| **Pending** | Pending across the whole producer-type pool | Unallocated first (oldest date), then allocated (by assignee name, oldest date) | "Assign to me" |
| **Accepted** | All accepted | Submission date, oldest first | "Assign to me" |
| **Rejected** | All rejected | Submission date, oldest first | "Assign to me" |

## Bulk distribute

Packaging data has no "queried" concept, so bulk distribute operates on the
**Pending** pool only.
