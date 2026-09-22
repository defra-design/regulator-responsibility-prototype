# CDP migration

**Status:** In progress. Four design options, each a skeleton with some pages
ported in.

**Entry point:** the CDP migration section of the prototype index,
`/?tab=caseworking&section=cdp-migration` — one card per option.

## What this folder is for

Moving regulator services from Azure to CDP means deciding how much to change
on the way. Each option is one answer to that, built as its own prototype so
the options can be shown side by side.

| Option | Folder | What it is | Entry points | Built so far |
|--------|--------|------------|--------------|--------------|
| 1 | `option-1/` | Lift and shift. No design improvements; follows the v0 designs. **Not being taken forward** — the service cannot be lifted and shifted, so new code has to be written either way. | `/v3/cdp-migration/option-1/regulator-index` | Registration and manage account, copied from v0 |
| 2 | `option-2/` | Small improvements. Pages follow the certificates and statements of compliance template, without allocation. | `/v3/cdp-migration/option-2/regulator-index` | All seven sections — certificates, registration, approved persons, packaging data, manage account, organisation details and manage organisation |
| 3 | `option-3/` | Includes allocation. The end-to-end journey built before the split. | `/v3/cdp-migration/option-3/admin-user/regulator-index`, `…/basic-user/regulator-index` | Registration, approved persons, packaging data, certificates |
| 4 | `option-4/` | Option 3 plus initial compliance checks. | `/v3/cdp-migration/option-4/admin-user/regulator-index`, `…/basic-user/regulator-index` | Regulator indexes only |

Each option's README says what it holds and where its designs came from.

## Same shape in every option

Every option has the same six section folders, one per item on the regulator
index — plus a seventh in option 2 only:

```
option-N/
├── README.md
├── regulator-index.njk        # options 1 and 2 — no roles without allocation
├── admin-user/ basic-user/    # options 3 and 4 — one regulator index per role
├── manage-account/
├── approved-persons/
├── registration/
├── packaging-data/
├── organisation-details/      # option 2 only — see below
├── manage-organisation/
└── certificates-of-compliance/
```

The regulator index lists seven items, not six: "Manage organisation details
submissions" has no page on main or in options 1, 3 and 4, so it links to `#`
there. Option 2 is the only place it resolves, so `organisation-details/` exists
in that option alone.

A section that is not built yet holds an `index.njk` with the section heading
and `[Content to go here]`, so every regulator index link resolves and each
option can be walked through.

## Keeping options isolated

The point is to show the same section four ways, so a change to one option must
never show up in another.

- **Views** — an option only includes files from its own folder. To reuse a
  page from elsewhere, copy it in; don't include it from its source, or a later
  change there leaks into the option. The one shared set is
  `app/views/v3/includes/allocation/`, which option 3 renders through its route
  adapters.
- **Links** — absolute links carry the option in the path,
  `/v3/cdp-migration/option-N/…`. Option 1 keeps v0's relative links, which
  resolve inside its folder.
- **Routes** — pages with no data or POST handler are auto-served. Otherwise:

  | Option | Route files |
  |--------|-------------|
  | 1 | `app/routes/v3/cdp-migration-option-1.js` |
  | 2 | `app/routes/v3/cdp-migration-option-2.js` |
  | 3 | `registration.js`, `cdp-approved-persons.js`, `cdp-packaging-data.js`, `cdp-certificates.js` (names kept from before the split) |
  | 4 | none yet |

- **Session keys** — every option that acts on data has its own prefix. Option
  3 uses `dr3-*`, `cdp-ap-*`, `cdp-pd-*` and `cdp-coc-*`. Option 2 carries one
  prefix per section — `o2r-*`, `o2a-*`, `o2p-*`, `o2od-*`, `o2acc-*` and
  `o2org-*` — tabulated in that option's README. Its certificates list is the
  one exception: it still reads main's `mvp-coc-*` keys, so a certificate
  accepted in main shows as accepted there too.
- **Chrome** — every option uses the v3 layout, with the Defra header and
  typeface. Option 1 keeps v0's page designs inside it.

## Porting a design into an option

1. **Copy the pages** into the option's section folder.
2. **Repoint paths** — links, form actions, back links and include paths — at
   the option's folder, e.g.
   `perl -pi -e 's#certificates-of-compliance/main/#cdp-migration/option-2/certificates-of-compliance/#g' <files>`.
   Then grep the copies for the source path to catch anything left.
3. **Replace the placeholder** — delete the section's `index.njk` and point the
   option's regulator index at the new page.
4. **Routes, if the pages need data or a POST handler:**
   - *An allocation workflow* (as option 3 has): copy its adapter from
     `app/routes/v3/cdp-*.js` and change `base`, `routeBase`, `viewPath` and
     `sessionPrefix`. The pages come from `app/views/v3/includes/allocation/`, so
     only the small per-role files in the section folder need copying.
   - *Anything else*: add the routes to the option's route file. If it has none
     yet, create `app/routes/v3/cdp-migration-option-N.js` and register it in
     `app/routes/v3/index.js`.
5. **Give its actions a new session prefix**, so acting in one option doesn't
   change another.
6. **Keep the change log in step** — add any new route file to that option's
   `paths` in `app/data/milestones.json` (`cdp-migration-option-N`).
7. **Update the option's README** — "Built so far" and where the design came
   from.

## Prototype index

The cards and the planned improvements table are in `app/views/index.njk`
(`cdpOptions` and `improvementSections`). The table has one column per option;
add a section's improvements under the option's key to replace its
`[Improvement]` placeholder.

## Old URLs

Everything built before the split is option 3, so
`/v3/cdp-migration/<section>/…` 301s to `/v3/cdp-migration/option-3/<section>/…`,
keeping its query string.
