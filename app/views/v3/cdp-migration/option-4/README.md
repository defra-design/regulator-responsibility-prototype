# Option 4: include initial compliance checks

Part of the CDP migration design options — see
`app/views/v3/cdp-migration/README.md`.

**Status:** Skeleton. Regulator indexes and placeholder section pages only.

**Entry points:**
- `/v3/cdp-migration/option-4/admin-user/regulator-index`
- `/v3/cdp-migration/option-4/basic-user/regulator-index`

## What this option is

Option 3 — allocation in every section — plus some initial compliance checks.

## What is here

- `admin-user/` and `basic-user/regulator-index.njk` — copied from option 3.
- `includes/service-list.njk` — copied from option 3, with every item pointing
  at its placeholder page for both roles.
- One `index.njk` placeholder per section.

## Where the designs would come from

| Part | Source | How to port it |
|------|--------|----------------|
| Allocation for a section | option 3's adapter in `app/routes/v3/cdp-*.js` and its section folder | Copy both. In the adapter, change `base`, `routeBase` and `viewPath` to `option-4`, and give it a new `sessionPrefix` |
| Registration with allocation | option 2's `registration/`, plus allocation | Option 3's registration was taken out on 17 September 2026 while option 2's design is settled, so there is nothing here to copy. It comes back into option 3 first, then here |
| Compliance checks | `app/views/v3/compliance-checks/` (sectioned registration details, task list, single check) with `app/routes/v3/registration-details-tabs.js` and `registration-details-tasklist.js` | Copy the pages into `registration/`. Their route files point `JOURNEY` at option 3's registration journey and share its `dr3-*` keys — repoint both at option 4's copy |

## Routes and session

None yet. When the first workflow is ported, create
`app/routes/v3/cdp-migration-option-4.js`, register it in
`app/routes/v3/index.js`, and add it to the `cdp-migration-option-4` milestone
paths.
