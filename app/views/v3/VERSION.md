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
│   ├── main/                        # Milestone 0: core review workflow
│   ├── notifications/               # Bulk email notifications and contacted tags
│   ├── allocation/                  # Case allocation, distribution, and assignment
│   └── exploration/                # Early filter variant experiments (7 variants)
├── approved-person-applications/   # Approved person review
├── manage-account/                 # Account/team management
├── manage-organisation-details/    # Org detail change review
├── manage-registration/            # Registration grant/refuse
├── packaging-data/                 # Packaging data review
├── change-org-and-approved-persons/ # Multi-step org/AP change (not routed)
├── org-single-view/                # Single view of an org (all data in one place)
└── includes/                       # Shared template fragments
```

## Key pages

| Page | Path | Purpose |
|---|---|---|
| MVP overview | /v3/certificates-of-compliance/main/coc/certificates--cards-overview | Main MVP entry point |
| Notifications overview | /v3/certificates-of-compliance/exploration/notifications/certificates--cards-overview | Notifications with bulk sends |
| Allocation dashboard | /v3/certificates-of-compliance/allocation/dashboard | Case allocation and distribution |
| Certificate details | /v3/certificates-of-compliance/main/coc/certificate-details?orgId= | Detail view with materials, declaration, status |
| Accept certificate | /v3/certificates-of-compliance/main/coc/accept-certificate?orgId= | Acceptance confirmation |
| Cancel certificate | /v3/certificates-of-compliance/main/coc/cancel-certificate?orgId= | Cancellation with reason |
| Exploration (tabs) | /v3/certificates-of-compliance/exploration/certificates-of-compliance | Tab-based list variant |
| Exploration (MoJ) | /v3/certificates-of-compliance/exploration/certificates-of-compliance--moj-filters | Sidebar filter variant |
| Org single view (search) | /v3/caseworking/producer-view/version-1/regulator-index--single-org | Search-first entry point |
| Org single view (detail) | /v3/caseworking/producer-view/version-1?orgId=123456 | Consolidated org view with 6 sections |

## Route files

- `app/routes/v3/main-coc.js` — MVP certificate review, accept, cancel, email workflows
- `app/routes/v3/notifications.js` — Bulk email notifications
- `app/routes/v3/allocation.js` — Case allocation and distribution
- `app/routes/v3/certificates-of-compliance.js` — Exploration filter variants
- `app/routes/v3/org-single-view.js` — Organisation single view search + detail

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

Design history for each page is captured as frozen HTML snapshots next to the live file: `{page-name}--YYYY-MM-DD.html`. Visit any page and open the "View other versions" modal (phase banner link) to see its full iteration history alongside layout variants. Capture a new snapshot with `node scripts/snapshot-page.js <url> [date]`.
