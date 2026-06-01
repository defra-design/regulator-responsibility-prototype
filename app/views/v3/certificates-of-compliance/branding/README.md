# Branding / design system exploration

Experimental version of the regulator index that explores the **new GOV.UK
brand** (`govukRebrand`) plus a page-specific `govukHeader` + `govukServiceNavigation`
header, reflecting an organisation > person > scheme > account taxonomy
(Environment Agency as the header service name).

This work is **not validated** — it was moved here out of `main/` so the
canonical `main/regulator-index` stays on the standard header while the branding
direction can be explored and tested separately.

## Pages

- `regulator-index.njk` — served at `/v3/certificates-of-compliance/branding/regulator-index`

Linked from the "Branding and design system exploration" card on the home page.

The supporting `.v3-header-signout` style lives in the shared `app/assets/sass/_v3.scss`.
