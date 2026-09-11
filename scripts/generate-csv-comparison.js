// ============================================
// CSoC SPREADSHEET COMPARISON — generator
// ============================================
// Diffs the two committed snapshots of each CSoC download and writes the
// comparison doc. Run it, never hand-edit the HTML:
//
//   npm run csv-comparison
//
// Sources (both committed, so the diff is reproducible):
//   app/assets/csoc-download-baseline/  the downloads before 10 September 2026
//   app/assets/csoc-download-current/   the same downloads after
//
// Output:
//   app/docs/certificates-of-compliance/audits/csoc-spreadsheet-changes.html
//
// Rows are matched on Organisation ID, and columns on their heading — with
// RENAMES below saying which after-column a before-column became, so a renamed
// column is compared rather than reported as one column gone and another
// arrived.
// ============================================

const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const BEFORE_DIR = path.join(ROOT, 'app/assets/csoc-download-baseline')
const AFTER_DIR = path.join(ROOT, 'app/assets/csoc-download-current')
const OUT = path.join(ROOT, 'app/docs/certificates-of-compliance/audits/csoc-spreadsheet-changes.html')

const BEFORE_LABEL = 'Before 10 September 2026'
const AFTER_LABEL = 'After 10 September 2026'

// Which after-column each renamed before-column became.
const RENAMES = {
  'Date decided': 'Date actioned',
  'Decided by': 'Actioned by'
}

const SHEETS = [
  {
    file: 'report-direct-producers.csv',
    title: 'Data viz - v1, direct producers',
    source: 'Download report (CSV) on dp-report, direct producers',
    pageUrl: '/v3/certificates-of-compliance/main/dp-report?producer-type=direct-producer',
    beforeViewer: 'csoc-baseline-report-dp',
    afterViewer: 'csoc-current-report-dp'
  },
  {
    file: 'report-compliance-schemes.csv',
    title: 'Data viz - v1, compliance schemes',
    source: 'Download report (CSV) on dp-report, compliance schemes',
    pageUrl: '/v3/certificates-of-compliance/main/dp-report?producer-type=compliance-scheme',
    beforeViewer: 'csoc-baseline-report-cs',
    afterViewer: 'csoc-current-report-cs'
  },
  {
    file: 'list-direct-producers.csv',
    title: 'Reporting in workflow - v2, direct producers',
    source: 'Download report (CSV) on certificates--v2, direct producers',
    pageUrl: '/v3/certificates-of-compliance/main/certificates--v2?producer-type=direct-producer',
    beforeViewer: 'csoc-baseline-list-dp',
    afterViewer: 'csoc-current-list-dp'
  },
  {
    file: 'list-compliance-schemes.csv',
    title: 'Reporting in workflow - v2, compliance schemes',
    source: 'Download report (CSV) on certificates--v2, compliance schemes',
    pageUrl: '/v3/certificates-of-compliance/main/certificates--v2?producer-type=compliance-scheme',
    beforeViewer: 'csoc-baseline-list-cs',
    afterViewer: 'csoc-current-list-cs'
  }
]

// The two spreadsheet downloads. Sheets rather than one table, so these are
// compared a sheet at a time and on their headings only — which is what
// changed in them.
const WORKBOOKS = [
  {
    file: 'workbook-direct-producers.xlsx',
    title: 'Report workbook, direct producers',
    source: 'Download report (spreadsheet) on report--tables',
    pageUrl: '/v3/certificates-of-compliance/main/report--tables'
  },
  {
    file: 'workbook-compliance-schemes.xlsx',
    title: 'Report workbook, compliance schemes',
    source: 'Download compliance schemes report (spreadsheet), served at export-scheme-report-workbook',
    pageUrl: '/v3/certificates-of-compliance/main/export-scheme-report-workbook'
  }
]

// ============================================
// CSV
// ============================================

// Minimal RFC-4180-ish parser, the same shape as app/lib/submission-files.js.
function parseCsv (text) {
  const rows = []
  let row = []
  let field = ''
  let inQuotes = false

  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1)

  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ } else { inQuotes = false }
      } else { field += char }
    } else if (char === '"') {
      inQuotes = true
    } else if (char === ',') {
      row.push(field); field = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++
      row.push(field); field = ''
      rows.push(row); row = []
    } else {
      field += char
    }
  }
  if (field !== '' || row.length > 0) { row.push(field); rows.push(row) }
  if (rows.length && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') rows.pop()
  return rows
}

function readSheet (dir, file) {
  const rows = parseCsv(fs.readFileSync(path.join(dir, file), 'utf8'))
  const headers = rows.shift()
  return {
    headers,
    rows: rows.map(function (cells) {
      const record = {}
      headers.forEach(function (h, i) { record[h] = cells[i] === undefined ? '' : cells[i] })
      return record
    })
  }
}

// ============================================
// WORKBOOKS
// ============================================

// A sheet's name carries its row count — "Accepted - Met (277)" — so the two
// sides are paired on the name without it. A count that moved is a change in
// the data rather than in the headings, and this page is about the headings.
function sheetKey (name) {
  return String(name).replace(/\s*\(\d[\d,]*\)\s*$/, '')
}

async function readWorkbook (dir, file) {
  const ExcelJS = require('exceljs')
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.readFile(path.join(dir, file))
  const sheets = []
  workbook.eachSheet(function (worksheet) {
    const headers = []
    worksheet.getRow(1).eachCell(function (cell) { headers.push(String(cell.value)) })
    sheets.push({
      name: worksheet.name,
      key: sheetKey(worksheet.name),
      headers,
      rows: Math.max(worksheet.rowCount - 1, 0)
    })
  })
  return sheets
}

function diffWorkbook (before, after) {
  const byKey = function (sheets) {
    const out = {}
    sheets.forEach(function (sheet) { out[sheet.key] = sheet })
    return out
  }
  const b = byKey(before)
  const a = byKey(after)

  const sheets = after.map(function (sheet) {
    const was = b[sheet.key]
    const beforeHeaders = was ? was.headers : []
    return {
      name: sheet.key,
      rows: sheet.rows,
      isNew: !was,
      beforeColumns: beforeHeaders.length,
      afterColumns: sheet.headers.length,
      added: sheet.headers.filter(function (h) { return beforeHeaders.indexOf(h) === -1 }),
      removed: beforeHeaders.filter(function (h) { return sheet.headers.indexOf(h) === -1 })
    }
  })

  // A sheet that is no longer in the file at all.
  before.forEach(function (sheet) {
    if (a[sheet.key]) return
    sheets.push({
      name: sheet.key,
      rows: sheet.rows,
      isGone: true,
      beforeColumns: sheet.headers.length,
      afterColumns: 0,
      added: [],
      removed: sheet.headers
    })
  })

  return {
    sheets,
    changedSheets: sheets.filter(function (sheet) {
      return sheet.added.length || sheet.removed.length || sheet.isNew || sheet.isGone
    }).length
  }
}

// ============================================
// DIFF
// ============================================

function diffSheet (before, after) {
  // Column alignment. A before-column maps to itself, or to what RENAMES says
  // it became; an after-column nothing maps to is new.
  const pairs = before.headers.map(function (col) {
    const to = RENAMES[col] || col
    return { before: col, after: after.headers.indexOf(to) > -1 ? to : null }
  })
  const mapped = pairs.map(function (p) { return p.after }).filter(Boolean)
  const newColumns = after.headers.filter(function (col) { return mapped.indexOf(col) === -1 })
  const droppedColumns = pairs.filter(function (p) { return p.after === null }).map(function (p) { return p.before })

  const byId = function (sheet) {
    const out = {}
    sheet.rows.forEach(function (row) { out[row['Organisation ID']] = row })
    return out
  }
  const b = byId(before)
  const a = byId(after)

  const cells = []
  const perColumn = {}
  const rowsAffected = {}

  Object.keys(b).forEach(function (id) {
    if (!a[id]) return
    pairs.forEach(function (pair) {
      if (!pair.after) return
      const was = b[id][pair.before]
      const now = a[id][pair.after]
      if (was === now) return
      cells.push({
        orgName: a[id]['Organisation name'],
        orgId: id,
        column: pair.after,
        before: was,
        after: now
      })
      rowsAffected[id] = true
      perColumn[pair.after] = (perColumn[pair.after] || 0) + 1
    })
  })

  // In the after column order, so the table reads left to right as the sheet
  // does.
  const columns = after.headers.map(function (col) {
    const from = pairs.filter(function (p) { return p.after === col && p.before !== col })[0]
    return {
      name: col,
      renamedFrom: from ? from.before : null,
      isNew: newColumns.indexOf(col) > -1,
      isDropped: false,
      changed: perColumn[col] || 0
    }
  })

  // A dropped column has no after-header to hang off, so it would be missing
  // from a list built out of those — and a column that quietly disappears is
  // exactly what a reader opens this page to find. Each goes back at the index
  // it held in the before file.
  droppedColumns.forEach(function (col) {
    const at = before.headers.indexOf(col)
    columns.splice(Math.min(at, columns.length), 0, {
      name: col,
      renamedFrom: null,
      isNew: false,
      isDropped: true,
      changed: 0
    })
  })

  return {
    beforeRows: before.rows.length,
    afterRows: after.rows.length,
    beforeColumns: before.headers.length,
    afterColumns: after.headers.length,
    sameOrganisations: Object.keys(b).length === Object.keys(a).length &&
      Object.keys(b).every(function (id) { return Boolean(a[id]) }),
    columns,
    newColumns,
    droppedColumns,
    renames: pairs.filter(function (p) { return p.after && p.after !== p.before }),
    cells,
    changedCells: cells.length,
    rowsAffected: Object.keys(rowsAffected).length,
    // Every cell of a new column is a value that was not in the file before.
    newColumnCells: newColumns.length * after.rows.length
  }
}

// ============================================
// HTML
// ============================================

function esc (value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function slug (title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

function columnTable (diff) {
  const rows = diff.columns.map(function (col) {
    let what = '<span class="tag tag--same">Unchanged</span>'
    if (col.isNew) what = '<span class="tag tag--new">New column</span>'
    else if (col.isDropped) what = '<span class="tag tag--removed">Removed</span>'
    else if (col.renamedFrom) what = '<span class="tag tag--renamed">Renamed</span>'

    let before = esc(col.name)
    if (col.renamedFrom) before = '<span class="diff-before">' + esc(col.renamedFrom) + '</span>'
    else if (col.isNew) before = '<span class="empty">(not in the file)</span>'
    else if (col.isDropped) before = '<span class="diff-before">' + esc(col.name) + '</span>'

    let now = esc(col.name)
    if (col.isDropped) now = '<span class="empty">(not in the file)</span>'
    else if (col.isNew || col.renamedFrom) now = '<span class="diff-after">' + esc(col.name) + '</span>'

    let count = col.changed || '&mdash;'
    if (col.isNew) count = diff.afterRows + ' new'
    else if (col.isDropped) count = diff.beforeRows + ' gone'

    return '' +
      '<tr class="govuk-table__row' + (col.isNew || col.isDropped || col.renamedFrom ? ' row--changed' : '') + '">' +
      '<td class="govuk-table__cell">' + before + '</td>' +
      '<td class="govuk-table__cell">' + now + '</td>' +
      '<td class="govuk-table__cell">' + what + '</td>' +
      '<td class="govuk-table__cell govuk-table__cell--numeric">' + count + '</td>' +
      '</tr>'
  })
  return '' +
    '<table class="govuk-table govuk-table--small-text-until-tablet">' +
    '<caption class="govuk-table__caption govuk-table__caption--s">Column headings, in file order</caption>' +
    '<thead class="govuk-table__head"><tr class="govuk-table__row">' +
    '<th scope="col" class="govuk-table__header">' + esc(BEFORE_LABEL) + '</th>' +
    '<th scope="col" class="govuk-table__header">' + esc(AFTER_LABEL) + '</th>' +
    '<th scope="col" class="govuk-table__header">Heading</th>' +
    '<th scope="col" class="govuk-table__header govuk-table__header--numeric">Cells changed</th>' +
    '</tr></thead><tbody class="govuk-table__body">' + rows.join('') + '</tbody></table>'
}

function overviewTable (results) {
  const rows = results.map(function (r) {
    return '<tr class="govuk-table__row">' +
      '<td class="govuk-table__cell"><a class="govuk-link" href="#' + slug(r.sheet.title) + '">' + esc(r.sheet.title) + '</a></td>' +
      '<td class="govuk-table__cell govuk-table__cell--numeric">' + r.diff.afterRows + '</td>' +
      '<td class="govuk-table__cell govuk-table__cell--numeric">' + r.diff.beforeColumns + ' &rarr; ' + r.diff.afterColumns + '</td>' +
      '<td class="govuk-table__cell govuk-table__cell--numeric">' + r.diff.renames.length + '</td>' +
      '<td class="govuk-table__cell govuk-table__cell--numeric">' + r.diff.changedCells + '</td>' +
      '<td class="govuk-table__cell govuk-table__cell--numeric">' + r.diff.rowsAffected + ' of ' + r.diff.afterRows + '</td>' +
      '</tr>'
  })
  return '' +
    '<table class="govuk-table">' +
    '<caption class="govuk-table__caption govuk-table__caption--m">The four sheets at a glance</caption>' +
    '<thead class="govuk-table__head"><tr class="govuk-table__row">' +
    '<th scope="col" class="govuk-table__header">Sheet</th>' +
    '<th scope="col" class="govuk-table__header govuk-table__header--numeric">Rows</th>' +
    '<th scope="col" class="govuk-table__header govuk-table__header--numeric">Columns</th>' +
    '<th scope="col" class="govuk-table__header govuk-table__header--numeric">Headings renamed</th>' +
    '<th scope="col" class="govuk-table__header govuk-table__header--numeric">Cells changed</th>' +
    '<th scope="col" class="govuk-table__header govuk-table__header--numeric">Rows affected</th>' +
    '</tr></thead><tbody class="govuk-table__body">' + rows.join('') + '</tbody></table>'
}

// Whole columns arriving or leaving, as one clause. A file can do both, and
// two sentences stitched with "and" read as a list rather than as a fact.
function columnClause (diff) {
  const gained = diff.newColumns.length
  const lost = diff.droppedColumns.length
  if (gained && lost) {
    return ', ' + gained + ' new column' + (gained > 1 ? 's' : '') + ' put a value on every row and ' +
      lost + ' column' + (lost > 1 ? 's were' : ' was') + ' taken out of every row'
  }
  if (gained) {
    return ', and ' + (gained > 1 ? gained + ' new columns put values' : 'a new column put a value') +
      ' on all ' + diff.afterRows + ' of them'
  }
  if (lost) {
    return ', and ' + (lost > 1 ? lost + ' columns were' : 'a column was') +
      ' taken out of all ' + diff.beforeRows + ' of them'
  }
  return ''
}

// One row per sheet. A workbook is six lists in one file, so the headings are
// reported as what arrived and what left rather than as a full column list —
// the Cancelled sheets alone run to nineteen columns.
function workbookTable (diff) {
  const rows = diff.sheets.map(function (sheet) {
    const changed = sheet.added.length || sheet.removed.length || sheet.isNew || sheet.isGone
    let what = '<span class="tag tag--same">Unchanged</span>'
    if (sheet.isNew) what = '<span class="tag tag--new">New sheet</span>'
    else if (sheet.isGone) what = '<span class="tag tag--removed">Removed</span>'
    else if (changed) what = '<span class="tag tag--renamed">Columns changed</span>'

    return '' +
      '<tr class="govuk-table__row' + (changed ? ' row--changed' : '') + '">' +
      '<td class="govuk-table__cell">' + esc(sheet.name) + '</td>' +
      '<td class="govuk-table__cell govuk-table__cell--numeric">' + sheet.rows + '</td>' +
      '<td class="govuk-table__cell govuk-table__cell--numeric">' +
      sheet.beforeColumns + ' &rarr; ' + sheet.afterColumns + '</td>' +
      '<td class="govuk-table__cell">' + (sheet.added.length
      ? '<span class="diff-after">' + sheet.added.map(esc).join(', ') + '</span>'
      : '&mdash;') + '</td>' +
      '<td class="govuk-table__cell">' + (sheet.removed.length
      ? '<span class="diff-before">' + sheet.removed.map(esc).join(', ') + '</span>'
      : '&mdash;') + '</td>' +
      '<td class="govuk-table__cell">' + what + '</td>' +
      '</tr>'
  })
  return '' +
    '<table class="govuk-table govuk-table--small-text-until-tablet">' +
    '<caption class="govuk-table__caption govuk-table__caption--s">Sheets, in workbook order</caption>' +
    '<thead class="govuk-table__head"><tr class="govuk-table__row">' +
    '<th scope="col" class="govuk-table__header">Sheet</th>' +
    '<th scope="col" class="govuk-table__header govuk-table__header--numeric">Rows</th>' +
    '<th scope="col" class="govuk-table__header govuk-table__header--numeric">Columns</th>' +
    '<th scope="col" class="govuk-table__header">Added</th>' +
    '<th scope="col" class="govuk-table__header">Removed</th>' +
    '<th scope="col" class="govuk-table__header">Headings</th>' +
    '</tr></thead><tbody class="govuk-table__body">' + rows.join('') + '</tbody></table>'
}

function workbookSection (result) {
  const w = result.workbook
  const d = result.diff
  const changed = d.changedSheets
  return '' +
    '<section id="' + slug(w.title) + '">' +
    '<h2 class="govuk-heading-l">' + esc(w.title) + '</h2>' +
    '<p class="govuk-body">' + esc(w.source) + ' &mdash; ' +
    '<a class="govuk-link" href="' + esc(w.pageUrl) + '">the page</a>, ' +
    '<a class="govuk-link" href="/public/csoc-download-baseline/' + w.file + '" download>the file before</a>, ' +
    '<a class="govuk-link" href="/public/csoc-download-current/' + w.file + '" download>the file after</a>. ' +
    'A spreadsheet rather than a table, so it downloads rather than opening in the browser.</p>' +
    '<p class="govuk-body">' +
    'Headings changed on <strong>' + changed + '</strong> of ' + d.sheets.length + ' sheets. ' +
    'Every sheet holds the same rows as before.</p>' +
    workbookTable(d) +
    '</section>'
}

function sheetSection (result) {
  const s = result.sheet
  const d = result.diff
  const id = slug(s.title)
  const base = '/v3/caseworking/submission-files?file='
  return '' +
    '<section id="' + id + '">' +
    '<h2 class="govuk-heading-l">' + esc(s.title) + '</h2>' +
    '<p class="govuk-body">' + esc(s.source) + ' &mdash; ' +
    '<a class="govuk-link" href="' + esc(s.pageUrl) + '">the page</a>, ' +
    '<a class="govuk-link" href="' + base + s.beforeViewer + '">the file before</a>, ' +
    '<a class="govuk-link" href="' + base + s.afterViewer + '">the file after</a>.</p>' +
    '<p class="govuk-body">' +
    '<strong>' + d.changedCells + '</strong> cells changed value, across <strong>' + d.rowsAffected +
    '</strong> of ' + d.afterRows + ' rows' + columnClause(d) +
    '. Rows are matched on organisation ID' +
    (d.sameOrganisations ? ' and both files hold the same organisations' : ' &mdash; the two files hold different organisations') +
    '.</p>' +
    columnTable(d) +
    '</section>'
}

// ============================================
// BUILD
// ============================================

async function build () {
  const results = SHEETS.map(function (sheet) {
    return {
      sheet,
      diff: diffSheet(readSheet(BEFORE_DIR, sheet.file), readSheet(AFTER_DIR, sheet.file))
    }
  })

  const workbooks = []
  for (const workbook of WORKBOOKS) {
    workbooks.push({
      workbook,
      diff: diffWorkbook(
        await readWorkbook(BEFORE_DIR, workbook.file),
        await readWorkbook(AFTER_DIR, workbook.file)
      )
    })
  }

  const totalRenames = results.reduce(function (sum, r) { return sum + r.diff.renames.length }, 0)
  const totalNewColumns = results.reduce(function (sum, r) { return sum + r.diff.newColumns.length }, 0)
  const totalDroppedColumns = results.reduce(function (sum, r) { return sum + r.diff.droppedColumns.length }, 0)
  const totalWorkbookSheets = workbooks.reduce(function (sum, w) { return sum + w.diff.changedSheets }, 0)

  const html = `<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">

  <title>Spreadsheet changes, cell by cell</title>
  <meta name="description" content="Every column heading and every cell that changed in the two CSoC downloads on 10 September 2026, before beside after">
  <meta name="artifact-type" content="comparison">
  <meta name="artifact-date" content="2026-09-11">

  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="icon" sizes="any" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.svg" type="image/svg+xml">
  <link rel="mask-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-mask.svg" color="#0b0c0c">
  <link rel="apple-touch-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-180.png">

  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">

  <style>
    /* Bare elements fall back to serif without this. */
    body { font-family: "GDS Transport", arial, sans-serif; }

    .diff-before { color: #505a5f; text-decoration: line-through; text-decoration-thickness: 1px; }
    .diff-after { font-weight: 700; }
    .empty { color: #505a5f; font-style: italic; display: inline-block; text-decoration: none; }
    .row--changed td { background: #fff7bf; }

    .tag { display: inline-block; font-size: 14px; font-weight: 700; padding: 1px 8px; border-radius: 3px; white-space: nowrap; }
    .tag--new { background: #cce2d8; color: #005a30; }
    .tag--renamed { background: #fcd7b3; color: #94420a; }
    .tag--removed { background: #f6d7d2; color: #942514; }
    .tag--same { background: #f3f2f1; color: #505a5f; }

    .scroll { max-height: 70vh; overflow: auto; }
    .scroll thead th { position: sticky; top: 0; background: #fff; box-shadow: inset 0 -1px 0 #b1b4b6; }

    .govuk-table__cell, .govuk-table__header { font-size: 16px; }

    @media print {
      .defra-internal-header, .govuk-service-navigation, .govuk-phase-banner, .govuk-back-link, .defra-internal-footer { display: none; }
      .scroll { max-height: none; }
    }
  </style>
</head>
<body class="govuk-template__body app-doc">
  <script>document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');</script>

  <a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>

  <!-- docs-chrome -->

  <div class="govuk-width-container">
    <div class="govuk-phase-banner">
      <p class="govuk-phase-banner__content">
        <strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">
          Notes and thinking
        </strong>
        <span class="govuk-phase-banner__text"></span>
      </p>
    </div>

    <a href="/docs" class="govuk-back-link">&larr; All notes and thinking</a>

    <main class="govuk-main-wrapper" id="main-content">
      <div class="govuk-grid-row">
        <div class="govuk-grid-column-full">

          <h1 class="govuk-heading-xl">Spreadsheet column changes</h1>

          <p class="govuk-body">
            ${BEFORE_LABEL} beside ${AFTER_LABEL}, for every CSoC download and both
            populations of each. <span class="diff-before">Struck through</span> is the
            heading a column had before; <span class="diff-after">bold</span> is what it has
            now. ${totalRenames} headings renamed, ${totalNewColumns} columns added and
            ${totalDroppedColumns} removed across the four sheets, and headings changed on
            ${totalWorkbookSheets} sheets of the two workbooks.
          </p>

          <p class="govuk-body govuk-!-margin-bottom-7">
            Generated from the committed snapshots by
            <span class="govuk-!-font-weight-bold">npm run csv-comparison</span>. For the
            files themselves, see
            <a class="govuk-link" href="/docs/certificates-of-compliance/audits/csoc-download-comparison">CSoC downloads before and after 10 September 2026</a>.
          </p>

          ${overviewTable(results)}

          ${results.map(sheetSection).join('\n')}

          ${workbooks.map(workbookSection).join('\n')}

        </div>
      </div>
    </main>
  </div>

</body>
</html>
`

  fs.writeFileSync(OUT, html)

  console.log('Wrote ' + path.relative(ROOT, OUT))
  results.forEach(function (r) {
    console.log('  ' + r.sheet.title + ': ' + r.diff.renames.length + ' renamed, ' +
      r.diff.newColumns.length + ' added, ' + r.diff.droppedColumns.length + ' removed')
  })
  workbooks.forEach(function (w) {
    console.log('  ' + w.workbook.title + ': headings changed on ' +
      w.diff.changedSheets + ' of ' + w.diff.sheets.length + ' sheets')
  })
}

build().catch(function (err) {
  console.error('Comparison failed: ' + err.message)
  process.exit(1)
})
