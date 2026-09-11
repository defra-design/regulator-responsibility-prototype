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

// Joins the two halves of a transition key. A cell can hold a date, a name or
// a comma, so the separator has to be something a CSV cannot carry.
const SEP = '\u0000'

const SHEETS = [
  {
    file: 'report-direct-producers.csv',
    title: 'Period report, direct producers',
    source: 'Download report (CSV) on dp-report, direct producers',
    pageUrl: '/v3/certificates-of-compliance/main/dp-report?producer-type=direct-producer',
    beforeViewer: 'csoc-baseline-report-dp',
    afterViewer: 'csoc-current-report-dp'
  },
  {
    file: 'report-compliance-schemes.csv',
    title: 'Period report, compliance schemes',
    source: 'Download report (CSV) on dp-report, compliance schemes',
    pageUrl: '/v3/certificates-of-compliance/main/dp-report?producer-type=compliance-scheme',
    beforeViewer: 'csoc-baseline-report-cs',
    afterViewer: 'csoc-current-report-cs'
  },
  {
    file: 'list-direct-producers.csv',
    title: 'Certificates list v2, direct producers',
    source: 'Download report (CSV) on certificates--v2, direct producers',
    pageUrl: '/v3/certificates-of-compliance/main/certificates--v2?producer-type=direct-producer',
    beforeViewer: 'csoc-baseline-list-dp',
    afterViewer: 'csoc-current-list-dp'
  },
  {
    file: 'list-compliance-schemes.csv',
    title: 'Certificates list v2, compliance schemes',
    source: 'Download report (CSV) on certificates--v2, compliance schemes',
    pageUrl: '/v3/certificates-of-compliance/main/certificates--v2?producer-type=compliance-scheme',
    beforeViewer: 'csoc-baseline-list-cs',
    afterViewer: 'csoc-current-list-cs'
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
      if (!perColumn[pair.after]) perColumn[pair.after] = { count: 0, transitions: {} }
      perColumn[pair.after].count++
      const key = was + SEP + now
      perColumn[pair.after].transitions[key] = (perColumn[pair.after].transitions[key] || 0) + 1
    })
  })

  // In the after column order, so the tables read left to right as the sheet does.
  const columns = after.headers.map(function (col) {
    const from = pairs.filter(function (p) { return p.after === col && p.before !== col })[0]
    const stats = perColumn[col]
    return {
      name: col,
      renamedFrom: from ? from.before : null,
      isNew: newColumns.indexOf(col) > -1,
      changed: stats ? stats.count : 0,
      transitions: stats
        ? Object.keys(stats.transitions).map(function (key) {
          const parts = key.split(SEP)
          return { before: parts[0], after: parts[1], count: stats.transitions[key] }
        }).sort(function (x, y) { return y.count - x.count })
        : []
    }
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

// An empty cell is a real value in a spreadsheet, and "" would read as a typo,
// so it is named rather than shown as nothing.
function cellValue (value) {
  if (value === '') return '<span class="empty">(empty)</span>'
  return esc(value)
}

function slug (title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

function columnTable (diff) {
  const rows = diff.columns.map(function (col) {
    let what = '<span class="tag tag--same">Unchanged</span>'
    if (col.isNew) what = '<span class="tag tag--new">New column</span>'
    else if (col.renamedFrom) what = '<span class="tag tag--renamed">Renamed</span>'
    return '' +
      '<tr class="govuk-table__row' + (col.isNew || col.renamedFrom ? ' row--changed' : '') + '">' +
      '<td class="govuk-table__cell">' + (col.renamedFrom ? '<span class="diff-before">' + esc(col.renamedFrom) + '</span>' : (col.isNew ? '<span class="empty">(not in the file)</span>' : esc(col.name))) + '</td>' +
      '<td class="govuk-table__cell">' + (col.isNew || col.renamedFrom ? '<span class="diff-after">' + esc(col.name) + '</span>' : esc(col.name)) + '</td>' +
      '<td class="govuk-table__cell">' + what + '</td>' +
      '<td class="govuk-table__cell govuk-table__cell--numeric">' + (col.isNew ? diff.afterRows + ' new' : (col.changed || '&mdash;')) + '</td>' +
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

function transitionTable (diff) {
  const rows = []
  diff.columns.forEach(function (col) {
    if (col.isNew) {
      rows.push('<tr class="govuk-table__row row--changed">' +
        '<td class="govuk-table__cell"><strong>' + esc(col.name) + '</strong></td>' +
        '<td class="govuk-table__cell"><span class="empty">(not in the file)</span></td>' +
        '<td class="govuk-table__cell"><span class="diff-after">a value on every row</span></td>' +
        '<td class="govuk-table__cell govuk-table__cell--numeric">' + diff.afterRows + '</td></tr>')
      return
    }
    col.transitions.forEach(function (t, i) {
      rows.push('<tr class="govuk-table__row row--changed">' +
        '<td class="govuk-table__cell">' + (i === 0 ? '<strong>' + esc(col.name) + '</strong>' : '') + '</td>' +
        '<td class="govuk-table__cell"><span class="diff-before">' + cellValue(t.before) + '</span></td>' +
        '<td class="govuk-table__cell"><span class="diff-after">' + cellValue(t.after) + '</span></td>' +
        '<td class="govuk-table__cell govuk-table__cell--numeric">' + t.count + '</td></tr>')
    })
  })
  if (!rows.length) {
    return '<p class="govuk-body">No cell in this sheet changed value.</p>'
  }
  return '' +
    '<table class="govuk-table govuk-table--small-text-until-tablet">' +
    '<caption class="govuk-table__caption govuk-table__caption--s">Every change, grouped &mdash; each row accounts for that many cells</caption>' +
    '<thead class="govuk-table__head"><tr class="govuk-table__row">' +
    '<th scope="col" class="govuk-table__header">Column</th>' +
    '<th scope="col" class="govuk-table__header">Was</th>' +
    '<th scope="col" class="govuk-table__header">Now</th>' +
    '<th scope="col" class="govuk-table__header govuk-table__header--numeric">Cells</th>' +
    '</tr></thead><tbody class="govuk-table__body">' + rows.join('') + '</tbody></table>'
}

function cellTable (diff) {
  if (!diff.cells.length) return ''
  const rows = diff.cells.map(function (cell) {
    return '<tr class="govuk-table__row">' +
      '<td class="govuk-table__cell">' + esc(cell.orgName) + '</td>' +
      '<td class="govuk-table__cell">' + esc(cell.orgId) + '</td>' +
      '<td class="govuk-table__cell">' + esc(cell.column) + '</td>' +
      '<td class="govuk-table__cell"><span class="diff-before">' + cellValue(cell.before) + '</span></td>' +
      '<td class="govuk-table__cell"><span class="diff-after">' + cellValue(cell.after) + '</span></td>' +
      '</tr>'
  })
  return '' +
    '<details class="govuk-details">' +
    '<summary class="govuk-details__summary"><span class="govuk-details__summary-text">' +
    'Every changed cell, one per row (' + diff.changedCells + ')</span></summary>' +
    '<div class="govuk-details__text">' +
    '<div class="scroll">' +
    '<table class="govuk-table govuk-table--small-text-until-tablet">' +
    '<caption class="govuk-table__caption govuk-visually-hidden">Every changed cell in this sheet</caption>' +
    '<thead class="govuk-table__head"><tr class="govuk-table__row">' +
    '<th scope="col" class="govuk-table__header">Organisation</th>' +
    '<th scope="col" class="govuk-table__header">ID</th>' +
    '<th scope="col" class="govuk-table__header">Column</th>' +
    '<th scope="col" class="govuk-table__header">Was</th>' +
    '<th scope="col" class="govuk-table__header">Now</th>' +
    '</tr></thead><tbody class="govuk-table__body">' + rows.join('') + '</tbody></table>' +
    '</div></div></details>'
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
    '</strong> of ' + d.afterRows + ' rows' +
    (d.newColumns.length ? ', and a new column put a value on all ' + d.afterRows + ' of them' : '') +
    '. Rows are matched on organisation ID' +
    (d.sameOrganisations ? ' and both files hold the same organisations' : ' &mdash; the two files hold different organisations') +
    '.</p>' +
    columnTable(d) +
    transitionTable(d) +
    cellTable(d) +
    '</section>'
}

// ============================================
// BUILD
// ============================================

const results = SHEETS.map(function (sheet) {
  return {
    sheet,
    diff: diffSheet(readSheet(BEFORE_DIR, sheet.file), readSheet(AFTER_DIR, sheet.file))
  }
})

const totalCells = results.reduce(function (sum, r) { return sum + r.diff.changedCells }, 0)
const totalRenames = results.reduce(function (sum, r) { return sum + r.diff.renames.length }, 0)
const totalNewColumns = results.reduce(function (sum, r) { return sum + r.diff.newColumns.length }, 0)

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

          <h1 class="govuk-heading-xl">Spreadsheet changes, cell by cell</h1>

          <p class="govuk-body">
            ${BEFORE_LABEL} beside ${AFTER_LABEL}, for both CSoC downloads and both
            populations of each. <span class="diff-before">Struck through</span> is what a
            cell or heading held before; <span class="diff-after">bold</span> is what it holds
            now. ${totalRenames} headings renamed, ${totalNewColumns} columns added,
            ${totalCells} cells changed value.
          </p>

          <p class="govuk-body govuk-!-margin-bottom-7">
            Generated from the two committed snapshots by
            <span class="govuk-!-font-weight-bold">npm run csv-comparison</span>. For the
            files themselves and what sits behind the change, see
            <a class="govuk-link" href="/docs/certificates-of-compliance/audits/csoc-download-comparison">CSoC downloads before and after 10 September 2026</a>.
          </p>

          ${overviewTable(results)}

          ${results.map(sheetSection).join('\n')}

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
  console.log('  ' + r.sheet.title + ': ' + r.diff.changedCells + ' cells, ' +
    r.diff.rowsAffected + '/' + r.diff.afterRows + ' rows, ' +
    r.diff.renames.length + ' renamed, ' + r.diff.newColumns.length + ' new column(s)' +
    (r.diff.droppedColumns.length ? ', ' + r.diff.droppedColumns.length + ' dropped' : ''))
})
console.log('  total: ' + totalCells + ' changed cells')
