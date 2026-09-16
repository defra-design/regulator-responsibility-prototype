// ============================================
// SUBMISSION FILES — shared CSV loader
// ============================================
// Loads the example submission files in app/assets/submission-files/ (see its
// README for what is there and where each file came from) and parses them into
// { headers, rows } so any POC can render them in-system with the shared
// data-table component (app/views/includes/data-table.njk).
//
// Source: https://www.gov.uk/government/publications/extended-producer-responsibility-for-packaging-example-file-for-packaging-data
//
// Usage:
//   const { listSubmissionFiles, getSubmissionFile } = require('../../lib/submission-files');
//   const file = getSubmissionFile('2025-lp'); // { id, title, headers, rows, ... }

const fs = require('fs');
const path = require('path');

// Every example submission file lives under app/assets/submission-files/, in a
// folder per file type, so there is one place to look for them.
const PACKAGING_DIR = path.join(__dirname, '../assets/submission-files/packaging-data');
const ORG_DETAILS_DIR = path.join(__dirname, '../assets/submission-files/organisation-details');
const BRAND_DIR = path.join(__dirname, '../assets/submission-files/brand');
const PARTNER_DIR = path.join(__dirname, '../assets/submission-files/partner');
const CHECKLIST_DIR = path.join(__dirname, '../assets/compliance-checklist/dp-large');
// Frozen copies of the two CSoC downloads as they stood before 10 September
// 2026, so a reader can put them beside what the routes serve now and see what
// changed. Snapshots, not live data — nothing regenerates them.
const CSOC_BASELINE_DIR = path.join(__dirname, '../assets/csoc-download-baseline');
// The same two downloads after 10 September 2026. Held as a snapshot as well as
// served live, so the cell-by-cell comparison is a diff of two fixed files
// rather than of a moving target — see scripts/generate-csv-comparison.js.
const CSOC_CURRENT_DIR = path.join(__dirname, '../assets/csoc-download-current');

// Registry of the published example files. `title`/`description` mirror the
// GOV.UK publication page verbatim; do not reword.
// `dir` overrides where the CSV is read from (defaults to PACKAGING_DIR).
// `internal: true` entries are loadable by id via getSubmissionFile() but are
// excluded from listSubmissionFiles() so they don't show on the /submission-files
// index — used for files consumed by a specific POC rather than published there.
// `caption` overrides the viewer's default "Packaging data submission" caption
// for files that are not packaging submissions (e.g. checklists, registrations).
const REGISTRY = [
  {
    id: '2025-lp',
    file: 'example-2025-large-producer.csv',
    title: 'Example file for large producer 2025 submissions'
  },
  {
    id: '2025-sp',
    file: 'example-2025-small-producer.csv',
    title: 'Example file for small producer 2025 submissions'
  },
  {
    id: '2025-cs',
    file: 'example-2025-compliance-scheme.csv',
    title: 'Example file for 2025 compliance scheme submissions'
  },
  {
    id: '2023-2024',
    file: 'example-2023-2024.csv',
    title: 'Example for 2023/2024 submissions'
  },
  {
    id: 'registration',
    file: 'sample-registration.csv',
    dir: ORG_DETAILS_DIR,
    title: 'Example registration submission file',
    caption: 'Registration submission',
    internal: true
  },
  {
    id: 'sample-packaging-h2',
    file: 'sample-2025-h2.csv',
    title: 'Sample packaging data file',
    internal: true
  },
  {
    id: 'registration-small',
    file: 'sample-registration-small-producer.csv',
    dir: ORG_DETAILS_DIR,
    title: 'Example small producer registration file',
    caption: 'Registration submission',
    internal: true
  },
  {
    id: 'brand',
    file: 'template-brand-details.csv',
    dir: BRAND_DIR,
    title: 'Brand information template',
    caption: 'Brand information',
    internal: true
  },
  {
    id: 'partner',
    file: 'template-partner-details.csv',
    dir: PARTNER_DIR,
    title: 'Partner information template',
    caption: 'Partner information',
    internal: true
  },
  {
    id: 'checklist-registration',
    file: '[REG] registration-details-checklist-2026.csv',
    dir: CHECKLIST_DIR,
    title: 'Registration details checklist 2026',
    caption: 'Compliance checklist',
    internal: true
  },
  {
    id: 'checklist-pom-h1',
    file: '[REG]packaging-data-pom-checklist-2026.csv',
    dir: CHECKLIST_DIR,
    title: 'Packaging data (POM) checklist 2026 — H1 version',
    caption: 'Compliance checklist',
    internal: true
  },
  {
    id: 'checklist-pom-h2',
    file: '[H2] DR H2 2026 checklist (2)(Packaging Checklist H2).csv',
    dir: CHECKLIST_DIR,
    title: 'Packaging data (POM) checklist 2026 — H2 version',
    caption: 'Compliance checklist',
    internal: true
  },
  // The CSoC downloads as they stood before 10 September 2026. Reached from the
  // comparison doc rather than the submission-files index — these are not
  // packaging submissions, so they are internal.
  {
    id: 'csoc-current-report-dp',
    file: 'report-direct-producers.csv',
    dir: CSOC_CURRENT_DIR,
    title: 'Data viz - v1, direct producers — after 10 September 2026',
    caption: 'CSoC download snapshot',
    internal: true
  },
  {
    id: 'csoc-current-report-cs',
    file: 'report-compliance-schemes.csv',
    dir: CSOC_CURRENT_DIR,
    title: 'Data viz - v1, compliance schemes — after 10 September 2026',
    caption: 'CSoC download snapshot',
    internal: true
  },
  {
    id: 'csoc-current-list-dp',
    file: 'list-direct-producers.csv',
    dir: CSOC_CURRENT_DIR,
    title: 'Reporting in workflow - v2, direct producers — after 10 September 2026',
    caption: 'CSoC download snapshot',
    internal: true
  },
  {
    id: 'csoc-current-list-cs',
    file: 'list-compliance-schemes.csv',
    dir: CSOC_CURRENT_DIR,
    title: 'Reporting in workflow - v2, compliance schemes — after 10 September 2026',
    caption: 'CSoC download snapshot',
    internal: true
  },
  {
    id: 'csoc-baseline-report-dp',
    file: 'report-direct-producers.csv',
    dir: CSOC_BASELINE_DIR,
    title: 'Data viz - v1, direct producers — before 10 September 2026',
    caption: 'CSoC download baseline',
    internal: true
  },
  {
    id: 'csoc-baseline-report-cs',
    file: 'report-compliance-schemes.csv',
    dir: CSOC_BASELINE_DIR,
    title: 'Data viz - v1, compliance schemes — before 10 September 2026',
    caption: 'CSoC download baseline',
    internal: true
  },
  {
    id: 'csoc-baseline-list-dp',
    file: 'list-direct-producers.csv',
    dir: CSOC_BASELINE_DIR,
    title: 'Reporting in workflow - v2, direct producers — before 10 September 2026',
    caption: 'CSoC download baseline',
    internal: true
  },
  {
    id: 'csoc-baseline-list-cs',
    file: 'list-compliance-schemes.csv',
    dir: CSOC_BASELINE_DIR,
    title: 'Reporting in workflow - v2, compliance schemes — before 10 September 2026',
    caption: 'CSoC download baseline',
    internal: true
  }
];

// Minimal RFC-4180-ish CSV parser. Handles quoted fields, escaped quotes and
// CRLF line endings. Strips a leading UTF-8 BOM from the first field.
function parseCsv (text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  // Drop BOM if present.
  if (text.charCodeAt(0) === 0xFEFF) {
    text = text.slice(1);
  }

  for (let i = 0; i < text.length; i++) {
    const char = text[i];

    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else { inQuotes = false; }
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field); field = '';
    } else if (char === '\n' || char === '\r') {
      // Close the field/row; swallow the paired \n of a \r\n.
      if (char === '\r' && text[i + 1] === '\n') { i++; }
      row.push(field); field = '';
      rows.push(row); row = [];
    } else {
      field += char;
    }
  }
  // Flush any trailing field/row not terminated by a newline.
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  // Drop a trailing empty row (file ending in a newline).
  if (rows.length && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') {
    rows.pop();
  }
  return rows;
}

// Parse one registry entry into { id, title, file, headers, rows, rowCount }.
function loadFile (entry) {
  const text = fs.readFileSync(path.join(entry.dir || PACKAGING_DIR, entry.file), 'utf8');
  const parsed = parseCsv(text);
  const headers = parsed.length ? parsed[0] : [];
  const rows = parsed.slice(1);
  return {
    id: entry.id,
    title: entry.title,
    caption: entry.caption || null,
    file: entry.file,
    headers: headers,
    rows: rows,
    rowCount: rows.length
  };
}

// List all files with row counts, without loading every row into the result.
function listSubmissionFiles () {
  return REGISTRY.filter(function (entry) { return !entry.internal; }).map(function (entry) {
    const loaded = loadFile(entry);
    return {
      id: loaded.id,
      title: loaded.title,
      file: loaded.file,
      columnCount: loaded.headers.length,
      rowCount: loaded.rowCount
    };
  });
}

// Get a single parsed file by id, or null if unknown.
function getSubmissionFile (id) {
  const entry = REGISTRY.find(function (e) { return e.id === id; });
  return entry ? loadFile(entry) : null;
}

// Absolute path to a file's CSV on disk (for streaming a download), or null.
function getSubmissionFilePath (id) {
  const entry = REGISTRY.find(function (e) { return e.id === id; });
  return entry ? path.join(entry.dir || PACKAGING_DIR, entry.file) : null;
}

module.exports = { listSubmissionFiles, getSubmissionFile, getSubmissionFilePath };
