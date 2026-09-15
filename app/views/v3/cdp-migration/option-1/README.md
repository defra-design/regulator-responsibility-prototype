# Option 1: lift and shift

Part of the CDP migration design options — see
`app/views/v3/cdp-migration/README.md`.

**Status:** Skeleton. Registration and manage account copied from v0; the other
sections are placeholders.

**Entry point:** `/v3/cdp-migration/option-1/regulator-index`

## What this option is

The service moves to CDP as it is, with no design improvements. The pages are
the v0 baseline — `/v0/manage-registration/manage-registration` and the pages
beside it — so this option looks like the service does today.

## Where each section came from

| Section | Pages | Source |
|---------|-------|--------|
| Manage your account | `manage-account/manage-account`, `add-team-member` | `app/views/v0/manage-account/` |
| Approved persons | `approved-persons/index` | Placeholder |
| Registration | `registration/manage-registration`, `org-registration-details`, `submission-details` | `app/views/v0/manage-registration/` |
| Packaging data | `packaging-data/index` | Placeholder |
| Manage organisation | `manage-organisation/index` | Placeholder |
| Certificates of compliance | `certificates-of-compliance/index` | Placeholder |

v0 pages are static — hard-coded rows, no routes — and are copied verbatim.
The only edits are the layout and include paths, and the regulator index's
links.

## The regulator index

Copied from `app/views/v0/regulator-index.njk`, with two differences so all four
options cover the same six sections:

- "Manage organisation details submissions" is removed, as it is from the other
  options
- "View certificates and statements of compliance" is added, with its wording
  carried from `certificates-of-compliance/main/regulator-index.njk`

## Chrome

The v0 look comes with the pages:

- `layout.njk` — a copy of `app/views/layouts/v0.njk`, with `v0` as the body
  class so the `.v0` styles in `_v0.scss` apply (the filter panel)
- `includes/` — copies of v0's before-content, footer, language selector and
  filter
- `app/lib/branding.js` — keeps `/v3/cdp-migration/option-1` on GDS chrome,
  where the rest of v3 has the Defra chrome

Every page extends `v3/cdp-migration/option-1/layout.njk`, not
`layouts/v3.njk`.

## Routes and session

None. Every page is auto-served.

## Porting more in

Copy the v0 page, change `{% extends "layouts/" + version + ".html" %}` to
`{% extends "v3/cdp-migration/option-1/layout.njk" %}`, and point any
`version ~ "/includes/…"` at `"v3/cdp-migration/option-1/includes/…"`.
