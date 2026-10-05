# CDP migration

The agreed design for moving regulator services from Azure to CDP.

Four design options were explored, each in its own `option-N/` folder. Option 2
(move and improve) was agreed on 25 September 2026: its files moved up into this
folder and options 1, 3 and 4 were deleted. The prototype index still shows the
options that were ruled out, as unlinked cards. Old `/v3/cdp-migration/option-2/…`
URLs 301 to the same page here; the deleted options' URLs land on the regulator
index. See git history before that date for the other options' pages.

**Status:** All seven sections built. Certificates, registration, approved
persons, packaging data, manage account, organisation details and manage
organisation each open a real page, so the whole journey can be walked through.

**Entry point:** `/v3/cdp-migration/regulator-index`

## What this design is

Small improvements, without allocation. Every section's pages follow the
certificates and statements of compliance template —
`/v3/certificates-of-compliance/main/certificates` — with search, a producer-type
sub-navigation and status tabs.

## Where each section came from

| Section | Pages | Source |
|---------|-------|--------|
| Manage your account | `manage-account/index`, `add-team-member`, `add-account-type`, `check-details`, `remove-team-member` | v1 `manage-account/`, with the live screenshots as the authority on wording. Remove has no v1 page and is built from the screenshot alone |
| Approved persons | `approved-persons/index` and `includes/applications-tabs.njk` | `caseworking/manage-enrolment/allocation/`, allocation removed |
| Registration | `registration/index` and `includes/submissions-tabs.njk` | `caseworking/manage-registration/allocation/`, allocation removed |
| Packaging data | `packaging-data/index` and `includes/submissions-tabs.njk` | `caseworking/manage-packaging-data/allocation/`, allocation removed |
| Organisation details | `organisation-details/index` and `includes/submissions-tabs.njk`, `submission-details`, `accept-submission`, `reject-submission` | The live service's own screens, on this list template. Patterned on `packaging-data/`. **Renders empty — there is no organisation details dataset** |
| Manage organisation | `manage-organisation/index`, `search-results`, `organisation-details`, `confirm-remove`, `nominated-new-ap`, `select-new-ap`, `new-ap-name`, `new-ap-email`, `check-answers`, `check-answers-not-nominated` | v1 `change-org-and-approved-persons/`, with the live screenshots as the authority. Not a work queue — it starts from a search, so it keeps its own screens rather than the list template |
| Certificates of compliance | `certificates-of-compliance/certificates` and `includes/submissions-tabs.njk` | `certificates-of-compliance/main/` |

Each of the four list sections keeps its own status vocabulary and its own
sub-navigation, rather than being forced into the certificates one:

| Section | Sub-navigation | Status tabs |
|---------|----------------|-------------|
| Registration | Direct producers / Compliance schemes | Pending, Queried, Granted, Refused |
| Approved persons | None — the Type cell says whether a request is a single or multiple application | Pending, Accepted, Rejected |
| Packaging data | Direct producers / Compliance schemes | Pending, Accepted, Rejected |
| Organisation details | Direct producers / Compliance schemes — a two-way split, with no Large / Small division as registration has | Pending, Accepted, Rejected |

What "without allocation" removes from each: the "Assigned to me" tab, the
"Assigned to" column, the checkbox column, the assign buttons and the
allocation progress panel. Each tab is a single status, so there is no status
column either. Each organisation name opens that section's details page:
`registration/registration-details`, `approved-persons/application-details`,
`packaging-data/submission-details` and
`organisation-details/submission-details`.

Every section that acts on data writes to its own session prefix, so a decision
taken in one section — or in v1 — never moves a row
anywhere else:

| Section | Prefix |
|---------|--------|
| Registration | `o2r-*` |
| Approved persons | `o2a-*` |
| Packaging data | `o2p-*` |
| Organisation details | `o2od-*` |
| Manage your account | `o2acc-*` |
| Manage organisation | `o2org-*` |

`certificates-of-compliance/certificate-details` and `cancelled-submission` are
placeholders, so the list's links open somewhere inside this folder.

## Design variants

| Variant | URL | What it explores |
|---------|-----|------------------|
| Compact MoJ filter | `/v3/cdp-migration/registration/index--moj-filter` | The registration list with no status tabs and MoJ's filter component, closed behind a Show filter button and opening above the list, each group one row of small inline checkboxes. Filters: submission status, relevant year, submission type. Rationale and trade-offs are in the template's top comment |
| Side-by-side MoJ filter | `/v3/cdp-migration/registration/index--moj-filter-side` | The same filters in MoJ's own filter-a-list layout: the panel open beside the list on desktop with a Hide filter button, an overlay below desktop. Both variants share `includes/filter-panel.njk` and `includes/submissions-list.njk` |

## The regulator index

Copied from `certificates-of-compliance/main/regulator-index.njk`, so it lists
the same services main does. All seven links resolve inside this folder.

"Manage organisation details submissions" is the exception to that heritage:
main still links it to `#`, because it has no such page. It is built here as
its own section folder.

There is no reporting link. That report is archived and reporting now sits on
the certificates list itself.

## Routes and data

`app/routes/v3/cdp-migration.js` carries every section.

The certificates list reads the same data as main, through main's own list
helper (exported from `main-coc.js` as `helpers.getSimplifiedTabsData`), then
points every row link at this folder's page of the same name. Registration,
approved persons and packaging data read `submissions.json` directly. Manage
organisation joins `organisations.json` to the `persons[]` on `submissions.json`.
Manage your account reads a mock `account-users.json` — nothing stored backs that
journey. Organisation details reads nothing at all: there is no organisation
details dataset, so `loadOrganisationDetails()` returns an empty pool by
decision, and the whole section renders its empty state.

Still pointing at main:

- **Download list (CSV)** — main's export. It is the same list.
- **Session** — the list reads main's `mvp-coc-*` keys, so a certificate
  accepted in main shows as accepted here. When the detail page and its accept
  and cancel actions are ported in, give them their own session prefix.

## Porting more in

Copy the page into its section folder and run:

```
perl -pi -e 's#certificates-of-compliance/main/#cdp-migration/certificates-of-compliance/#g' <files>
```

Routes for ported pages go in `cdp-migration.js`.
