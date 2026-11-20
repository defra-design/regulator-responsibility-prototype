#!/usr/bin/env node
// Builds an "CDP re-platform and the current service side by side" doc from its
// JSON model, next to the model: _<slug>.json -> <slug>.html.
//
//   node scripts/build-side-by-side.js app/docs/cdp-across-journeys/audits/_<slug>.json
//
// Each pair shows the current service on the left and CDP re-platform on the right,
// or a placeholder where one side has no equivalent, then the flags saying
// whether CDP re-platform meets the need, is missing it, needs changing, needs
// design exploration or comes in a future release. Every
// pair has a "Copy to Mural" button for its two screens, and the whole page one
// for every pair: one area with a row per pair (title and both screenshots;
// the flags stay on the page). The page is a findings register: `findings`
// (required) in the three sections of the docs style guide (To resolve, Not
// blocking, Good to know), each with its pill, then the screens. Each flag
// names its finding (`finding`), so the screens link to the register. A finding
// with a `resolution` is Resolved, Good to know; a later one may say `later`:
// explore or future.
// A model may name a scenarios catalogue (`scenarios`, a path from the repo
// root) and where the page goes (`out`). The page is then the feature's one
// assessment doc: the findings, the catalogue's gaps and its passing scenarios,
// then the screens (brief 2026-11-20-one-assessment-doc-v4-csoc). The page takes
// its title, caption, summary and method from the catalogue's `doc`. Without
// `scenarios` the output is unchanged.
// Never edit the HTML by hand: change the model and rebuild.

var fs = require('fs')
var path = require('path')

var modelPath = process.argv[2]
if (!modelPath) {
  console.error('Usage: node scripts/build-side-by-side.js <model.json>')
  process.exit(1)
}
var model = JSON.parse(fs.readFileSync(modelPath, 'utf8'))
var ROOT = path.join(__dirname, '..')
var outPath = model.out ? path.join(ROOT, model.out) : path.join(path.dirname(modelPath), model.slug + '.html')
// The feature's scenarios catalogue, when this page is the one assessment doc.
var cat = model.scenarios ? JSON.parse(fs.readFileSync(path.join(ROOT, model.scenarios), 'utf8')) : null
var scenarios = cat ? cat.scenarios.filter(function (s) { return s.result !== 'removed' }) : []
var exportClient = fs.readFileSync(path.join(__dirname, '..', '.claude', 'skills', '_shared', 'doc-export-client.js'), 'utf8')

// Labels and colours from the docs style guide (shared/guidance/docs-style-guide.md),
// through the one map /assessments uses, so a page and its parent never differ.
var PILLS = require('../app/utils/find-assessments').PILLS
function pill (label) { return '<strong class="status status--' + (PILLS[label] || 'neutral') + '">' + esc(label) + '</strong>' }

var FLAG = {
  meets: { label: 'Met' },
  missing: { label: 'Not met' },
  change: { label: 'Needs changing' },
  // A gap the team will explore as a design option rather than build as is.
  explore: { label: 'Design exploration' },
  // A need the team has not yet agreed exists, so it is neither met nor missing.
  question: { label: 'Open question' },
  // Comes with the team lead and caseworker roles, after the first release.
  future: { label: 'Future release' }
}

function esc (s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Only paths on the prototype, so a model can't point the page elsewhere.
function safeUrl (u) {
  return typeof u === 'string' && /^\/(?!\/)/.test(u) ? u : '#'
}

function check () {
  var problems = []
  if (!model.slug || !/^[a-z0-9-]+$/.test(model.slug)) problems.push('slug must be kebab-case')
  if (!model.title || !model.heading) problems.push('title and heading are required')
  ;(model.sections || []).forEach(function (s) {
    ;(s.pairs || []).forEach(function (p) {
      if (!p.current && !p.proposed) problems.push(s.id + '/' + p.id + ': both sides empty')
      ;[p.current, p.proposed].forEach(function (side) {
        if (!side) return
        var file = path.join(__dirname, '..', 'app', 'assets', side.src.replace(/^\/public\//, ''))
        if (!fs.existsSync(file)) problems.push(s.id + '/' + p.id + ': missing image ' + side.src)
      })
      ;(p.flags || []).forEach(function (f) {
        if (!FLAG[f.type]) problems.push(s.id + '/' + p.id + ': unknown flag type ' + f.type)
      })
    })
  })
  if (!(model.findings || []).length) problems.push('findings are required: every side by side is a findings register')
  // A scenario that took over a finding's place names it in `proves`. Any
  // finding ID a scenario cites must still be a finding, or be proved by one.
  if (cat) {
    var known = {}
    ;(model.findings || []).forEach(function (f) { known[f.id] = true })
    cat.scenarios.forEach(function (s) { (s.proves || []).forEach(function (id) { if (known[id]) problems.push(s.id + ': proves ' + id + ', which is still a finding'); known[id] = true }) })
    var prefix = ((model.findings || [])[0] || { id: '' }).id.replace(/\d+$/, '')
    cat.scenarios.forEach(function (s) {
      ;(String(s.source).match(new RegExp(prefix + '\\d+', 'g')) || []).forEach(function (id) { if (!known[id]) problems.push(s.id + ': cites ' + id + ', which is not a finding and no scenario proves it') })
    })
  }
  var ids = {}
  ;(model.findings || []).forEach(function (f) { ids[f.id] = false })
  var proved = {}
  ;(cat ? cat.scenarios : []).forEach(function (s) { (s.proves || []).forEach(function (id) { proved[id] = true }) })
  ;(model.sections || []).forEach(function (s) { (s.pairs || []).forEach(function (p) { (p.flags || []).forEach(function (f) { if (f.finding && !(f.finding in ids) && !proved[f.finding]) problems.push(s.id + '/' + p.id + ': flag names unknown finding ' + f.finding) }) }) })
  ;(model.findings || []).forEach(function (f) {
    if (!FINDING_PILL[f.group]) problems.push(f.id + ': unknown group ' + f.group)
    if (ids[f.id]) problems.push(f.id + ': duplicate id')
    if (f.later && (f.group !== 'later' || ['explore', 'future'].indexOf(f.later) === -1)) problems.push(f.id + ': later must be explore or future, on a later finding')
    ids[f.id] = true
  })
  return problems
}

// Findings groups. The first four are what the team resolves; what each
// means is in the docs style guide.
var TO_RESOLVE = ['gap', 'change', 'question', 'dropped']
var GOOD = ['decided', 'meets']
var findings = model.findings || []
var openFindings = findings.filter(function (f) { return !f.resolution })
function inGroup (g) { return openFindings.filter(function (f) { return f.group === g }) }
var resolved = findings.filter(function (f) { return f.resolution })

// The pill for a finding: its group's, or Resolved once the team has decided it.
var FINDING_PILL = { gap: 'Not met', change: 'Needs changing', question: 'Open question', dropped: 'Left out on purpose: confirm', later: 'Future release', decided: 'Changed on purpose', meets: 'Met' }
// A later finding may say which: explore (Design exploration) or future (Future release).
function pillOf (f) { return f.resolution ? 'Resolved' : f.later ? FLAG[f.later].label : FINDING_PILL[f.group] }

// The three sections of every assessment page (docs style guide): what blocks
// build, what needs a decision but not before build, and what is good to know.
var sections = [
  { id: 'resolve', title: 'To resolve', rows: [].concat.apply([], TO_RESOLVE.map(inGroup)), col: 'Decide' },
  { id: 'not-blocking', title: 'Not blocking', rows: inGroup('later'), col: 'Decide' },
  { id: 'good-to-know', title: 'Good to know', rows: resolved.concat([].concat.apply([], GOOD.map(inGroup))), col: 'Decision' }
]
// A scenario gap: high blocks (To resolve), the rest do not (Not blocking).
var GAP_PILL = { 'rule-unclear': 'Open question', 'no-example-data': 'No example data' }
var SEVERITY = { high: 'High', medium: 'Medium', low: 'Low' }
var gaps = scenarios.filter(function (s) { return s.result === 'gap' })
sections[0].gaps = gaps.filter(function (s) { return s.gap.severity === 'high' })
sections[1].gaps = gaps.filter(function (s) { return s.gap.severity !== 'high' })
sections[2].gaps = []
sections = sections.filter(function (sec) { return sec.rows.length || sec.gaps.length })
function scenarioPill (s) { return s.result === 'gap' ? (GAP_PILL[s.gap.type] || 'Not met') : 'Met' }
function pane (table) { return '<div class="moj-scrollable-pane" role="region" tabindex="0">' + table + '</div>' }
function th (cols) { return '<thead class="govuk-table__head"><tr class="govuk-table__row">' + cols.map(function (c) { return '<th scope="col" class="govuk-table__header">' + c + '</th>' }).join('') + '</tr></thead>' }
function idLink (id) { return '<a class="govuk-link" href="#' + esc(id) + '">' + esc(id) + '</a>' }
// Scenario gaps, in the catalogue's own columns: ID, Item, Status, Severity, Decide.
function gapTable (rows, caption) {
  if (!rows.length) return ''
  return pane('<table class="govuk-table sbs-flags sbs-reg"><caption class="govuk-table__caption govuk-visually-hidden">' + esc(caption) + ': scenarios</caption>' +
    th(['ID', 'Item', 'Status', 'Severity', 'Decide']) + '<tbody class="govuk-table__body">' + rows.map(function (s) {
    return '<tr class="govuk-table__row" id="' + esc(s.id) + '"><td class="govuk-table__cell">' + idLink(s.id) + '</td>' +
        '<td class="govuk-table__cell sbs-finding"><strong>' + esc(s.situation) + '</strong><br>' + esc(s.gap.gap) + '</td>' +
        '<td class="govuk-table__cell">' + pill(scenarioPill(s)) + '</td>' +
        '<td class="govuk-table__cell">' + esc(SEVERITY[s.gap.severity]) + '</td>' +
        '<td class="govuk-table__cell">' + esc(s.gap.question || s.gap.suggestedFix) + '</td></tr>'
  }).join('') + '</tbody></table>')
}
// Passing scenarios by journey. Affects holds what a scenario took over from a
// finding it proves, with an anchor for that finding's ID so old links land.
function scenariosSection () {
  var passing = scenarios.filter(function (s) { return s.result === 'pass' })
  if (!passing.length) return ''
  var journeys = []
  passing.forEach(function (s) { if (journeys.indexOf(s.journey) === -1) journeys.push(s.journey) })
  return '<section id="scenarios"><hr class="govuk-section-break govuk-section-break--xl govuk-section-break--visible">' +
    '<h2 class="govuk-heading-l">Scenarios</h2><p class="govuk-body">Grouped by journey. Example links open a record that shows the scenario.</p>' +
    journeys.map(function (j) {
      var all = scenarios.filter(function (s) { return s.journey === j })
      var rows = passing.filter(function (s) { return s.journey === j })
      return '<h3 class="govuk-heading-m">' + esc(j) + '</h3><p class="govuk-body">' + all.length + ' scenario' + (all.length === 1 ? '' : 's') + ', ' + rows.length + ' working.</p>' +
        pane('<table class="govuk-table sbs-flags sbs-reg"><caption class="govuk-table__caption govuk-visually-hidden">' + esc(j) + ' scenarios</caption>' +
        th(['ID', 'Situation', 'What should happen', 'Affects', 'Status', 'Example']) + '<tbody class="govuk-table__body">' + rows.map(function (s) {
          var affects = (s.proves || []).map(function (id) { return '<span id="' + esc(id.toLowerCase()) + '">' + esc(id) + '</span>' }).concat((s.raisedBy || []).map(esc)).join(', ')
          return '<tr class="govuk-table__row" id="' + esc(s.id) + '"><td class="govuk-table__cell">' + idLink(s.id) + '</td>' +
            '<td class="govuk-table__cell">' + esc(s.situation) + '</td>' +
            '<td class="govuk-table__cell">' + esc(s.expected) + (s.fixed ? '<span class="src">Fixed on ' + esc(s.fixed.date) + ': ' + esc(s.fixed.how) + '</span>' : '') + '</td>' +
            '<td class="govuk-table__cell sbs-affects">' + affects + '</td>' +
            '<td class="govuk-table__cell">' + pill('Met') + '</td>' +
            '<td class="govuk-table__cell">' + (s.exampleUrl ? '<a class="govuk-link" href="' + esc(safeUrl(s.exampleUrl)) + '">Open example<span class="govuk-visually-hidden"> for ' + esc(s.id) + '</span></a>' : '') + '</td></tr>'
        }).join('') + '</tbody></table>')
    }).join('') + '</section>'
}

// One findings table: ID, the finding with its source, what it affects, its
// pill and, where there is one, the decision needed or the decision made.
function findingsTable (rows, caption, col) {
  if (!rows.length) return ''
  var last = function (f) { return f.resolution ? esc(f.resolution.decision) + '<span class="src">' + esc([f.resolution.by, f.resolution.date].filter(Boolean).join(', ')) + '</span>' : esc(f.decide || '') }
  var showCol = rows.some(function (f) { return f.resolution || f.decide })
  return '<table class="govuk-table sbs-flags sbs-reg">' +
    '<caption class="govuk-table__caption govuk-visually-hidden">' + esc(caption) + '</caption>' +
    '<thead class="govuk-table__head"><tr class="govuk-table__row"><th scope="col" class="govuk-table__header">ID</th><th scope="col" class="govuk-table__header">Item</th><th scope="col" class="govuk-table__header">Affects</th><th scope="col" class="govuk-table__header">Status</th>' +
    (showCol ? '<th scope="col" class="govuk-table__header">' + esc(col) + '</th>' : '') + '</tr></thead>' +
    '<tbody class="govuk-table__body">' + rows.map(function (f) {
      return '<tr class="govuk-table__row" id="' + esc(f.id.toLowerCase()) + '"><td class="govuk-table__cell"><a class="govuk-link" href="#' + esc(f.id.toLowerCase()) + '">' + esc(f.id) + '</a></td>' +
        '<td class="govuk-table__cell sbs-finding"><strong>' + esc(f.title) + '</strong><br>' + esc(f.detail) + '<span class="src">' + esc(f.source || '') + '</span></td>' +
        '<td class="govuk-table__cell sbs-affects">' + esc((f.raisedBy || []).join(', ')) + '</td>' +
        '<td class="govuk-table__cell">' + pill(pillOf(f)) + '</td>' +
        (showCol ? '<td class="govuk-table__cell">' + last(f) + '</td>' : '') + '</tr>'
    }).join('') + '</tbody></table>'
}

var findingsHtml =
  sections.map(function (sec) {
    return '<section id="' + sec.id + '"><hr class="govuk-section-break govuk-section-break--xl govuk-section-break--visible">' +
      '<h2 class="govuk-heading-l">' + esc(sec.title) + '</h2>' + findingsTable(sec.rows, sec.title, sec.col) + gapTable(sec.gaps, sec.title) + '</section>'
  }).join('') + scenariosSection() +
  '<section id="screens"><hr class="govuk-section-break govuk-section-break--xl govuk-section-break--visible">' +
  '<h2 class="govuk-heading-l">Screens side by side</h2>' +
  '<p class="govuk-body">The current service (left) beside the CDP re-platform screen that does the same job (right), for reference.</p>' +
  '<button type="button" class="govuk-button govuk-button--secondary" data-mural-all>Copy the screens to Mural</button></section>'

// Count tiles: one per status present, the count over its pill, in style guide
// order with Met last. Same tiles as the assessment pages (_docs.scss).
// The list sits in a div so the docs reading width (60ch on a list that is a
// direct child of the column) does not wrap the tiles onto two rows.
var stripCounts = {}
findings.forEach(function (f) { stripCounts[pillOf(f)] = (stripCounts[pillOf(f)] || 0) + 1 })
var countStrip = Object.keys(PILLS).sort(function (a, b) { return (a === 'Met') - (b === 'Met') }).filter(function (l) { return stripCounts[l] }).map(function (l) { return '<li class="app-result__tile"><span class="app-result__count">' + stripCounts[l] + '</span>' + pill(l) + '</li>' }).join('\n            ')

function tiles (counts) { return Object.keys(PILLS).sort(function (a, b) { return (a === 'Met') - (b === 'Met') }).filter(function (l) { return counts[l] }).map(function (l) { return '<li class="app-result__tile"><span class="app-result__count">' + counts[l] + '</span>' + pill(l) + '</li>' }).join('\n            ') }
function tileRow (part, label, counts) { return '<p class="govuk-body govuk-!-font-weight-bold govuk-!-margin-bottom-2">' + label + '</p>\n          <div class="govuk-!-margin-bottom-6">\n          <ul class="app-result__tiles" data-part="' + part + '">\n            ' + tiles(counts) + '\n          </ul>\n          </div>' }
var scenarioCounts = {}
scenarios.forEach(function (s) { scenarioCounts[scenarioPill(s)] = (scenarioCounts[scenarioPill(s)] || 0) + 1 })
// One row of tiles, or one per part when the page also holds the scenarios.
var tilesHtml = cat
  ? tileRow('register', 'Findings register', stripCounts) + '\n          ' + tileRow('scenarios', 'Scenarios and gaps', scenarioCounts)
  : '<div class="govuk-!-margin-bottom-6">\n          <ul class="app-result__tiles">\n            ' + countStrip + '\n          </ul>\n          </div>'
var doc = cat ? cat.doc : null

// One compact table of flags: tag, what we found, where it came from.
function flagTable (flags, caption) {
  if (!flags || !flags.length) return ''
  return '<div class="moj-scrollable-pane" role="region" tabindex="0"><table class="govuk-table sbs-flags">' +
    '<caption class="govuk-table__caption govuk-visually-hidden">' + esc(caption) + '</caption>' +
    '<thead class="govuk-table__head"><tr class="govuk-table__row"><th scope="col" class="govuk-table__header">Status</th><th scope="col" class="govuk-table__header">Finding</th><th scope="col" class="govuk-table__header">Source</th></tr></thead>' +
    '<tbody class="govuk-table__body">' + flags.map(function (f) {
      return '<tr class="govuk-table__row"><td class="govuk-table__cell">' + (f.finding ? '<a class="govuk-link" href="#' + esc(f.finding.toLowerCase()) + '">' + esc(f.finding) + '</a>' : '') + pill(FLAG[f.type].label) + '</td>' +
        '<td class="govuk-table__cell">' + esc(f.text) + '</td>' +
        '<td class="govuk-table__cell sbs-src">' + esc(f.source || '') + (f.sourceKind === 'inferred' ? ' (inferred)' : '') + '</td></tr>'
    }).join('') + '</tbody></table></div>'
}

function side (label, s, emptyText) {
  if (!s) {
    return '<p class="compare__label">' + esc(label) + '</p><p class="compare__empty">' + esc(emptyText) + '</p>'
  }
  return '<p class="compare__label">' + esc(label) + (s.persona ? ', ' + esc(s.persona.toLowerCase()) : '') + '</p>' +
    '<a class="compare__zoom" href="' + esc(safeUrl(s.src)) + '"><img class="compare__shot" src="' + esc(safeUrl(s.src)) + '" alt="' + esc(s.alt) + '"></a>' +
    (s.url ? '<p class="govuk-body-s govuk-!-margin-top-2"><a class="govuk-link" href="' + esc(safeUrl(s.url)) + '">Open in the prototype</a></p>' : '') +
    (s.label ? '<p class="govuk-body-s govuk-!-margin-top-2 src">' + esc(s.label) + '</p>' : '')
}

var pairCount = 0
var noCurrent = 0
var sectionsHtml = (model.sections || []).map(function (s) {
  var pairs = (s.pairs || []).map(function (p) {
    pairCount++
    if (!p.current) noCurrent++
    return '<div class="sbs-pair" id="' + esc(s.id + '--' + p.id) + '">' +
      '<h3 class="govuk-heading-m">' + esc(p.title) + '</h3>' +
      '<p class="govuk-body"><button type="button" class="govuk-button govuk-button--secondary govuk-!-margin-bottom-0" data-mural-pair="' + esc(s.id + '--' + p.id) + '">Copy to Mural</button></p>' +
      '<div class="govuk-grid-row compare">' +
      '<div class="govuk-grid-column-one-half">' + side('Current service', p.current, 'No equivalent in the current service') + '</div>' +
      '<div class="govuk-grid-column-one-half">' + side('CDP re-platform', p.proposed, 'No equivalent in CDP re-platform') + '</div>' +
      '</div>' + flagTable(p.flags, p.title + ': flags') + '</div>'
  }).join('\n')
  return '<section id="' + esc(s.id) + '">' +
    '<hr class="govuk-section-break govuk-section-break--xl govuk-section-break--visible">' +
    '<h2 class="govuk-heading-l">' + esc(s.title) + '</h2>' +
    pairs + '</section>'
}).join('\n')

var navItems = [['how', 'Summary']].concat(sections.map(function (sec) { return [sec.id, sec.title] }), scenarios.some(function (s) { return s.result === 'pass' }) ? [['scenarios', 'Scenarios']] : [], [['screens', 'Screens side by side']])
  .concat((model.sections || []).map(function (s) { return [s.id, s.title] }))
  .map(function (n) { return '<li class="moj-side-navigation__item"><a href="#' + esc(n[0]) + '">' + esc(n[1]) + '</a></li>' }).join('\n')

// What the Mural export reads: per pair, its title and both images.
var muralModel = (model.sections || []).map(function (s) {
  return {
    id: s.id,
    title: s.title,
    pairs: (s.pairs || []).map(function (p) {
      return {
        id: s.id + '--' + p.id,
        title: p.title,
        current: p.current ? safeUrl(p.current.src) : null,
        proposed: p.proposed ? safeUrl(p.proposed.src) : null,
        persona: p.proposed && p.proposed.persona ? p.proposed.persona : ''
      }
    })
  }
})

var problems = check()
if (problems.length) {
  console.error('Model problems:\n  ' + problems.join('\n  '))
  process.exit(1)
}

var html = `<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">
  <!-- Generated by scripts/build-side-by-side.js from ${esc(path.basename(modelPath))}${cat ? ' and ' + esc(path.basename(model.scenarios)) : ''}. Do not edit by hand. -->
  <title>${esc(doc ? doc.title : model.title)}</title>
  <meta name="description" content="${esc((doc ? doc.description : model.description) || '')}">
  <meta name="artifact-type" content="comparison">
  <meta name="artifact-date" content="${esc(model.date || new Date().toISOString().slice(0, 10))}">
  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">
  <style>
    .app-doc, .app-doc * { font-family: arial, sans-serif; }
    .src { font-size: 14px; color: #505a5f; display: block; margin-top: 4px; }
    .compare__label { font-size: 14px; font-weight: 700; color: #505a5f; text-transform: uppercase; letter-spacing: .03em; margin: 0 0 6px; }
    .compare__shot { display: block; width: 100%; height: auto; border: 1px solid #b1b4b6; }
    .compare .govuk-grid-column-one-half { margin-bottom: 20px; }
    .compare__zoom { display: block; text-decoration: none; }
    .compare__zoom:focus { outline: 3px solid #ffdd00; outline-offset: 0; }
    .compare__zoom:hover .compare__shot { border-color: #0b0c0c; }
    .compare__empty { display: flex; align-items: center; justify-content: center; min-height: 240px; margin: 0; padding: 20px; box-sizing: border-box; background: #f3f2f1; border: 1px solid #b1b4b6; color: #505a5f; font-size: 16px; text-align: center; }
    .sbs-pair { margin-top: 40px; }
    .sbs-flags { font-size: 16px; margin-top: 10px; }
    .sbs-flags .govuk-table__header { background: #f3f2f1; padding: 10px; }
    .sbs-flags .govuk-table__cell { padding: 10px; vertical-align: top; }
    .sbs-flags .govuk-table__cell:first-child { white-space: nowrap; width: 1%; }
    .sbs-reg .govuk-table__cell:first-child a { white-space: nowrap; }
    .sbs-reg .sbs-finding { width: 35%; }
    .sbs-reg .sbs-affects { width: 15%; font-size: 14px; }
    .sbs-flags .sbs-src { width: 30%; font-size: 14px; color: #505a5f; overflow-wrap: anywhere; }
    main section + section { margin-top: 60px; }
    main section > h2 { margin-bottom: 20px; }
    main .govuk-list > li { margin-bottom: 10px; }
    @media print {
      .defra-internal-header, .govuk-service-navigation, .govuk-phase-banner, .govuk-back-link, .defra-internal-footer, [data-mural-pair], [data-mural-all] { display: none; }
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
        <strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">Notes and thinking</strong>
        <span class="govuk-phase-banner__text"></span>
      </p>
    </div>
    <a href="/docs" class="govuk-back-link">All notes</a>
    <main class="govuk-main-wrapper" id="main-content">
      <div class="govuk-grid-row">
        <div class="govuk-grid-column-one-quarter">
          <nav class="moj-side-navigation" aria-label="Contents">
            <p class="moj-side-navigation__title">Contents</p>
            <ol class="moj-side-navigation__list">
${navItems}
            </ol>
          </nav>
        </div>
        <div class="govuk-grid-column-three-quarters">
          <span class="govuk-caption-l">${esc((doc ? doc.caption : model.caption) || 'CDP re-platform and the current service')}</span>
          <h1 class="govuk-heading-xl">${esc(doc ? doc.heading : model.heading)}</h1>
          ${tilesHtml}
          <section id="how">
            <h2 class="govuk-heading-l">Summary</h2>${doc ? (doc.summary || []).map(function (p) { return '<p class="govuk-body">' + p + '</p>' }).join('') : ''}
            ${(model.intro || []).map(function (p) { return '<p class="govuk-body">' + esc(p) + '</p>' }).join('')}
            <p class="govuk-body">${inGroup('meets').length} things CDP re-platform does like the current service or better${inGroup('decided').length ? ', ' + inGroup('decided').length + ' changed on purpose' : ''}, and ${inGroup('later').length} for later.</p>
${doc && (doc.method || []).length ? '            <h3 class="govuk-heading-m">How the list was made</h3><ol class="govuk-list govuk-list--number">' + doc.method.map(function (p) { return '<li>' + p + '</li>' }).join('') + '</ol>' : ''}${(model.sources || []).length ? `            <h3 class="govuk-heading-s">Sources</h3>
            <ul class="govuk-list govuk-list--bullet">${model.sources.map(function (x) { return '<li><a class="govuk-link" href="' + esc(safeUrl(x.url)) + '">' + esc(x.label) + '</a>' + (x.ids ? ': ' + esc(x.ids) : '') + '</li>' }).join('')}</ul>` : ''}
          </section>
${findingsHtml}
${sectionsHtml}
        </div>
      </div>
    </main>
  </div>
  <script>
${exportClient}
  </script>
  <script>
  (function () {
    var MODEL = ${JSON.stringify(muralModel).replace(/</g, '\\u003c')}
    var M = window.DocExport.mural
    var COL_W = 640
    var GAP = 60
    // Screenshots go to Mural at full retina width (2560px from a 2x capture),
    // so they stay sharp when zoomed in. A very tall one is exported a little
    // narrower, never cropped, so one shot stays within a canvas and the paste.
    var MAX_SHOT_WIDTH = 2560
    var MAX_SHOT_PIXELS = 2560 * 12000

    // One row per pair: title, then the two screenshots (or placeholders)
    // side by side. The flags stay on the page, not in Mural.
    function buildRows (sections) {
      var now = Date.now()
      var widgets = []
      var n = 0
      var y = 0
      function nid () { n++; return 'sbs-' + now + '-' + n }
      var queue = Promise.resolve()
      sections.forEach(function (s) {
        queue = queue.then(function () {
          if (!s.title) return // a single pair has no section heading
          widgets.push(M.text({ id: nid(), order: n, now: now, x: 0, y: y, w: COL_W * 2 + GAP, h: 70, size: 48, lines: [{ text: s.title, bold: true }] }))
          y += 110
        })
        s.pairs.forEach(function (p) {
          queue = queue.then(function () {
            widgets.push(M.text({ id: nid(), order: n, now: now, x: 0, y: y, w: COL_W * 2 + GAP, h: 50, size: 32, lines: [{ text: p.title, bold: true }] }))
            widgets.push(M.text({ id: nid(), order: n, now: now, x: 0, y: y + 60, w: COL_W, h: 30, size: 20, lines: [{ text: 'Current service', bold: true }] }))
            widgets.push(M.text({ id: nid(), order: n, now: now, x: COL_W + GAP, y: y + 60, w: COL_W, h: 30, size: 20, lines: [{ text: 'CDP re-platform' + (p.persona ? ', ' + p.persona.toLowerCase() : ''), bold: true }] }))
            var top = y + 100
            return shot(p.current, 0, top, 'No equivalent in the current service').then(function (h1) {
              return shot(p.proposed, COL_W + GAP, top, 'No equivalent in CDP re-platform').then(function (h2) {
                y = top + Math.max(h1, h2) + 150
              })
            })
          })
        })
      })
      function shot (src, x, top, emptyText) {
        if (!src) {
          widgets.push(M.shape({ id: nid(), order: n, now: now, x: x, y: top, w: COL_W, h: 360, bg: '#f3f2f1', border: '#b1b4b6', thick: 2 }))
          widgets.push(M.text({ id: nid(), order: n, now: now, x: x + 40, y: top + 150, w: COL_W - 80, h: 60, size: 24, align: 'center', lines: [{ text: emptyText }] }))
          return Promise.resolve(360)
        }
        return M.decodeImage(src, 0).then(function (img) {
          // The whole screenshot, full height, as JPEG: PNG data for a whole
          // page of screenshots is too big to paste.
          var frameH = Math.round(COL_W * img.naturalHeight / img.naturalWidth)
          var w = Math.min(MAX_SHOT_WIDTH, img.naturalWidth)
          var h = Math.round(img.naturalHeight * w / img.naturalWidth)
          var scale = Math.min(1, Math.sqrt(MAX_SHOT_PIXELS / (w * h)))
          w = Math.round(w * scale); h = Math.round(h * scale)
          var c = document.createElement('canvas')
          c.width = w; c.height = h
          var ctx = c.getContext('2d')
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
          ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, 0, w, h)
          var image = { uri: c.toDataURL('image/jpeg', 0.9), w: w, h: h }
          c.width = 0; c.height = 0
          widgets.push(M.photo({ id: nid(), order: n, now: now, x: x, y: top, w: COL_W, h: frameH, image: image }))
          return frameH
        })
      }
      return queue.then(function () { return M.clipboardHtml(M.inArea(widgets, now)) })
    }

    document.querySelectorAll('[data-mural-pair]').forEach(function (btn) {
      var pair = null
      MODEL.forEach(function (s) { s.pairs.forEach(function (p) { if (p.id === btn.getAttribute('data-mural-pair')) pair = p }) })
      var cached = null
      M.wireButton(btn, function () { return cached || (cached = buildRows([{ pairs: [pair] }])) }, pair.title)
    })
    var all = document.querySelector('[data-mural-all]')
    var cachedAll = null
    M.wireButton(all, function () { return cachedAll || (cachedAll = buildRows(MODEL)) }, ${JSON.stringify(model.heading)})
  })()
  </script>
</body>
</html>
`

fs.writeFileSync(outPath, html)
console.log('Wrote ' + outPath + ': ' + pairCount + ' pairs, ' + noCurrent + ' with no current-service equivalent')
