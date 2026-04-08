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

## Folder structure

```
v3/
├── certificates-of-compliance/     # All CoC milestone iterations
│   ├── mvp/                        # Milestone 0: core review workflow
│   ├── notifications/               # Bulk email notifications and contacted tags
│   ├── allocation/                  # Case allocation, distribution, and assignment
│   └── exploration/                # Early filter variant experiments (7 variants)
├── approved-person-applications/   # Approved person review
├── manage-account/                 # Account/team management
├── manage-organisation-details/    # Org detail change review
├── manage-registration/            # Registration grant/refuse
├── packaging-data/                 # Packaging data review
├── change-org-and-approved-persons/ # Multi-step org/AP change (not routed)
└── includes/                       # Shared template fragments
```

## Key pages

| Page | Path | Purpose |
|---|---|---|
| MVP overview | /v3/certificates-of-compliance/mvp/coc/certificates--cards-overview | Main MVP entry point |
| Notifications overview | /v3/certificates-of-compliance/notifications/certificates--cards-overview | Notifications with bulk sends |
| Allocation dashboard | /v3/certificates-of-compliance/allocation/dashboard | Case allocation and distribution |
| Certificate details | /v3/certificates-of-compliance/mvp/coc/certificate-details?orgId= | Detail view with materials, declaration, status |
| Accept certificate | /v3/certificates-of-compliance/mvp/coc/accept-certificate?orgId= | Acceptance confirmation |
| Cancel certificate | /v3/certificates-of-compliance/mvp/coc/cancel-certificate?orgId= | Cancellation with reason |
| Exploration (tabs) | /v3/certificates-of-compliance/exploration/certificates-of-compliance | Tab-based list variant |
| Exploration (MoJ) | /v3/certificates-of-compliance/exploration/certificates-of-compliance--moj-filters | Sidebar filter variant |

## Route files

- `app/routes/v3/mvp-coc.js` — MVP certificate review, accept, cancel, email workflows
- `app/routes/v3/notifications.js` — Bulk email notifications
- `app/routes/v3/allocation.js` — Case allocation and distribution
- `app/routes/v3/certificates-of-compliance.js` — Exploration filter variants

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
| 7 Apr 2026 | Reorganised v3 folder — moved mvp, m2, m3 into certificates-of-compliance/, early variants into exploration/ |
| 7 Apr 2026 | Ensured phase banner shows on all v3 pages via layout block main override |
| 7 Apr 2026 | Split org ID into own table column, moved resubmission tag to submitted column |
| 7 Apr 2026 | Added sortable obligation column on all tabs, sorted not-submitted by highest first |
| 7 Apr 2026 | Increased pagination from 25 to 50 per page across mvp, m2, m3 |
| 7 Apr 2026 | Updated compliant/non-compliant tab descriptions |
| 7 Apr 2026 | Set organisation column to one-quarter width for consistent layout |
| 7 Apr 2026 | Split status summary into own summary list on certificate details |
| 7 Apr 2026 | Merged review status into status summary list when accepted/cancelled |
| 7 Apr 2026 | Redesigned cancel flow — template emails, check your answers page, 3 pre-written reasons |
| 7 Apr 2026 | Removed free text note, replaced with pre-defined cancellation templates |
| 7 Apr 2026 | Changed accept banner from success to important style |
| 8 Apr 2026 | Updated cancel banner to important style with email view link |
| 8 Apr 2026 | Inline submission date with tag on certificate details |
