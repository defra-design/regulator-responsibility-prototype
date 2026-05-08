# Allocation — Two regulator personas (iteration 2)

**Status:** Active

**Entry points:** the persona links live in the iteration-2 card on the master prototype index (`/`):
- `/v3/certificates-of-compliance/allocation/team-lead/certificates`
- `/v3/certificates-of-compliance/allocation/caseworker/certificates`

**Route file:** `app/routes/v3/allocation.js`

## What this folder explores

How allocation works between a team lead (oversight, distributes work) and a caseworker (self-service, picks up cases, reviews them). Both personas operate against the same dataset and use the same allocation state — the difference is what they can do.

| Persona | Sub-folder | Model |
|---------|------------|-------|
| **Team lead** | `team-lead/` | Oversees the queue. Bulk distribute work to caseworkers, assign individual cases, re-assign existing ones. Top of list shows allocation + compliance progress. |
| **Caseworker** | `caseworker/` | Picks up cases. Multi-select unallocated cases to assign to yourself, multi-select your own to unassign back into the pot. Accept/cancel certificates. |

Both pages share a **producer-type sub-navigation** (Direct producers / Compliance schemes) so the team lead and caseworker can focus on one stream at a time.

## Persona switching

Each journey route auto-applies its persona on entry — the first GET in any journey sets `currentUser` to the matching persona if it isn't already. So clicking any persona link from the master index lands the user in the right context. Session-only flag — no RBAC plumbing.

| Persona | `currentUser.id` | Name |
|---------|------------------|------|
| `team-lead`  | `cs-tl-01` | Rachel Adams |
| `caseworker` | `cs-cw-01` | Sarah Sheridan |

## Folder structure

```
allocation/
├── team-lead/                       List + details (uses shared body include)
├── caseworker/                      List + details + assign-to-me / unassign actions
├── accept-certificate.njk           Accept journey (page 1, used by caseworker)
├── cancel-certificate.njk           Cancel journey (pick reason)
├── cancel-certificate-check.njk     Cancel journey (check answers + send)
├── reassign-case.njk                Single-case re-assign picker (used by team lead)
├── distribute-settings.njk          Team-lead bulk distribute (step 1)
├── distribute-review.njk            Team-lead bulk distribute (step 2)
├── assign.njk                       Team-lead bulk individual-assign
├── includes/
│   ├── team-lead-list-body.njk        Shared body for the team-lead list page
│   ├── producer-type-sub-nav.njk      Direct producers / Compliance schemes tabs
│   ├── case-notes.njk                 Append-only case notes section
│   ├── detail-action-buttons.njk      Accept / Cancel buttons (allocation flow)
│   ├── allocation-stats.njk           3-column stat panel
│   ├── compliance-progress-stats.njk  4-column stat panel
│   ├── view-toggle.njk                All / Mine sub-nav
│   ├── search-panel.njk               Type-ahead organisation search
│   └── submissions-tabs--allocation.njk  Tabs with "Assigned to" column + optional checkboxes
└── archive/                         Iteration-1 data-transfer variants (kept for reference)
```

## Shared session keys

| Key | Owner | Notes |
|-----|-------|-------|
| `m3-allocations`              | this folder | `{ orgId: memberId }` allocation map |
| `m3-allocation-success`       | this folder | One-time banner ({ type, count, orgId, memberName }) |
| `m3-proposed-allocations`     | this folder | Bulk-distribute staging |
| `m3-case-comments`            | this folder | `{ orgId: [comment, …] }` append-only log |
| `m3-accept-success` / `m3-cancel-success` / `m3-cancel-reason` | this folder | One-time flags scoped to the allocation accept/cancel flow |
| `mvp-coc-status-overrides`    | shared with `mvp/` | Accept/cancel actions cross over both folders |

## Accept and cancel

The allocation pages have their own accept/cancel routes (under `/allocation/caseworker/...`) so the journey stays inside the allocation experience. These write into the same `mvp-coc-status-overrides` bag the mvp routes use, so the underlying state stays consistent — actions taken from either folder are reflected in the other.

## Snapshots

`.snapshot.json` is set up — run `npm run snapshot:folder app/views/v3/certificates-of-compliance/allocation` (with the dev server up) to capture a dated bundle.
