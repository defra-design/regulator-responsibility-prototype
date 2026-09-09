# CDP migration

**Status:** In progress. Registration is migrated; the rest are placeholders.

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

Each sub-folder currently holds a placeholder `index.njk` with
`[Content to go here]`, so the index links resolve and the journey is
walkable while the real content is brought in.
