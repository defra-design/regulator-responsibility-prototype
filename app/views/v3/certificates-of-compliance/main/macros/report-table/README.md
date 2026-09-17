# reportTable

One set of figures as a table with a proportional bar per row.

```njk
{% from "v3/certificates-of-compliance/main/macros/report-table/macro.njk" import reportTable %}
{{ reportTable({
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
| `heading` | yes | What this set is of |
| `segments` | yes | The rows, in the ring's order. Each needs `label`, `key`, `count`, `percent` |
| `caption` | yes | Caption for the table, visually hidden |
| `countLabel` | yes | What the count column counts — the caller names it, because the two populations count different things |
| `total` | yes | The whole, the 100% the rows are shares of |
| `totalLabel` | yes | What that whole is |
| `headingLevel` | no | The heading's level, 2 by default. The size does not follow it — `govuk-heading-m` is set either way |

## Why a macro

It renders twice on `main/report`. With an include, the second caller's
`{% set %}` block overwrote the first's, so reordering the page would have
silently shown the first table's figures in the second — no error, just wrong
numbers.

## Why this shape

The numbers answer of the two designs under review, and the counterpart to
`report-chart/donut` — same figures, same order, same hierarchy, read down a
column instead of round a ring.

Cards put each figure in its own box, which made three states hard to compare:
the reader had to hold one number in their head while looking at the next, and
nothing on the page showed the difference between them. A table sets the counts
and the percentages on a shared edge so they line up, and the bar gives the
comparison the cards were missing — the same job the ring's arc lengths do.

Colour matches the ring and means the same thing: green for obligations met, red
for not met, grey for the absence.

Only the states and their whole. A submitted subtotal row was tried and read as
a fourth state a producer could be in rather than as two of the rows above it
added up — that figure belongs in the heading, where the caller puts it.

## Accessibility

The bar is decorative and carries no figure of its own. Every row states its
count and its percentage as text, so nothing depends on the bar or on its
colour. Bar width is set as a custom property rather than a width, following the
half-doughnut already in v3.

## What the callers pass, and why

**The obligated-producers set** (`report-body`) is the same three states the ring
variant draws, in the same order. Every producer obligated to send a certificate
ends the period in exactly one of them, so the three counts are the obligated
total and the percentages sum to 100.

Cancelled is not among them. It is not an outcome — a producer cancelled in
December either resubmitted and was accepted, or still has a certificate to
send, so they are already counted in one of the three. It is broken down
separately, as it is on the ring design.

**The cancellations set** asks a different question from the summary, so it has a
different whole: the organisations that cancelled, not the producers obligated.
One entry per organisation, not per cancellation — a producer that cancelled
twice and then resubmitted put it right once. There is no separate submitted
figure, because the whole is what cancelled and every one of them is already in
one of the rows.

**The reasons set** is of cancellations rather than of organisations, because a
reason belongs to a decision: a producer cancelled twice for two different
reasons appears under both. The colours mean nothing there — these are reasons,
not a pass and a fail.

## Styles

`.v3-report-bars` and its children live in `_v3.scss`, inside the `.v3` scope.
Every caller is a v3 page, so that ancestor is present. A caller outside v3
would render this unstyled — lift the rules into their own partial first.
