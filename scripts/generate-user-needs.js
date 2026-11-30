// Generates the central regulator user needs doc and its CSV from the JSON model.
// The model is the single source of truth — edit app/docs/caseworking/research/_user-needs.json
// and re-run this script. Never hand-edit the generated HTML.
//
// Usage: node scripts/generate-user-needs.js
//
// The model's "crosswalk" key records where each earlier ID went — the August 2026
// IDs (MA-1, CM-2.4) and the retired register's (CC2, ALLOC-09) — but is not
// rendered. Each need's "supersedes" shows "Was MA-1, CC2" in the In prototype
// column, which is how an older ID is traced now.
//
// To refresh the log from a new export of the sheet, run scripts/import-user-needs.js
// first; it rewrites the model and keeps each row's prototype status by ID.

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
  'Not in prototype': 'govuk-tag--grey',
  'Not assessed': 'govuk-tag--blue'
}

function slug (title) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

// One row per row of the source sheet, one cell per source column, in source
// order. Cells are kept by position because the sheet repeats two headings
// ("So that", "Notes") under both its column groups.
function needRow (n) {
  const parts = ['                <tr class="govuk-table__row">']
  model.columns.forEach(function (h, i) {
    const cls = 'govuk-table__cell col-' + slug(h)
    const v = i === 0 ? '<span class="uid">' + esc(n.id) + '</span>' : esc(n.cells[i])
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

// The whole sheet as one table: its column groups, column headings and row order.
function groupRow () {
  const cells = model.columnGroups.map(function (g) {
    return '                  <th scope="colgroup" class="govuk-table__header group' + (g.title ? '' : ' group--blank') + '" colspan="' + g.span + '">' + esc(g.title) + '</th>'
  })
  cells.push('                  <th scope="colgroup" class="govuk-table__header group group--ours">PROTOTYPE</th>')
  return ['                <tr class="govuk-table__row">'].concat(cells, ['                </tr>']).join('\n')
}

function needsTable () {
  return [
    '          <div class="table-scroll">',
    '            <table class="govuk-table needs">',
    '              <caption class="govuk-table__caption govuk-table__caption--s govuk-visually-hidden">Regulator user needs by activity</caption>',
    '              <thead class="govuk-table__head">',
    groupRow(),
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
const fromRetired = model.needs.filter(function (n) { return /retired register/.test(n.statusBasis) }).length
const notAssessed = model.needs.filter(function (n) { return n.status === 'Not assessed' })
const previousIds = model.needs.filter(function (n) { return (n.supersedes || []).some(function (s) { return /^(MA|CM|AI|EC|AP|XC)-/.test(s) }) }).length
const withNeed = model.needs.length
const sub = model.columns.indexOf('Sub-activty (if relevant)')
const subActivities = model.needs.reduce(function (acc, n) {
  const v = sub !== -1 && n.cells[sub]
  if (v && !acc.includes(v)) acc.push(v)
  return acc
}, [])

const html = `<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">

  <title>Regulator user needs: central log</title>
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
    table.needs { font-size: 14px; width: 100%; min-width: 2200px; }
    table.needs th, table.needs td { vertical-align: top; padding-right: 12px; }
    table.needs th.group { font-size: 12px; letter-spacing: 0.04em; color: #505a5f; border-bottom: 0; padding-bottom: 2px; }
    table.needs th.group--blank { border-bottom: 0; }
    table.needs .col-id { width: 70px; }
    table.needs .col-date-added-if-new { width: 90px; }
    table.needs .col-activity { width: 120px; }
    table.needs .col-sub-activty-if-relevant { width: 120px; }
    table.needs .col-i-need { width: 200px; }
    table.needs .col-so-that { width: 160px; }
    table.needs .col-pain-point { width: 280px; }
    table.needs .col-notes { width: 130px; }
    table.needs .col-business-requirement { width: 220px; }
    table.needs .col-in-prototype { width: 150px; }
    table.needs .uid { font-weight: 700; white-space: nowrap; }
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

          <h1 class="govuk-heading-xl">Regulator user needs: central log</h1>

          <div class="govuk-grid-row">
            <div class="govuk-grid-column-two-thirds">

              <div class="key-statement">
                <p>This is the central user needs log for the regulator capability. It supersedes every earlier user needs list. Everything we design and build should trace back to a need on this page.</p>
              </div>

              <p class="govuk-body">
                Needs are grouped by <strong>activity</strong> &mdash; what a regulator is doing at the time, rather than which
                part of the service they are in. ${model.activities.length} activities, ${model.needs.length} needs. Casework management is
                further split into ${subActivities.length} sub-activities.
              </p>

              <p class="govuk-body">
                Source: <strong>${esc(model.meta.source)}</strong>, imported ${esc(model.meta.imported)}.
                Needs are shown exactly as written in the log, including its own spelling and punctuation.
                Downloads: <a class="govuk-link" href="/public/user-needs/regulator-user-needs.csv">regulator-user-needs.csv</a> (this table),
                the <a class="govuk-link" href="/public/user-needs/${esc(model.meta.sourceFile)}">source sheet as exported</a>
                and the <a class="govuk-link" href="/public/user-needs/User%20needs%20log_RPD%20Regulators.ods">previous version of the log</a> (ODS, August 2026).
              </p>

              <h2 class="govuk-heading-m" id="how-to-use">How to use these</h2>
              <p class="govuk-body">
                Every need has a stable ID &mdash; for example <strong>MON-01</strong> or <strong>CWM-04</strong>. The letters show the
                activity. The number is the one used in the source log. Use the ID as a shorthand to:
              </p>
              <ul class="govuk-list govuk-list--bullet">
                <li>state which need a page, feature or design option addresses (&ldquo;this view covers CWM-16 and CWM-12&rdquo;)</li>
                <li>check a design meets the need before a stakeholder review</li>
                <li>spot needs the prototype hasn&rsquo;t addressed yet</li>
              </ul>
              <p class="govuk-body">
                IDs are the log&rsquo;s own, not official requirement numbers. The log was renumbered in October 2026.
                The IDs from August 2026 (<strong>MA-1</strong>, <strong>CM-2.4</strong>) and from the retired register before that
                (<strong>CC2</strong>, <strong>ALLOC-09</strong>) are no longer in use. Pages, change records and docs written before
                then still cite them. Use the <strong>In prototype</strong> column to find the row for an old ID.
                ${previousIds} of the ${model.needs.length} needs carry an August 2026 ID.
              </p>

              <h2 class="govuk-heading-m" id="coverage">Prototype coverage</h2>
              <p class="govuk-body">
                The <strong>In prototype</strong> column shows whether the v3 prototype demonstrates each need:
              </p>
              <ul class="govuk-list">
                <li><strong class="govuk-tag govuk-tag--green">In prototype</strong> &nbsp;built and shown in the prototype</li>
                <li><strong class="govuk-tag govuk-tag--yellow">Partly</strong> &nbsp;part of the need is shown, or only in a limited or early form</li>
                <li><strong class="govuk-tag govuk-tag--grey">Not in prototype</strong> &nbsp;not built yet</li>
                ${counts['Not assessed'] ? '<li><strong class="govuk-tag govuk-tag--blue">Not assessed</strong> &nbsp;new in this version of the log and not yet checked against the prototype</li>' : ''}
              </ul>
              <p class="govuk-body">
                Of ${withNeed} needs: <strong>${counts['In prototype'] || 0} in the prototype</strong>,
                <strong>${counts.Partly || 0} partly</strong>, <strong>${counts['Not in prototype'] || 0} not in the prototype</strong>${counts['Not assessed'] ? ' and <strong>' + counts['Not assessed'] + ' not assessed</strong>' : ''}.
              </p>
              <p class="govuk-body">
                Statuses were carried across from the August 2026 log by matching each need&rsquo;s wording and pain point.
                ${fromRetired} keep the status from the retired register&rsquo;s assessment on 30 June 2026. ${assessed} were assessed
                against the prototype on 6 August 2026 and have a note saying what the prototype does.
                ${notAssessed.length ? notAssessed.map(function (n) { return '<strong>' + esc(n.id) + '</strong>' }).join(', ') + (notAssessed.length === 1 ? ' is' : ' are') + ' new in this version and not yet assessed.' : ''}
              </p>
              <p class="govuk-body">
                Status reflects what the prototype shows, not how finished it is. Three needs are about the underlying
                data &mdash; live data (NFR-01), a single source of truth (NFR-02) and query transparency (NFR-03). A static
                prototype can point at these but cannot prove them.
              </p>

              <h2 class="govuk-heading-m" id="fidelity">What this page shows</h2>
              <p class="govuk-body">
                The table is the sheet: its column groups, its columns and their headings, its row order, its wording.
                Nothing is reworded, merged or tidied, including the log&rsquo;s own spelling and its notes to itself.
                One column is ours and sits after the sheet&rsquo;s own &mdash; <strong>In prototype</strong>, which also
                names the older IDs each need replaces.
              </p>
              <p class="govuk-body">
                The October 2026 version renumbered every need, added a business requirement against each, split casework
                management into sub-activities and added a sixth role column. The caseworker&rsquo;s own view of their work,
                which the August log had no rows for, now has its own needs (CWM-20 to CWM-26). Two IDs with no need
                written against them (MA-1.1, CM-2.10) were not carried over.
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
          <p class="govuk-body">Reproduced from the &ldquo;${esc(model.meta.sourceSheet)}&rdquo; sheet, in its order, with its column groups and headings.</p>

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
  const row = model.columns.map(function (h, i) { return i === 0 ? n.id : n.cells[i] })
  csv.push(row.concat([n.status, n.statusNote, n.statusBasis, (n.supersedes || []).join(' ')]).map(cell).join(','))
})
fs.writeFileSync(csvPath, csv.join('\n') + '\n')

console.log('Wrote ' + htmlPath)
console.log('Wrote ' + csvPath)
console.log(model.needs.length + ' needs across ' + model.activities.length + ' activities')
