#!/usr/bin/env node
// Renders a scenarios catalogue (JSON) into the scenarios and gaps doc (HTML).
// The catalogue is the only source: every count, tag and table on the page is
// worked out from it, so the doc and the catalogue cannot drift apart.
//
//   node build-scenarios-doc.js <catalogue.json> [<out.html>] [--check]
//
// <out.html> defaults to the catalogue's folder, named from doc.slug or the
// catalogue's filename without its leading underscore. --check validates only.

const fs = require('fs')
const path = require('path')

const RESULTS = { pass: ['Works', 'green'], gap: ['Gap', 'red'], removed: ['Removed', 'grey'] }
const SEVERITY = { high: ['High', 'red'], medium: ['Medium', 'orange'], low: ['Low', 'grey'] }
const SEVERITY_ORDER = ['high', 'medium', 'low']
// doc.layout "assessment" (opt-in): one status pill per scenario, and three
// sections: To resolve (high gaps), Not blocking (other gaps) and Good to know
// (the rest, by journey). Pills use the page's own .status classes. Without
// it, the page is unchanged.
const PILLS = { pass: ['Met', 'good'], removed: ['Removed', 'neutral'] }
const GAP_PILLS = { 'rule-unclear': ['Open question', 'warn'], 'no-example-data': ['No example data', 'neutral'] }
const PILL_ORDER = ['Not met', 'Open question', 'No example data', 'Met', 'Removed']
const pillOf = s => s.result === 'gap' ? (GAP_PILLS[s.gap.type] || ['Not met', 'bad']) : PILLS[s.result]
const pill = ([text, status]) => `<strong class="status status--${status}">${text}</strong>`

const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const tag = ([text, colour]) => `<strong class="govuk-tag govuk-tag--${colour}">${text}</strong>`
const label = type => type.charAt(0).toUpperCase() + type.slice(1).replace(/-/g, ' ')
const longDate = iso => new Date(iso + 'T12:00:00Z')
  .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
// Links stay on the prototype: a path, an anchor, or this computer.
const SAFE_URL = /^(\/(?!\/)|#|https?:\/\/(localhost|127\.0\.0\.1|\[::1\])[:/])/i
// Browsers read \ as /, drop tabs and newlines, and treat user@ as a login.
const safeUrl = u => SAFE_URL.test(u) && !/[\\@\s\x00-\x1f]/.test(u)
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

// Fails on anything the page would render wrongly. Returns a list of problems.
function validate (cat) {
  const problems = []
  if (!cat.doc || !cat.doc.title || !cat.doc.heading) problems.push('doc.title and doc.heading are required')
  if (!Array.isArray(cat.scenarios) || !cat.scenarios.length) problems.push('scenarios must be a non-empty array')
  const doc = cat.doc || {}
  if (doc.slug && !/^[a-z0-9-]+$/.test(doc.slug)) problems.push('doc.slug must be lowercase letters, numbers and hyphens')
  if (doc.flows && !safeUrl(doc.flows.url || '')) problems.push('doc.flows.url must be a path on the prototype')
  if (doc.layout && doc.layout !== 'assessment') problems.push('doc.layout must be assessment, or left out')
  if (doc.chrome && doc.chrome.backLink && !safeUrl(doc.chrome.backLink.href || '')) problems.push('doc.chrome.backLink.href must be a path on the prototype')
  const ids = new Set()
  for (const s of cat.scenarios || []) {
    const where = s.id || '(no id)'
    for (const k of ['id', 'journey', 'situation', 'expected', 'source', 'sourceKind', 'result']) {
      if (!s[k]) problems.push(`${where}: missing ${k}`)
    }
    if (ids.has(s.id)) problems.push(`${where}: duplicate id`)
    ids.add(s.id)
    if (s.result && !Object.hasOwn(RESULTS, s.result)) problems.push(`${where}: result must be pass, gap or removed`)
    if (s.sourceKind && !['grounded', 'inferred', 'team-decision'].includes(s.sourceKind)) {
      problems.push(`${where}: sourceKind must be grounded, inferred or team-decision`)
    }
    if (s.result === 'gap') {
      const g = s.gap || {}
      if (!g.type || !g.gap || !g.suggestedFix) problems.push(`${where}: a gap needs gap.type, gap.gap and gap.suggestedFix`)
      // The type is a key in several lookups: a built-in object key such as "constructor" would break them.
      if (g.type in {}) problems.push(`${where}: gap.type cannot be ${g.type}`)
      if (!Object.hasOwn(SEVERITY, g.severity)) problems.push(`${where}: gap.severity must be high, medium or low`)
    }
    if (s.exampleUrl && !safeUrl(s.exampleUrl)) problems.push(`${where}: exampleUrl must be a path on the prototype`)
    if (s.fixed && (!s.fixed.date || !s.fixed.how)) problems.push(`${where}: fixed needs date and how`)
  }
  return problems
}

function render (cat) {
  const doc = cat.doc
  // Page furniture around the doc, so it matches the project's other docs.
  // slot is a raw marker the project's server fills in (an HTML comment).
  const chrome = doc.chrome || {}
  const prefix = doc.idPrefix || ''
  const shortId = id => id.slice(prefix.length).replace('-', '')
  const idLink = id => `<a class="govuk-link" href="#${esc(id)}">${esc(shortId(id))}</a>`
  const flows = doc.flows
  const flowHref = n => `${esc(flows.url)}#scenario-h-${n}`

  const live = cat.scenarios.filter(s => s.result !== 'removed')
  const gaps = cat.scenarios.filter(s => s.result === 'gap')
    .sort((a, b) => SEVERITY_ORDER.indexOf(a.gap.severity) - SEVERITY_ORDER.indexOf(b.gap.severity) || a.id.localeCompare(b.id))
  const questions = gaps.filter(s => s.gap.question || s.gap.type === 'rule-unclear')
    .sort((a, b) => a.id.localeCompare(b.id))
  const bySeverity = sev => gaps.filter(s => s.gap.severity === sev).length

  // "Of the 6 gaps, 4 are missing behaviour and 2 need a decision": one clause
  // per gap type, singular and plural. GOV.UK style writes 1 as "one".
  const typeCounts = {}
  gaps.forEach(s => { typeCounts[s.gap.type] = (typeCounts[s.gap.type] || 0) + 1 })
  const TYPE_CLAUSE = {
    'behaviour-missing': ['is missing behaviour', 'are missing behaviour'],
    'rule-unclear': ['needs a decision', 'need a decision'],
    'contradicts-rule': ['breaks a rule', 'break a rule'],
    'no-example-data': ['has no example to open', 'have no example to open']
  }
  const verb = (type, n) => (TYPE_CLAUSE[type] || [`has type ${label(type).toLowerCase()}`, `have type ${label(type).toLowerCase()}`])[n === 1 ? 0 : 1]
  // Known types in a fixed order, then any others.
  const typeOrder = Object.keys(TYPE_CLAUSE).concat(Object.keys(typeCounts).filter(t => !TYPE_CLAUSE[t]))
  const clauses = typeOrder.filter(t => typeCounts[t]).map(t => `${typeCounts[t] === 1 ? 'one' : typeCounts[t]} ${verb(t, typeCounts[t])}`)
  // No gaps left (every one fixed or disproved): nothing to introduce.
  const gapIntro = gaps.length === 0
    ? ''
    : gaps.length === 1
    ? `The one gap ${verb(gaps[0].gap.type, 1)}`
    : `Of the ${gaps.length} gaps, ` + (clauses.length > 1
      ? clauses.slice(0, -1).join(', ') + ' and ' + clauses[clauses.length - 1]
      : clauses[0].replace(/^\d+ /, 'all '))

  const journeys = []
  cat.scenarios.forEach(s => { if (!journeys.includes(s.journey)) journeys.push(s.journey) })

  const th = cells => cells.map(c => `                  <th scope="col" class="govuk-table__header">${c}</th>`).join('\n')
  const td = c => `                  <td class="govuk-table__cell">${c}</td>`

  const summaryTable = `            <table class="govuk-table">
              <caption class="govuk-table__caption govuk-visually-hidden">Totals</caption>
              <thead class="govuk-table__head">
                <tr class="govuk-table__row">
${th(['Scenarios', 'Working in the prototype', 'Gaps', 'High', 'Medium', 'Low'])}
                </tr>
              </thead>
              <tbody class="govuk-table__body">
                <tr class="govuk-table__row">
${[live.length, live.length - gaps.length, gaps.length, bySeverity('high'), bySeverity('medium'), bySeverity('low')].map(td).join('\n')}
                </tr>
              </tbody>
            </table>`

  const gapsSection = gaps.length
    ? `            <p class="govuk-body">${esc(gapIntro)}. Highest severity first.</p>
            <div class="app-scroll">
            <table class="govuk-table">
              <caption class="govuk-table__caption govuk-visually-hidden">Gaps</caption>
              <thead class="govuk-table__head">
                <tr class="govuk-table__row">
${th(['Scenario', 'Gap', 'Type', 'Severity'])}
                </tr>
              </thead>
              <tbody class="govuk-table__body">
${gaps.map(s => `                <tr class="govuk-table__row">
${td(idLink(s.id))}
${td(`${esc(s.gap.gap)}<br><span class="govuk-body-s app-muted">Fix: ${esc(s.gap.suggestedFix)}</span>`)}
${td(esc(label(s.gap.type)))}
${td(tag(SEVERITY[s.gap.severity]))}
                </tr>`).join('\n')}
              </tbody>
            </table>
            </div>`
    : '            <p class="govuk-body">No gaps.</p>'

  const questionsSection = questions.length
    ? `            <p class="govuk-body">These need a decision before they can be built.</p>
            <ol class="govuk-list govuk-list--number">
${questions.map(s => `              <li class="govuk-!-margin-bottom-4">${idLink(s.id)}: ${esc(s.gap.question || s.gap.gap)}</li>`).join('\n')}
            </ol>`
    : '            <p class="govuk-body">No open questions.</p>'

  const assessment = doc.layout === 'assessment'
  const pillCounts = {}
  cat.scenarios.forEach(s => { const p = pillOf(s); pillCounts[p[0]] = [p, ((pillCounts[p[0]] || [])[1] || 0) + 1] })
  const countStrip = `            <p class="govuk-body">
${PILL_ORDER.filter(l => pillCounts[l]).map(l => `              ${pill(pillCounts[l][0])}&nbsp;${pillCounts[l][1]}`).join('\n')}
            </p>`
  // A gap section of the assessment layout: ID | Item | Status | Severity | Decide.
  const gapSection = (id, heading, rows) => !rows.length ? '' : `
          <hr class="govuk-section-break govuk-section-break--xl">

          <section id="${id}">
            <h2 class="govuk-heading-l">${heading}</h2>
            <div class="app-scroll">
            <table class="govuk-table">
              <caption class="govuk-table__caption govuk-visually-hidden">${heading}</caption>
              <thead class="govuk-table__head">
                <tr class="govuk-table__row">
${th(['ID', 'Item', 'Status', 'Severity', 'Decide'])}
                </tr>
              </thead>
              <tbody class="govuk-table__body">
${rows.map(s => `                <tr class="govuk-table__row" id="${esc(s.id)}">
${td(idLink(s.id))}
${td(`${esc(s.situation)}<br><span class="govuk-body-s app-muted">${esc(s.gap.gap)}</span>`)}
${td(pill(pillOf(s)))}
${td(SEVERITY[s.gap.severity][0])}
${td(esc(s.gap.question || s.gap.suggestedFix))}
                </tr>`).join('\n')}
              </tbody>
            </table>
            </div>
          </section>
`
  const toResolve = gaps.filter(s => s.gap.severity === 'high')
  const notBlocking = gaps.filter(s => s.gap.severity !== 'high')

  const journeySections = journeys.map(j => {
    const rows = cat.scenarios.filter(s => s.journey === j)
    // The assessment layout lists gaps in their own sections, so once only.
    const shown = assessment ? rows.filter(s => s.result !== 'gap') : rows
    const counted = rows.filter(s => s.result !== 'removed')
    const removed = rows.length - counted.length
    let line = `${plural(counted.length, 'scenario')}, ${counted.filter(s => s.result === 'pass').length} working`
    if (removed) line += `, ${removed} removed`
    line += '.'
    const lane = flows && flows.journeys && flows.journeys[j]
    if (lane) line += ` <a class="govuk-link" href="${flowHref(lane)}">User flow</a>.`
    return `            <h3 class="govuk-heading-m" id="j-${slugify(j)}">${esc(j)}</h3>
            <p class="govuk-body">${line}</p>
${shown.length ? `            <div class="app-scroll">
            <table class="govuk-table app-catalogue">
              <caption class="govuk-table__caption govuk-visually-hidden">${esc(j)} scenarios</caption>
              <thead class="govuk-table__head">
                <tr class="govuk-table__row">
${th(['ID', 'Situation', 'What should happen', assessment ? 'Status' : 'Result', 'Example'])}
                </tr>
              </thead>
              <tbody class="govuk-table__body">
${shown.map(s => `                <tr class="govuk-table__row" id="${esc(s.id)}">
${td(esc(shortId(s.id)))}
${td(esc(s.situation))}
${td(esc(s.expected) + (s.fixed ? `<br><span class="govuk-body-s app-muted">Fixed on ${longDate(s.fixed.date)}: ${esc(s.fixed.how)}</span>` : ''))}
${td(assessment ? pill(pillOf(s)) : tag(RESULTS[s.result]))}
${td(s.exampleUrl ? `<a class="govuk-link" href="${esc(s.exampleUrl)}">Open example<span class="govuk-visually-hidden"> for ${esc(shortId(s.id))}</span></a>` : '<span class="app-empty-state">None</span>')}
                </tr>`).join('\n')}
              </tbody>
            </table>
            </div>
` : ''}`
  }).join('\n')

  const nav = assessment
    ? [['summary', 'Summary']].concat(toResolve.length ? [['resolve', 'To resolve']] : [], notBlocking.length ? [['not-blocking', 'Not blocking']] : [], [['good-to-know', 'Good to know']])
    : [['summary', 'Summary'], ['gaps', 'Gaps'], ['questions', 'Decisions needed'], ['scenarios', 'Scenarios']]
  if (flows) nav.push(['user-flows', 'User flows'])

  const flowsSection = flows ? `
          <hr class="govuk-section-break govuk-section-break--xl">

          <section id="user-flows">
            <h2 class="govuk-heading-l">User flows</h2>
            <p class="govuk-body">${esc(flows.intro)}</p>
            <ul class="govuk-list govuk-list--bullet">
${flows.lanes.map((name, i) => `              <li><a class="govuk-link" href="${flowHref(i + 1)}">${esc(name)}</a></li>`).join('\n')}
            </ul>
            <p class="govuk-body-s">${esc(doc.footnote || '')} The full list, with steps and sources for each scenario, is in <code>${esc(doc.cataloguePath)}</code>.</p>
          </section>
` : `
          <p class="govuk-body-s">${esc(doc.footnote || '')} The full list, with steps and sources for each scenario, is in <code>${esc(doc.cataloguePath)}</code>.</p>
`

  // doc.summary and doc.method are authored HTML (they may hold links), so
  // they go in as written.
  return `<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">

  <title>${esc(doc.title)}</title>
  <meta name="description" content="${esc(doc.description)}">
  <meta name="artifact-type" content="audit">
  <meta name="artifact-date" content="${esc(cat.generated)}">

  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="icon" sizes="any" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">

  <style>
    .app-doc, .app-doc * { font-family: arial, sans-serif; }
    .govuk-table__head .govuk-table__row { background: #f3f2f1; }
    .govuk-table__header, .govuk-table__cell { padding-left: 10px; }
    .app-muted { color: #505a5f; }
    .app-scroll { overflow-x: auto; }
    .app-catalogue td:first-child { white-space: nowrap; }
    .govuk-table__row:target { background: #fff7bf; }
    @media print {
      ${esc(chrome.printHide || '.govuk-header, .govuk-service-navigation, .govuk-phase-banner, .govuk-back-link, .govuk-footer')} { display: none; }
    }
  </style>
</head>
<body class="govuk-template__body app-doc">
  <script>document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');</script>

  <a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>

${chrome.slot ? '  ' + chrome.slot + '\n' : ''}
  <div class="govuk-width-container">
${chrome.phaseTag ? `    <div class="govuk-phase-banner">
      <p class="govuk-phase-banner__content">
        <strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">${esc(chrome.phaseTag)}</strong>
        <span class="govuk-phase-banner__text"></span>
      </p>
    </div>

` : ''}${chrome.backLink ? `    <a href="${esc(chrome.backLink.href)}" class="govuk-back-link">&larr; ${esc(chrome.backLink.text)}</a>
` : ''}
    <main class="govuk-main-wrapper" id="main-content">
      <div class="govuk-grid-row">

        <div class="govuk-grid-column-one-quarter">
          <nav class="moj-side-navigation" aria-label="Contents">
            <p class="moj-side-navigation__title">Contents</p>
            <ol class="moj-side-navigation__list">
${nav.map(([id, text]) => `              <li class="moj-side-navigation__item"><a href="#${id}">${text}</a></li>`).join('\n')}
            </ol>
          </nav>
        </div>

        <div class="govuk-grid-column-three-quarters">

          <span class="govuk-caption-l">${esc(doc.caption)}</span>
          <h1 class="govuk-heading-xl">${esc(doc.heading)}</h1>

          <section id="summary">
            <h2 class="govuk-heading-l">Summary</h2>
${(doc.summary || []).map(p => `            <p class="govuk-body">${p}</p>`).join('\n')}
${assessment ? countStrip : summaryTable}
            <h3 class="govuk-heading-m">How the list was made</h3>
            <ol class="govuk-list govuk-list--number">
${(doc.method || []).map(p => `              <li>${p}</li>`).join('\n')}
            </ol>
          </section>
${assessment ? `${gapSection('resolve', 'To resolve', toResolve)}${gapSection('not-blocking', 'Not blocking', notBlocking)}
          <hr class="govuk-section-break govuk-section-break--xl">

          <section id="good-to-know">
            <h2 class="govuk-heading-l">Good to know</h2>
            <p class="govuk-body">Grouped by journey. Example links open a record that shows the scenario.</p>
${journeySections}
          </section>
` : `
          <hr class="govuk-section-break govuk-section-break--xl">

          <section id="gaps">
            <h2 class="govuk-heading-l">Gaps</h2>
${gapsSection}
          </section>

          <hr class="govuk-section-break govuk-section-break--xl">

          <section id="questions">
            <h2 class="govuk-heading-l">Decisions needed</h2>
${questionsSection}
          </section>

          <hr class="govuk-section-break govuk-section-break--xl">

          <section id="scenarios">
            <h2 class="govuk-heading-l">Scenarios</h2>
            <p class="govuk-body">Grouped by journey. Example links open a record that shows the scenario.</p>
${journeySections}
          </section>
`}${flowsSection}
        </div>
      </div>
    </main>
  </div>

</body>
</html>
`
}

module.exports = { validate, render }

if (require.main === module) {
  const args = process.argv.slice(2)
  const check = args.includes('--check')
  const [catPath, outArg] = args.filter(a => a !== '--check')
  if (!catPath) {
    console.error('Usage: node build-scenarios-doc.js <catalogue.json> [<out.html>] [--check]')
    process.exit(1)
  }
  const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'))
  const problems = validate(cat)
  if (problems.length) {
    console.error(problems.map(p => '  ! ' + p).join('\n'))
    process.exit(1)
  }
  cat.doc.cataloguePath = cat.doc.cataloguePath || path.relative(process.cwd(), catPath)
  const counts = Object.keys(RESULTS).map(r => `${cat.scenarios.filter(s => s.result === r).length} ${r}`).join(', ')
  if (check) {
    console.log(`Catalogue OK: ${cat.scenarios.length} scenarios (${counts})`)
    process.exit(0)
  }
  const out = outArg || path.join(path.dirname(catPath),
    (cat.doc.slug || path.basename(catPath, '.json').replace(/^_/, '')) + '.html')
  fs.writeFileSync(out, render(cat))
  console.log(`Wrote ${out}: ${cat.scenarios.length} scenarios (${counts})`)
}
