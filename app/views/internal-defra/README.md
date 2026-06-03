# internal-defra

A small, self-contained Defra-branded design system for **internal regulator
services**. Components and styles were extracted from:

- the **Home Office Design System (HODS)** header/footer (`home-office-kit`), and
- the **Defra theme** applied on top of HODS in
  [`defra-design/reex-regulator-prototype`](https://github.com/defra-design/reex-regulator-prototype).

They have been re-authored here as plain Nunjucks includes + a single SCSS
partial, with **no `home-office-kit` dependency** — so this prototype keeps using
GOV.UK Frontend while a Defra-branded chrome can be demoed on individual pages.

## What's here

| File | Purpose |
| --- | --- |
| `header.njk` | Defra-branded header — organisation lock-up, signed-in user, Sign out, service name, Manage account. |
| `footer.njk` | Defra-branded footer — "A Department for Environment, Food & Rural Affairs Digital, Data and Technology service". |
| `app/assets/sass/_internal-defra.scss` | All styles (imported in `application.scss`). |

## Brand

- **Colour:** Defra green `#00a33b` — header bottom keyline, logo keyline.
- **Logo:** text lock-up ("Department for Environment, Food & Rural Affairs")
  with the GOV.UK crest, replacing the GOV.UK logo.
- **Typeface:** **Arial**, replacing GDS Transport.

## How to use

Override the layout's `header` and `footer` blocks and wrap page content in
`.internal-defra` so the Arial typeface cascades:

```nunjucks
{% block header %}{% include "internal-defra/header.njk" %}{% endblock %}
{% block footer %}{% include "internal-defra/footer.njk" %}{% endblock %}

{% block content %}
  <div class="internal-defra">
    {# page content #}
  </div>
{% endblock %}
```

## Scoping

Styles are scoped to the unique `.hods-*`, `.app-organisation-logo` and
`.internal-defra` class names, which only appear on Defra-branded pages — nothing
here affects the standard GDS-branded pages.

## Used by

- `app/views/v3/certificates-of-compliance/branding/regulator-index-defra.njk`
