# Enrolment allocation — two regulator personas

**Status:** Active

**Entry points:**
- `/v3/caseworking/manage-enrolment/allocation/admin-user/applications` — admin user list with the allocation-first overview panel (to assign / assigned headline figures + the Team workload table, with per-person Assign and a bulk Assign button).
- `/v3/caseworking/manage-enrolment/allocation/basic-user/applications` — basic user "Your tasks" list (own caseload split into Applications to action / Completed applications; allocation is managed by the admin user).
- `/v3/caseworking/manage-enrolment/allocation/admin-user/scenario` and `/v3/caseworking/manage-enrolment/allocation/basic-user/scenario` — "About this scenario" interstitials.

**Route file:** `app/routes/v3/manage-enrolment-allocation.js`

## What this folder explores

Applies the CoC allocation working model (iteration 2) to **enrolment** —
approving the approved and delegated person applications on an account.
Mirrors the registration and packaging data allocation features with the work
item changed to person applications. The list and detail content is carried
from the v1 `approved-person-applications` pages — the allocation framework is
only the wrapper.

| Persona | Sub-folder | Model |
|---------|------------|-------|
| **Admin user** | `admin-user/` | Oversees the queue. Bulk distribute work to basic users and bulk-unassign cases back into the pot. Top of list shows the allocation-first overview and the Team workload table. |
| **Basic user** | `basic-user/` | Reviews the cases assigned to them, split into Applications to action and Completed applications. No self-allocation. Accept/reject applications. |

## Shared components

This journey renders the shared allocation set at
`app/views/v3/includes/allocation/` — the same pages the certificates,
registration and packaging data lists render. What makes this enrolment is
declared in `app/lib/allocation-workflows.js` (`caseworkingEnrolment`): the
columns, the tabs, the headings, the workload columns, the reject wording and
the `activityHeading` that keeps this journey's timeline called "Application
history" rather than "Submission history".

What stays local is the **detail page**, because an application is presented as
a summary card per person, which the shared detail body has no slot for. It
renders the shared activity timeline inside its own body.

| Piece | Where it comes from |
|---|---|
| List page, tabs, search, sub-nav, allocation panel | `v3/includes/allocation/` (shared) |
| Assign picker, assign-by-count, bulk distribute | `v3/includes/allocation/` (shared) |
| Reject screen | `v3/includes/allocation/action-reason.njk`, with this journey's wording, its 200-character limit and its optional reason from the config |
| Activity timeline | `v3/includes/allocation/activity.njk` (shared) |
| Detail body, including the Accept / Reject buttons | this folder |

**Accept has no confirmation screen.** It posts straight from the detail page,
matching the v1 approved-person pages — there is nothing to confirm beyond the
button. It is declared as an `immediate` action in the config.

## Packaging data → enrolment mapping

| Packaging data allocation | Enrolment allocation |
|---|---|
| Packaging data submission, keyed by `refNumber` | Person application, keyed by the person's `id` (e.g. `app-1000`) |
| Tabs: Assigned to me / Pending / Accepted / Rejected | Same |
| Pending = `packagingStatus` Pending | Pending = `applicationStatus` Pending |
| Producer-type sub-nav (Direct producers / Compliance schemes) | Application-type sub-nav (Approved people / Delegated people) |
| Accept via yes/no confirm page | Accept posts directly from the details page (matching v1 — no confirm step) |
| Reject page with reason textarea | Reject page with the v1 wording, reason optional, 200 characters |

**Application pool:** every `Approved person` and `Delegated person` entry in
the `persons[]` arrays of `app/data/submissions.json`, flattened one row per
person — the same population and field mapping as the v1
approved-person-applications routes. `Admin user` / `Basic user` person records
are excluded. `applicationStatus` on each person record drives the tabs;
Rejected only exists via session overrides.

Each record also carries `orgName` and `status` alongside its own
`organisation` and `applicationStatus`, because those are the field names every
shared allocation component reads.

## Persona switching

The internal `role` values stay `team-lead` / `caseworker`, because
`team-config.json` and `lib/rbac.js` look members up by them; only the URLs and
the labels say admin and basic user.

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
    └── application-details-body.njk     Shared body for both detail pages
```

## Session keys (all isolated to this folder)

| Key | Notes |
|-----|-------|
| `ap3-allocations`         | `{ personId: memberId }` allocation map |
| `ap3-allocation-success`  | One-time banner ({ type, count, memberName }) |
| `ap3-assign-error`        | One-time validation error for assign/unassign actions |
| `ap3-proposed-allocations`| Bulk-distribute staging |
| `ap3-custom-counts` / `ap3-bulk-assign-status` | Bulk-distribute form state |
| `ap3-team-lead-pending-assignment` | Assign picker staging |
| `ap3-case-comments`       | `{ personId: [comment, …] }` append-only log |
| `ap3-unassign-events`     | `{ personId: [event, …] }` for the activity timeline |
| `ap3-status-overrides`    | Accept/reject status overrides — this feature's own bag |
| `ap3-accept-success` / `ap3-reject-success` | One-time flags for the accept/reject banners |
| `ap3-comment-error`       | One-time "empty note" error flag |

## List page — tab structure and default sorts

| Tab | Source data | Default sort | Action button |
|---|---|---|---|
| **Assigned to me** | All my cases at any status | Status: Pending → Accepted → Rejected | Admin user only: "Unassign" |
| **Pending** | Pending across the whole application-type pool | Unallocated first (oldest date), then allocated (by assignee name, oldest date) | "Assign to me" |
| **Accepted** | All accepted | Application date, oldest first | "Assign to me" |
| **Rejected** | All rejected | Application date, oldest first | "Assign to me" |

## Bulk distribute

Enrolment has no "queried" concept, so bulk distribute operates on the
**Pending** pool only.
