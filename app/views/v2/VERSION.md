# Caseworking experiment (v2)

Exploring work allocation within RPD, so that we can reduce reliance on grey IT. Allocate work in the team lead journey, this will then appear in the caseworker's dashboard.

## What this version explores

- Role-based views (team lead management vs caseworker dashboard)
- Work allocation and auto-distribution across team members
- Task-based caseworking with SLA tracking
- Approve/reject/query workflows for all submission types
- Organisation detail page with multiple layout variants
- Chase workflow for follow-up communications
- Companies House person validation integration
- Notes feature for case annotations

## Key pages

| Page | Path | Purpose |
|---|---|---|
| Role select | /v2/role-select | Choose team and role (team lead / caseworker) |
| Dashboard | /v2/dashboard | Caseworker task list with grouping and SLA |
| Management overview | /v2/management/overview | Team lead dashboard with allocation stats |
| Allocation | /v2/management/allocation | Assign tasks to team members |
| Distribute settings | /v2/management/distribute-settings | Auto-distribution configuration |
| Organisation | /v2/organisation | Organisation detail (default layout) |
| Registration details | /v2/registration/details | Registration submission detail |
| Approve/reject/query | /v2/{type}/approve, reject, query | Action pages for each submission type |
| Chase | /v2/chase/chase | Send follow-up message |
| Bulk chase | /v2/chase/bulk-chase | Bulk message composition |
| Add note | /v2/notes/add | Add case note |

## Route files

- `app/routes/v2/index.js` — Router setup, role auth, archive serving
- `app/routes/v2/dashboard.js` — Caseworker dashboard with task grouping and allocation display
- `app/routes/v2/management.js` — Team lead overview, allocation, auto-distribute, cross-team requests
- `app/routes/v2/actions.js` — Approve/reject/query flows for all 4 submission types
- `app/routes/v2/role-select.js` — Role selection and redirect logic
- `app/routes/v2/notes.js` — Note creation and storage

## Data dependencies

- `submissions.json` — All submission types
- `team-config.json` — Team structure, allocation caps, regulator roster
- `sla-config.json` — SLA thresholds for task tracking
- `notes.json` — Case notes data

## Design variants

- `organisation--v2.njk` — Primary v2 organisation detail layout
- `organisation--tabbed_experiment.njk` — Experimental tabbed layout

## Change log

| Date | Change |
|---|---|
| Mar 2026 | Initial version created from v1 |
| Mar 2026 | Added role-based access (team lead / caseworker) |
| Mar 2026 | Added work allocation and auto-distribution |
| Mar 2026 | Added chase workflow (single and bulk) |
| Mar 2026 | Added Companies House person validation |
| Mar 2026 | Added notes feature |
| 19 Mar 2026 | Shipped as v2.0 (phases 15-21 complete) |
