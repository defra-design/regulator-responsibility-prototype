# reportSummaryTable

One set of figures as a plain table — design options 3 and 4.

```njk
{% from "v3/certificates-of-compliance/main/macros/report-summary-table/macro.njk" import reportSummaryTable %}
{{ reportSummaryTable({
  heading: "Obligated producers",
  segments: report.segments,
  total: report.totals.totalProducers,
  totalLabel: "Total",
  countLabel: "Producers",
  caption: "[Summary table caption]"
}) }}
```

## Params

| Param | Required | What it is |
|---|---|---|
| `heading` | yes | What this set is of, or `false` for no heading |
| `segments` | yes | The rows, in order. Each needs `label`, `count`, `percent` |
| `caption` | yes | Caption for the table, visually hidden |
| `countLabel` | yes | What the count column counts — the two sections count different things: submissions in one, schemes in the other |
| `total` | yes | The whole, the 100% the rows are shares of |
| `totalLabel` | yes | What that whole is |
| `headingLevel` | no | The heading's level, 2 by default. `govuk-heading-s` is set either way |

## Why a macro

It renders twice on each of `main/report--tables` and
`main/report--tables-stacked`. With an include, the second caller's
`{% set %}` block overwrote the first's, so reordering either page would have
silently shown the first table's figures in the second.

## Why nothing is drawn

The counterpart to `report-table` and `report-chart/donut` — the same figures in
the same order, with nothing drawn. No bar, no ring, no colour: a regulator
reading down a column of counts and percentages, which is the shape the
spreadsheets this replaces already have.

`heading` accepts `false` because the page heading above sometimes already names
the population, and a second name for it read as a subheading of nothing.

## Styles

`.v3-report-summary-table` lives in `_v3.scss`, inside the `.v3` scope. Both
callers are v3 pages, so that ancestor is present. Note the total row also
carries `.v3-report-bars__total`, shared with `report-table` — the two tables
mark their total the same way on purpose.
