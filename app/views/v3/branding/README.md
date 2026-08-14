# Branding / design system exploration

Experimental versions of the regulator index that explore alternative branding
directions. Two variants sit side by side:

- **GDS** — the **new GOV.UK brand** (`govukRebrand`) plus a page-specific
  `govukHeader` + `govukServiceNavigation` header, reflecting an
  organisation > person > scheme > account taxonomy (Environment Agency as the
  header service name).
- **Defra** — the `defra-internal` design system: a Defra-branded header and
  footer (extracted from the Home Office Design System / `defra-design/reex-regulator-prototype`)
  with Arial in place of GDS Transport. The header is the Defra top bar only;
  the service name and links below it are `govukServiceNavigation`, rendered as
  a sibling, as on the GDS variant. Both show the same information, though Sign
  out sits in a different row on each.

This work is **not validated** — it was moved here out of `main/` so the
canonical `main/regulator-index` stays on the standard header while the branding
direction can be explored and tested separately.

## Pages

- `regulator-index-gds.njk` — served at `/v3/branding/regulator-index-gds`
- `regulator-index-defra.njk` — served at `/v3/branding/regulator-index-defra`

Both are linked from the "Branding and design system exploration" card on the home page.

## Supporting code

- `.v3-header-signout` style lives in the shared `app/assets/sass/_v3.scss`.
- The Defra header/footer markup lives in `app/views/macros/defra-internal/` and its
  styles in `app/assets/sass/_defra-internal.scss`. See `app/views/macros/defra-internal/README.md`.
- Component previews live in `examples/`: `header`, `service-navigation`,
  `header-with-navigation`, `footer` and `typeface`. The implementation doc at
  `/docs/shared/implementation/defra-internal-components` embeds them.
