# Submission files

Every example submission file the prototype uses, in one place. These are the
files a producer uploads to RPD: packaging data, organisation details, brand
information and partner information.

Put any new example submission file here, in the folder for its type.

## What is here

| File | What it is | Where it came from |
|---|---|---|
| `packaging-data/example-2025-large-producer.csv` | Packaging data for a large producer, 2025 | [GOV.UK example file for packaging data](https://www.gov.uk/government/publications/extended-producer-responsibility-for-packaging-example-file-for-packaging-data) |
| `packaging-data/example-2025-small-producer.csv` | Packaging data for a small producer, 2025 | The same GOV.UK publication |
| `packaging-data/example-2025-compliance-scheme.csv` | Packaging data for a compliance scheme, 2025 | The same GOV.UK publication |
| `packaging-data/example-2023-2024.csv` | Packaging data for 2023 and 2024 | The same GOV.UK publication |
| `packaging-data/sample-2025-h2.csv` | One producer's H2 2025 packaging data, 51 rows | Made for the prototype |
| `organisation-details/sample-registration.csv` | Organisation details for a registration, 10 organisations | Made for the prototype |
| `organisation-details/sample-registration-small-producer.csv` | A small producer registration: size `S`, turnover `1.9`, tonnage `49`, type `PAR` | Made for the prototype |
| `brand/template-brand-details.csv` | Brand information | RPD template |
| `partner/template-partner-details.csv` | Partner information | RPD template |

## Using them

**In a page.** `app/lib/submission-files.js` reads and parses these into
`{ headers, rows }`, so a file can be shown in a table without downloading it:

```js
const { listSubmissionFiles, getSubmissionFile } = require('../../lib/submission-files');
const file = getSubmissionFile('2025-lp');
```

Render with the `dataTable` macro in `app/views/includes/data-table.njk`. The
file viewer at `/v3/caseworking/submission-files` lists them.

Files marked `internal: true` in that registry load by id but stay off the
viewer's index, because a specific prototype uses them rather than the viewer
publishing them.

**As a download or link.** They are served from `/public/submission-files/`,
for example `/public/submission-files/packaging-data/sample-2025-h2.csv`.

## Not here

- **`app/assets/compliance-checklist/dp-large/`** — the EA's working checklists.
  Regulators fill these in; producers do not submit them.

The prototype's own downloads, such as the certificates and statements of
compliance report, are generated when the user asks for them, so there are no
stored copies to keep in step.
