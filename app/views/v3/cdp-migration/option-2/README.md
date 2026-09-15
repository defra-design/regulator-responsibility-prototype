# Option 2: small improvements

Part of the CDP migration design options — see
`app/views/v3/cdp-migration/README.md`.

**Status:** Skeleton. The certificates list is copied from main; the other
sections are placeholders.

**Entry point:** `/v3/cdp-migration/option-2/regulator-index`

## What this option is

Small improvements, without allocation. Every section's pages follow the
certificates and statements of compliance template —
`/v3/certificates-of-compliance/main/certificates` — with search, a producer-type
sub-navigation and status tabs.

## Where each section came from

| Section | Pages | Source |
|---------|-------|--------|
| Manage your account | `manage-account/index` | Placeholder |
| Approved persons | `approved-persons/index` | Placeholder |
| Registration | `registration/index` | Placeholder |
| Packaging data | `packaging-data/index` | Placeholder |
| Manage organisation | `manage-organisation/index` | Placeholder |
| Certificates of compliance | `certificates-of-compliance/certificates` and `includes/submissions-tabs.njk` | `certificates-of-compliance/main/` |

`certificates-of-compliance/certificate-details` and `cancelled-submission` are
placeholders, so the list's links open somewhere inside this option.

## The regulator index

Copied from `certificates-of-compliance/main/regulator-index.njk`, with
"Manage organisation details submissions" removed, as it is from the other
options. The reporting link still opens main's report, which is not ported.

## Routes and data

`app/routes/v3/cdp-migration-option-2.js` renders the certificates list. It reads
the same data as main, through main's own list helper (exported from
`main-coc.js` as `helpers.getSimplifiedTabsData`), then points every row link at
the option-2 page of the same name.

Still pointing at main:

- **Download list (CSV)** — main's export. It is the same list.
- **Session** — the list reads main's `mvp-coc-*` keys, so a certificate
  accepted in main shows as accepted here. When the detail page and its accept
  and cancel actions are ported in, give them their own session prefix.

## Porting more in

Copy the page into its section folder and run:

```
perl -pi -e 's#certificates-of-compliance/main/#cdp-migration/option-2/certificates-of-compliance/#g' <files>
```

Routes for ported pages go in `cdp-migration-option-2.js`.
