# caseworking-patterns

An **isolated** library of Defra internal-service chrome for caseworking
prototypes, pulled from
[`defra-design/caseworking-ai-test`](https://github.com/defra-design/caseworking-ai-test)
(`app/views/pattern-library/custom/`).

Self-contained — plain Nunjucks includes plus one SCSS partial
(`app/assets/sass/_caseworking-patterns.scss`). No external kit dependency; the
prototype keeps using GOV.UK Frontend. Styles are scoped to the unique
`.cw-chrome-*`, `.lg-div` and `.cw-case-nav` class names plus the
`.caseworking-patterns` content wrapper, so nothing here affects other pages.

## Components

| File | Purpose | Source pattern |
| --- | --- | --- |
| `defra-header.njk` | Defra internal-service header — logo lock-up, service name, signed-in account. | `custom/defra-header.html` |
| `context-strip.njk` | Light-green context strip below the header — back link, case/producer name as heading, key metadata and a status tag. | `custom/context-strip.html` |
| `case-nav.njk` | Horizontal case sub-navigation built on `govuk-service-navigation`, with an active section. | `custom/case-nav.html` |
| `footer.njk` | Defra DDaT service footer. | — |

## Brand

- **Colour:** Defra green `#00a33b` (header keyline), context strip `#E7F4EB`.
- **Logo:** `app/assets/images/Department_for_Environment_Food_and_Rural_Affairs_logo.png` (served at `/public/images/`).
- **Typeface:** Arial, replacing GDS Transport, within the branded chrome and `.caseworking-patterns` content.

## How to use

In a page template, override the layout's `header` and `footer` blocks, set the
content wrapper class, and pass the data the context strip needs:

```nunjucks
{% set containerClasses = "caseworking-patterns" %}

{% block header %}
  {% include "v3/caseworking/producer-view/version-2/includes/caseworking-patterns/defra-header.njk" %}
  {% include "v3/caseworking/producer-view/version-2/includes/caseworking-patterns/context-strip.njk" %}
  {% include "v3/caseworking/producer-view/version-2/includes/caseworking-patterns/case-nav.njk" %}
{% endblock %}

{% block footer %}{% include "v3/caseworking/producer-view/version-2/includes/caseworking-patterns/footer.njk" %}{% endblock %}

{% block content %}
  <div class="caseworking-patterns">
    {# page content — inherits Arial #}
  </div>
{% endblock %}
```

`context-strip.njk` and `case-nav.njk` read `org`, `version` and `activeSection`
from the page's render context.

## Used by

- `app/views/v3/caseworking/producer-view/version-2/` — the organisation single view proof of concept.
