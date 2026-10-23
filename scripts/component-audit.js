#!/usr/bin/env node
// Runs the component audit playbook on this prototype and builds its doc.
//
//   node scripts/component-audit.js            crawl the running prototype, then build
//   node scripts/component-audit.js --build    rebuild the doc from the saved model only
//
// Crawl: every view file under app/views/<version>/ is a starting page, plus every
// link found on the way (up to 2 query strings per path, so a details page is seen
// with a real record). Each page gets the page check snippet from the playbook, so
// the playbook stays its one source, and a check for sideways scroll at 320px.
// The first visible instance of each component variant is screenshotted.
//
// Writes the raw rows in the playbook's format to .tmp/component-audit/*.csv, the
// aggregated model to app/docs/design-patterns/audits/_component-audit.json and the
// doc next to it. Never edit the doc by hand: rerun.

const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const BASE = process.env.BASE_URL || 'http://localhost:3000'
const PLAYBOOK = path.join(ROOT, 'app/docs/design-patterns/guidance/component-audit-playbook.html')
const MODEL = path.join(ROOT, 'app/docs/design-patterns/audits/_component-audit.json')
const DOC = path.join(ROOT, 'app/docs/design-patterns/audits/component-audit-prototype.html')
const SHOTS = path.join(ROOT, 'app/assets/images/docs/component-audit')
const RAW = path.join(ROOT, '.tmp/component-audit')
const VERSIONS = ['v0', 'v1', 'v2', 'v3', 'v4']
const SKIP = /^\/(docs|changes|public|plugin-assets|manage-prototype|bugs?|build-guides|change-theme)(\/|$)|\.(csv|xlsx|pdf|json|zip)$|\/(export|download)[^/]*$|clear|reset|sign-?out|logout/i
const MAX_QUERIES_PER_PATH = 2
const WORKERS = 4

// Rule wording, kept in step with the playbook's rule tables.
const RULES = {
  'MIS-01': 'A button is used to go to another page',
  'MIS-02': 'A link may change data (check it only opens a page)',
  'MIS-03': 'A link is styled as a button without role="button"',
  'MIS-04': 'A clickable element is not a real link or button',
  'MIS-05': 'Headings skip a level, or there is not exactly one h1',
  'MIS-07': 'A tag is used inside a link or button',
  'MIS-08': 'A select where radios might do, or inline radios with more than 2 options',
  'MIS-10': 'A field has no label',
  'MIS-11': 'Error messages without an error summary',
  'MIS-12': 'A link or button has no accessible name',
  'DEV-03': 'A required part is missing: table caption, or hidden text on summary list actions',
  'BEH-03': 'The page scrolls sideways at 320 pixels wide'
}

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const versionOf = page => (page.match(/^\/(v\d)\//) || [])[1] || 'other'
const slug = s => s.replace(/[^a-z0-9-]+/gi, '_').replace(/^_|_$/g, '').toLowerCase()

function parseCsv (text) {
  const rows = []; let row = []; let field = ''; let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++ } else if (c === '"') quoted = false; else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' } else if (c === '\n') { row.push(field); rows.push(row); row = []; field = '' } else field += c
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  const [head, ...body] = rows
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])))
}

function snippetFromPlaybook () {
  const html = fs.readFileSync(PLAYBOOK, 'utf8')
  const code = html.match(/<pre id="snippet-code"><code>([\s\S]*?)<\/code><\/pre>/)[1]
  return code.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace('console.log(out)', 'window.__componentAudit = out')
}

function startPages () {
  const pages = []
  for (const v of VERSIONS) {
    const dir = path.join(ROOT, 'app/views', v)
    const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
      const full = path.join(d, e.name)
      if (e.isDirectory()) { if (!/^(includes|macros|partials|layouts|archive|_)/.test(e.name)) walk(full) } else if (e.name.endsWith('.njk') && !e.name.startsWith('_')) {
        pages.push('/' + path.relative(path.join(ROOT, 'app/views'), full).replace(/\.njk$/, '').replace(/(^|\/)index$/, '$1'))
      }
    })
    walk(dir)
  }
  return pages
}

async function crawl () {
  const { chromium } = require('playwright')
  const snippet = snippetFromPlaybook()
  fs.mkdirSync(SHOTS, { recursive: true })
  fs.readdirSync(SHOTS).forEach(f => fs.unlinkSync(path.join(SHOTS, f)))
  const browser = await chromium.launch()
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const queue = []; const queued = new Set(); const queriesByPath = {}
  const enqueue = url => {
    const u = new URL(url, BASE)
    if (u.origin !== new URL(BASE).origin || SKIP.test(u.pathname + u.search)) return
    const key = u.pathname + u.search
    if (queued.has(key)) return
    const seen = queriesByPath[u.pathname] = queriesByPath[u.pathname] || new Set()
    if (!seen.has(u.search) && seen.size >= (u.search ? MAX_QUERIES_PER_PATH : MAX_QUERIES_PER_PATH + 1)) return
    seen.add(u.search); queued.add(key); queue.push(key)
  }
  startPages().forEach(enqueue)

  const inventory = []; const findings = []; const failed = []; const shots = {}
  let done = 0
  async function worker () {
    const page = await context.newPage()
    while (queue.length) {
      const target = queue.shift()
      try {
        const res = await page.goto(BASE + target, { waitUntil: 'load', timeout: 20000 })
        const finalPath = new URL(page.url()).pathname
        if (!res || res.status() >= 400) { failed.push({ page: target, status: res ? res.status() : 'none' }); continue }
        if (SKIP.test(finalPath)) continue
        await page.evaluate(snippet)
        const out = await page.evaluate(() => window.__componentAudit)
        const [inv, fnd] = out.split('### findings.csv\n')
        const label = target
        parseCsv(inv.replace('### inventory.csv\n', '').trim()).forEach(r => inventory.push({ ...r, page: label }))
        parseCsv(fnd.trim()).forEach(r => findings.push({ ...r, page: label }))
        ;(await page.$$eval('a[href]', as => as.map(a => a.href))).forEach(enqueue)

        // One screenshot per component, variant and element: the first one that is visible.
        const candidates = await page.evaluate(() => {
          const PREFIX = /^(govuk|moj|dwp|hmrc|hods|nhsuk|app|defra)-/
          const LAYOUT = /^govuk-(grid|width-container|main-wrapper|template|!)/
          const out = []
          document.querySelectorAll('[class]').forEach((el, i) => {
            const classes = [...el.classList]
            classes.filter(c => PREFIX.test(c) && !c.includes('__') && !c.includes('--') && !LAYOUT.test(c)).forEach(root => {
              const r = el.getBoundingClientRect()
              if (r.width < 4 || r.height < 4) return
              el.setAttribute('data-ca', i)
              out.push({ key: [root, classes.filter(c => c.startsWith(root + '--')).map(c => c.slice(root.length + 2)).join(' '), el.tagName.toLowerCase()].join('|'), i })
            })
          })
          return out
        })
        for (const c of candidates) {
          if (shots[c.key]) continue
          const file = slug(c.key) + '.png'
          try {
            const el = await page.$('[data-ca="' + c.i + '"]')
            await el.scrollIntoViewIfNeeded()
            const box = await el.boundingBox()
            if (!box) continue
            await page.screenshot({ path: path.join(SHOTS, file), clip: { x: Math.max(0, box.x - 4), y: Math.max(0, box.y - 4), width: Math.min(box.width + 8, 760), height: Math.min(box.height + 8, 320) } })
            shots[c.key] = { file, page: label }
          } catch (e) { /* element moved or detached: try it on a later page */ }
        }

        await page.setViewportSize({ width: 320, height: 800 })
        if (await page.evaluate(() => document.documentElement.scrollWidth > 322)) {
          findings.push({ team: '', service: '', page: label, rule: 'BEH-03', component: '', element: 'page', detail: 'Page is ' + await page.evaluate(() => document.documentElement.scrollWidth) + 'px wide at 320px' })
        }
        await page.setViewportSize({ width: 1280, height: 900 })
      } catch (e) {
        failed.push({ page: target, status: e.message.split('\n')[0].slice(0, 80) })
      } finally {
        if (++done % 25 === 0) console.log(done + ' pages, ' + queue.length + ' queued')
      }
    }
    await page.close()
  }
  await Promise.all(Array.from({ length: WORKERS }, worker))
  await browser.close()

  fs.mkdirSync(RAW, { recursive: true })
  const toCsv = rows => { const head = Object.keys(rows[0] || {}); return [head, ...rows.map(r => head.map(h => r[h]))].map(r => r.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',')).join('\n') }
  fs.writeFileSync(path.join(RAW, 'inventory.csv'), toCsv(inventory))
  fs.writeFileSync(path.join(RAW, 'findings.csv'), toCsv(findings))
  return { inventory, findings, failed, shots, pages: done }
}

// Aggregate the raw rows into what the doc shows: one entry per component, one per rule.
function model ({ inventory, findings, failed, shots, pages }) {
  const STYLE = ['font-size', 'font-weight', 'color', 'background-color', 'border-top-width', 'border-top-color', 'border-radius', 'padding-top', 'padding-left', 'height']
  const components = {}
  for (const r of inventory) {
    const c = components[r.component_class] = components[r.component_class] || { name: r.component_class, instances: 0, pages: new Set(), versions: {}, variants: {} }
    const vkey = (r.variant || '') + '|' + r.element
    const v = c.variants[vkey] = c.variants[vkey] || { variant: r.variant, element: r.element, instances: 0, pages: new Set(), looks: {} }
    const look = STYLE.filter(p => p !== 'height').map(p => r[p]).join(' · ')
    c.instances += +r.count; v.instances += +r.count
    c.pages.add(r.page); v.pages.add(r.page)
    c.versions[versionOf(r.page)] = (c.versions[versionOf(r.page)] || 0) + +r.count
    v.looks[look] = (v.looks[look] || 0) + +r.count
  }
  const list = Object.values(components).map(c => ({
    name: c.name,
    instances: c.instances,
    pages: c.pages.size,
    versions: c.versions,
    variants: Object.values(c.variants).map(v => ({
      variant: v.variant,
      element: v.element,
      instances: v.instances,
      pages: v.pages.size,
      examplePage: [...v.pages][0],
      looks: Object.entries(v.looks).sort((a, b) => b[1] - a[1]).map(([look, count]) => ({ look, count })),
      shot: (shots[[c.name, v.variant, v.element].join('|')] || {}).file || null
    })).sort((a, b) => b.instances - a.instances)
  })).sort((a, b) => a.name.localeCompare(b.name))

  const rules = {}
  for (const f of findings) {
    const r = rules[f.rule] = rules[f.rule] || { rule: f.rule, count: 0, pages: new Set(), versions: {}, examples: {} }
    r.count++; r.pages.add(f.page)
    r.versions[versionOf(f.page)] = (r.versions[versionOf(f.page)] || 0) + 1
    // Group by the element, so a placeholder link repeated in the footer of every page reads as one example.
    const ex = f.element === 'page' || /body/.test(f.component) ? f.detail : (f.component ? f.component + ' ' : '') + f.element.replace(/^a |^button /, '')
    r.examples[ex] = r.examples[ex] || { detail: ex, count: 0, page: f.page }
    r.examples[ex].count++
  }
  return {
    date: new Date().toISOString().slice(0, 10),
    pagesChecked: pages,
    pagesFailed: failed.length,
    failed: failed.slice(0, 50),
    components: list,
    rules: Object.values(rules).map(r => ({ rule: r.rule, description: RULES[r.rule] || '', count: r.count, pages: r.pages.size, versions: r.versions, examples: Object.values(r.examples).sort((a, b) => b.count - a.count).slice(0, 8) })).sort((a, b) => a.rule.localeCompare(b.rule))
  }
}

function build (m) {
  const versions = [...VERSIONS, 'other']
  const usedVersions = versions.filter(v => m.components.some(c => c.versions[v]))
  const groups = {}
  m.components.forEach(c => { const g = c.name.split('-')[0]; (groups[g] = groups[g] || []).push(c) })
  const groupTitle = { govuk: 'GOV.UK Frontend', moj: 'MoJ Frontend', dwp: 'DWP Frontend', app: 'Prototype’s own (app-)', defra: 'Defra internal (defra-)' }
  const multiLook = m.components.flatMap(c => c.variants.filter(v => v.looks.length > 1).map(v => ({ c, v })))
  const totalFindings = m.rules.reduce((n, r) => n + r.count, 0)
  const num = n => n.toLocaleString('en-GB')

  const componentRows = c => c.variants.map((v, i) => `
                <tr class="govuk-table__row">
                  ${i === 0 ? `<th scope="rowgroup" rowspan="${c.variants.length}" class="govuk-table__header"><code>${esc(c.name)}</code><br><span class="govuk-body-s">${num(c.instances)} uses on ${num(c.pages)} pages</span></th>` : ''}
                  <td class="govuk-table__cell">${v.variant ? esc(v.variant) : '<span class="app-muted">default</span>'}</td>
                  <td class="govuk-table__cell"><code>${esc(v.element)}</code></td>
                  <td class="govuk-table__cell govuk-table__cell--numeric">${num(v.instances)}</td>
                  <td class="govuk-table__cell govuk-table__cell--numeric">${v.looks.length > 1 ? `<strong class="govuk-tag govuk-tag--orange">${v.looks.length}</strong>` : '1'}</td>
                  <td class="govuk-table__cell">${usedVersions.filter(x => c.versions[x]).join(', ')}</td>
                  <td class="govuk-table__cell">${v.shot ? `<img src="/public/images/docs/component-audit/${esc(v.shot)}" alt="${esc(c.name + ' ' + (v.variant || 'default'))}" loading="lazy">` : ''}<br><a class="govuk-link govuk-body-s" href="${esc(v.examplePage)}">Example page</a></td>
                </tr>`).join('')

  const order = ['govuk', 'moj', 'dwp', 'defra', 'app']
  const sections = Object.entries(groups).sort((a, b) => (order.indexOf(a[0]) + 1 || 99) - (order.indexOf(b[0]) + 1 || 99)).map(([g, cs]) => `
            <div class="moj-scrollable-pane" role="region" tabindex="0">
            <table class="govuk-table">
              <caption class="govuk-table__caption govuk-table__caption--m">${esc(groupTitle[g] || g + '-')} (${cs.length})</caption>
              <thead class="govuk-table__head"><tr class="govuk-table__row">
                <th scope="col" class="govuk-table__header">Component</th>
                <th scope="col" class="govuk-table__header">Variant</th>
                <th scope="col" class="govuk-table__header">Element</th>
                <th scope="col" class="govuk-table__header govuk-table__header--numeric">Uses</th>
                <th scope="col" class="govuk-table__header govuk-table__header--numeric">Looks</th>
                <th scope="col" class="govuk-table__header">Versions</th>
                <th scope="col" class="govuk-table__header">Example</th>
              </tr></thead>
              <tbody class="govuk-table__body">${cs.map(componentRows).join('')}
              </tbody>
            </table>
            </div>`).join('')

  const ruleRows = m.rules.map(r => `
                <tr class="govuk-table__row">
                  <th scope="row" class="govuk-table__header">${esc(r.rule)}</th>
                  <td class="govuk-table__cell">${esc(r.description)}</td>
                  <td class="govuk-table__cell govuk-table__cell--numeric">${num(r.count)}</td>
                  <td class="govuk-table__cell govuk-table__cell--numeric">${num(r.pages)}</td>
                  <td class="govuk-table__cell">${versions.filter(v => r.versions[v]).map(v => v + ': ' + num(r.versions[v])).join('<br>')}</td>
                  <td class="govuk-table__cell"><ul class="govuk-list govuk-body-s">${r.examples.map(e => `<li>${esc(e.detail)} (${num(e.count)}) <a class="govuk-link" href="${esc(e.page)}">page</a></li>`).join('')}</ul></td>
                </tr>`).join('')

  const lookRows = multiLook.sort((a, b) => b.v.looks.length - a.v.looks.length).slice(0, 40).map(({ c, v }) => `
                <tr class="govuk-table__row">
                  <th scope="row" class="govuk-table__header"><code>${esc(c.name)}</code> ${esc(v.variant || 'default')} <code>${esc(v.element)}</code></th>
                  <td class="govuk-table__cell govuk-table__cell--numeric">${v.looks.length}</td>
                  <td class="govuk-table__cell"><ul class="govuk-list govuk-body-s app-looks">${v.looks.slice(0, 5).map(l => `<li><code>${esc(l.look)}</code> (${num(l.count)})</li>`).join('')}${v.looks.length > 5 ? `<li>and ${v.looks.length - 5} more</li>` : ''}</ul></td>
                </tr>`).join('')

  return `<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">
  <title>Component audit of the prototype</title>
  <meta name="description" content="The component audit playbook run automatically on every page of the prototype: every component, its variants and looks, and the findings by rule.">
  <meta name="artifact-type" content="audit">
  <meta name="artifact-date" content="${m.date}">
  <meta name="generated-by" content="scripts/component-audit.js">
  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">
  <style>
    body, .govuk-body, .govuk-heading-xl, .govuk-heading-l, .govuk-heading-m, .govuk-table, .govuk-list { font-family: Arial, sans-serif; }
    section { margin-bottom: 60px; }
    .govuk-table { margin-bottom: 30px; }
    .govuk-table__head .govuk-table__row { background: #f3f2f1; }
    .govuk-table__header, .govuk-table__cell { padding: 10px; vertical-align: top; }
    .govuk-table img { max-width: 260px; max-height: 120px; border: 1px solid #b1b4b6; background: #fff; display: block; margin-bottom: 5px; }
    .app-muted { color: #505a5f; }
    .app-looks code { font-size: 13px; }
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
        <span class="govuk-phase-banner__text">Generated on ${m.date} by <code>scripts/component-audit.js</code>. A first automated run of the playbook, not reviewed by a person yet.</span>
      </p>
    </div>
    <a href="/docs" class="govuk-back-link">&larr; Notes and thinking</a>
    <main class="govuk-main-wrapper" id="main-content">
      <span class="govuk-caption-xl">Design patterns</span>
      <h1 class="govuk-heading-xl">Component audit of the prototype</h1>

      <section id="summary">
        <h2 class="govuk-heading-l">Summary</h2>
        <p class="govuk-body">Steps 1, 2, 5 and 6 of the <a class="govuk-link" href="/docs/design-patterns/guidance/component-audit-playbook">component audit playbook</a>, run by a script on every page of the prototype, v0 to v4. Each version is treated as a team, so this is also a trial of the combine step.</p>
        <table class="govuk-table">
          <caption class="govuk-table__caption govuk-table__caption--m">This run</caption>
          <tbody class="govuk-table__body">
            <tr class="govuk-table__row"><th scope="row" class="govuk-table__header">Pages checked</th><td class="govuk-table__cell">${num(m.pagesChecked - m.pagesFailed)}</td></tr>
            <tr class="govuk-table__row"><th scope="row" class="govuk-table__header">Pages that failed to load</th><td class="govuk-table__cell">${num(m.pagesFailed)}, mostly templates that need a record or session data to render</td></tr>
            <tr class="govuk-table__row"><th scope="row" class="govuk-table__header">Components</th><td class="govuk-table__cell">${num(m.components.length)}, with ${num(m.components.reduce((n, c) => n + c.variants.length, 0))} variant and element combinations</td></tr>
            <tr class="govuk-table__row"><th scope="row" class="govuk-table__header">Variants that render more than one way</th><td class="govuk-table__cell">${num(multiLook.length)}</td></tr>
            <tr class="govuk-table__row"><th scope="row" class="govuk-table__header">Findings</th><td class="govuk-table__cell">${num(totalFindings)} under ${m.rules.length} rules</td></tr>
          </tbody>
        </table>
        <p class="govuk-body">Not covered by this run: step 3, tracing each component to the code, and the keyboard, focus, hover and no JavaScript checks in step 4. Findings marked "check" in the playbook still need a person to confirm them.</p>
      </section>

      <section id="findings">
        <h2 class="govuk-heading-l">Findings by rule</h2>
        <div class="moj-scrollable-pane" role="region" tabindex="0">
        <table class="govuk-table">
          <caption class="govuk-table__caption govuk-table__caption--m">Findings by rule, with the most common examples</caption>
          <thead class="govuk-table__head"><tr class="govuk-table__row">
            <th scope="col" class="govuk-table__header">Rule</th>
            <th scope="col" class="govuk-table__header">What it means</th>
            <th scope="col" class="govuk-table__header govuk-table__header--numeric">Findings</th>
            <th scope="col" class="govuk-table__header govuk-table__header--numeric">Pages</th>
            <th scope="col" class="govuk-table__header">By version</th>
            <th scope="col" class="govuk-table__header">Most common</th>
          </tr></thead>
          <tbody class="govuk-table__body">${ruleRows}
          </tbody>
        </table>
        </div>
      </section>

      <section id="looks">
        <h2 class="govuk-heading-l">Components that render more than one way</h2>
        <p class="govuk-body">The same component, variant and element with different computed styles: font size and weight, colour, background, border, corner radius and padding. Some differences come from context, such as a link inside a dark banner. The rest are deviations to look at.</p>
        <div class="moj-scrollable-pane" role="region" tabindex="0">
        <table class="govuk-table">
          <caption class="govuk-table__caption govuk-table__caption--m">The 40 with the most looks</caption>
          <thead class="govuk-table__head"><tr class="govuk-table__row">
            <th scope="col" class="govuk-table__header">Component, variant, element</th>
            <th scope="col" class="govuk-table__header govuk-table__header--numeric">Looks</th>
            <th scope="col" class="govuk-table__header">Most common looks (font size · weight · colour · background · border width · border colour · radius · padding top · padding left)</th>
          </tr></thead>
          <tbody class="govuk-table__body">${lookRows}
          </tbody>
        </table>
        </div>
      </section>

      <section id="components">
        <h2 class="govuk-heading-l">Components</h2>
        <p class="govuk-body">Every component found, grouped by the library it comes from. "Looks" is the number of different ways a variant renders; more than 1 is highlighted. The screenshot is the first visible instance the crawl found.</p>
        ${sections}
      </section>
    </main>
  </div>
</body>
</html>
`
}

;(async () => {
  let m
  if (process.argv.includes('--build')) m = JSON.parse(fs.readFileSync(MODEL, 'utf8'))
  else {
    m = model(await crawl())
    fs.writeFileSync(MODEL, JSON.stringify(m, null, 2) + '\n')
  }
  fs.writeFileSync(DOC, build(m))
  console.log('Wrote ' + path.relative(ROOT, DOC) + ': ' + m.components.length + ' components, ' + m.rules.length + ' rules, ' + m.pagesChecked + ' pages')
})().catch(e => { console.error(e); process.exit(1) })
