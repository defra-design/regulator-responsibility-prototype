// Generates the central regulator user needs doc and its CSV from the JSON model.
// The model is the single source of truth — edit app/docs/caseworking/research/_user-needs.json
// and re-run this script. Never hand-edit the generated HTML.
//
// Usage: node scripts/generate-user-needs.js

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

function needRow (n) {
  const tag = STATUS_TAG[n.status] || 'govuk-tag--grey'
  const parts = []
  parts.push('                <tr class="govuk-table__row">')
  parts.push('                  <td class="govuk-table__cell"><span class="uid' + (isSub(n.id) ? ' uid--sub' : '') + '">' + esc(n.id) + '</span></td>')
  parts.push('                  <td class="govuk-table__cell"><strong class="govuk-tag ' + tag + '">' + esc(n.status) + '</strong>' +
    (n.statusNote ? '<span class="statusnote">' + esc(n.statusNote) + '</span>' : '') + '</td>')
  parts.push('                  <td class="govuk-table__cell">' + (n.level ? esc(n.level) : '<span class="pain empty">&mdash;</span>') + '</td>')

  let need = esc(n.need)
  if (n.soThat) need += '<span class="sothat">' + esc(n.soThat) + '</span>'
  const meta = []
  if (n.carriedOver) meta.push('<strong class="govuk-tag govuk-tag--blue">Carried over</strong>')
  if (n.supersedes && n.supersedes.length) {
    meta.push('<span class="was">Was ' + n.supersedes.map(esc).join(', ') + '</span>')
  }
  if (meta.length) need += '<span class="needmeta">' + meta.join(' ') + '</span>'
  if (n.notes) need += '<span class="sourcenote">Note in the log: ' + esc(n.notes) + '</span>'
  const roles = Object.keys(n.roles || {})
  if (roles.length) {
    need += '<span class="sourcenote">Roles in the log: ' +
      roles.map(function (r) { return esc(r) + ' ' + esc(n.roles[r]) }).join(' &middot; ') + '</span>'
  }
  parts.push('                  <td class="govuk-table__cell">' + need + '</td>')
  parts.push('                  <td class="govuk-table__cell">' + (n.painPoint
    ? '<span class="pain">' + esc(n.painPoint) + '</span>'
    : '<span class="pain empty">&mdash;</span>') + '</td>')
  parts.push('                </tr>')
  return parts.join('\n')
}

function activitySection (act) {
  const needs = model.needs.filter(function (n) { return n.activityKey === act.key })
  if (!needs.length) return ''
  return [
    '          <section class="theme">',
    '            <h3 class="govuk-heading-m" id="' + slug(act.title) + '">' + esc(act.title) +
      ' <span class="theme-count">(' + esc(act.key) + ') &middot; ' + needs.length + ' need' + (needs.length === 1 ? '' : 's') + '</span></h3>',
    '            <table class="govuk-table needs">',
    '              <colgroup><col class="col-id"><col class="col-status"><col class="col-level"><col class="col-need"><col class="col-pain"></colgroup>',
    '              <caption class="govuk-table__caption govuk-table__caption--s govuk-visually-hidden">' + esc(act.title) + ' user needs</caption>',
    '              <thead class="govuk-table__head">',
    '                <tr class="govuk-table__row">',
    '                  <th scope="col" class="govuk-table__header">ID</th>',
    '                  <th scope="col" class="govuk-table__header">In prototype</th>',
    '                  <th scope="col" class="govuk-table__header">Level</th>',
    '                  <th scope="col" class="govuk-table__header">I need&hellip;</th>',
    '                  <th scope="col" class="govuk-table__header">Pain point</th>',
    '                </tr>',
    '              </thead>',
    '              <tbody class="govuk-table__body">',
    needs.map(needRow).join('\n'),
    '              </tbody>',
    '            </table>',
    '          </section>'
  ].join('\n')
}

function crosswalkRow (c) {
  return [
    '                <tr class="govuk-table__row">',
    '                  <td class="govuk-table__cell"><span class="uid">' + esc(c.old) + '</span></td>',
    '                  <td class="govuk-table__cell">' + c.new.map(function (id) {
      return '<span class="uid">' + esc(id) + '</span>'
    }).join(' ') + '</td>',
    '                  <td class="govuk-table__cell">' + (c.note ? esc(c.note) : '<span class="pain empty">&mdash;</span>') + '</td>',
    '                </tr>'
  ].join('\n')
}

const counts = model.needs.reduce(function (acc, n) {
  acc[n.status] = (acc[n.status] || 0) + 1
  return acc
}, {})
const carried = model.needs.filter(function (n) { return n.carriedOver }).length
const assessed = model.needs.filter(function (n) { return /Assessed against/.test(n.statusBasis) }).length

const html = `<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">

  <title>Regulator user needs</title>
  <meta name="description" content="The central user needs log for the regulator capability — every need grouped by activity, with a stable ID and whether the prototype meets it.">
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

    /* Needs tables */
    table.needs { font-size: 16px; table-layout: fixed; width: 100%; }
    table.needs th, table.needs td { vertical-align: top; }
    table.needs col.col-id { width: 9%; }
    table.needs col.col-status { width: 15%; }
    table.needs col.col-level { width: 7%; }
    table.needs col.col-need { width: 40%; }
    table.needs col.col-pain { width: 29%; }
    table.needs .uid { font-weight: 700; white-space: nowrap; }
    table.needs .uid--sub { font-weight: 400; padding-left: 12px; }
    table.needs .govuk-tag { white-space: normal; }
    table.needs .sothat { display: block; margin-top: 6px; color: #505a5f; }
    table.needs .needmeta { display: block; margin-top: 8px; }
    table.needs .was { color: #505a5f; font-size: 14px; }
    table.needs .sourcenote { display: block; margin-top: 8px; color: #505a5f; font-size: 14px; }
    table.needs .statusnote { display: block; margin-top: 6px; color: #505a5f; font-size: 14px; }
    table.needs .pain { color: #383f43; }
    table.needs .pain.empty { color: #6f777b; }
    .theme-count { color: #505a5f; font-size: 16px; font-weight: 400; }

    /* Crosswalk */
    table.crosswalk { font-size: 16px; table-layout: fixed; width: 100%; }
    table.crosswalk th, table.crosswalk td { vertical-align: top; }
    table.crosswalk col.col-old { width: 14%; }
    table.crosswalk col.col-new { width: 22%; }
    table.crosswalk .uid { font-weight: 700; white-space: nowrap; }

    /* Section separators between activity tables */
    section.theme { margin-bottom: 40px; }

    @media print {
      .govuk-header, .govuk-phase-banner, .govuk-back-link, .govuk-footer { display: none; }
    }
  </style>
</head>
<body class="govuk-template__body">
  <script>document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');</script>

  <a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>

  <header class="govuk-header" data-module="govuk-header">
    <div class="govuk-header__container govuk-width-container">
      <div class="govuk-header__logo">
        <a href="/" class="govuk-header__link govuk-header__link--homepage">
          <svg focusable="false" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 296 60" height="30" width="148" fill="currentcolor" class="govuk-header__logotype" aria-label="GOV.UK"><title>GOV.UK</title>
            <g>
              <circle cx="20" cy="17.6" r="3.7"/>
              <circle cx="10.2" cy="23.5" r="3.7"/>
              <circle cx="3.7" cy="33.2" r="3.7"/>
              <circle cx="31.7" cy="30.6" r="3.7"/>
              <circle cx="43.3" cy="17.6" r="3.7"/>
              <circle cx="53.2" cy="23.5" r="3.7"/>
              <circle cx="59.7" cy="33.2" r="3.7"/>
              <circle cx="31.7" cy="30.6" r="3.7"/>
              <path d="M33.1,9.8c.2-.1.3-.3.5-.5l4.6,2.4v-6.8l-4.6,1.5c-.1-.2-.3-.3-.5-.5l1.9-5.9h-6.7l1.9,5.9c-.2.1-.3.3-.5.5l-4.6-1.5v6.8l4.6-2.4c.1.2.3.3.5.5l-2.6,8c-.9,2.8,1.2,5.7,4.1,5.7h0c3,0,5.1-2.9,4.1-5.7l-2.6-8ZM37,37.9s-3.4,3.8-4.1,6.1c2.2,0,4.2-.5,6.4-2.8l-.7,8.5c-2-2.8-4.4-4.1-5.7-3.8.1,3.1.5,6.7,5.8,7.2,3.7.3,6.7-1.5,7-3.8.4-2.6-2-4.3-3.7-1.6-1.4-4.5,2.4-6.1,4.9-3.2-1.9-4.5-1.8-7.7,2.4-10.9,3,4,2.6,7.3-1.2,11.1,2.4-1.3,6.2,0,4,4.6-1.2-2.8-3.7-2.2-4.2.2-.3,1.7.7,3.7,3,4.2,1.9.3,4.7-.9,7-5.9-1.3,0-2.4.7-3.9,1.7l2.4-8c.6,2.3,1.4,3.7,2.2,4.5.6-1.6.5-2.8,0-5.3l5,1.8c-2.6,3.6-5.2,8.7-7.3,17.5-7.4-1.1-15.7-1.7-24.5-1.7h0c-8.8,0-17.1.6-24.5,1.7-2.1-8.9-4.7-13.9-7.3-17.5l5-1.8c-.5,2.5-.6,3.7,0,5.3.8-.8,1.6-2.3,2.2-4.5l2.4,8c-1.5-1-2.6-1.7-3.9-1.7,2.3,5,5.2,6.2,7,5.9,2.3-.4,3.3-2.4,3-4.2-.5-2.4-3-3.1-4.2-.2-2.2-4.6,1.6-6,4-4.6-3.7-3.7-4.2-7.1-1.2-11.1,4.2,3.2,4.3,6.4,2.4,10.9,2.5-2.8,6.3-1.3,4.9,3.2-1.8-2.7-4.1-1-3.7,1.6.3,2.3,3.3,4.1,7,3.8,5.4-.5,5.7-4.2,5.8-7.2-1.3-.2-3.7,1-5.7,3.8l-.7-8.5c2.2,2.3,4.2,2.7,6.4,2.8-.7-2.3-4.1-6.1-4.1-6.1h10.6,0Z"/>
            </g>
            <path d="M88.6,33.2c0,1.8.2,3.4.6,5s1.2,3,2,4.4c1,1.2,2,2.2,3.4,3s3,1.2,5,1.2,3.4-.2,4.6-.8,2.2-1.4,3-2.2,1.2-1.8,1.6-3c.2-1,.4-2,.4-3v-.4h-10.6v-6.4h18.8v23h-7.4v-5c-.6.8-1.2,1.6-2,2.2-.8.6-1.6,1.2-2.6,1.8-1,.4-2,.8-3.2,1.2s-2.4.4-3.6.4c-3,0-5.8-.6-8-1.6-2.4-1.2-4.4-2.6-6-4.6s-2.8-4.2-3.6-6.8c-.6-2.8-1-5.6-1-8.6s.4-5.8,1.4-8.4,2.2-4.8,4-6.8,3.8-3.4,6.2-4.6c2.4-1.2,5.2-1.6,8.2-1.6s3.8.2,5.6.6c1.8.4,3.4,1.2,4.8,2s2.8,1.8,3.8,3c1.2,1.2,2,2.6,2.8,4l-7.4,4.2c-.4-.8-1-1.8-1.6-2.4-.6-.8-1.2-1.4-2-2s-1.6-1-2.6-1.4-2.2-.4-3.4-.4c-2,0-3.6.4-5,1.2-1.4.8-2.6,1.8-3.4,3-1,1.2-1.6,2.8-2,4.4-.6,1.6-.8,3.8-.8,5.4ZM161.4,24.6c-.8-2.6-2.2-4.8-4-6.8s-3.8-3.4-6.2-4.6c-2.4-1.2-5.2-1.6-8.4-1.6s-5.8.6-8.4,1.6c-2.2,1.2-4.4,2.8-6,4.6-1.8,2-3,4.2-4,6.8-.8,2.6-1.4,5.4-1.4,8.4s.4,5.8,1.4,8.4c.8,2.6,2.2,4.8,4,6.8s3.8,3.4,6.2,4.6c2.4,1.2,5.2,1.6,8.4,1.6s5.8-.6,8.4-1.6c2.4-1.2,4.6-2.6,6.2-4.6,1.8-2,3-4.2,4-6.8.8-2.6,1.4-5.4,1.4-8.4-.2-3-.6-5.8-1.6-8.4h0ZM154,33.2c0,2-.2,3.8-.8,5.4-.4,1.6-1.2,3.2-2.2,4.4s-2.2,2.2-3.4,2.8c-1.4.6-3,1-4.8,1s-3.4-.4-4.8-1-2.6-1.6-3.4-2.8c-1-1.2-1.6-2.6-2.2-4.4-.4-1.6-.8-3.4-.8-5.4v-.2c0-2,.2-3.8.8-5.4.4-1.6,1.2-3.2,2.2-4.4,1-1.2,2.2-2.2,3.4-2.8,1.4-.6,3-1,4.8-1s3.4.4,4.8,1,2.6,1.6,3.4,2.8c1,1.2,1.6,2.6,2.2,4.4.4,1.6.8,3.4.8,5.4v.2ZM177.8,54l-11.8-42h9.4l8,31.4h.2l8-31.4h9.4l-11.8,42h-11.4,0ZM235.4,46.7c1.2,0,2.4-.2,3.4-.6,1-.4,2-.8,2.8-1.6s1.4-1.6,1.8-2.8c.4-1.2.6-2.4.6-4V11.8h8.2v27.2c0,2.4-.4,4.4-1.2,6.2s-2,3.4-3.6,4.8c-1.4,1.4-3.2,2.4-5.4,3-2,.8-4.4,1-6.8,1s-4.8-.4-6.8-1c-2-.8-3.8-1.8-5.4-3-1.6-1.4-2.6-3-3.6-4.8-.8-1.8-1.2-4-1.2-6.2V11.7h8.4v26c0,1.6.2,2.8.6,4,.4,1.2,1,2,1.8,2.8s1.6,1.2,2.8,1.6c1.2.4,2.2.6,3.6.6h0ZM261.4,11.9h8.4v18.2l14.8-18.2h10.4l-14.4,16.8,15.4,25.2h-9.8l-11-18.8-5.4,6v12.8h-8.4V11.9h0ZM206.2,44.2c-3,0-5.4,2.4-5.4,5.4s2.4,5.4,5.4,5.4,5.4-2.4,5.4-5.4-2.4-5.4-5.4-5.4Z"/>
          </svg>
        </a>
      </div>
      <div class="govuk-header__content">
        <a href="/docs" class="govuk-header__link govuk-header__service-name">
          pEPR: Regulator capability
        </a>
      </div>
    </div>
  </header>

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

          <h1 class="govuk-heading-xl">Regulator user needs</h1>

          <div class="govuk-grid-row">
            <div class="govuk-grid-column-two-thirds">

              <div class="key-statement">
                <p>This is the central user needs log for the regulator capability. It supersedes every earlier user needs list. Everything we design and build should trace back to a need on this page.</p>
              </div>

              <p class="govuk-body">
                Needs are grouped by <strong>activity</strong> &mdash; what a regulator is doing at the time, rather than which
                part of the service they are in. There are ${model.activities.length} activities and ${model.needs.length} needs.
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
                <strong>ALLOC-09</strong> &mdash; the <a class="govuk-link" href="#crosswalk">crosswalk</a> shows where it went.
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
                Of ${model.needs.length} needs: <strong>${counts['In prototype'] || 0} in the prototype</strong>,
                <strong>${counts.Partly || 0} partly</strong>, and <strong>${counts['Not in prototype'] || 0} not in the prototype</strong>.
              </p>
              <p class="govuk-body">
                ${model.needs.length - assessed} statuses are carried forward from the retired register, which was assessed
                on 30 June 2026. ${assessed} were assessed against the prototype on 6 August 2026, because the retired
                register either had no equivalent need or gave conflicting answers for one. Those ${assessed} carry a note
                explaining what the prototype does.
              </p>
              <p class="govuk-body">
                Status reflects what the prototype shows, not how finished it is. Three needs are about the underlying
                data &mdash; live data (XC-1), a single source of truth (XC-2) and query transparency (XC-3). A static
                prototype can point at these but cannot prove them.
              </p>

              <h2 class="govuk-heading-m" id="carried-over">Needs carried over from the allocation log</h2>
              <p class="govuk-body">
                The source log is coarser on the caseworker&rsquo;s own view of their work than the retired case work
                allocation register was. ${carried} needs the register held and the log does not &mdash;
                ${model.needs.filter(function (n) { return n.carriedOver }).map(function (n) { return '<strong>' + esc(n.id) + '</strong>' }).join(', ')}
                &mdash; have been carried over word for word so the allocation designs keep their traceability. They are
                marked <strong class="govuk-tag govuk-tag--blue">Carried over</strong> in the tables. Fia and the BA should
                confirm whether they belong in the log.
              </p>

            </div>
          </div>

          <nav class="contents-nav" aria-label="Contents">
            <h2 class="govuk-heading-s">On this page</h2>
            <ol class="govuk-list govuk-list--number">
${model.activities.map(function (a) {
  const n = model.needs.filter(function (x) { return x.activityKey === a.key }).length
  return '              <li><a class="govuk-link" href="#' + slug(a.title) + '">' + esc(a.title) + ' (' + esc(a.key) + ') &middot; ' + n + '</a></li>'
}).join('\n')}
              <li><a class="govuk-link" href="#crosswalk">Crosswalk from the retired IDs</a></li>
            </ol>
          </nav>

${model.activities.map(activitySection).filter(Boolean).join('\n\n')}

          <h2 class="govuk-heading-l" id="crosswalk">Crosswalk from the retired IDs</h2>
          <div class="govuk-grid-row">
            <div class="govuk-grid-column-two-thirds">
              <p class="govuk-body">
                Where each ID from the retired epic and case work allocation register now points. The register itself is
                kept at <a class="govuk-link" href="/docs/caseworking/archive/regulator-user-needs-epics">Regulator user needs (retired epic register)</a>.
                Most of these mappings are recorded in the source log itself, in the columns where the needs were re-edited,
                merged and split; the notes say where a mapping was made by meaning instead.
              </p>
            </div>
          </div>
          <table class="govuk-table crosswalk">
            <colgroup><col class="col-old"><col class="col-new"><col></colgroup>
            <caption class="govuk-table__caption govuk-table__caption--s govuk-visually-hidden">Crosswalk from retired user need IDs to current IDs</caption>
            <thead class="govuk-table__head">
              <tr class="govuk-table__row">
                <th scope="col" class="govuk-table__header">Retired ID</th>
                <th scope="col" class="govuk-table__header">Now</th>
                <th scope="col" class="govuk-table__header">Note</th>
              </tr>
            </thead>
            <tbody class="govuk-table__body">
${model.crosswalk.map(crosswalkRow).join('\n')}
            </tbody>
          </table>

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

  <footer class="govuk-footer">
    <div class="govuk-width-container">
      <div class="govuk-footer__meta">
        <div class="govuk-footer__meta-item govuk-footer__meta-item--grow">
          <h2 class="govuk-visually-hidden">Footer links</h2>
          <span class="govuk-footer__licence-description">Prototype documentation &mdash; regulator capability</span>
        </div>
      </div>
    </div>
  </footer>
</body>
</html>
`

fs.writeFileSync(htmlPath, html)

// CSV export of the same model.
function cell (s) {
  const v = String(s == null ? '' : s)
  return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v
}
const csv = [['ID', 'Activity', 'Level', 'I need...', 'So that...', 'Pain point', 'Notes', 'In prototype', 'Status note', 'Status basis', 'Replaces', 'Source'].join(',')]
model.needs.forEach(function (n) {
  csv.push([n.id, n.activity, n.level, n.need, n.soThat, n.painPoint, n.notes, n.status, n.statusNote,
    n.statusBasis, (n.supersedes || []).join(' '), n.source].map(cell).join(','))
})
fs.writeFileSync(csvPath, csv.join('\n') + '\n')

console.log('Wrote ' + htmlPath)
console.log('Wrote ' + csvPath)
console.log(model.needs.length + ' needs across ' + model.activities.length + ' activities, ' + model.crosswalk.length + ' crosswalk rows')
