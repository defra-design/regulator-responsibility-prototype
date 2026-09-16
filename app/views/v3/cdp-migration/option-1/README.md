# Option 1: lift and shift

Part of the CDP migration design options — see
`app/views/v3/cdp-migration/README.md`.

**Status:** Not being taken forward. The service cannot be lifted and shifted —
nothing in the Azure front end is portable, so new code has to be written for
every screen whichever option is chosen. What was built stays here as a record:
registration and manage account copied from v0; the other sections are
placeholders.

**Entry point:** `/v3/cdp-migration/option-1/regulator-index`

## What this option is

The service moves to CDP with no design improvements. The page designs are the
v0 baseline — `/v0/manage-registration/manage-registration` and the pages beside
it — shown in the v3 layout, with the Defra header and typeface, like the other
options.

## Where each section came from

| Section | Pages | Source |
|---------|-------|--------|
| Manage your account | `manage-account/manage-account`, `add-team-member` | `app/views/v0/manage-account/` |
| Approved persons | `approved-persons/index` | Placeholder |
| Registration | `registration/manage-registration`, `org-registration-details`, `submission-details` | `app/views/v0/manage-registration/` |
| Packaging data | `packaging-data/index` | Placeholder |
| Manage organisation | `manage-organisation/index` | Placeholder |
| Certificates of compliance | `certificates-of-compliance/index` | Placeholder |

v0 pages are static and their content is copied verbatim. The edits are:

- every page extends `layouts/v3.njk` instead of the v0 layout
- `submission-details` drops its own "private beta" phase banner, because the
  v3 layout already shows one
- include paths, and the regulator index's links
- `registration/manage-registration` shows real data instead of v0's ten
  hard-coded rows — see below

`includes/filter.njk` is a copy of v0's filter. Its classes (`regulator-filter`,
`display-flex`, `flex-right`) are styled in `_v3.scss` too, so it renders under
the v3 layout. Like v0's, it does not filter anything yet.

## Registration list data

`registration/manage-registration` lists every registration submission the
option 3 registration journey shows: the raw `app/data/submissions.json`, one
row per registration submission (125), newest submitted first.

Cells keep the v0 table's format:

| Column | Fields |
|--------|--------|
| Organisation | `orgName` (links to `org-registration-details?orgId=`), `typeLabel` |
| Organisation ID and Reference number | `orgId`, `refNumber` |
| Submitted | `date`, `time` |
| Relevant year | `year` |
| Submission status | `registrationStatus` in a `registrationStatusColour` tag, uppercase |
| Resubmission status | `resubmissionStatus` in a `resubmissionStatusColour` tag, uppercase; empty when there is none |

`org-registration-details` is still v0's static page — it shows the same
organisation whichever row you open.

## Routes and session

`app/routes/v3/cdp-migration-option-1.js` renders the registration list. Every
other page is auto-served. Option 1 has no actions, so no session keys.

## Porting more in

Copy the v0 page, change `{% extends "layouts/" + version + ".html" %}` to
`{% extends "layouts/" + version + ".njk" %}`, and point any v0-only include
(such as the filter) at a copy in `option-1/includes/`. Routes for pages that
need data go in `cdp-migration-option-1.js`.
