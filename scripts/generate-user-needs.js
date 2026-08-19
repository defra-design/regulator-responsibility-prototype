// Generates the central regulator user needs doc and its CSV from the JSON model.
// The model is the single source of truth — edit app/docs/caseworking/research/_user-needs.json
// and re-run this script. Never hand-edit the generated HTML.
//
// Usage: node scripts/generate-user-needs.js
//
// The model's "crosswalk" key is kept as a record of where each retired ID went,
// but is no longer rendered. Each need's "supersedes" still shows "Was CC2" in
// the In prototype column, which is how a retired ID is traced now.

const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const modelPath = path.join(root, 'app/docs/caseworking/research/_user-needs.json')
const htmlPath = path.join(root, 'app/docs/caseworking/research/regulator-user-needs.html')
const csvPath = path.join(root, 'app/assets/user-needs/regulator-user-needs.csv')

const model = JSON.parse(fs.readFileSync(modelPath, 'utf8'))

function esc (s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const STATUS_TAG = {
  'In prototype': 'govuk-tag--green',
  Partly: 'govuk-tag--yellow',
  'Not in prototype': 'govuk-tag--grey'
}

function slug (title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

// A sub-need (CM-2.1) is nested under its parent, so it gets an indent class.
function isSub (id) {
  return id.split('-')[1].indexOf('.') !== -1
}

// One row per row of the source sheet, one cell per source column, in source
// order. The ID cell shows the assigned ID where the log left it blank.
function needRow (n) {
  const parts = ['                <tr class="govuk-table__row">']
  model.columns.forEach(function (h) {
    const cls = 'govuk-table__cell col-' + slug(h)
    let v
    if (h === 'ID') {
      v = '<span class="uid' + (isSub(n.id) ? ' uid--sub' : '') +
        (n.idAssigned ? ' uid--assigned' : '') + '">' + esc(n.id) + '</span>'
    } else {
      v = esc(n.cells[h])
    }
    parts.push('                  <td class="' + cls + '">' + v + '</td>')
  })
  const tag = STATUS_TAG[n.status]
  parts.push('                  <td class="govuk-table__cell col-in-prototype">' +
    (tag ? '<strong class="govuk-tag ' + tag + '">' + esc(n.status) + '</strong>' : '') +
    (n.statusNote ? '<span class="statusnote">' + esc(n.statusNote) + '</span>' : '') +
    (n.supersedes && n.supersedes.length
      ? '<span class="was">Was ' + n.supersedes.map(esc).join(', ') + '</span>' : '') +
    '</td>')
  parts.push('                </tr>')
  return parts.join('\n')
}

// The whole sheet as one table: source column headings, source row order.
function needsTable () {
  return [
    '          <div class="table-scroll">',
    '            <table class="govuk-table needs">',
    '              <caption class="govuk-table__caption govuk-table__caption--s govuk-visually-hidden">Regulator user needs by activity</caption>',
    '              <thead class="govuk-table__head">',
    '                <tr class="govuk-table__row">',
    model.columns.map(function (h) {
      return '                  <th scope="col" class="govuk-table__header col-' + slug(h) + '">' + esc(h) + '</th>'
    }).join('\n'),
    '                  <th scope="col" class="govuk-table__header col-in-prototype">In prototype</th>',
    '                </tr>',
    '              </thead>',
    '              <tbody class="govuk-table__body">',
    model.needs.map(needRow).join('\n'),
    '              </tbody>',
    '            </table>',
    '          </div>'
  ].join('\n')
}

const counts = model.needs.reduce(function (acc, n) {
  acc[n.status] = (acc[n.status] || 0) + 1
  return acc
}, {})
const assessed = model.needs.filter(function (n) { return /Assessed against/.test(n.statusBasis) }).length
const placeholders = model.needs.filter(function (n) { return n.placeholder })
const assignedIds = model.needs.filter(function (n) { return n.idAssigned }).length
const withNeed = model.needs.length - placeholders.length

const html = `<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">

  <title>[Research] Regulator user needs</title>
  <meta name="description" content="The central log of every regulator user need, grouped by activity with a stable ID and whether the prototype meets it.">
  <meta name="artifact-type" content="research">
  <meta name="artifact-date" content="${esc(model.meta.imported)}">

  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="icon" sizes="any" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.svg" type="image/svg+xml">
  <link rel="mask-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-mask.svg" color="#0b0c0c">
  <link rel="apple-touch-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-180.png">

  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">

  <style>
    /* GOV.UK Frontend sets GDS Transport per-class, not on <body>. Set it here so
       bare elements (span/dt/dd/td) don't fall back to Times. */
    body { font-family: "GDS Transport", arial, sans-serif; }

    /* Prominent statement block — no tinted callout box */
    .key-statement { border-left: 8px solid #1d70b8; background: #f2f7fb; padding: 18px 24px; margin: 12px 0 24px; border-radius: 0 6px 6px 0; }
    .key-statement p { margin: 0; font-weight: 700; font-size: 1.375rem; line-height: 1.35; color: #0b0c0c; }

    /* Contents nav */
    .contents-nav { background: #f3f2f1; padding: 16px 22px; margin: 0 0 32px; border-radius: 4px; }
    .contents-nav h2 { margin-top: 0; }
    .contents-nav ol { margin-bottom: 0; }

    /* Needs table — the sheet reproduced, so it is wide and scrolls in its own box */
    .table-scroll { overflow-x: auto; margin-bottom: 40px; }
    table.needs { font-size: 14px; width: 100%; min-width: 1600px; }
    table.needs th, table.needs td { vertical-align: top; padding-right: 12px; }
    table.needs .col-id { width: 70px; }
    table.needs .col-level { width: 52px; }
    table.needs .col-activity { width: 130px; }
    table.needs .col-i-need { width: 200px; }
    table.needs .col-so-that { width: 160px; }
    table.needs .col-pain-point { width: 300px; }
    table.needs .col-notes { width: 130px; }
    table.needs .col-in-prototype { width: 150px; }
    table.needs .uid { font-weight: 700; white-space: nowrap; }
    table.needs .uid--sub { font-weight: 400; padding-left: 10px; }
    table.needs .uid--assigned { font-weight: 400; color: #505a5f; }
    table.needs .govuk-tag { white-space: normal; }
    table.needs .was { display: block; margin-top: 6px; color: #505a5f; font-size: 13px; }
    table.needs .statusnote { display: block; margin-top: 6px; color: #505a5f; font-size: 13px; }

    /* Section separators between activity tables */
    section.theme { margin-bottom: 40px; }

    @media print {
      .defra-internal-header, .govuk-service-navigation, .govuk-phase-banner, .govuk-back-link, .defra-internal-footer { display: none; }
    }
  </style>
</head>
<body class="govuk-template__body">
  <script>document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');</script>

  <a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>

  <!-- docs-chrome -->

  <div class="govuk-width-container">
    <div class="govuk-phase-banner">
      <p class="govuk-phase-banner__content">
        <strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">
          Documentation
        </strong>
        <span class="govuk-phase-banner__text">Research &middot; User needs</span>
      </p>
    </div>

    <a href="/docs" class="govuk-back-link">&larr; All docs</a>

    <main class="govuk-main-wrapper" id="main-content">
      <div class="govuk-grid-row">
        <div class="govuk-grid-column-full">

          <h1 class="govuk-heading-xl">[Research] Regulator user needs</h1>

          <div class="govuk-grid-row">
            <div class="govuk-grid-column-two-thirds">

              <div class="key-statement">
                <p>This is the central user needs log for the regulator capability. It supersedes every earlier user needs list. Everything we design and build should trace back to a need on this page.</p>
              </div>

              <p class="govuk-body">
                Needs are grouped by <strong>activity</strong> &mdash; what a regulator is doing at the time, rather than which
                part of the service they are in. ${model.activities.length} activities, ${model.needs.length} rows:
                ${withNeed} needs and ${placeholders.length} rows the log has reserved an ID for but not yet written a need against.
              </p>

              <p class="govuk-body">
                Source: <strong>${esc(model.meta.source)}</strong>, imported ${esc(model.meta.imported)}.
                Needs are shown exactly as written in the log, including its own spelling and punctuation.
                Downloads: <a class="govuk-link" href="/public/user-needs/regulator-user-needs.csv">regulator-user-needs.csv</a>
                and the <a class="govuk-link" href="/public/user-needs/User%20needs%20log_RPD%20Regulators.ods">source spreadsheet</a>.
              </p>

              <h2 class="govuk-heading-m" id="how-to-use">How to use these</h2>
              <p class="govuk-body">
                Every need has a stable ID &mdash; for example <strong>MA-1</strong> or <strong>CM-2.4</strong>. The letters are the
                activity, the number continues the numbering in the source log, and a decimal marks a sub-need of the need above it.
                Use the ID as a shorthand to:
              </p>
              <ul class="govuk-list govuk-list--bullet">
                <li>state which need a page, feature or design option addresses (&ldquo;this view covers CM-3.1 and CM-3.2&rdquo;)</li>
                <li>check a design meets the need before a stakeholder review</li>
                <li>spot needs the prototype hasn&rsquo;t addressed yet</li>
              </ul>
              <p class="govuk-body">
                IDs are a reference handle for this prototype, not official requirement numbers. They stay fixed so links and
                citations do not break. If you are looking for an older ID &mdash; <strong>CC2</strong>, <strong>SPV1</strong>,
                <strong>ALLOC-09</strong> &mdash; the <strong>In prototype</strong> column names the retired IDs each need replaces.
              </p>

              <h2 class="govuk-heading-m" id="coverage">Prototype coverage</h2>
              <p class="govuk-body">
                The <strong>In prototype</strong> column shows whether the v3 prototype demonstrates each need:
              </p>
              <ul class="govuk-list">
                <li><strong class="govuk-tag govuk-tag--green">In prototype</strong> &nbsp;built and shown in the prototype</li>
                <li><strong class="govuk-tag govuk-tag--yellow">Partly</strong> &nbsp;part of the need is shown, or only in a limited or early form</li>
                <li><strong class="govuk-tag govuk-tag--grey">Not in prototype</strong> &nbsp;not built yet</li>
              </ul>
              <p class="govuk-body">
                Of ${withNeed} needs: <strong>${counts['In prototype'] || 0} in the prototype</strong>,
                <strong>${counts.Partly || 0} partly</strong>, and <strong>${counts['Not in prototype'] || 0} not in the prototype</strong>.
              </p>
              <p class="govuk-body">
                ${withNeed - assessed} statuses are carried forward from the retired register, which was assessed
                on 30 June 2026. ${assessed} were assessed against the prototype on 6 August 2026, because the retired
                register either had no equivalent need or gave conflicting answers for one. Those ${assessed} carry a note
                explaining what the prototype does.
              </p>
              <p class="govuk-body">
                Status reflects what the prototype shows, not how finished it is. Three needs are about the underlying
                data &mdash; live data (XC-1), a single source of truth (XC-2) and query transparency (XC-3). A static
                prototype can point at these but cannot prove them.
              </p>

              <h2 class="govuk-heading-m" id="fidelity">What this page shows</h2>
              <p class="govuk-body">
                The table is the sheet: its columns, its column headings, its row order, its wording. Nothing is
                reworded, merged or tidied. One column is ours and sits after the sheet&rsquo;s own &mdash;
                <strong>In prototype</strong>, which also names the retired IDs each need replaces.
              </p>
              <p class="govuk-body">
                ${placeholders.length ? placeholders.map(function (n) { return '<strong>' + esc(n.id) + '</strong>' }).join(' and ') + ' are rows the log holds with an ID and no need written against them yet. They are shown as they stand.' : ''}
                ${assignedIds} of the ${model.needs.length} rows had a blank ID cell; those carry an assigned ID, shown in a lighter weight.
              </p>
              <p class="govuk-body">
                The log has no sub-needs for the caseworker&rsquo;s own view of their work &mdash; seeing their caseload,
                ordering it oldest first, priority flags, completed cases, the audit trail, case notes. The retired
                register held seven. They all now point at <strong>CM-4</strong>. Worth raising with Fia and the BA
                if that detail needs to come back into the log.
              </p>

            </div>
          </div>

          <nav class="contents-nav" aria-label="Contents">
            <h2 class="govuk-heading-s">On this page</h2>
            <ol class="govuk-list govuk-list--number">
              <li><a class="govuk-link" href="#needs">All needs by activity</a>
                <ul class="govuk-list">
${model.activities.map(function (a) {
  const n = model.needs.filter(function (x) { return x.activityKey === a.key }).length
  return '                  <li>' + esc(a.title) + ' (' + esc(a.key) + ') &middot; ' + n + '</li>'
}).join('\n')}
                </ul>
              </li>
            </ol>
          </nav>

          <h2 class="govuk-heading-l" id="needs">All needs by activity</h2>
          <p class="govuk-body">Reproduced from the &ldquo;${esc(model.meta.sourceSheet)}&rdquo; sheet, in its order, with its column headings.</p>

${needsTable()}

          <div class="govuk-grid-row">
            <div class="govuk-grid-column-two-thirds">
              <hr class="govuk-section-break govuk-section-break--visible govuk-section-break--l">
              <p class="govuk-body-s govuk-!-margin-bottom-1"><strong>Source:</strong> ${esc(model.meta.source)}.</p>
              <p class="govuk-body-s govuk-!-margin-bottom-1">Download: <a class="govuk-link" href="/public/user-needs/regulator-user-needs.csv">regulator-user-needs.csv</a></p>
              <p class="govuk-body-s">Generated from <code>app/docs/caseworking/research/_user-needs.json</code> by <code>scripts/generate-user-needs.js</code>. Edit the JSON, not this page.</p>
            </div>
          </div>

        </div>
      </div>
    </main>
  </div>

</body>
</html>
`

fs.writeFileSync(htmlPath, html)

// CSV export of the same model.
function cell (s) {
  const v = String(s == null ? '' : s)
  return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v
}
const csv = [model.columns.concat(['In prototype', 'Status note', 'Status basis', 'Replaces']).map(cell).join(',')]
model.needs.forEach(function (n) {
  const row = model.columns.map(function (h) { return h === 'ID' ? n.id : n.cells[h] })
  csv.push(row.concat([n.status, n.statusNote, n.statusBasis, (n.supersedes || []).join(' ')]).map(cell).join(','))
})
fs.writeFileSync(csvPath, csv.join('\n') + '\n')

console.log('Wrote ' + htmlPath)
console.log('Wrote ' + csvPath)
console.log(model.needs.length + ' needs across ' + model.activities.length + ' activities')
