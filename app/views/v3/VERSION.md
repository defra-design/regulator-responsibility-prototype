# Certificates of Compliance (v3)

CoC capability and workflow — regulators review and accept annual certificates of compliance submitted by producers and compliance schemes.

## What this version explores

- Certificate of Compliance list page with 7 filter variant explorations
- Certificate acceptance and cancellation workflows with reason capture
- Email organisation — 3-step flow (template selection, edit, review & send)
- Per-certificate activity log with realistic seed data
- Companies House signer validation (async, cached in session)
- Batch certificate assignment to regulators
- Material obligation breakdown with met/not-met/partial status
- Auto-accept candidacy detection

## Key pages

| Page | Path | Purpose |
|---|---|---|
| CoC list (tabs) | /v3/certificates-of-compliance/certificates-of-compliance | Main tab-based list (review/in-progress/completed) |
| CoC list (MoJ filters) | /v3/certificates-of-compliance/certificates-of-compliance--moj-filters | Sidebar filter variant |
| CoC list (top filters) | /v3/certificates-of-compliance/certificates-of-compliance--top-filters | Top bar filter variant |
| CoC list (unified) | /v3/certificates-of-compliance/certificates-of-compliance--unified-status | Combined status filter variant |
| CoC list (receipt+decision) | /v3/certificates-of-compliance/certificates-of-compliance--receipt-decision | Two-stage filter variant |
| CoC list (task-first) | /v3/certificates-of-compliance/certificates-of-compliance--task-filters | Segment button variant |
| CoC list (minimal) | /v3/certificates-of-compliance/certificates-of-compliance--minimal-filters | Search + type only variant |
| Certificate details | /v3/certificates-of-compliance/certificate-details?orgId= | Detail view with materials, signer, history, activity |
| Accept certificate | /v3/certificates-of-compliance/accept-certificate?orgId= | Acceptance confirmation |
| Cancel certificate | /v3/certificates-of-compliance/cancel-certificate?orgId= | Cancellation with reason |
| Email (step 1) | /v3/certificates-of-compliance/email-organisation?orgId= | Template selection |
| Email (step 2) | /v3/certificates-of-compliance/email-edit?orgId= | Edit subject and body |
| Email (step 3) | /v3/certificates-of-compliance/email-check?orgId= | Review and send |
| Add note | /v3/certificates-of-compliance/add-note?orgId= | Free-form note |

## Route files

- `app/routes/v3/certificates-of-compliance.js` — Single controller (~1,435 lines) for all CoC pages, filtering, actions, email workflow

## Shared lib files

- `app/lib/coc-utils.js` — Obligation status, auto-accept candidacy, material breakdown
- `app/lib/coc-filtering.js` — Unified filtering (6 dimensions, AND between groups, OR within)

## Data dependencies

- `certificates.json` — Master certificate records (orgId, materials, signer, history, contact)
- `submissions.json` — Cross-referenced for signer vs approved person matching
- `team-config.json` — Regulator roster for assignment and activity log authors
- `prn-obligations.json` — PRN context for obligation tracking

## 7 filter variants

| Variant | File suffix | Approach |
|---|---|---|
| Tab-based (main) | (none) | 3 server-driven tabs: review, in-progress, completed |
| MoJ sidebar | `--moj-filters` | Sidebar with all 6 filter types |
| Top bar | `--top-filters` | Filters in top bar below heading |
| Unified status | `--unified-status` | Combined submission + review status |
| Receipt + Decision | `--receipt-decision` | Two separate filters: receipt + decision |
| Task-first | `--task-filters` | Segment buttons above table |
| Minimal | `--minimal-filters` | Search + type only |

All variants share `buildListPageContext()` — identical data, different presentation.

## Includes

- `detail-materials.njk` — Per-material breakdown table
- `detail-signer.njk` — Signer info + CH validation
- `detail-history.njk` — Prior years' outcomes
- `activity-log.njk` — Timestamped activity cards with type-coloured tags
- `filter-certificates.njk` — Unified filter panel
- `filter-review.njk` — Review tab filter panel
- `filter-completed.njk` — Completed tab filter panel
- `filter-tracking.njk` — In-progress tab filter panel

## Change log

| Date | Change |
|---|---|
| Mar 2026 | Initial version created from v2 |
| Mar 2026 | Built CoC list with tab-based navigation |
| Mar 2026 | Added 6 filter variant explorations |
| Mar 2026 | Added certificate acceptance/cancellation workflows |
| Mar 2026 | Added email organisation 3-step flow |
| Mar 2026 | Added activity log with seed data |
| Mar 2026 | Added Companies House signer validation |
| 23 Mar 2026 | Removed query concept from v3 CoC |
| 25 Mar 2026 | Added email notification previews to MVP (accepted + cancelled) |
