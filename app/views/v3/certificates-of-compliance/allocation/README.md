# Allocation — Three regulator personas (iteration 2)

**Status:** Active

**Entry points:** the persona links live in the iteration-2 card on the master prototype index (`/`):
- `/v3/certificates-of-compliance/allocation/team-lead/certificates` — uses the allocation-first panel (To allocate / In progress, scoped to pending, plus the caseworker active-caseload table with a per-row "Assign" quick-allocate link → `team-lead/assign-count`).
- `/v3/certificates-of-compliance/allocation/caseworker/certificates`
- `/v3/certificates-of-compliance/allocation/self-organising/certificates` — devolved-regulator small team, no team lead.
- `/v3/certificates-of-compliance/allocation/team-lead/certificates-hybrid-panel` — same list with the earlier two-panel hybrid variant, kept viewable for comparison. See [design options](/docs/certificates-of-compliance/design-options/allocation-panel-design-options).

**Route file:** `app/routes/v3/allocation.js`

## What this folder explores

How allocation works between a team lead (oversight, distributes work) and a caseworker (self-service, picks up cases, reviews them). Both personas operate against the same dataset and use the same allocation state — the difference is what they can do.

| Persona | Sub-folder | Model |
|---------|------------|-------|
| **Team lead** | `team-lead/` | Oversees the queue. Bulk distribute work to caseworkers and bulk-unassign cases back into the pot. Top of list shows allocation + compliance progress. |
| **Caseworker** | `caseworker/` | Picks up cases. Multi-select unallocated cases to assign to yourself (single or multiple, never a bulk distribute). Can hand their own cases back to the pool (self-unassign), but only a team lead can unassign another caseworker's cases. Accept/cancel certificates. |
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
├── caseworker/                      List + details + assign-to-me action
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

## Caseworker list page — tab structure and default sorts

The caseworker list (`caseworker/certificates.njk`) replaces the old "All submissions / Assigned to me" toggle switch with a first tab inside the existing tab strip. The role="switch" pattern was the wrong affordance (a switch represents on/off per ARIA spec, not view selection); this folds the scope choice into the same level as the status tabs.

**Tabs (left to right):**

| Tab | Source data | Default sort | `sortColumn` param | Action button |
|---|---|---|---|---|
| **Your tasks** | My active submissions — Pending + Not submitted ("{n} submissions to action") in the top table, plus a separate **Completed submissions** table beneath holding my Accepted + Cancelled cases as an audit trail | Active table by status: Pending → Not submitted, oldest pending first. Completed table: Accepted then Cancelled, alphabetical (no client re-sort on init). | `status` | None |
| **Pending** | Pending review across the whole producer-type pool | Unallocated first (oldest date), then allocated (by assignee name, oldest date) | `assigned-to` | "Assign to me" — only unallocated rows are selectable |
| **Accepted** | All accepted | Submission date, oldest first | `date` | None |
| **Not submitted** | Not submitted + Late | Percentage met, low to high | `percentage` | None |

**Why this structure:**

- One tab strip rather than two stacked sub-navs. Caseworker lands on "Your tasks" by default (their daily work) and can flip to Pending to scout the unallocated pool for self-assignment.
- "Your tasks" is active-focused: the top table is the work to action (Pending + Not submitted). Accepted and Cancelled cases stay assigned for audit but drop into a secondary "Completed submissions" table beneath, so finished reviews are a paper trail, not noise in the active list. Once cancelled a certificate is history; any resubmission from the same producer surfaces separately in the Pending pool. The status column tag is the primary visual cue.
- Each tab independently picks the most useful sort default. Caseworkers can still click any column header to re-sort.

**Where the logic lives:**

- **Sort keys** are computed server-side in `buildListPageData` (`app/routes/v3/allocation.js`). Each tab attaches a per-tab key to every row:
  - `cert.pendingSortKey` — `0-<iso-date>-<orgName>` for unallocated, `1-<assignee>-<iso-date>-<orgName>` for allocated. Used by the Pending tab's "Assigned to" column data-sort-value.
  - `cert.acceptedSortKey` — `<iso-date>-<orgName>`. Used by the Accepted tab's "Date submitted" column.
  - `cert.notSubmittedSortKey` — `<4-digit-percent>-<orgName>`. Used by the Not submitted tab's "Percentage met" column.
  - `cert.displayStatusSortKey` — `<status-rank>-<iso-date>-<orgName>`. Used by the "Your tasks" tab's "Status" column. Built in the caseworker GET (not in `buildListPageData`) because the mine tab is caseworker-only.
- **Initial sort indicator** comes from the `sortColumn` param passed to `renderTabPanel` in `submissions-tabs--allocation.njk`. The macro switches `aria-sort="ascending"` onto the matching `<th>`, which moj-sortable-table reads on init.
- **Server pre-sort + client re-sort are aligned** — the route sorts the rows in the same order the client would produce by reading the data-sort-values. So the snapshot HTML and the JS-enhanced page render identically, and clicking a header to re-sort always works from a known starting state.

**Persona scope:** the per-tab sort logic affects both caseworker and team-lead (they share `buildListPageData`). The "Your tasks" tab is caseworker-only — team-lead doesn't pass `mineTab` to the include, so the tab doesn't appear there. The tab label and active-table copy are caseworker-only too (passed as `mineTabLabel` / `mineSummaryBase` / `mineCaptionText` / `mineEmptyText`); team-lead and self-organising keep the default "Assigned to me" wording.

## Snapshots

`.snapshot.json` is set up — run `npm run snapshot:folder app/views/v3/certificates-of-compliance/allocation` (with the dev server up) to capture a dated bundle.
