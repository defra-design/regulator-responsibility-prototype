#!/usr/bin/env node
// Checks a prototype's data against a state model, reports which scenarios
// have a working example, and builds the model's page.
//
//   node data-states.js <model.json>           check and report
//   node data-states.js <model.json> --build   ...and rebuild the page
//
// Run it from the project (any folder inside it). The model (JSON) holds the
// states, transitions, rules, scenarios and questions, each with its source.
// The adapter it names holds one function per rule and scenario, and the views
// of the data to run them over. See SKILL.md in this folder.
//
// Exits 1 when an error-severity rule fails, so it works as a check.

const fs = require('fs')
const path = require('path')

function fail (message) { console.error(message); process.exit(2) }

// The project is the nearest folder above the current one with a package.json.
function projectRoot () {
  let dir = process.cwd()
  for (;;) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir
    const up = path.dirname(dir)
    if (up === dir) fail('Run this from inside your prototype (no package.json found).')
    dir = up
  }
}
const ROOT = projectRoot()

// Every path the model names must stay inside the project, following any
// symbolic links on the way, and must not itself be a link.
const REAL_ROOT = fs.realpathSync(ROOT)
// lstat, not existsSync: existsSync says a broken link is not there, and
// writing to one would create its target, wherever that is.
function exists (p) { try { fs.lstatSync(p); return true } catch (e) { return false } }
function inProject (rel, what) {
  if (typeof rel !== 'string' || !rel) fail('The model needs "' + what + '".')
  const abs = path.resolve(ROOT, rel)
  let dir = path.dirname(abs)
  while (!exists(dir)) dir = path.dirname(dir)
  const real = path.join(fs.realpathSync(dir), path.relative(dir, abs))
  if (!real.startsWith(REAL_ROOT + path.sep)) fail('"' + what + '" must be inside the project: ' + rel)
  if (exists(abs) && fs.lstatSync(abs).isSymbolicLink()) fail('"' + what + '" must not be a symbolic link: ' + rel)
  return abs
}

const [, , modelArg, ...flags] = process.argv
if (!modelArg) fail('Usage: node data-states.js <model.json> [--build]')

let model
try { model = JSON.parse(fs.readFileSync(path.resolve(modelArg), 'utf8')) } catch (e) { fail('Cannot read the model: ' + e.message) }
const adapter = require(inProject(model.adapter, 'adapter'))
const outFile = inProject(model.output, 'output')
if (!/\.html$/.test(outFile)) fail('"output" must end in .html')
// Only ever replace a page this script built, never one someone wrote
const MARK = 'Built by model-data-states'
if (flags.includes('--build') && exists(outFile) && !fs.readFileSync(outFile, 'utf8').slice(0, 400).includes(MARK)) {
  fail('"output" is a page this script did not build, so it will not replace it: ' + model.output)
}

// Optional page settings, so the page can match the project it sits in.
const SETTINGS_FILE = path.join(ROOT, 'model-data-states.config.json')
// chrome: HTML in place of a header, for a project whose own router adds one.
// contents: "list" (plain links) or "moj-side-navigation" (needs MoJ Frontend).
let settings = { tag: 'State model', backHref: '/', backLabel: 'Prototype', bodyClass: '', chrome: '', contents: 'list' }
if (fs.existsSync(SETTINGS_FILE)) {
  try { settings = Object.assign(settings, JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'))) } catch (e) { fail('model-data-states.config.json is not valid JSON') }
}

const EXAMPLES = 3
// Data is printed to the terminal, so strip control characters that could
// rewrite what the terminal shows.
function plain (s) { return String(s == null ? '' : s).replace(/[\x00-\x1f\x7f]/g, ' ') }
const recId = adapter.id || (r => r.id)
const recLabel = adapter.label || (r => String(recId(r)))

// ------------------------------------------------------------------
// The model and adapter must describe the same rules and scenarios
// ------------------------------------------------------------------
;['rules', 'cases', 'views', 'sources'].forEach(k => { if (!Array.isArray(model[k])) fail('The model needs a "' + k + '" list.') })
model.openQuestions = model.openQuestions || []
model.dimensions = model.dimensions || []
model.transitions = model.transitions || []

function parity (kind, modelItems, fns) {
  const inModel = modelItems.map(i => i.id)
  const inAdapter = Object.keys(fns || {})
  const noFn = inModel.filter(id => !inAdapter.includes(id))
  const noModel = inAdapter.filter(id => !inModel.includes(id))
  if (noFn.length) fail(kind + ' in the model with no function in the adapter: ' + noFn.join(', '))
  if (noModel.length) fail(kind + ' in the adapter missing from the model: ' + noModel.join(', '))
}
parity('Rules', model.rules, adapter.rules)
parity('Scenarios', model.cases, adapter.cases)

const views = adapter.views({ root: ROOT })
const viewIds = model.views.map(v => v.id)
model.rules.concat(model.cases).forEach(item => {
  ;[].concat(item.views || item.view).forEach(v => {
    if (!viewIds.includes(v) || !Array.isArray(views[v])) fail(item.id + ' names a view "' + v + '" that the model or adapter does not have')
  })
})

// ------------------------------------------------------------------
// Run
// ------------------------------------------------------------------
const ruleResults = model.rules.map(rule => {
  const byView = rule.views.map(v => {
    const failures = []
    views[v].forEach(rec => {
      const msg = adapter.rules[rule.id](rec)
      if (msg) failures.push({ rec, msg })
    })
    return { view: v, total: views[v].length, failures }
  })
  return { rule, byView, failed: byView.some(r => r.failures.length) }
})

const caseResults = model.cases.map(c => ({ c, matches: views[c.view].filter(rec => adapter.cases[c.id](rec)) }))

// ------------------------------------------------------------------
// Report
// ------------------------------------------------------------------
const viewLabel = id => model.views.find(v => v.id === id).label
console.log('\n' + plain(model.title) + '\n')
console.log('Rules')
ruleResults.forEach(({ rule, byView, failed }) => {
  const mark = !failed ? 'pass' : rule.severity === 'error' ? 'FAIL' : 'warn'
  console.log('  ' + mark.padEnd(5) + plain(rule.id).padEnd(5) + plain(rule.statement))
  byView.filter(r => r.failures.length).forEach(r => {
    console.log('         ' + plain(viewLabel(r.view)) + ': ' + r.failures.length + ' of ' + r.total)
    r.failures.slice(0, EXAMPLES).forEach(f => console.log('           ' + plain(recLabel(f.rec)) + ' — ' + plain(f.msg)))
  })
})
console.log('\nScenarios')
caseResults.forEach(({ c, matches }) => {
  const mark = c.blockedBy ? 'blkd' : matches.length ? 'ok' : 'GAP'
  const ex = matches.slice(0, EXAMPLES).map(r => plain(recId(r))).join(', ')
  console.log('  ' + mark.padEnd(5) + plain(c.id).padEnd(5) + plain(c.label) + ' — ' + matches.length + (ex ? ' (' + ex + ')' : '') + (c.blockedBy ? ' — blocked by ' + plain(c.blockedBy) : ''))
})

const errors = ruleResults.filter(r => r.failed && r.rule.severity === 'error').length
const warns = ruleResults.filter(r => r.failed && r.rule.severity !== 'error').length
const gaps = caseResults.filter(r => !r.matches.length && !r.c.blockedBy).length
const open = model.openQuestions.filter(q => !q.answer)
console.log('\n' + errors + ' rule(s) failing, ' + warns + ' warning(s), ' + gaps + ' scenario(s) with no example, ' + open.length + ' open question(s)\n')

if (flags.includes('--build')) {
  fs.mkdirSync(path.dirname(outFile), { recursive: true })
  // O_NOFOLLOW: refuse a link put in place after the checks above
  const fd = fs.openSync(outFile, fs.constants.O_WRONLY | fs.constants.O_CREAT | fs.constants.O_TRUNC | (fs.constants.O_NOFOLLOW || 0))
  fs.writeSync(fd, render())
  fs.closeSync(fd)
  console.log('Wrote ' + path.relative(ROOT, outFile) + '\n')
}

process.exit(errors ? 1 : 0)

// ------------------------------------------------------------------
// Page
// ------------------------------------------------------------------

// Also escapes { and }: a GOV.UK Prototype Kit renders .html views as
// Nunjucks, so a {{ or {% in the data would otherwise run as a template tag.
function esc (s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
    .replace(/\{/g, '&#123;').replace(/\}/g, '&#125;')
}
// Links may only be site paths or http(s) addresses.
function safeHref (u) {
  const s = String(u == null ? '' : u).trim()
  // Browsers drop tabs and line breaks, so "/\t/other.site" would leave the site
  if (s.includes('\\') || /[\x00-\x20\x7f]/.test(s)) return '#'
  return /^(https?:\/\/|\/(?!\/)|#)/i.test(s) ? s : '#'
}

// Each source, with a tag for how well evidenced it is. table() gives every
// source its own sub-row: the source in one column, the tag in the next.
function prov (list) {
  const items = (list || []).map(p => {
    if (p.kind === 'inferred') return { source: esc(p.note), tag: '<strong class="govuk-tag govuk-tag--orange">Inferred</strong>' }
    const src = model.sources.find(s => s.id === p.src)
    if (!src) fail('Unknown source "' + p.src + '"')
    const tag = p.kind === 'team-decision'
      ? '<strong class="govuk-tag govuk-tag--purple">Team decision</strong>'
      : '<strong class="govuk-tag govuk-tag--green">Grounded</strong>'
    const name = src.href ? '<a class="govuk-link" href="' + esc(safeHref(src.href)) + '">' + esc(src.label) + '</a>' : esc(src.label)
    return { source: name + (p.section ? ', ' + esc(p.section) : ''), tag }
  })
  return { prov: items }
}

function example (rec) {
  const label = esc(recLabel(rec))
  if (!model.exampleUrl) return label
  return '<a class="govuk-link" href="' + esc(safeHref(model.exampleUrl.replace('{id}', encodeURIComponent(recId(rec))))) + '">' + label + '</a>'
}

// A row ending in prov(...) gets one sub-row per source, so each source and its
// evidence tag share a line however long the source name is. The other cells
// span the sub-rows.
function table (caption, head, rows) {
  const td = (cell, span, cls) => '<td class="govuk-table__cell' + (cls ? ' ' + cls : '') + '"' + (span > 1 ? ' rowspan="' + span + '"' : '') + '>' + cell + '</td>'
  const body = rows.map(r => {
    const last = r[r.length - 1]
    if (!last || !last.prov) return '<tr class="govuk-table__row">' + r.map(c => td(c)).join('') + '</tr>'
    const items = last.prov.length ? last.prov : [{ source: '', tag: '' }]
    const cells = r.slice(0, -1)
    return items.map((i, n) => {
      // No line between one source and the next, only under the last
      const cls = n < items.length - 1 ? 'ds-prov-cell' : ''
      return '<tr class="govuk-table__row">' +
        (n === 0 ? cells.map(c => td(c, items.length)).join('') : '') +
        td(i.source, 1, cls) + td('<span class="ds-ev">' + i.tag + '</span>', 1, cls) + '</tr>'
    }).join('')
  }).join('')
  return '<div class="ds-scroll"><table class="govuk-table"><caption class="govuk-table__caption govuk-table__caption--s">' + esc(caption) + '</caption>' +
    '<thead class="govuk-table__head"><tr class="govuk-table__row">' + head.map(h => '<th scope="col" class="govuk-table__header">' + esc(h) + '</th>').join('') + '</tr></thead>' +
    '<tbody class="govuk-table__body">' + body + '</tbody></table></div>'
}

function render () {
  const today = new Date().toISOString().slice(0, 10)
  const sections = [
    ['summary', 'Summary'], ['states', 'States'], ['transitions', 'Transitions'],
    ['rules', 'Rules'], ['cases', 'Scenarios'], ['questions', 'Questions'], ['sources', 'Sources and views']
  ]
  const blocked = caseResults.filter(r => r.c.blockedBy).length

  const summary = '<ul class="govuk-list govuk-list--bullet">' +
    '<li>' + ruleResults.length + ' rules: ' + (ruleResults.length - errors - warns) + ' passing, ' + errors + ' failing, ' + warns + ' warning' + (warns === 1 ? '' : 's') + '</li>' +
    '<li>' + caseResults.length + ' scenarios: ' + caseResults.filter(r => r.matches.length).length + ' with a working example, ' + gaps + ' with none' + (blocked ? ', ' + blocked + ' blocked by an open question' : '') + '</li>' +
    '<li>' + open.length + ' open question' + (open.length === 1 ? '' : 's') + ', ' + (model.openQuestions.length - open.length) + ' answered</li>' +
    (model.dataFile ? '<li>Checked against <code>' + esc(model.dataFile) + '</code> on ' + today + '</li>' : '<li>Checked on ' + today + '</li>') + '</ul>' +
    (model.outOfScope && model.outOfScope.length ? '<h3 class="govuk-heading-s">Not covered by this model</h3><ul class="govuk-list govuk-list--bullet">' + model.outOfScope.map(o => '<li>' + esc(o) + '</li>').join('') + '</ul>' : '')

  const states = model.dimensions.map(d => table(
    d.label + ' (' + d.field + ')',
    ['State', 'Meaning', 'Source', 'Evidence'],
    d.states.map(s => ['<strong>' + esc(s.value) + '</strong>', esc(s.meaning), prov(s.prov)])
  )).join('')

  const transitions = table('Transitions', ['From', 'To', 'Trigger', 'Where in the prototype', 'Source', 'Evidence'],
    model.transitions.map(t => [esc(t.from) + (t.when ? '<span class="ds-sub govuk-hint">' + esc(t.when) + '</span>' : ''), esc(t.to), '<strong class="govuk-tag govuk-tag--grey ds-actor">' + esc(t.actor) + '</strong><span class="ds-sub">' + esc(t.trigger) + '</span>', esc(t.where), prov(t.prov)]))

  const rules = table('Rules', ['Rule', 'Result', 'Source', 'Evidence'], ruleResults.map(({ rule, byView, failed }) => {
    const tag = !failed ? '<strong class="govuk-tag govuk-tag--green">Pass</strong>'
      : rule.severity === 'error' ? '<strong class="govuk-tag govuk-tag--red">Fail</strong>'
        : '<strong class="govuk-tag govuk-tag--yellow">Warning</strong>'
    const detail = byView.map(r => '<span class="ds-sub">' + esc(viewLabel(r.view)) + ': ' +
      (r.failures.length ? r.failures.length + ' of ' + r.total + '. ' + r.failures.slice(0, EXAMPLES).map(f => example(f.rec) + ' — ' + esc(f.msg)).join('; ') : 'all ' + r.total + ' pass') + '</span>').join('')
    return ['<strong>' + esc(rule.id) + '</strong> ' + esc(rule.statement), tag + detail, prov(rule.prov)]
  }))

  const cases = table('Scenarios', ['Scenario', 'Examples', 'Source', 'Evidence'], caseResults.map(({ c, matches }) => {
    let ex
    if (c.blockedBy) ex = '<strong class="govuk-tag govuk-tag--grey">Blocked</strong><span class="ds-sub">Waiting on ' + esc(c.blockedBy) + '</span>'
    else if (!matches.length) ex = '<strong class="govuk-tag govuk-tag--red">No example</strong>'
    else ex = '<span class="ds-sub">' + matches.length + ' in ' + esc(viewLabel(c.view).toLowerCase()) + '</span>' + matches.slice(0, EXAMPLES).map(r => '<span class="ds-sub">' + example(r) + '</span>').join('')
    return ['<strong>' + esc(c.id) + '</strong> ' + esc(c.label) + '<span class="ds-sub govuk-hint govuk-!-font-size-16">' + esc(c.why) + '</span>', ex, prov(c.prov)]
  }))

  // Answered questions stay on the page with their answer, so the reason a
  // rule or scenario looks the way it does is never lost.
  const questions = model.openQuestions.length
    ? table('Questions', ['Question', 'Answer', 'Source', 'Evidence'], model.openQuestions.map(q => [
      '<strong>' + esc(q.id) + '</strong> ' + esc(q.question),
      q.answer
        ? '<strong class="govuk-tag govuk-tag--green">Answered</strong><span class="ds-sub">' + esc(q.answer) + '</span>' + (q.decided ? '<span class="ds-sub govuk-hint govuk-!-font-size-16">' + esc(q.decided) + '</span>' : '')
        : '<strong class="govuk-tag govuk-tag--yellow">Open</strong>',
      prov(q.prov)
    ]))
    : '<p class="govuk-body">None.</p>'

  const sources = table('Sources', ['Source', 'Kind'], model.sources.map(s => [s.href ? '<a class="govuk-link" href="' + esc(safeHref(s.href)) + '">' + esc(s.label) + '</a>' : esc(s.label), esc(s.kind)])) +
    table('Views of the data', ['View', 'What it is'], model.views.map(v => ['<strong>' + esc(v.label) + '</strong>', esc(v.detail)]))

  const body = { summary, states, transitions, rules, cases, questions, sources }

  return `<!DOCTYPE html>
<!-- ${MARK} from ${esc(path.basename(modelArg))}. Change the model and rebuild: edits made here are lost. -->
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">
  <title>${esc(model.title)}</title>
  <meta name="description" content="${esc(model.summary)}">
  <meta name="artifact-type" content="reference">
  <meta name="artifact-date" content="${today}">
  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">
  <style>
    .ds-scroll { overflow-x: auto; margin-bottom: 30px; }
    .ds-prov, .ds-sub { display: block; margin-bottom: 4px; }
    .ds-prov .govuk-tag { font-size: 14px; margin-right: 4px; }
    .govuk-table__head .govuk-table__row { background: #f3f2f1; }
    .govuk-table__caption { margin-bottom: 15px; }
    .govuk-table__header, .govuk-table__cell { padding-left: 10px; }
    .ds-ev .govuk-tag { font-size: 14px; white-space: nowrap; }
    .ds-actor { font-size: 14px; margin-bottom: 4px; background: #f3f2f1; color: #383f43; }
    .ds-prov-cell { border-bottom: 0; padding-bottom: 0; }
    .ds-sub { font-size: 16px; }
  </style>
</head>
<body class="govuk-template__body ${esc(settings.bodyClass)}">
  <script>document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');</script>
  <a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>
  ${settings.chrome || ''}
  <div class="govuk-width-container">
    ${settings.tag ? '<div class="govuk-phase-banner"><p class="govuk-phase-banner__content"><strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">' + esc(settings.tag) + '</strong><span class="govuk-phase-banner__text"></span></p></div>' : ''}
    ${settings.backHref ? '<a href="' + esc(safeHref(settings.backHref)) + '" class="govuk-back-link">' + esc(settings.backLabel) + '</a>' : ''}
    <main class="govuk-main-wrapper" id="main-content">
      <div class="govuk-grid-row">
        <div class="govuk-grid-column-one-quarter">
          ${settings.contents === 'moj-side-navigation'
    ? '<nav class="moj-side-navigation" aria-label="Contents"><p class="moj-side-navigation__title">Contents</p><ol class="moj-side-navigation__list">' +
      sections.map(([id, label]) => '<li class="moj-side-navigation__item"><a href="#' + id + '">' + esc(label) + '</a></li>').join('') + '</ol></nav>'
    : '<nav aria-label="Contents"><h2 class="govuk-heading-s">Contents</h2><ol class="govuk-list">' +
      sections.map(([id, label]) => '<li><a class="govuk-link" href="#' + id + '">' + esc(label) + '</a></li>').join('') + '</ol></nav>'}
        </div>
        <div class="govuk-grid-column-three-quarters">
          <h1 class="govuk-heading-xl">${esc(model.title)}</h1>
          <p class="govuk-body-l">${esc(model.summary)}</p>
          ${model.entity ? '<p class="govuk-body">Record: ' + esc(model.entity) + '.</p>' : ''}
          ${sections.map(([id, label]) => '<section id="' + id + '"><h2 class="govuk-heading-l">' + esc(label) + '</h2>' + body[id] + '</section>').join('\n          ')}
        </div>
      </div>
    </main>
  </div>
</body>
</html>
`
}
