# defra-internal

A small, self-contained Defra-branded design system for **internal regulator
services**. Components and styles were extracted from:

- the **Home Office Design System (HODS)** header/footer (`home-office-kit`), and
- the **Defra theme** applied on top of HODS in
  [`defra-design/reex-regulator-prototype`](https://github.com/defra-design/reex-regulator-prototype).

They have been re-authored here as Nunjucks macros + a single SCSS partial, with
**no `home-office-kit` dependency** — so this prototype keeps using GOV.UK
Frontend while a Defra-branded chrome can be applied to any page or folder.

Lives in `app/views/macros/` rather than `app/views/includes/` because these are
callable components with a params API, not fragments you paste in.

**For handover to engineers**, the implementation doc at
`/docs/shared/implementation/defra-internal-components` shows each component
rendered live, the Nunjucks that produces it, its params and its SCSS. Its
previews come from `app/views/v3/branding/examples/`.

## What's here

Two components, laid out exactly like GOV.UK Frontend's own — a `macro.njk` that
takes params and a `template.njk` that renders them:

| File | Purpose |
| --- | --- |
| `header/macro.njk` + `header/template.njk` | `defraHeader(params)` |
| `footer/macro.njk` + `footer/template.njk` | `defraFooter(params)` |
| `app/assets/sass/_defra-internal.scss` | All styles (imported in `application.scss`). |

The service navigation that sits under the header is **not** here — it is
govuk-frontend's, restyled by `.defra-internal`. See below.

### The header is a pair

The header is the Defra top bar only — the lock-up and the signed-in user. The
service name and its links are **govuk-frontend's own `govukServiceNavigation`**,
used as it ships and rendered as a sibling, exactly as the GOV.UK header and
service navigation are two components you combine on the page.

`.defra-internal` on `<body>` restyles the navigation: the GDS grey band comes
off, the Defra keyline goes on. There is nothing to import and nothing to
rebuild — a codebase that already has the service navigation already has this.

The green keyline moves between the two. Alone, the header carries it. Paired,
`.defra-internal-header:has(+ .govuk-service-navigation)` drops it and the
navigation carries it instead, so the line closes the whole block rather than
cutting between the lock-up and the links. Render either one, or both, and it
lands correctly without you doing anything.

### Calling the components

```nunjucks
{% from "macros/defra-internal/header/macro.njk" import defraHeader %}
{% from "macros/defra-internal/footer/macro.njk" import defraFooter %}
{% from "govuk/components/service-navigation/macro.njk" import govukServiceNavigation %}

{{ defraHeader({
  organisationName: "Department for Environment,<br>Food &amp; Rural Affairs",
  homepageUrl: "/",
  user: { name: "Syed Raza", organisation: "Environment Agency" }
}) }}

{{ govukServiceNavigation({
  serviceName: "pEPR: Regulators' Service",
  serviceUrl: "/v3/regulator-index",
  navigationId: "service-navigation",
  navigation: [{ href: "#", text: "Manage account" }, { href: "#", text: "Sign out" }]
}) }}

{{ defraFooter({
  getHelp: { email: "eprcustomerservice@defra.gov.uk", telephone: "0300 060 0002", hours: "Monday to Friday, 8am to 6pm" },
  links: [{ href: "#", text: "Cookies" }],
  licence: true,
  copyright: true
}) }}
```

Every param is optional — omit `user` and the account menu disappears, omit
`getHelp` and the contact block does, set `licence: false` to drop the Open
Government Licence line and `copyright: false` to drop the Crown copyright line.

## Brand

- **Colour:** Defra green `#00a33b` — header bottom keyline, logo keyline.
- **Logo:** text lock-up ("Department for Environment, Food & Rural Affairs")
  with the GOV.UK crest, replacing the GOV.UK logo.
- **Typeface:** **Arial**, replacing GDS Transport.

## How to use — two routes

### 1. A whole folder (the usual way)

**Add one line to `app/lib/branding.js`.** Nothing else — no page is edited, and
pages carry no branding code of their own.

```js
const BRANDED_PATHS = [
  ['/v3/allocation', 'defra-internal'],   // brand one folder
  ['/v3',            'defra-internal'],   // or a whole version
  ['/v3/main',       null]                // ...carving a subtree back out
]
```

Longest prefix wins, so a subtree can opt out with `null`. The Prototype Kit
auto-routes `/a/b/c` to the view `a/b/c`, so a URL prefix is effectively a view
folder.

The middleware (`app/routes.js`) resolves the prefix to a brand and exposes
`brand` and `brandClasses` to every template. `layouts/main.njk` calls the
macros above in place of `govukHeader` / the kit footer; `layouts/v3.njk` and
`layouts/v3-main.njk` add `defra-internal` to `bodyClasses`. Unbranded URLs
render exactly as before.

To add another brand: add its `header/` and `footer/` components, register it in
`BRANDS`, and add one `{% elif %}` in `layouts/main.njk`.

### 2. One page, with its own params

Override the layout's blocks and call the macros yourself. Set `brandClasses` as
well, or you get the chrome without the typeface:

```nunjucks
{% extends "layouts/" + version + ".njk" %}
{% set brandClasses = "defra-internal" %}
{% from "macros/defra-internal/header/macro.njk" import defraHeader %}

{% block header %}
  {{ defraHeader({ organisationName: "Environment Agency", user: { name: "Test User" } }) }}
{% endblock %}
```

Set `brandClasses`, **not** `bodyClasses` — a layout's `{% set %}` runs after the
page's and would overwrite `bodyClasses`. The layouts read `brandClasses` and
append it, so the page's value survives.

### Migrating a page that has its own header/footer overrides

1. Delete its `{% block header %}` / `{% block footer %}` overrides and any
   `.defra-internal` wrapper or `containerClasses` set.
2. Add its URL prefix to `BRANDED_PATHS`.

A page that keeps its own `{% block header %}` always wins over the folder
brand — that is how a page opts out.

## Typeface

`defra-internal` sets one custom property:

```scss
.defra-internal { --app-font-family: arial, sans-serif; }
```

`app/assets/sass/settings.scss` points `$govuk-font-family` at that property
before govuk-frontend compiles, so every GOV.UK Frontend component picks the
typeface up — no `!important`, no `*` selector. Anything that deliberately sets
its own font (monospace code blocks, the email-client preview) keeps it.

> Three lines must stay put or things break silently:
>
> - `$govuk-include-default-font-face: true` in `settings.scss`. govuk-frontend
>   infers this by looking for "GDS Transport" inside `$govuk-font-family`, and
>   `index()` cannot see inside a `var()` — without it every GDS page loses GDS
>   Transport.
> - `$govuk-font-family` **and** `$govuk-images-path` re-asserted at the top of
>   `application.scss`. Installed plugin stylesheets compile between
>   `settings.scss` and this project's own, and re-forward govuk-frontend with
>   their own tokens, which resets both for everything after them. Without the
>   re-assert the Defra header lock-up, the footer and every `.v3-*` component
>   quietly fall back to GDS Transport.

## Scoping

Styles are scoped to `.defra-internal` (the brand/typeface scope) and the
`.defra-internal-*` block classes, which only appear on branded pages — nothing
here affects the standard GDS-branded pages.

Do not confuse these with `.cw-chrome-*` in
`app/views/includes/caseworking-patterns/`, which is a separate, older Defra
chrome used by one caseworking page. Two implementations of the same idea; this
one is the reusable set.

## Used by

Whatever `BRANDED_PATHS` lists. Currently
`/v3/branding/regulator-index-defra` and `/v3/caseworking/compliance-checking`.
