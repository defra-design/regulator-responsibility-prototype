# defra-internal

> **Changed 23 November 2026.** The header, service header and footer now come
> from the `defra-internal-frontend` package
> (`node_modules/defra-internal-frontend/dist/wrc/components/`), the design
> system the front-end developer built for production from these components.
> The local `header/` and `footer/` macros in this folder are deleted. "What's
> here" and "Calling the components" below are up to date. The other sections
> describe the design thinking behind the earlier local version and have not
> been rewritten: where they name `defraHeader`, `defraFooter`, the
> `organisation` param or an account menu in the navigation's `end` slot, the
> package now does that job. Brief:
> `briefs/2026-11-23-use-defra-internal-frontend-components.md`.

A small Defra-branded design system for **internal regulator services**. Two
Nunjucks macros and one SCSS partial, on top of GOV.UK Frontend.

The components came from the **Home Office Design System (HODS)** header/footer
(`home-office-kit`) and the **Defra theme** applied over it in
[`defra-design/reex-regulator-prototype`](https://github.com/defra-design/reex-regulator-prototype).
They are re-authored here with **no `home-office-kit` dependency**, so any page or
folder can take Defra chrome while the prototype stays on GOV.UK Frontend.

They live in `app/views/macros/` rather than `app/views/includes/` because they
are callable components with a params API, not fragments you paste in.

Each `macro.njk` includes its template with a **relative** path,
`{%- include "./template.njk" -%}`, the way govuk-frontend's own macros do. So
the folder can be dropped into a service's components directory and imported
from there without editing anything. The SCSS needs one line added when it
travels — see "Porting the components into a service" in the implementation doc.

**For handover to engineers:** the implementation doc at
`/docs/design-patterns/requirements/defra-internal-components-build-guide` shows each
component rendered live, with its Nunjucks, params and SCSS. Previews come from
`app/views/v3/branding/examples/`.

## What's here

Nothing local is left but the typeface and this note. The components are the
package's:

| File | Purpose |
| --- | --- |
| `node_modules/defra-internal-frontend/dist/wrc/components/header/` | `wrcHeader(params)`: the Defra bar and the account menu |
| `node_modules/defra-internal-frontend/dist/wrc/components/service-header/` | `wrcServiceHeader(params)`: govuk-frontend's service navigation, the regulator at its end, and the language bar |
| `node_modules/defra-internal-frontend/dist/wrc/components/footer/` | `wrcFooter(params)` |
| `app/assets/sass/application.scss` | Imports the three components' styles from the package |
| `_govuk-frontend.scss`, `_variables.scss` (project root) | Let the package's Sass compile in the Prototype Kit, and give it the brand colours |
| `app/assets/sass/_defra-internal.scss` | The typeface, and the green links for a service navigation called outside the package's service header |
| `app/lib/defra-internal-frontend.js` | `t()` and `localeUrl()`, which the package's templates call for their wording |

### Calling the components

```nunjucks
{% from "node_modules/defra-internal-frontend/dist/wrc/components/header/macro.njk" import wrcHeader %}
{% from "node_modules/defra-internal-frontend/dist/wrc/components/service-header/macro.njk" import wrcServiceHeader %}
{% from "node_modules/defra-internal-frontend/dist/wrc/components/footer/macro.njk" import wrcFooter %}

{{ wrcHeader({ navigation: accountNavigation }) }}

{% set regulatorContext %}<div class="defra-internal-service-navigation__context">Environment Agency</div>{% endset %}

{{ wrcServiceHeader({
  serviceName: "pEPR: Regulators' Service",
  serviceUrl: "/v3/regulator-index",
  navigationId: "service-navigation",
  navigation: navigation,
  regulatorContext: regulatorContext,
  languageSwitcher: { en: "#", cy: "#" }
}) }}

{{ wrcFooter({
  getHelp: { email: "eprcustomerservice@defra.gov.uk", telephone: "0300 060 0002", hours: "Monday to Friday, 8am to 6pm" },
  links: [{ href: "#", text: "Cookies" }],
  licence: true,
  copyright: true
}) }}
```

The live call is in `app/views/layouts/main.njk`.

Every param is optional:

- omit `navigation` to hide the account menu in the bar
- omit `getHelp` to hide the contact block
- set `licence: false` to drop the Open Government Licence line
- set `copyright: false` to drop the Crown copyright line

Two strings in the account menu are **fixed by convention**: "Sign out" and the
"Signed in as " prefix. They used to be hardcoded in the template, which made
that automatic; now they are caller data, so the convention is written down here
instead. One service should not name the same action two things. The routes are
the service's own.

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
`brand` and `brandClasses` to every template. It is mounted **above the index
route**, not beside the version middleware: mounted lower it runs for `/docs`
but not for `/`, which is how the homepage came to be the last GDS-chromed page
in the prototype. `layouts/main.njk` calls the macros in place of `govukHeader`
and the kit footer, and appends `brandClasses` to `bodyClasses` so a page with
no version layout still gets the typeface. `layouts/v3.njk` and
`layouts/v3-main.njk` append it to their own scope class as well; the append is
de-duplicated, so either may run first. Unbranded URLs render as before.

To add another brand: add its `header/` and `footer/` components, register it in
`BRANDS`, and add one `{% elif %}` in `layouts/main.njk`.

For a **variant** of an existing brand rather than a new one, keep the same
components, the same `bodyClasses` and the same styles, and change only the data
the chrome is handed — `defra-internal-docs` is the worked example. Reach for a
modifier class only if the variant needs to look different, which that one does
not.

### 2. One page, with its own params

Override the layout's blocks and call the macros yourself. Set `brandClasses` as
well, or you get the chrome without the typeface:

```nunjucks
{% extends "layouts/" + version + ".njk" %}
{% set brandClasses = "defra-internal" %}
{% from "macros/defra-internal/header/macro.njk" import defraHeader %}

{% block header %}
  {{ defraHeader({ organisationName: "Environment Agency", organisation: currentUser.organisation }) }}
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
`app/views/v3/caseworking/producer-view/version-2/includes/caseworking-patterns/`. That is a separate, older Defra
chrome used by one caseworking page. This one is the reusable set.

## Used by

Whatever `BRANDED_PATHS` lists. Currently the whole of `/v3`, and the prototype
shell — the homepage, `/docs` and `/changes` — under the `defra-internal-docs`
variant. `/v3/branding/regulator-index-gds` carves back out so the GOV.UK
comparison still works, and v0, v1 and v2 stay on GDS chrome.

### The documentation variant

`defra-internal-docs` is a **variant, not a second brand**: the same two
components, the same typeface, the same body class. It differs only in the data
it is handed — no regulator in the bar, because those pages describe the work
rather than doing it, and no account menu in the navigation's `end` slot,
because nobody is signed in to documentation. The lists come from `buildDocsNavigation` in
`app/lib/navigation.js`.

Its chrome is written out once in `app/views/includes/defra-chrome/`
(`docs-header.njk`, `docs-footer.njk`) and rendered **two ways**:

| Rendered by | For |
| --- | --- |
| `layouts/main.njk` | pages built in Nunjucks |
| `app/lib/docs-chrome.js` | the self-contained `.html` artefacts under `app/docs/`, which have no layout |

The artefacts used to carry their own copy of the header and footer markup — 72
copies, so every chrome change was a 72-file sweep in which the two
implementations drifted the moment one file was missed. They now carry a
`<!-- docs-chrome -->` marker and nothing else; an artefact with no marker is
treated as a fragment and left alone. `app/docs/_template.html` carries the
marker, so a new artefact copied from it gets the chrome for free.

The doc generators in `scripts/` emit the marker too, or the next run of one
would put the duplicated markup back.
