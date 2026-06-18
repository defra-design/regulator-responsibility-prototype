# Dashboard — Progress overview variants

**Status:** Design exploration (testing different dashboard visualisation approaches)

**Entry point:** `/v3/certificates-of-compliance/dashboard/regulator-index--dashboard`

**Route file:** `app/routes/v3/certificates-of-compliance.js`

## Variants

These pages explore different approaches to showing submission progress at a glance:

| File | Variant | Description |
|------|---------|-------------|
| `certificates--charts.njk` | Half-doughnut charts | Semicircular progress arcs for each status category |
| `certificates--charts-overview.njk` | Charts + sub-nav overview | Charts with MoJ sub-navigation (Overview tab) |
| `certificates--charts-submissions.njk` | Charts + sub-nav submissions | Charts with MoJ sub-navigation (Submissions tab) |
| `certificates--stats.njk` | Big number stats | Large typographic numbers for each category |
| `certificates--stats-overview.njk` | Stats + sub-nav overview | Stats with MoJ sub-navigation |
| `certificates--stats-submissions.njk` | Stats + sub-nav submissions | Stats with MoJ sub-navigation |
| `certificates--doughnut.njk` | Full doughnut | Single full-circle doughnut with interactive tooltip |
| `certificates--doughnut-submissions.njk` | Doughnut + submissions | Full doughnut with submissions table |
| `certificates--cards-overview.njk` | Individual doughnut cards | One doughnut per status card |
| `certificates--cards-submissions.njk` | Cards + submissions | Doughnut cards with submissions table |
| `certificates--five-tabs.njk` | 5-tab layout | All statuses as top-level GDS tabs |
| `certificates--simplified-tabs.njk` | Simplified tabs | Reduced tab set |
| `certificates--sub-nav.njk` | MoJ sub-nav + nested tabs | Sub-nav for sections, tabs for sub-categories |
| `regulator-index--dashboard.njk` | Dashboard entry point | Landing page variant with dashboard card |

## Includes

Dashboard-specific includes in `includes/`:
- `progress-dashboard-charts.njk` — half-doughnut chart cards
- `progress-dashboard-stats.njk` — big-number stat cards
- `progress-dashboard-doughnut.njk` — full doughnut chart
- `progress-dashboard-cards.njk` — individual doughnut card set
- `progress-dashboard-sr-table.njk` — screen-reader accessible data table
- `progress-dashboard-header.njk` — shared dashboard header
- `submissions-tabs.njk` / `submissions-tabs--simplified.njk` — table variants
- `sub-nav-table.njk` — table for sub-nav variant
