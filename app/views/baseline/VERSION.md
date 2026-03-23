# Baseline

This version documents the as-is process for regulators. This will form a baseline to iterate on based on user/business needs.

## What this version explores

- Documenting the current regulator intake workflow before iterating
- Basic registration submission list with filtering
- Organisation detail view with payment breakdown
- Team member management

## Key pages

| Page | Path | Purpose |
|---|---|---|
| Regulator index | /baseline/regulator-index | Landing page with 6 main task links |
| Registration list | /baseline/manage-registration/manage-registration | Filterable list of registration submissions |
| Organisation details | /baseline/manage-registration/org-registration-details | Detail view for a single organisation |
| Manage account | /baseline/manage-account/manage-account | Team member list with add/remove |
| Add team member | /baseline/manage-account/add-team-member | Email input form |

## Route files

- `app/routes/baseline/index.js` — Minimal router setup (no custom routes, all auto-served)

## Data dependencies

- `submissions.json` — Registration submission data for list and detail views

## Includes

- `filter.njk` — Filter form (org name/ID, type, status, resubmission status, year)
- `before-content.njk` — Phase banner, back link, language selector
- `footer.njk` — Contact info and support links
- `language-selector.njk` — English/Welsh toggle

## Change log

| Date | Change |
|---|---|
| Jan 2026 | Initial baseline version created |
