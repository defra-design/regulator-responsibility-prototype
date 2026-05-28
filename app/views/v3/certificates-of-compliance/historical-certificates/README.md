# Historical certificates — Multi-year compliance search

**Status:** Active (iteration in progress)

**Entry point:** `/v3/certificates-of-compliance/historical-certificates/regulator-index--historical`

**Route file:** `app/routes/v3/main-coc.js`

## Key pages

| File | Purpose |
|------|---------|
| `regulator-index--historical.njk` | Landing page variant with inline search box in CoC card |
| `search-results.njk` | Search results page (search by org name or ID) |
| `organisation-view.njk` | Individual org view with 7-year compliance history table |

## Flow

1. User enters search term on regulator index or search-results page
2. Results show matching organisations with name, type, and ID
3. Selecting an org shows their compliance history (2020–2026)
4. Each year links to the certificate detail page for that year
