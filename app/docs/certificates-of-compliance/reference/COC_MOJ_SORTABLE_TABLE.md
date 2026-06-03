# Implementation considerations: MOJ sortable table

**Status:** Discussion document for dev team — not final documentation
**Date:** 1 April 2026

## The problem

GOV.UK Frontend's `govukTable` is purely presentational — no sorting, no interactivity, no JavaScript. The [MOJ sortable table](https://design-patterns.service.justice.gov.uk/components/sortable-table/) is the standard government approach to filling this gap.

## How it works

- Client-side JavaScript that enhances a standard `govukTable`
- Detects `<th>` headers with `aria-sort` attributes, converts them to clickable sort buttons
- Sorts rows in the browser — no server roundtrip
- Adds directional SVG arrow indicators (ascending/descending)
- Announces sort changes to screen readers via `aria-live` regions
- Progressive enhancement — table renders normally with JS disabled

## What the integration looks like

You're not replacing `govukTable` — you're adding attributes to it:

```html
<table class="govuk-table" data-module="moj-sortable-table">
  <thead>
    <tr>
      <th scope="col" aria-sort="ascending">Organisation</th>
      <th scope="col" aria-sort="none">Date</th>
      <th scope="col">Actions</th> <!-- no aria-sort = not sortable -->
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Acme Ltd</td>
      <td data-sort-value="2026-04-01">1 April 2026</td>
    </tr>
  </tbody>
</table>
```

Cells with formatted display values (dates, numbers with commas) need `data-sort-value` attributes so the sort logic works correctly.

## Effort estimate

### Frontend dev — Low (1-2 days)

- Install `@ministryofjustice/frontend` (npm package)
- Add SCSS import (one line)
- Call `MOJFrontend.initAll()` alongside `GOVUKFrontend.initAll()`
- Add `data-module`, `aria-sort`, and `data-sort-value` attributes to target tables
- No Nunjucks macro to learn — it's just HTML attributes on existing tables

### QA and accessibility — Medium (2-3 days)

- Screen reader testing (NVDA, JAWS, VoiceOver) — verify `aria-live` announcements
- Keyboard navigation — Tab to headers, Enter/Space to sort
- Progressive enhancement — confirm usable with JS disabled
- Cross-browser verification
- Edge cases: empty cells, identical values, mixed content, special characters

### Design decisions — Low (0.5-1 day)

- Which columns should be sortable? (not action columns)
- Default sort column and direction on page load?
- How does sorting interact with existing filters or pagination?
- Should sort state persist across page navigation?

## The big question: dataset size

**Small tables (under ~500 rows):** Client-side sorting works fine out of the box. Total effort around **3-5 days** including QA.

**Large tables (500+ rows):** Client-side sorting becomes slow and impractical. You'd need:

- Server-side sorting (query params like `?sort=name&dir=asc`)
- Pagination (MOJ has a `moj-pagination` component, or custom)
- Custom JS to intercept sort clicks and trigger page reloads with params
- Additional backend work to support sorted queries

This pushes effort to **8-15 days** depending on backend complexity.

## Dependencies and compatibility

| Concern | Detail |
|---------|--------|
| GOV.UK Frontend version | Requires v5.11.2+. If on v4.x, upgrade GDS first (separate, bigger job) |
| Bundle size | ~8KB for sortable table JS. Can import component-by-component |
| CSP | No external resources, no eval — inline SVGs only |
| Moment.js | Listed as optional MOJ dependency. Sortable table doesn't use it — skip it |

## Risk: component status

The MOJ sortable table has "to be reviewed" status in the MOJ design system (since 2019). It's widely used in MOJ production services but hasn't completed full community review. A GDS assessor may ask about this — the answer is that it's the only government-endorsed option and follows all GDS accessibility patterns. Worth flagging but not a blocker.

## Recommendation

For our use case with reasonably sized tables, this is straightforward to implement. The component handles sorting logic, accessibility, and progressive enhancement out of the box. Main decisions are around which columns to make sortable and whether dataset size demands server-side sorting.

---

*Sources: [MOJ Design Patterns](https://design-patterns.service.justice.gov.uk/components/sortable-table/), [GOV.UK Design System - Table](https://design-system.service.gov.uk/components/table/), [MOJ Frontend GitHub](https://github.com/ministryofjustice/moj-frontend)*
