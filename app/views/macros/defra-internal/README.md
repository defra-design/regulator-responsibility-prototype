# defra-internal

A small Defra-branded design system for **internal regulator services**. Two
Nunjucks macros and one SCSS partial, on top of GOV.UK Frontend.

The components came from the **Home Office Design System (HODS)** header/footer
(`home-office-kit`) and the **Defra theme** applied over it in
[`defra-design/reex-regulator-prototype`](https://github.com/defra-design/reex-regulator-prototype).
They are re-authored here with **no `home-office-kit` dependency**, so any page or
folder can take Defra chrome while the prototype stays on GOV.UK Frontend.

They live in `app/views/macros/` rather than `app/views/includes/` because they
are callable components with a params API, not fragments you paste in.

**For handover to engineers:** the implementation doc at
`/docs/design-patterns/implementation/defra-internal-components` shows each
component rendered live, with its Nunjucks, params and SCSS. Previews come from
`app/views/v3/branding/examples/`.

## What's here

Two components, laid out like GOV.UK Frontend's own — a `macro.njk` that takes
params and a `template.njk` that renders them:

| File | Purpose |
| --- | --- |
| `header/macro.njk` + `header/template.njk` | `defraHeader(params)` |
| `footer/macro.njk` + `footer/template.njk` | `defraFooter(params)` |
| `app/assets/sass/_defra-internal.scss` | All styles (imported in `application.scss`). |

The service navigation under the header is **not** here. It is govuk-frontend's,
restyled by `.defra-internal`. See below.

### The header is a pair

The header is the Defra top bar only: the lock-up and the signed-in user. The
service name and its links are **govuk-frontend's own `govukServiceNavigation`**,
used as it ships and rendered as a sibling. That is how the GOV.UK header and
service navigation pair up.

`.defra-internal` on `<body>` only restyles the navigation. The GDS grey band
becomes a light tint of the brand green, the links become green, and hover
darkens the green. Everything else is govuk-frontend's, untouched: no underline
until hover, the thick hover underline, the yellow focus state, the current-page
marker and the mobile Menu button. A codebase that already has the service
navigation already has this.

The green keyline always closes the bar, so the header and the navigation each
work alone or together with no rule that has to know about the other.

The header's own links are GDS links: `govuk-link-common`,
`govuk-link-style-no-visited-state` and `govuk-link-style-no-underline`. The
lock-up and the option 2 service name take `govuk-link-style-text`, the Design
System mixin for links that must not look like links. `$govuk-font-family` already
points at the Defra typeface in `application.scss`, so those mixins carry Defra
typography.

### Calling the components

```nunjucks
{% from "macros/defra-internal/header/macro.njk" import defraHeader %}
{% from "macros/defra-internal/footer/macro.njk" import defraFooter %}
{% from "govuk/components/service-navigation/macro.njk" import govukServiceNavigation %}

{{ defraHeader({
  organisationName: "Department for Environment,<br>Food &amp; Rural Affairs",
  homepageUrl: "/",
  user: { name: "Syed Raza" },
  signOut: { href: "#", text: "Sign out" }
}) }}

{# The regulator is context for every link in the row, not a destination, so it
   goes in the `end` slot rather than the navigation list. #}
{% set regulatorContext %}
  <p class="defra-internal-service-navigation__context">Environment Agency</p>
{% endset %}

{{ govukServiceNavigation({
  serviceName: "pEPR: Regulators' Service",
  serviceUrl: "/v3/regulator-index",
  navigationId: "service-navigation",
  navigation: [{ href: "#", text: "Search" }, { href: "#", text: "Manage account" }],
  slots: { end: regulatorContext }
}) }}

{{ defraFooter({
  getHelp: { email: "eprcustomerservice@defra.gov.uk", telephone: "0300 060 0002", hours: "Monday to Friday, 8am to 6pm" },
  links: [{ href: "#", text: "Cookies" }],
  licence: true,
  copyright: true
}) }}
```

Every param is optional:

- omit `user` to hide the account menu
- omit `getHelp` to hide the contact block
- set `licence: false` to drop the Open Government Licence line
- set `copyright: false` to drop the Crown copyright line

### Option 2 — one bar, one navigation

The same two components, arranged after the MOJ header. The bar takes the whole
identity row, so the band below is navigation only.

**One thing moves:** the service name goes up into the bar. Home then becomes a
link, because the service name was the way home.

Nothing is forked. `app/views/layouts/main.njk` renders both options from one
branch, switched on `serviceInBar`. In `_defra-internal.scss` the whole
`.defra-internal--option-2` block is a single rule: the service name at 22px.
Everything else is written to hold either way round:

| Difference | How it is handled, once, for both |
| --- | --- |
| Keyline placement | Always closes the bar; the bar always pads to clear it. |
| Account menu | Always the person's name then Sign out, no dividers. The regulator is never in the bar. |
| Service name in the bar | Same `govuk-link-style-text` rule as the lock-up. |
| Navigation band and links | The shared `.defra-internal .govuk-service-navigation` rules. |
| Regulator in the `end` slot | The shared flex row on the component's width container. |

`defra-internal--option-2` on `<body>` is the switch. It is registered as a brand
in `app/lib/branding.js` just like option 1, so a page opts in with one line in
`BRANDED_PATHS`.

```nunjucks
{{ defraHeader({
  serviceName: "pEPR: Regulators' Service",
  serviceUrl: "/v3/regulator-index",
  user: { name: "Syed Raza" },
  signOut: { href: "#", text: "Sign out" }
}) }}

{# Context, not a destination — so the `end` slot, not the navigation list,
   which sits inside the nav landmark. #}
{% set regulatorContext %}
  <p class="defra-internal-service-navigation__context">Environment Agency</p>
{% endset %}

{{ govukServiceNavigation({
  navigationId: "service-navigation",
  navigation: [
    { href: "/v3/regulator-index", text: "Home", active: true },
    { href: "#", text: "Search" },
    { href: "#", text: "Manage account" }
  ],
  slots: { end: regulatorContext }
}) }}
```

Option 1 is the same call with `serviceName` / `serviceUrl` moved from
`defraHeader` to `govukServiceNavigation`, and no Home link.

Live at `/v3/branding/regulator-index-defra-option-2`, beside the option 1 page.
The preview is `examples/header-with-navigation-option-2`, embedded in the
implementation doc under "Option 2".

## Brand

- **Colour:** Defra green `#00a33b` — header bottom keyline, logo keyline.
- **Logo:** text lock-up ("Department for Environment, Food & Rural Affairs")
  with the GOV.UK crest, replacing the GOV.UK logo.
- **Typeface:** **Arial**, replacing GDS Transport.

## How to use — two routes

### 1. A whole folder (the usual way)

**Add one line to `app/lib/branding.js`.** Nothing else. No page is edited, and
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

The middleware in `app/routes.js` resolves the prefix to a brand and exposes
`brand` and `brandClasses` to every template. `layouts/main.njk` calls the macros
in place of `govukHeader` and the kit footer. `layouts/v3.njk` and
`layouts/v3-main.njk` add `defra-internal` to `bodyClasses`. Unbranded URLs render
as before.

To add another brand: add its `header/` and `footer/` components, register it in
`BRANDS`, and add one `{% elif %}` in `layouts/main.njk`. `defra-internal-option-2`
uses that pattern for a variant rather than a new brand: same components, same
footer, a different arrangement and a modifier class.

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

Set `brandClasses`, **not** `bodyClasses`. A layout's `{% set %}` runs after the
page's and would overwrite `bodyClasses`. The layouts read `brandClasses` and
append it, so the page's value survives.

### Migrating a page that has its own header/footer overrides

1. Delete its `{% block header %}` / `{% block footer %}` overrides and any
   `.defra-internal` wrapper or `containerClasses` set.
2. Add its URL prefix to `BRANDED_PATHS`.

A page that keeps its own `{% block header %}` beats the folder brand. That is
how a page opts out.

## Typeface

`defra-internal` sets one custom property:

```scss
.defra-internal { --app-font-family: arial, sans-serif; }
```

`app/assets/sass/settings.scss` points `$govuk-font-family` at that property
before govuk-frontend compiles, so every GOV.UK Frontend component picks the
typeface up. No `!important`, no `*` selector. Anything that deliberately sets
its own font keeps it, such as monospace code blocks and the email-client
preview.

> Three lines must stay put or things break silently:
>
> - `$govuk-include-default-font-face: true` in `settings.scss`. govuk-frontend
>   infers this by looking for "GDS Transport" inside `$govuk-font-family`, and
>   `index()` cannot see inside a `var()`. Without it, every GDS page loses GDS
>   Transport.
> - `$govuk-font-family` **and** `$govuk-images-path` re-asserted at the top of
>   `application.scss`. Plugin stylesheets compile between `settings.scss` and
>   this project's own, and re-forward govuk-frontend with their own tokens,
>   which resets both for everything after them. Without the re-assert, the
>   Defra header lock-up, the footer and every `.v3-*` component fall back to
>   GDS Transport.

## Scoping

Styles are scoped to `.defra-internal` and the `.defra-internal-*` block classes,
which only appear on branded pages. Standard GDS-branded pages are untouched.

Do not confuse them with `.cw-chrome-*` in
`app/views/includes/caseworking-patterns/`. That is a separate, older Defra
chrome used by one caseworking page. This one is the reusable set.

## Used by

Whatever `BRANDED_PATHS` lists. Currently
`/v3/branding/regulator-index-defra` and `/v3/caseworking/compliance-checking`.
