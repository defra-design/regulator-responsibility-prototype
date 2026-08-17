# Branding / design system exploration

Experimental versions of the regulator index that explore alternative branding
directions. Three variants sit side by side:

- **GDS** — the **new GOV.UK brand** (`govukRebrand`) with a page-specific
  `govukHeader` and `govukServiceNavigation`. The header service name is
  Environment Agency, reflecting an organisation > person > scheme > account
  taxonomy.
- **Defra** — the `defra-internal` design system: a Defra-branded header and
  footer with Arial in place of GDS Transport, extracted from the Home Office
  Design System and `defra-design/reex-regulator-prototype`. The header is the
  Defra top bar only. The service name and links below it are
  `govukServiceNavigation`, rendered as a sibling, as on the GDS variant. Both
  show the same information, though Sign out sits in a different row on each.
- **Defra, option 2** — the same components after the MOJ header. The service
  name and Sign out move up into the Defra bar, and the regulator moves to the
  far end of the navigation. Same content as the Defra page, so the two can be
  read against each other.

This work is **not validated**. It was moved here out of `main/` so the canonical
`main/regulator-index` stays on the standard header while the branding direction
is explored and tested separately.

## Pages

- `regulator-index-gds.njk` — served at `/v3/branding/regulator-index-gds`
- `regulator-index-defra.njk` — served at `/v3/branding/regulator-index-defra`
- `regulator-index-defra-option-2.njk` — served at `/v3/branding/regulator-index-defra-option-2`

All three are linked from the "Branding and design system exploration" card on the home page.

## Supporting code

- `.v3-header-signout` style lives in the shared `app/assets/sass/_v3.scss`.
- The Defra header/footer markup lives in `app/views/macros/defra-internal/` and
  its styles in `app/assets/sass/_defra-internal.scss`. See
  `app/views/macros/defra-internal/README.md`.
- Component previews live in `examples/`: `header`, `service-navigation`,
  `header-with-navigation`, `header-with-navigation-option-2`, `footer` and
  `typeface`. The implementation doc at
  `/docs/design-patterns/implementation/defra-internal-components` embeds them.
- Option 2's styles are the "Option 2" section of `_defra-internal.scss`, hung
  off `.defra-internal--option-2`. The brand that applies that class is
  `defra-internal-option-2` in `app/lib/branding.js`.
