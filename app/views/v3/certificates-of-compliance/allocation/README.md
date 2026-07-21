# Allocation — Four regulator personas (iteration 2)

**Status:** Active

**Entry points:** the persona links live in the iteration-2 card on the master prototype index (`/`):
- `/v3/certificates-of-compliance/allocation/admin-user/certificates` — uses the allocation-first panel (To allocate / In progress, scoped to pending, plus the basic user active-caseload table with a per-row "Assign" quick-allocate link → `admin-user/assign-count`).
- `/v3/certificates-of-compliance/allocation/basic-user/certificates`
- `/v3/certificates-of-compliance/allocation/self-organising/certificates` — devolved-regulator small team, no admin user.
- `/v3/certificates-of-compliance/allocation/admin-user/certificates-hybrid-panel` — same list with the earlier two-panel hybrid variant, kept viewable for comparison. See [design options](/docs/certificates-of-compliance/design-options/allocation-panel-design-options).

**Route file:** `app/routes/v3/allocation.js`

> **Naming:** the two main roles are labelled **Admin user** and **Basic user** in the UI. In the code the personas are still keyed `team-lead` (Admin user) and `caseworker` (Basic user) — folder/URL paths were renamed to `admin-user/` and `basic-user/`, but the persona keys, `currentUser.role`, session keys and shared include file names (e.g. `team-lead-list-body.njk`) were left unchanged.

## What this folder explores

How allocation works between an admin user (oversight, distributes work) and a basic user (works the cases assigned to them, reviews them). Both personas operate against the same dataset and use the same allocation state — the difference is what they can do.

| Persona | Sub-folder | Model |
|---------|------------|-------|
| **Admin user** | `admin-user/` | Oversees the queue. Bulk distribute work to basic users and bulk-unassign cases back into the pot. Top of list shows allocation + compliance progress. |
| **Basic user** | `basic-user/` | Works the cases assigned to them by the admin user. No self-allocation — the page is a single "Your tasks" list of their own work, with no pending/accepted pool tabs. Accept/cancel certificates. Only an admin user allocates and unassigns cases. |
| **Self organising** | `self-organising/` | Small devolved-regulator team (no admin user, ~40 cases). One combined list — members self-assign unallocated cases and can unassign their own (an edge case). Same review (accept/cancel) flow. The team coordinates by talking to each other, so there is no oversight role or dashboard. |
| **Allocate by preassigned list** | `preassigned/` | One regulator's small devolved team (no admin user). **Year-wide, cross-process allocation:** a coordinator assigns each producer to a caseworker once for the scheme year (`allocate`), and that allocation sticks across every process — registration, approved persons, packaging data, certificates of compliance — until the coordinator reassigns it. Each caseworker's home (`certificates`) is a **work queue** of their producers, grouped into **Needs action now** and **Nothing due**. Demonstrated at the January certification moment, when certificates of compliance is the only live process — so the queue surfaces CoC reviews and the other processes are dormant. Same review (accept/cancel) flow on the certificate details page. (The pool is this one regulator's producers — no sharing across nations.) |

The admin user and basic user pages share a **producer-type sub-navigation** (Direct producers / Compliance schemes) so they can focus on one stream at a time. The self-organising list drops the sub-nav — it is one combined list scoped to a single producer type.

## Persona switching

Each journey route auto-applies its persona on entry — the first GET in any journey sets `currentUser` to the matching persona if it isn't already. So clicking any persona link from the master index lands the user in the right context. Session-only flag — no RBAC plumbing. The persona keys below are the internal code keys (the UI labels them Admin user / Basic user).

| Persona key | UI label | `currentUser.id` | Name |
|---------|------|------------------|------|
| `team-lead`  | Admin user | `cs-tl-01` | Rachel Adams |
| `caseworker` | Basic user | `cs-cw-01` | Sarah Sheridan |
| `self-organising` | — | `dn-cw-01` | Bethan Williams (Devolved nations regulator, Wales) |
| `allocate-by-preassigned-list` | — | `dn-cw-01` | Bethan Williams (Devolved nations regulator, Wales) — caseworker working their assigned queue |
| `preassigned-coordinator` | — | `dn-co-01` | Owen Davies (Devolved nations regulator) — coordinator who assigns producers to caseworkers for the year |

## Folder structure

```
allocation/
├── admin-user/                      List + details (uses shared body include)
├── basic-user/                      "Your tasks" list + details (no self-allocation)
├── self-organising/                 List + details — devolved small team (self-assign + self-unassign)
├── accept-certificate.njk           Accept journey (page 1, used by basic user)
├── cancel-certificate.njk           Cancel journey (pick reason)
├── cancel-certificate-check.njk     Cancel journey (check answers + send)
├── distribute-settings.njk          Admin user bulk distribute (step 1)
├── distribute-review.njk            Admin user bulk distribute (step 2)
├── assign.njk                       Admin user bulk individual-assign
├── includes/
│   ├── team-lead-list-body.njk        Shared body for the admin user list page
│   ├── producer-type-sub-nav.njk      Direct producers / Compliance schemes tabs
│   ├── activity.njk                   Activity timeline — system events + append-only case notes
│   ├── detail-action-buttons.njk      Accept / Cancel buttons (allocation flow)
│   ├── allocation-panel-block.njk     Panel region (live) — wraps allocation-stats + Distribute button
│   ├── allocation-panel-block--hybrid.njk     Panel region (variant) — two panels: Progress + Allocation pair
│   ├── allocation-panel-block--by-status.njk  Panel region (variant) — Progress + a status × allocation table
│   ├── allocation-panel-block--allocation-first.njk  Panel region (live, admin user certificates) — allocation-first overview: To allocate / In progress + basic user active caseload
│   ├── allocation-stats.njk           Stat panel — status distribution row + totals row
│   ├── compliance-progress-stats.njk  4-column stat panel
│   ├── view-toggle.njk                All / Mine sub-nav (admin user only — basic user uses a first "Your tasks" tab instead)
│   ├── search-panel.njk               Type-ahead organisation search
│   └── submissions-tabs--allocation.njk  Tabs with "Assigned to" column + optional checkboxes (+ header "select all" for admin user)
└── archive/                         Iteration-1 data-transfer variants (kept for reference)
```

## Shared session keys

| Key | Owner | Notes |
|-----|-------|-------|
| `m3-allocations`              | this folder | `{ orgId: memberId }` allocation map (admin user + basic user) |
| `m3-dn-allocations`           | this folder | `{ orgId: memberId }` allocation map for the self-organising devolved team — kept separate from `m3-allocations` so the two journeys don't cross-contaminate |
| `m3-pa-allocations`           | this folder | `{ orgId: memberId }` allocation map for the allocate-by-preassigned-list journey — its own bag. Keyed by producer, so one allocation applies across every process for the scheme year. Seeded once per session: the coordinator has already placed most producers (the signed-in caseworker gets a mixed queue), leaving some unassigned to place on the central-assignment page |
| `m3-allocation-success`       | this folder | One-time banner ({ type, count, orgId, memberName }) |
| `m3-proposed-allocations`     | this folder | Bulk-distribute staging |
| `m3-case-comments`            | this folder | `{ orgId: [comment, …] }` append-only log |
| `m3-accept-success` / `m3-cancel-success` / `m3-cancel-reason` | this folder | One-time flags scoped to the allocation accept/cancel flow |
| `mvp-coc-status-overrides`    | shared with `main/` | Accept/cancel actions cross over both folders |

## Accept and cancel

The allocation pages have their own accept/cancel routes (under `/allocation/basic-user/...`) so the journey stays inside the allocation experience. These write into the same `mvp-coc-status-overrides` bag the main routes use, so the underlying state stays consistent — actions taken from either folder are reflected in the other.

**Cancelling splits the case in two.** A cancellation ends the current submission; the producer must make a **re-submission**. These two pieces are handled separately:

- **The re-submission returns to the pot.** It is fresh, unassigned work, so cancelling **clears the producer's live allocation** (`returnCancelledCaseToPot` in `allocation.js`) — it does not stay with the person who cancelled it. Allocation is per-producer (`orgId`), so clearing the entry releases the re-submission to the pot for the team lead to re-allocate (the self-organising and preassigned journeys return it to their shared claim pool instead). Applies in all four journeys and to the seeded starting state.
- **The cancelled submission persists with the caseworker who cancelled it.** This is derived from the cert's own record (`reviewedBy`), **not** the live allocation, so releasing the allocation does not lose it. It shows in that caseworker's "Cancelled submissions" table (admin user) / "Completed submissions" tab (basic user), keyed on `reviewStatus === 'Cancelled' && reviewedBy === currentUser.name`. The basic user's search is scoped to their own pile, so it is broadened the same way — a submission they cancelled keeps surfacing in their search results. The unassigned re-submission it left for the pot does **not** surface for them, though (search must never show work that isn't theirs); `buildSearchVars` is passed `hideUnassigned` for the basic-user call, which drops any result row with no assignee. The admin search is unscoped, so it still shows the re-submission as an assignable Unassigned row.

If the team lead later re-allocates the re-submission back to a caseworker, that caseworker sees the re-submission as active work again, while the cancelled record still sits with whoever originally cancelled it.

## Basic user list page — "Your tasks" tabs and default sorts

The basic user no longer allocates their own work — the admin user manages allocation — so `basic-user/certificates.njk` shows **only their own caseload**, with no pending/accepted pool tabs. It passes `mineOnly = true` to `submissions-tabs--allocation.njk`, which renders a focused **two-tab** strip (no pool tabs, no self-allocation controls). The producer-type sub-nav (Direct producers / Compliance schemes) and the search box stay.

**Tabs (left to right):**

| Tab | Source data | Default sort | `sortColumn` / direction | Action button |
|---|---|---|---|---|
| **Submissions to action** (default) | My Pending + Not submitted ("{n} submissions to action") | Date submitted, **oldest first** (clear the most overdue work first). Not-submitted rows (no date) sort last. | `date` ascending | None |
| **Completed submissions** | My Accepted cases + submissions I cancelled (kept as an audit trail, keyed on `reviewedBy` not live allocation) | Date submitted, **most recent first** (a record of what's been done). | `date` descending | None |

**Why this structure:**

- Allocation is an admin user responsibility, so the basic user view is purely their own caseload — no scouting or claiming an unallocated pool.
- "Submissions to action" is the daily work (Pending + Not submitted) and is the default tab. The job is now just to clear the oldest submissions, so it sorts by date oldest-first rather than grouping by status. Accepted cases and submissions I cancelled move to the "Completed submissions" tab — a paper trail ordered most-recent-first — so finished reviews aren't noise in the active list. Cancelling splits the case (see "Accept and cancel" above): the cancelled submission stays on this Completed tab as my audit trail, while the re-submission it leaves owing returns to the pot and becomes the admin user's to re-allocate.
- Both panels render into the DOM (the inactive one carries `govuk-tabs__panel--hidden`) so snapshots keep both. The first tab is selected by default, so this `mineOnly` block needs no synthetic-click script (unlike the full tabbed view, which defaults to a non-first tab).

**Sorting (MoJ sortable-table):** every column header carries an `aria-sort` attribute (`none`, or `ascending`/`descending` on the initial column), so the MoJ module injects a sort button + SVG arrow on each — consistent icons across all columns, including Organisation ID. The server pre-sorts rows by `cert.dateSortKey` (iso date + org name; no date → `9999-99-99`) and the "Date submitted" cell uses the same key as its `data-sort-value`, so the initial server order matches the MoJ client re-sort exactly (ascending on "Submissions to action", descending on "Completed submissions"). Direction is passed to `renderTabPanel` / `renderRowsTable` via the `sortDir` argument.

**Where the logic lives:**

- **Sort keys** are computed server-side in `app/routes/v3/allocation.js`:
  - `cert.displayStatusSortKey` — `<status-rank>-<iso-date>-<orgName>`. Used by the "Your tasks" "Status" column. Built in the basic user GET (not in `buildListPageData`) because the mine list is basic-user-only.
- **Initial sort indicator** comes from the `sortColumn` param passed to `renderTabPanel` in `submissions-tabs--allocation.njk`. The macro switches `aria-sort="ascending"` onto the matching `<th>`, which moj-sortable-table reads on init.
- **Server pre-sort + client re-sort are aligned** — the route sorts the rows in the same order the client would produce by reading the data-sort-values. So the snapshot HTML and the JS-enhanced page render identically, and clicking a header to re-sort always works from a known starting state.

> The pool tabs (Pending / Accepted / Not submitted) and the `pendingSortKey` / `acceptedSortKey` / `notSubmittedSortKey` keys still drive the **admin user** and **self-organising** lists, which use the full tabbed `submissions-tabs--allocation.njk` (no `mineOnly`).

**Persona scope:** the "Your tasks" list is basic-user-only — admin user and self-organising don't pass `mineOnly`, so they render the full tab strip. The mine label and active-table copy are basic-user-only too (passed as `mineTabLabel` / `mineSummaryBase` / `mineCaptionText` / `mineEmptyText`).

## Snapshots

`.snapshot.json` is set up — run `npm run snapshot:folder app/views/v3/certificates-of-compliance/allocation` (with the dev server up) to capture a dated bundle.
