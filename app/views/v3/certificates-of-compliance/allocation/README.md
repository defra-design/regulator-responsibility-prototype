# Allocation — Three regulator personas (iteration 2)

**Status:** Active

**Entry points:** the three persona links live in the iteration-2 card on the master prototype index (`/`):
- `/v3/certificates-of-compliance/allocation/ea-team-lead/certificates`
- `/v3/certificates-of-compliance/allocation/ea-caseworker/certificates`
- `/v3/certificates-of-compliance/allocation/devolved/certificates`

**Route file:** `app/routes/v3/allocation.js`

## What this folder explores

How allocation works differs between regulator types and roles. Iteration 2 puts three personas side by side so we can demo and compare each model:

| Persona | Sub-folder | Model |
|---------|------------|-------|
| **Environment Agency — Team lead** | `ea-team-lead/` | High volume. Team lead distributes work to caseworkers in bulk or assigns individual cases. Top of list shows allocation + compliance progress. |
| **Environment Agency — Caseworker** | `ea-caseworker/` | Caseworker self-service. Multi-select unallocated cases to assign to yourself. Multi-select your own to unassign back into the pot. |
| **Devolved nations regulator** | `devolved/` | Regional point of contact (Wales / Scotland / NI). Region derived from `orgId` hash for the prototype. Multi-select self-assign within your region. |

## Persona switching

Each journey route auto-applies its persona on entry — the first GET in any journey sets `currentUser` to the matching persona if it isn't already. So clicking any persona link from the master index lands the user in the right context. Session-only flag — no RBAC plumbing.

| Persona | `currentUser.id` | Name |
|---------|------------------|------|
| `ea-team-lead`     | `cs-tl-01` | Rachel Adams |
| `ea-caseworker`    | `cs-cw-01` | Sarah Sheridan |
| `devolved`         | `dn-cw-01` | Bethan Williams (Wales) |

## Folder structure

```
allocation/
├── ea-team-lead/                 List + details + stats + distribute/assign entries
├── ea-caseworker/                List + details + assign-to-me / unassign actions
├── devolved/                     Region-filtered list + details + assign-to-me action
├── distribute-settings.njk       (Team-lead distribute step 1)
├── distribute-review.njk         (Team-lead distribute step 2)
├── assign.njk                    (Team-lead individual assign)
├── includes/
│   ├── allocation-stats.njk            3-column stat panel
│   ├── compliance-progress-stats.njk   4-column stat panel
│   ├── view-toggle.njk                 All / Mine sub-nav
│   └── submissions-tabs--allocation.njk  Tabs with "Assigned to" column + optional checkboxes
└── archive/                      Iteration-1 data-transfer variants (kept for reference)
```

## Shared session keys

| Key | Owner | Notes |
|-----|-------|-------|
| `m3-allocations`              | this folder | `{ orgId: memberId }` allocation map |
| `m3-allocation-success`       | this folder | One-time success banner ({ type, count, ... }) |
| `m3-proposed-allocations`     | this folder | Bulk-distribute staging |
| `mvp-coc-status-overrides`    | shared with `mvp/` | Accept/cancel actions cross over both folders |

## Accept and cancel

Per CLAUDE.md "shared session data": certificate-details pages link to **MVP's** accept/cancel routes (`/mvp/accept-certificate`, `/mvp/cancel-certificate`). Actions taken from any allocation journey are reflected in the MVP review queue, and vice versa.

## Snapshots

`.snapshot.json` is set up — run `npm run snapshot:folder app/views/v3/certificates-of-compliance/allocation` (with the dev server up) to capture a dated bundle.
