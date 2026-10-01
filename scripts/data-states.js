// Checks prototype data against a state model, reports which scenarios have a
// working example, and generates the model's page in the docs library.
//
//   node scripts/data-states.js <model.json>           check and report
//   node scripts/data-states.js <model.json> --build   ...and regenerate the HTML
//
// The model (JSON, committed beside its page) holds the states, transitions,
// rules, cases and open questions, each with its source. The adapter it names
// holds one function per rule and case, and the views of the data to run them
// over. See .claude/skills/model-data-states/SKILL.md.
//
// Exits 1 when an error-severity rule fails, so it can be run as a check.

const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const [, , modelArg, ...flags] = process.argv
if (!modelArg) {
  console.error('Usage: node scripts/data-states.js <model.json> [--build]')
  process.exit(2)
}

const model = JSON.parse(fs.readFileSync(path.resolve(modelArg), 'utf8'))
const adapter = require(path.join(root, model.adapter))
const EXAMPLES = 3

// ------------------------------------------------------------------
// Model and adapter must describe the same rules and cases
// ------------------------------------------------------------------
function parity (kind, modelItems, fns) {
  const inModel = modelItems.map(i => i.id)
  const inAdapter = Object.keys(fns)
  const noFn = inModel.filter(id => !inAdapter.includes(id))
  const noModel = inAdapter.filter(id => !inModel.includes(id))
  if (noFn.length) throw new Error(kind + ' in the model with no function in ' + model.adapter + ': ' + noFn.join(', '))
  if (noModel.length) throw new Error(kind + ' in ' + model.adapter + ' missing from the model: ' + noModel.join(', '))
}
parity('Rules', model.rules, adapter.rules)
parity('Cases', model.cases, adapter.cases)

const views = adapter.views()
const viewIds = model.views.map(v => v.id)
model.rules.concat(model.cases).forEach(item => {
  ;[].concat(item.views || item.view).forEach(v => {
    if (!viewIds.includes(v) || !views[v]) throw new Error(item.id + ' names a view "' + v + '" that the model or adapter does not have')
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

const caseResults = model.cases.map(c => {
  const matches = views[c.view].filter(rec => adapter.cases[c.id](rec))
  return { c, matches }
})

// ------------------------------------------------------------------
// Console report
// ------------------------------------------------------------------
const viewLabel = id => model.views.find(v => v.id === id).label
console.log('\n' + model.title + ' — ' + model.dataFile + '\n')
console.log('Rules')
ruleResults.forEach(({ rule, byView, failed }) => {
  const mark = !failed ? 'pass' : rule.severity === 'error' ? 'FAIL' : 'warn'
  console.log('  ' + mark.padEnd(5) + rule.id.padEnd(5) + rule.statement)
  byView.filter(r => r.failures.length).forEach(r => {
    console.log('         ' + viewLabel(r.view) + ': ' + r.failures.length + ' of ' + r.total)
    r.failures.slice(0, EXAMPLES).forEach(f => console.log('           ' + adapter.label(f.rec) + ' — ' + f.msg))
  })
})
console.log('\nCases')
caseResults.forEach(({ c, matches }) => {
  const mark = c.blockedBy ? 'blkd' : matches.length ? 'ok' : 'GAP'
  const ex = matches.slice(0, EXAMPLES).map(r => r.orgId).join(', ')
  console.log('  ' + mark.padEnd(5) + c.id.padEnd(5) + c.label + ' — ' + matches.length + (ex ? ' (' + ex + ')' : '') + (c.blockedBy ? ' — blocked by ' + c.blockedBy : ''))
})

const errors = ruleResults.filter(r => r.failed && r.rule.severity === 'error').length
const warns = ruleResults.filter(r => r.failed && r.rule.severity !== 'error').length
const gaps = caseResults.filter(r => !r.matches.length && !r.c.blockedBy).length
const open = model.openQuestions.filter(q => !q.answer)
console.log('\n' + errors + ' rule(s) failing, ' + warns + ' warning(s), ' + gaps + ' case(s) with no example, ' + open.length + ' open question(s)\n')

// ------------------------------------------------------------------
// HTML
// ------------------------------------------------------------------
if (flags.includes('--build')) {
  const out = path.join(root, model.output)
  fs.writeFileSync(out, render())
  console.log('Wrote ' + model.output + '\n')
}

process.exit(errors ? 1 : 0)

function esc (s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function prov (list) {
  return (list || []).map(p => {
    if (p.kind === 'inferred') return '<span class="ds-prov"><strong class="govuk-tag govuk-tag--orange">Inferred</strong> ' + esc(p.note) + '</span>'
    const src = model.sources.find(s => s.id === p.src)
    if (!src) throw new Error('Unknown source "' + p.src + '"')
    const tag = p.kind === 'team-decision'
      ? '<strong class="govuk-tag govuk-tag--purple">Team decision</strong>'
      : '<strong class="govuk-tag govuk-tag--green">Grounded</strong>'
    const name = src.href ? '<a class="govuk-link" href="' + esc(src.href) + '">' + esc(src.label) + '</a>' : esc(src.label)
    return '<span class="ds-prov">' + tag + ' ' + name + (p.section ? ', ' + esc(p.section) : '') + '</span>'
  }).join('')
}

function example (rec) {
  return '<a class="govuk-link" href="' + esc(model.exampleUrl.replace('{orgId}', rec.orgId)) + '">' + esc(adapter.label(rec)) + '</a>'
}

function table (caption, head, rows) {
  return '<div class="ds-scroll"><table class="govuk-table"><caption class="govuk-table__caption govuk-table__caption--s">' + esc(caption) + '</caption>' +
    '<thead class="govuk-table__head"><tr class="govuk-table__row">' + head.map(h => '<th scope="col" class="govuk-table__header">' + esc(h) + '</th>').join('') + '</tr></thead>' +
    '<tbody class="govuk-table__body">' + rows.map(r => '<tr class="govuk-table__row">' + r.map(cell => '<td class="govuk-table__cell">' + cell + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'
}

function render () {
  const today = new Date().toISOString().slice(0, 10)
  const sections = [
    ['summary', 'Summary'], ['states', 'States'], ['transitions', 'Transitions'],
    ['rules', 'Rules'], ['cases', 'Scenarios'], ['questions', 'Questions'], ['sources', 'Sources and views']
  ]

  const summary = '<ul class="govuk-list govuk-list--bullet">' +
    '<li>' + ruleResults.length + ' rules: ' + (ruleResults.length - errors - warns) + ' passing, ' + errors + ' failing, ' + warns + ' warning' + (warns === 1 ? '' : 's') + '</li>' +
    '<li>' + caseResults.length + ' scenarios: ' + caseResults.filter(r => r.matches.length).length + ' with a working example, ' + gaps + ' with none' + (caseResults.some(r => r.c.blockedBy) ? ', ' + caseResults.filter(r => r.c.blockedBy).length + ' blocked by an open question' : '') + '</li>' +
    '<li>' + open.length + ' open question' + (open.length === 1 ? '' : 's') + ', ' + (model.openQuestions.length - open.length) + ' answered</li>' +
    '<li>Checked against <code>' + esc(model.dataFile) + '</code> on ' + today + '</li></ul>' +
    (model.outOfScope && model.outOfScope.length ? '<h3 class="govuk-heading-s">Not covered by this model</h3><ul class="govuk-list govuk-list--bullet">' + model.outOfScope.map(o => '<li>' + esc(o) + '</li>').join('') + '</ul>' : '')

  const states = model.dimensions.map(d => table(
    d.label + ' (' + d.field + ')',
    ['State', 'Meaning', 'Source'],
    d.states.map(s => ['<strong>' + esc(s.value) + '</strong>', esc(s.meaning), prov(s.prov)])
  )).join('')

  const transitions = table('Transitions', ['From', 'To', 'Trigger', 'Where in the prototype', 'Source'],
    model.transitions.map(t => [esc(t.from), esc(t.to), esc(t.trigger) + '<br><span class="govuk-hint govuk-!-font-size-16">' + esc(t.actor) + '</span>', esc(t.where), prov(t.prov)]))

  const rules = table('Rules', ['Rule', 'Result', 'Source'], ruleResults.map(({ rule, byView, failed }) => {
    const tag = !failed ? '<strong class="govuk-tag govuk-tag--green">Pass</strong>'
      : rule.severity === 'error' ? '<strong class="govuk-tag govuk-tag--red">Fail</strong>'
        : '<strong class="govuk-tag govuk-tag--yellow">Warning</strong>'
    const detail = byView.map(r => '<span class="ds-sub">' + esc(viewLabel(r.view)) + ': ' +
      (r.failures.length ? r.failures.length + ' of ' + r.total + '. ' + r.failures.slice(0, EXAMPLES).map(f => example(f.rec) + ' — ' + esc(f.msg)).join('; ') : 'all ' + r.total + ' pass') + '</span>').join('')
    return ['<strong>' + esc(rule.id) + '</strong> ' + esc(rule.statement), tag + detail, prov(rule.prov)]
  }))

  const cases = table('Scenarios', ['Scenario', 'Examples', 'Source'], caseResults.map(({ c, matches }) => {
    let ex
    if (c.blockedBy) ex = '<strong class="govuk-tag govuk-tag--grey">Blocked</strong><span class="ds-sub">Waiting on ' + esc(c.blockedBy) + '</span>'
    else if (!matches.length) ex = '<strong class="govuk-tag govuk-tag--red">No example</strong>'
    else ex = '<span class="ds-sub">' + matches.length + ' in ' + esc(viewLabel(c.view).toLowerCase()) + '</span>' + matches.slice(0, EXAMPLES).map(r => '<span class="ds-sub">' + example(r) + '</span>').join('')
    return ['<strong>' + esc(c.id) + '</strong> ' + esc(c.label) + '<span class="ds-sub govuk-hint govuk-!-font-size-16">' + esc(c.why) + '</span>', ex, prov(c.prov)]
  }))

  // Answered questions stay on the page with their answer, so the reason a
  // rule or case looks the way it does is never lost.
  const questions = table('Questions', ['Question', 'Answer', 'Source'], model.openQuestions.map(q => [
    '<strong>' + esc(q.id) + '</strong> ' + esc(q.question),
    q.answer
      ? '<strong class="govuk-tag govuk-tag--green">Answered</strong><span class="ds-sub">' + esc(q.answer) + '</span><span class="ds-sub govuk-hint govuk-!-font-size-16">' + esc(q.decided) + '</span>'
      : '<strong class="govuk-tag govuk-tag--yellow">Open</strong>',
    prov(q.prov)
  ]))

  const sources = table('Sources', ['Source', 'Kind'], model.sources.map(s => [s.href ? '<a class="govuk-link" href="' + esc(s.href) + '">' + esc(s.label) + '</a>' : esc(s.label), esc(s.kind)])) +
    table('Views of the data', ['View', 'What it is'], model.views.map(v => ['<strong>' + esc(v.label) + '</strong>', esc(v.detail)]))

  const body = { summary, states, transitions, rules, cases, questions, sources }

  return `<!DOCTYPE html>
<!-- GENERATED by scripts/data-states.js from ${esc(path.basename(modelArg))}. Do not edit by hand: change the model and rebuild. -->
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
    .ds-sub { font-size: 16px; }
  </style>
</head>
<body class="govuk-template__body app-doc">
  <script>document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');</script>
  <a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>
  <!-- docs-chrome -->
  <div class="govuk-width-container">
    <div class="govuk-phase-banner"><p class="govuk-phase-banner__content"><strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">Notes and thinking</strong><span class="govuk-phase-banner__text"></span></p></div>
    <main class="govuk-main-wrapper" id="main-content">
      <div class="govuk-grid-row">
        <div class="govuk-grid-column-one-quarter">
          <nav class="moj-side-navigation" aria-label="Contents">
            <p class="moj-side-navigation__title">Contents</p>
            <ol class="moj-side-navigation__list">
              ${sections.map(([id, label]) => '<li class="moj-side-navigation__item"><a href="#' + id + '">' + esc(label) + '</a></li>').join('\n              ')}
            </ol>
          </nav>
        </div>
        <div class="govuk-grid-column-three-quarters">
          <h1 class="govuk-heading-xl">${esc(model.title)}</h1>
          <p class="govuk-body-l">${esc(model.summary)}</p>
          <p class="govuk-body">Record: ${esc(model.entity)}.</p>
          ${sections.map(([id, label]) => '<section id="' + id + '"><h2 class="govuk-heading-l">' + esc(label) + '</h2>' + body[id] + '</section>').join('\n          ')}
        </div>
      </div>
    </main>
  </div>
</body>
</html>
`
}
