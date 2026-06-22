# Allocation — Three regulator personas (iteration 2)

**Status:** Active

**Entry points:** the persona links live in the iteration-2 card on the master prototype index (`/`):
- `/v3/certificates-of-compliance/allocation/team-lead/certificates` — uses the allocation-first panel (To allocate / In progress, scoped to pending, plus the caseworker active-caseload table with a per-row "Assign" quick-allocate link → `team-lead/assign-count`).
- `/v3/certificates-of-compliance/allocation/caseworker/certificates`
- `/v3/certificates-of-compliance/allocation/self-organising/certificates` — devolved-regulator small team, no team lead.
- `/v3/certificates-of-compliance/allocation/team-lead/certificates-hybrid-panel` — same list with the earlier two-panel hybrid variant, kept viewable for comparison. See [design options](/docs/certificates-of-compliance/design-options/allocation-panel-design-options).

**Route file:** `app/routes/v3/allocation.js`

## What this folder explores

How allocation works between a team lead (oversight, distributes work) and a caseworker (works the cases assigned to them, reviews them). Both personas operate against the same dataset and use the same allocation state — the difference is what they can do.

| Persona | Sub-folder | Model |
|---------|------------|-------|
| **Team lead** | `team-lead/` | Oversees the queue. Bulk distribute work to caseworkers and bulk-unassign cases back into the pot. Top of list shows allocation + compliance progress. |
| **Caseworker** | `caseworker/` | Works the cases assigned to them by the team lead. No self-allocation — the page is a single "Your tasks" list of their own work, with no pending/accepted pool tabs. Accept/cancel certificates. Only a team lead allocates and unassigns cases. |
| **Self organising** | `self-organising/` | Small devolved-regulator team (no team lead, ~40 cases). One combined list — members self-assign unallocated cases and can unassign their own (an edge case). Same review (accept/cancel) flow. The team coordinates by talking to each other, so there is no oversight role or dashboard. |
| **Allocate by preassigned list** | `preassigned/` | One regulator's small team (no team lead), self-service allocation. Each member opens the page and claims their own producers from the team's shared pool at the start of the year — no central allocator, and no sharing across nations (the pool is this one regulator's producers). A claimed producer leaves the pool for the rest of the team; unassigning one returns it. Each member then works their own tab-less queue ordered Pending (oldest first) → Not submitted → Accepted. Accepted work stays on the queue; cancelled work drops off (it's history, shown on the certificate details page) and spawns a fresh "Not submitted" resubmission the producer still owes. Same review (accept/cancel) flow. **Future concept:** setting allocation once at the start of the year across *all* processes, so every producer's work is pre-allocated — not built here. |

The team-lead and caseworker pages share a **producer-type sub-navigation** (Direct producers / Compliance schemes) so they can focus on one stream at a time. The self-organising list drops the sub-nav — it is one combined list scoped to a single producer type.

## Persona switching

Each journey route auto-applies its persona on entry — the first GET in any journey sets `currentUser` to the matching persona if it isn't already. So clicking any persona link from the master index lands the user in the right context. Session-only flag — no RBAC plumbing.

| Persona | `currentUser.id` | Name |
|---------|------------------|------|
| `team-lead`  | `cs-tl-01` | Rachel Adams |
| `caseworker` | `cs-cw-01` | Sarah Sheridan |
| `self-organising` | `dn-cw-01` | Bethan Williams (Devolved nations regulator, Wales) |
| `allocate-by-preassigned-list` | `dn-cw-01` | Bethan Williams (Devolved nations regulator, Wales) — same person, different operating model |

## Folder structure

```
allocation/
├── team-lead/                       List + details (uses shared body include)
├── caseworker/                      "Your tasks" list + details (no self-allocation)
├── self-organising/                 List + details — devolved small team (self-assign + self-unassign)
├── accept-certificate.njk           Accept journey (page 1, used by caseworker)
├── cancel-certificate.njk           Cancel journey (pick reason)
├── cancel-certificate-check.njk     Cancel journey (check answers + send)
├── distribute-settings.njk          Team-lead bulk distribute (step 1)
├── distribute-review.njk            Team-lead bulk distribute (step 2)
├── assign.njk                       Team-lead bulk individual-assign
├── includes/
│   ├── team-lead-list-body.njk        Shared body for the team-lead list page
│   ├── producer-type-sub-nav.njk      Direct producers / Compliance schemes tabs
│   ├── activity.njk                   Activity timeline — system events + append-only case notes
│   ├── detail-action-buttons.njk      Accept / Cancel buttons (allocation flow)
│   ├── allocation-panel-block.njk     Panel region (live) — wraps allocation-stats + Distribute button
│   ├── allocation-panel-block--hybrid.njk     Panel region (variant) — two panels: Progress + Allocation pair
│   ├── allocation-panel-block--by-status.njk  Panel region (variant) — Progress + a status × allocation table
│   ├── allocation-panel-block--allocation-first.njk  Panel region (live, team-lead certificates) — allocation-first overview: To allocate / In progress + caseworker active caseload
│   ├── allocation-stats.njk           Stat panel — status distribution row + totals row
│   ├── compliance-progress-stats.njk  4-column stat panel
│   ├── view-toggle.njk                All / Mine sub-nav (team-lead only — caseworker uses a first "Your tasks" tab instead)
│   ├── search-panel.njk               Type-ahead organisation search
│   └── submissions-tabs--allocation.njk  Tabs with "Assigned to" column + optional checkboxes (+ header "select all" for team lead)
└── archive/                         Iteration-1 data-transfer variants (kept for reference)
```

## Shared session keys

| Key | Owner | Notes |
|-----|-------|-------|
| `m3-allocations`              | this folder | `{ orgId: memberId }` allocation map (team-lead + caseworker) |
| `m3-dn-allocations`           | this folder | `{ orgId: memberId }` allocation map for the self-organising devolved team — kept separate from `m3-allocations` so the two journeys don't cross-contaminate |
| `m3-pa-allocations`           | this folder | `{ orgId: memberId }` allocation map for the allocate-by-preassigned-list journey — its own bag. Seeded once per session with the other two caseworkers' claims; members claim/unassign their own producers into it |
| `m3-allocation-success`       | this folder | One-time banner ({ type, count, orgId, memberName }) |
| `m3-proposed-allocations`     | this folder | Bulk-distribute staging |
| `m3-case-comments`            | this folder | `{ orgId: [comment, …] }` append-only log |
| `m3-accept-success` / `m3-cancel-success` / `m3-cancel-reason` | this folder | One-time flags scoped to the allocation accept/cancel flow |
| `mvp-coc-status-overrides`    | shared with `main/` | Accept/cancel actions cross over both folders |

## Accept and cancel

The allocation pages have their own accept/cancel routes (under `/allocation/caseworker/...`) so the journey stays inside the allocation experience. These write into the same `mvp-coc-status-overrides` bag the main routes use, so the underlying state stays consistent — actions taken from either folder are reflected in the other.

## Caseworker list page — "Your tasks" tabs and default sorts

The caseworker no longer allocates their own work — the team lead manages allocation — so `caseworker/certificates.njk` shows **only their own caseload**, with no pending/accepted pool tabs. It passes `mineOnly = true` to `submissions-tabs--allocation.njk`, which renders a focused **two-tab** strip (no pool tabs, no self-allocation controls). The producer-type sub-nav (Direct producers / Compliance schemes) and the search box stay.

**Tabs (left to right):**

| Tab | Source data | Default sort | `sortColumn` / direction | Action button |
|---|---|---|---|---|
| **Submissions to action** (default) | My Pending + Not submitted ("{n} submissions to action") | Date submitted, **oldest first** (clear the most overdue work first). Not-submitted rows (no date) sort last. | `date` ascending | None |
| **Completed submissions** | My Accepted + Cancelled cases, kept as an audit trail | Date submitted, **most recent first** (a record of what's been done). | `date` descending | None |

**Why this structure:**

- Allocation is a team-lead responsibility, so the caseworker view is purely their own caseload — no scouting or claiming an unallocated pool.
- "Submissions to action" is the daily work (Pending + Not submitted) and is the default tab. The job is now just to clear the oldest submissions, so it sorts by date oldest-first rather than grouping by status. Accepted and Cancelled cases move to the "Completed submissions" tab — a paper trail ordered most-recent-first — so finished reviews aren't noise in the active list. Once cancelled a certificate is history; any resubmission from the same producer is the team lead's to re-allocate.
- Both panels render into the DOM (the inactive one carries `govuk-tabs__panel--hidden`) so snapshots keep both. The first tab is selected by default, so this `mineOnly` block needs no synthetic-click script (unlike the full tabbed view, which defaults to a non-first tab).

**Sorting (MoJ sortable-table):** every column header carries an `aria-sort` attribute (`none`, or `ascending`/`descending` on the initial column), so the MoJ module injects a sort button + SVG arrow on each — consistent icons across all columns, including Organisation ID. The server pre-sorts rows by `cert.dateSortKey` (iso date + org name; no date → `9999-99-99`) and the "Date submitted" cell uses the same key as its `data-sort-value`, so the initial server order matches the MoJ client re-sort exactly (ascending on "Submissions to action", descending on "Completed submissions"). Direction is passed to `renderTabPanel` / `renderRowsTable` via the `sortDir` argument.

**Where the logic lives:**

- **Sort keys** are computed server-side in `app/routes/v3/allocation.js`:
  - `cert.displayStatusSortKey` — `<status-rank>-<iso-date>-<orgName>`. Used by the "Your tasks" "Status" column. Built in the caseworker GET (not in `buildListPageData`) because the mine list is caseworker-only.
- **Initial sort indicator** comes from the `sortColumn` param passed to `renderTabPanel` in `submissions-tabs--allocation.njk`. The macro switches `aria-sort="ascending"` onto the matching `<th>`, which moj-sortable-table reads on init.
- **Server pre-sort + client re-sort are aligned** — the route sorts the rows in the same order the client would produce by reading the data-sort-values. So the snapshot HTML and the JS-enhanced page render identically, and clicking a header to re-sort always works from a known starting state.

> The pool tabs (Pending / Accepted / Not submitted) and the `pendingSortKey` / `acceptedSortKey` / `notSubmittedSortKey` keys still drive the **team-lead** and **self-organising** lists, which use the full tabbed `submissions-tabs--allocation.njk` (no `mineOnly`).

**Persona scope:** the "Your tasks" list is caseworker-only — team-lead and self-organising don't pass `mineOnly`, so they render the full tab strip. The mine label and active-table copy are caseworker-only too (passed as `mineTabLabel` / `mineSummaryBase` / `mineCaptionText` / `mineEmptyText`).

## Snapshots

`.snapshot.json` is set up — run `npm run snapshot:folder app/views/v3/certificates-of-compliance/allocation` (with the dev server up) to capture a dated bundle.
