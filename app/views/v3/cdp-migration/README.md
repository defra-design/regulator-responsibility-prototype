# CDP migration

**Status:** In progress. Registration, certificates of compliance, packaging
data and approved persons are migrated. Manage account and manage organisation
are still placeholders.

**Entry points:**
- `/v3/cdp-migration/admin-user/regulator-index`
- `/v3/cdp-migration/basic-user/regulator-index`

## What this folder is for

Every other v3 folder (`certificates-of-compliance/`, `manage-account/`,
`registration/`, `caseworking/`) is exploratory: a feature or a design
question worked through in isolation. Those stay as they are.

`cdp-migration/` is the opposite. It brings all of the regulator user
journeys together into **one end-to-end journey**, entered from a single
regulator index, so the whole thing can be walked through in one sitting.

## Structure

```
cdp-migration/
├── regulator-index.njk          # the single entry point
├── manage-account/
├── approved-persons/
├── registration/
├── packaging-data/
├── manage-organisation/
└── certificates-of-compliance/
```

One sub-folder per workflow, named after the existing v3 folders the
content will be drawn from.

## Regulator index

Copied from
`app/views/v3/certificates-of-compliance/main/regulator-index.njk`, with
one item removed — "Manage organisation details submissions" — and every
link repointed at the sub-folders above.

## Sub-folder pages

Four of the six are built, and they are built the same way: an admin user who
allocates a queue, and a basic user who works what they are given.

None of them holds a list page, a table or a detail page of its own. Those are
`app/views/v3/shared/allocation/`, shared with the standalone certificates
journey, and each workflow is a declaration of what it shows plus a data
adapter:

| Where | What it holds |
|-------|---------------|
| `app/views/v3/shared/allocation/` | every page and component |
| `app/lib/allocation-workflows.js` | columns, tabs, headings, status vocabulary |
| `app/lib/allocation-list-view.js` | turning that into rows and sort values |
| `app/lib/allocation-journey.js` | the allocation model and every route |
| `app/routes/v3/cdp-*.js` | one data adapter per workflow |

So the four lists differ only in the data they show — which is the point the
section is making.

`manage-account/` and `manage-organisation/` still hold a placeholder
`index.njk` with `[Content to go here]`, so the index links resolve and the
journey stays walkable.
