# Option 1: lift and shift

Part of the CDP migration design options — see
`app/views/v3/cdp-migration/README.md`.

**Status:** Skeleton. Registration and manage account copied from v0; the other
sections are placeholders.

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

v0 pages are static — hard-coded rows, no routes — and their content is copied
verbatim. The edits are:

- every page extends `layouts/v3.njk` instead of the v0 layout
- `submission-details` drops its own "private beta" phase banner, because the
  v3 layout already shows one
- include paths, and the regulator index's links

`includes/filter.njk` is a copy of v0's filter. Its classes (`regulator-filter`,
`display-flex`, `flex-right`) are styled in `_v3.scss` too, so it renders under
the v3 layout.

## The regulator index

Copied from `app/views/v0/regulator-index.njk`, with two differences so all four
options cover the same six sections:

- "Manage organisation details submissions" is removed, as it is from the other
  options
- "View certificates and statements of compliance" is added, with its wording
  carried from `certificates-of-compliance/main/regulator-index.njk`

## Routes and session

None. Every page is auto-served.

## Porting more in

Copy the v0 page, change `{% extends "layouts/" + version + ".html" %}` to
`{% extends "layouts/" + version + ".njk" %}`, and point any v0-only include
(such as the filter) at a copy in `option-1/includes/`.
