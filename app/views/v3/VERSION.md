# Certificates of Compliance (v3)

Regulator dashboard and certificate review — explore certificate acceptance, email notifications, case allocation, and regulator workflows for packaging data compliance across three milestone iterations.

## What this version explores

- Certificate of Compliance list with 7 filter variant explorations
- Certificate acceptance and cancellation workflows with reason capture
- Email organisation — 3-step flow (template selection, edit, review and send)
- Per-certificate activity log with timestamped entries and type-tagged actions
- Companies House signer validation with async lookup and session caching
- Batch certificate assignment to regulators
- Material obligation breakdown with compliant and non-compliant status
- Auto-accept candidacy detection
- Dashboard variants — doughnut charts, stat cards, and progress indicators
- Milestone 2: bulk email notifications with producer contact tracking
- Milestone 3: case allocation, distribution settings, and ad-hoc assignment with sub-navigation
- Regulator index pages per milestone
- Pagination on all certificate tables
- Tab count badges on submission tabs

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
| 25 Mar 2026 | Updated task status logic and aligned wireframe docs |
| 25 Mar 2026 | Added MVP regulator index with self-contained navigation |
| 25 Mar 2026 | Security hardening — CSV escape, XSS sanitisation, input validation |
| 26 Mar 2026 | MVP CoC redesign — shared includes, email templates, detail page improvements |
| 26 Mar 2026 | Split CoC certificates into 4 tabs — submitted, not submitted, accepted, cancelled |
| 26 Mar 2026 | Fixed doc-type scoping bug, cancelled status tag, and direct producer cancel note |
| 26 Mar 2026 | Search results in panel, status column on all tabs, column tweaks |
| 26 Mar 2026 | Design tweaks — accepted task status, green accepted tag, blue submitted tags |
| 26 Mar 2026 | Added dashboard exploration variants — half-doughnut charts, big-stat cards, progress cards |
| 27 Mar 2026 | Added full doughnut chart variant with interactive tooltip and colour swatches |
| 27 Mar 2026 | Added sub-nav variants for dashboard views (overview/submissions split) |
| 27 Mar 2026 | Scaled certificates data to 1,665 entries and extracted shared submissions tabs include |
| 27 Mar 2026 | Added submissionTime, resubmission seed data, and full audit timestamps |
| 28 Mar 2026 | Created milestone 2 (m2) — bulk email notification templates and contacted tags |
| 28 Mar 2026 | Created milestone 3 (m3) — case allocation, distribute settings, ad-hoc assign |
| 28 Mar 2026 | Made m3 self-contained with 4-tab sub-nav and inline assign bar |
| 29 Mar 2026 | Replaced email template content with placeholder text |
| 30 Mar 2026 | Added pagination to certificate tables across mvp, m2, and m3 |
| 2 Apr 2026 | Reduced certificates to 1,211 entries (Environment Agency volume) and shifted dates to 14–21 December 2026 |
| 2 Apr 2026 | Added tab count badges with action styling to submission tabs |
| 2 Apr 2026 | Refactored certificate filtering to compliant/non-compliant categories |
| 2 Apr 2026 | Added regulator index pages for m2 and m3 milestones |
