# Registration — direct-registrants team

**Status:** Active

**Entry points:**
- `/v3/direct-registrants/registration/admin-user/scenario` — Admin user "About this scenario" interstitial → regulator-index → registrations list.
- `/v3/direct-registrants/registration/admin-user/regulator-index` — the journey's service picker; the live link opens the admin list on its Pending tab.
- `/v3/direct-registrants/registration/admin-user/registrations` — admin list with the allocation-first overview (To assign / Assigned figures + Team workload table), search, producer-type sub-nav, and the status tabs.
- `/v3/direct-registrants/registration/basic-user/registrations` — basic user "Your tasks" list (own caseload split into to-action / completed; allocation is managed by the admin user).

**Route file:** `app/routes/v3/direct-registrants-registration.js`

## What this folder explores

Applies the CoC allocation working model (iteration 2 — see
`app/views/v3/certificates-of-compliance/allocation/README.md`) to
**registration** submissions for the direct-registrants team, using the same
data the v1 manage-registration list shows. Started as a copy of the
manage-registration allocation mirror
(`app/views/v3/caseworking/manage-registration/allocation/`), then tailored:

- **Admin user / Basic user personas** (CoC allocation naming), with the CoC
  Team workload panel: To assign / Assigned headline figures plus a
  per-basic-user Queried / Pending / Granted / Refused breakdown, an
  Assigned to me row and column totals.
- **Keyed by organisation ID, not reference number.** orgId is unique per
  registration submission; reference numbers are not shown anywhere.
- **Producer-type sub-nav** splits direct producers from compliance schemes
  instead of a type label in one list.
- **v1 list columns**: Organisation name, Organisation ID, Date submitted,
  Relevant year, Status (mixed-status tabs only), Resubmission status,
  Assigned to.
- **No filter panel** — the v1 filter's seven groups are all expressed
  elsewhere: organisation name/ID are the search box, registration type is
  the sub-nav, submission status is the tabs, producer size and relevant
  year are dropped (sortable columns cover ordering), and resubmission
  statuses use the registration vocabulary (Pending, Queried, Granted,
  Refused) so they match the tabs too.

| Persona | Sub-folder | Model |
|---------|------------|-------|
| **Admin user** | `admin-user/` | Oversees the queue. Assign (two-step picker), Unassign and Assign to me on multi-select; bulk distribute; quick allocate-by-count per basic user. |
| **Basic user** | `basic-user/` | Reviews the cases assigned to them, split into to-action and completed. No self-allocation. Grants/refuses registrations. |

## Tabs (admin)

Assigned to me / Queried / Pending / Granted / Refused, with Pending the
default. Cancelled submissions are historical records and sit outside the
tabs (they still appear on Assigned to me if assigned) — the same model as
the manage-registration mirror.

## Session keys (all `dr3-*`)

`dr3-allocations` (orgId → memberId), `dr3-reg-status-overrides`,
`dr3-allocation-success`, `dr3-assign-error`, `dr3-case-comments`,
`dr3-unassign-events`, `dr3-grant-success`, `dr3-refuse-success`,
`dr3-bulk-assign-status`, `dr3-custom-counts`, `dr3-proposed-allocations`,
`dr3-comment-error` and `dr3-team-lead-pending-assignment`. Fully
isolated from the
CoC (`m3-*`) and manage-registration (`mr3-*`) allocation features.

## Data

**Resubmission-status invariant** (must stay internally consistent when
mocking data — applies to top-level records and the nested scheme
submissions alike):

- **Pending** registration → resubmission status anything except Granted
  (a granted resubmission would make the registration itself Granted)
- **Queried** → nothing or Queried
- **Granted** → nothing or Granted
- **Refused** → nothing or Refused

Raw `app/data/submissions.json` (not the flattening loader) — every
registration submission the v1 list shows: 103 direct producers and 22
compliance schemes. Rendered against the EA compliance-schemes roster in
`app/data/team-config.json`.
