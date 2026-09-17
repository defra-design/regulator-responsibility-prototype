# Option 3: include allocation

Part of the CDP migration design options — see
`app/views/v3/cdp-migration/README.md`.

**Status:** In progress. Registration, certificates of compliance, packaging
data and approved persons are built. Manage account and manage organisation are
still placeholders.

**Entry points:**
- `/v3/cdp-migration/option-3/admin-user/regulator-index`
- `/v3/cdp-migration/option-3/basic-user/regulator-index`

## What this option is

Every section includes allocation: an admin user who allocates a queue, and a
basic user who works what they are given. This is the end-to-end journey that
was built in `cdp-migration/` before it split into design options. It moved
here unchanged, and its old URLs redirect.

## Structure

```
option-3/
├── admin-user/regulator-index.njk
├── basic-user/regulator-index.njk
├── includes/service-list.njk    # the regulator index items, filtered by role
├── manage-account/
├── approved-persons/
├── registration/
├── packaging-data/
├── manage-organisation/
└── certificates-of-compliance/
```

## Regulator index

Copied from
`app/views/v3/certificates-of-compliance/main/regulator-index.njk`, with
every link repointed at the sub-folders above. "Manage organisation details
submissions" has no page in any option, so it links to `#`, as it does on main.

## Sub-folder pages

Four of the six are built, and they are built the same way.

Three of them — approved persons, packaging data, certificates — hold no list
page, table or detail page of their own. Those are
`app/views/v3/includes/allocation/`, and each workflow is a declaration of what it
shows plus a data adapter:

| Where | What it holds |
|-------|---------------|
| `app/views/v3/includes/allocation/` | every page and component |
| `app/lib/allocation-workflows.js` | columns, tabs, headings, status vocabulary |
| `app/lib/allocation-list-view.js` | turning that into rows and sort values |
| `app/lib/allocation-journey.js` | the allocation model and every route |
| `app/routes/v3/cdp-*.js` | one data adapter per workflow |

Registration draws on the same shared components but keeps its own route file,
`app/routes/v3/registration.js`.

`manage-account/` and `manage-organisation/` still hold a placeholder
`index.njk` with `[Content to go here]`.

## Session keys

`dr3-*` (registration), `cdp-ap-*`, `cdp-pd-*` and `cdp-coc-*`.

## Old URLs

`/v3/cdp-migration/<section>/…` 301s to `/v3/cdp-migration/option-3/<section>/…`.
The older `/v3/registration/…` and `/v3/direct-registrants/registration/…`
redirects land here too.
