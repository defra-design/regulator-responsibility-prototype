# Phase 26: CoC dashboard progress overview with half-doughnut charts - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-03-27
**Phase:** 26-coc-dashboard-progress-overview-with-half-doughnut-charts
**Areas discussed:** Chart placement and layout, Chart visual design, Data scope and logic, Interactivity

---

## Chart Placement and Layout

### Where should the dashboard sit?

| Option | Description | Selected |
|--------|-------------|----------|
| Above tabs (Recommended) | Between heading and tab navigation, always visible | ✓ |
| Collapsible panel above tabs | GOV.UK Details component, starts expanded | |
| Separate dashboard page | Dedicated page at /mvp/coc/ | |

**User's choice:** Above tabs
**Notes:** None

### Chart arrangement

| Option | Description | Selected |
|--------|-------------|----------|
| Single row of 4 | All in one row, govuk-grid-column-one-quarter | |
| 2x2 grid | Two rows of two, larger charts | ✓ |

**User's choice:** 2x2 grid
**Notes:** Submitted and action on top row

### Container style

| Option | Description | Selected |
|--------|-------------|----------|
| Light grey background panel | #f3f2f1 with padding | ✓ |
| No container, just spacing | White page, margin only | |
| You decide | Claude picks | |

**User's choice:** Light grey background panel
**Notes:** None

---

## Chart Visual Design

### Implementation approach

| Option | Description | Selected |
|--------|-------------|----------|
| Pure CSS (Recommended) | conic-gradient on half-circle div | ✓ |
| Inline SVG | SVG arc paths in template | |
| Chart.js | External library | |

**User's choice:** Pure CSS
**Notes:** None

### Label content

| Option | Description | Selected |
|--------|-------------|----------|
| Count and label below | "120 of 500" below arc | |
| Big number inside arc | Bold count inside arc | |
| Percentage inside, count below | % in arc, count below | ✓ |

**User's choice:** Percentage inside, count below
**Notes:** None

### Colours

| Option | Description | Selected |
|--------|-------------|----------|
| Match GOV.UK tag colours | Grey, red, green, blue matching tabs | ✓ |
| Single accent colour | All blue, differentiate by labels | |
| You decide | Claude picks | |

**User's choice:** Match GOV.UK tag colours
**Notes:** None

---

## Data Scope and Logic

### What does 'Submitted' mean?

| Option | Description | Selected |
|--------|-------------|----------|
| All who have submitted | awaiting + accepted + cancelled | |
| Awaiting review only | Matches current 'Submitted' tab | ✓ |

**User's choice:** Awaiting review only — each chart shows its count against total orgs
**Notes:** May need to change language to "Awaiting review"

### Needs action definition

| Option | Description | Selected |
|--------|-------------|----------|
| Awaiting review only | Same as awaiting review | |
| Awaiting review + late | Broader, includes late | |
| Drop this chart | Remove redundant chart | |

**User's choice:** Other — "Awaiting review only. Late submissions are non-compliant and that data is passed on to enforcement."
**Notes:** Important domain insight — late = enforcement, not regulator action

### Chart consolidation

| Option | Description | Selected |
|--------|-------------|----------|
| 3 charts only | Awaiting review, Accepted, Cancelled | |
| 4 charts, different framing | Each tab as its own chart vs total orgs | ✓ |
| Keep original 4 as described | With overlap | |

**User's choice:** 4 charts, different framing
**Notes:** Awaiting review, Accepted, Cancelled, Not submitted

### Session overrides

| Option | Description | Selected |
|--------|-------------|----------|
| Yes, reflect session overrides | Real-time updates from accept/cancel | ✓ |
| Static from JSON only | Base data only | |

**User's choice:** Yes, reflect session overrides
**Notes:** None

### Design variants

**User's choice:** Other — requested 2 design variants: (1) half-doughnut charts, (2) large typographic stat numbers
**Notes:** Both use same layout and data, only visual representation differs

---

## Interactivity

### Click behaviour

| Option | Description | Selected |
|--------|-------------|----------|
| Link to matching tab | Click navigates to tab | |
| Display only | No interaction | ✓ |
| You decide | Claude picks | |

**User's choice:** Display only
**Notes:** None

---

## Claude's Discretion

- Exact sizing of half-doughnut arcs
- Typography sizing for big-stats variant
- Whether to add section heading above dashboard
- Responsive behaviour on smaller screens

## Deferred Ideas

None — discussion stayed within phase scope
