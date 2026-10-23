#!/usr/bin/env node
// Runs the component audit playbook on this prototype and builds its doc.
//
//   node scripts/component-audit.js            crawl the running prototype, then build
//   node scripts/component-audit.js --build    rebuild the doc from the saved model only
//
// Crawl: v4 only, the CDP migration source of truth. Every view file under
// app/views/v4/ is a starting page, plus every v4 link found on the way (up to 2
// query strings per path, so a details page is seen with a real record). Each page
// gets the page check snippet from the playbook, so the playbook stays its one
// source, and a check for sideways scroll at 320px.
//
// The doc stays at component level: our own components, design system components
// only where we have customised them, and findings grouped by component. A design
// system component counts as customised when a rule in the prototype's stylesheet
// that is not in the design system's own CSS targets it and matches something on
// a page.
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
const SCOPE = '/v4/'
const SKIP = /^\/(docs|changes|public|plugin-assets|manage-prototype|bugs?|build-guides|change-theme)(\/|$)|\.(csv|xlsx|pdf|json|zip)$|\/(export|download)[^/]*$|clear|reset|sign-?out|logout/i
const MAX_QUERIES_PER_PATH = 2
const WORKERS = 4

// The design systems' own CSS and component names: what "as supplied" means.
const DESIGN_SYSTEMS = [
  { prefix: 'govuk', title: 'GOV.UK Frontend', css: 'node_modules/govuk-frontend/dist/govuk/govuk-frontend.min.css', components: 'node_modules/govuk-frontend/dist/govuk/components', extra: ['summary-card'] },
  { prefix: 'moj', title: 'MoJ Frontend', css: 'node_modules/@ministryofjustice/frontend/moj/moj-frontend.min.css', components: 'node_modules/@ministryofjustice/frontend/moj/components', extra: ['scrollable-pane'] }
]
const DS_ROOTS = DESIGN_SYSTEMS.flatMap(ds => [...fs.readdirSync(path.join(ROOT, ds.components)).filter(n => !/^_/.test(n)), ...ds.extra].map(n => ds.prefix + '-' + n))
// Our own components: everything with these prefixes except the brand scope class on <body>.
const OWN = /^(app|defra)-/
const NOT_COMPONENTS = ['defra-internal']
const isComponent = root => DS_ROOTS.includes(root) || (OWN.test(root) && !NOT_COMPONENTS.includes(root))
const rootOf = cls => (cls || '').replace(/(__|--).*$/, '')

// Rule wording, kept in step with the playbook's rule tables.
const RULES = {
  'MIS-01': 'A button is used to go to another page',
  'MIS-02': 'A link may change data: check it only opens a page',
  'MIS-03': 'A link is styled as a button without role="button"',
  'MIS-04': 'Links with no real destination: placeholders, or buttons built from links',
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
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const full = path.join(d, e.name)
    if (e.isDirectory()) { if (!/^(includes|macros|partials|layouts|archive|_)/.test(e.name)) walk(full) } else if (e.name.endsWith('.njk') && !e.name.startsWith('_')) {
      pages.push('/' + path.relative(path.join(ROOT, 'app/views'), full).replace(/\.njk$/, '').replace(/(^|\/)index$/, '$1'))
    }
  })
  walk(path.join(ROOT, 'app/views', SCOPE))
  return pages
}

// Every selector in a stylesheet, one per entry, as the browser writes them, so the
// design system's CSS and the prototype's compiled CSS compare like for like.
function selectorsIn () {
  const split = text => { const out = []; let depth = 0; let cur = ''; for (const ch of text) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { out.push(cur.trim()); cur = '' } else cur += ch } out.push(cur.trim()); return out }
  const all = []
  const walk = rules => { for (const r of rules) { if (r.selectorText) split(r.selectorText).forEach(s => all.push(s)); if (r.cssRules) walk(r.cssRules) } }
  return { split, all, walk }
}

async function crawl () {
  const { chromium } = require('playwright')
  const snippet = snippetFromPlaybook()
  fs.mkdirSync(SHOTS, { recursive: true })
  fs.readdirSync(SHOTS).forEach(f => fs.unlinkSync(path.join(SHOTS, f)))
  const browser = await chromium.launch()
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })

  const refPage = await context.newPage()
  const reference = await refPage.evaluate(({ css, helper }) => {
    const { all, walk } = eval('(' + helper + ')')()
    const sheet = new CSSStyleSheet(); sheet.replaceSync(css); walk(sheet.cssRules); return all
  }, { css: DESIGN_SYSTEMS.map(ds => fs.readFileSync(path.join(ROOT, ds.css), 'utf8')).join('\n'), helper: selectorsIn.toString() })
  await refPage.close()

  const queue = []; const queued = new Set(); const queriesByPath = {}
  const enqueue = url => {
    const u = new URL(url, BASE)
    if (u.origin !== new URL(BASE).origin || !u.pathname.startsWith(SCOPE) || SKIP.test(u.pathname + u.search)) return
    const key = u.pathname + u.search
    if (queued.has(key)) return
    const seen = queriesByPath[u.pathname] = queriesByPath[u.pathname] || new Set()
    if (!seen.has(u.search) && seen.size >= (u.search ? MAX_QUERIES_PER_PATH : MAX_QUERIES_PER_PATH + 1)) return
    seen.add(u.search); queued.add(key); queue.push(key)
  }
  startPages().forEach(enqueue)

  const inventory = []; const findings = []; const failed = []; const shots = {}; const overrides = []; const redirectedOut = []
  let done = 0
  async function worker () {
    const page = await context.newPage()
    while (queue.length) {
      const target = queue.shift()
      try {
        const res = await page.goto(BASE + target, { waitUntil: 'load', timeout: 20000 })
        if (!res || res.status() >= 400) { failed.push({ page: target, status: res ? res.status() : 'none' }); continue }
        const landed = new URL(page.url()).pathname
        // A v4 link that redirects outside v4 is not a v4 page.
        if (!landed.startsWith(SCOPE) || SKIP.test(landed)) { redirectedOut.push({ page: target, to: landed }); continue }
        await page.evaluate(snippet)
        const out = await page.evaluate(() => window.__componentAudit)
        const [inv, fnd] = out.split('### findings.csv\n')
        parseCsv(inv.replace('### inventory.csv\n', '').trim()).forEach(r => inventory.push({ ...r, page: target }))
        parseCsv(fnd.trim()).forEach(r => findings.push({ ...r, page: target }))
        ;(await page.$$eval('a[href]', as => as.map(a => a.href))).forEach(enqueue)

        // Local rules that target a design system component and match something here.
        ;(await page.evaluate(({ reference, dsRoots, helper }) => {
          const { all: local, walk } = eval('(' + helper + ')')()
          const ref = new Set(reference); const found = []
          for (const sheet of document.styleSheets) { try { walk(sheet.cssRules) } catch (e) {} }
          for (const sel of new Set(local)) {
            if (ref.has(sel)) continue
            const roots = (sel.match(/\.(govuk|moj)-[a-z0-9-]+/g) || []).map(c => c.slice(1).replace(/(__|--).*$/, '')).filter(r => dsRoots.includes(r))
            if (!roots.length) continue
            let hit = false
            try { hit = !!document.querySelector(sel.replace(/::?(before|after|hover|focus|focus-visible|active|visited|link|placeholder|marker|first-letter)\b/g, '') || '*') } catch (e) {}
            if (hit) found.push({ root: roots[roots.length - 1], selector: sel })
          }
          return found
        }, { reference, dsRoots: DS_ROOTS, helper: selectorsIn.toString() })).forEach(o => overrides.push({ ...o, page: target }))

        // One screenshot per component: the first visible instance.
        const candidates = await page.evaluate(() => {
          const out = []
          document.querySelectorAll('[class]').forEach((el, i) => {
            const r = el.getBoundingClientRect()
            if (r.width < 4 || r.height < 4) return
            ;[...el.classList].filter(c => !c.includes('__') && !c.includes('--')).forEach(root => { el.setAttribute('data-ca', i); out.push({ root, i }) })
          })
          return out
        })
        for (const c of candidates) {
          if (shots[c.root] || !isComponent(c.root)) continue
          const file = slug(c.root) + '.png'
          try {
            const el = await page.$('[data-ca="' + c.i + '"]')
            await el.scrollIntoViewIfNeeded()
            const box = await el.boundingBox()
            if (!box) continue
            await page.screenshot({ path: path.join(SHOTS, file), clip: { x: Math.max(0, box.x - 4), y: Math.max(0, box.y - 4), width: Math.min(box.width + 8, 760), height: Math.min(box.height + 8, 320) } })
            shots[c.root] = file
          } catch (e) { /* element moved or detached: try it on a later page */ }
        }

        await page.setViewportSize({ width: 320, height: 800 })
        if (await page.evaluate(() => document.documentElement.scrollWidth > 322)) {
          findings.push({ team: '', service: '', page: target, rule: 'BEH-03', component: '', element: 'page', detail: 'Page is wider than 320px' })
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
  fs.writeFileSync(path.join(RAW, 'overrides.csv'), toCsv(overrides))
  return { inventory, findings, failed, shots, overrides, redirectedOut, pages: done }
}

// Aggregate the raw rows into what the doc shows.
function model ({ inventory, findings, failed, shots, overrides, redirectedOut, pages }) {
  const components = {}
  for (const r of inventory) {
    if (!isComponent(r.component_class)) continue
    const c = components[r.component_class] = components[r.component_class] || { name: r.component_class, pages: new Set(), variants: new Set() }
    c.pages.add(r.page)
    if (r.variant) c.variants.add(r.variant)
  }
  const custom = {}
  for (const o of overrides) {
    const c = custom[o.root] = custom[o.root] || { selectors: new Set(), pages: new Set() }
    c.selectors.add(o.selector); c.pages.add(o.page)
  }
  const list = Object.values(components).map(c => ({
    name: c.name,
    own: OWN.test(c.name),
    pages: c.pages.size,
    examplePage: [...c.pages][0],
    variants: [...c.variants].sort(),
    shot: shots[c.name] || null,
    customised: custom[c.name] ? { selectors: [...custom[c.name].selectors].sort(), pages: custom[c.name].pages.size } : null
  })).sort((a, b) => a.name.localeCompare(b.name))

  // One row per rule and component, so a link repeated in the footer of every page is one row.
  const issues = {}
  for (const f of findings) {
    const component = rootOf(f.component) || f.element
    const key = f.rule + '|' + component
    const i = issues[key] = issues[key] || { rule: f.rule, component, pages: new Set(), count: 0, examplePage: f.page }
    i.pages.add(f.page); i.count++
  }
  return {
    date: new Date().toISOString().slice(0, 10),
    pagesChecked: pages - failed.length - redirectedOut.length,
    redirectedOut: [...new Set(redirectedOut.map(r => r.page.split('?')[0] + ' → ' + r.to))],
    pagesFailed: failed.length,
    components: list,
    issues: Object.values(issues).map(i => ({ rule: i.rule, description: RULES[i.rule] || '', component: i.component, pages: i.pages.size, count: i.count, examplePage: i.examplePage })).sort((a, b) => b.pages - a.pages || a.rule.localeCompare(b.rule))
  }
}

function build (m) {
  const own = m.components.filter(c => c.own)
  const customised = m.components.filter(c => !c.own && c.customised)
  const asSupplied = m.components.filter(c => !c.own && !c.customised)
  const num = n => n.toLocaleString('en-GB')
  const shot = c => (c.shot ? `<img src="/public/images/docs/component-audit/${esc(c.shot)}" alt="${esc(c.name)}" loading="lazy">` : '') + `<a class="govuk-link govuk-body-s" href="${esc(c.examplePage)}">Example page</a>`
  const head = cols => `<thead class="govuk-table__head"><tr class="govuk-table__row">${cols.map(c => `<th scope="col" class="govuk-table__header${c.num ? ' govuk-table__header--numeric' : ''}">${c.t || c}</th>`).join('')}</tr></thead>`
  const table = (caption, cols, rows) => `
        <div class="moj-scrollable-pane" role="region" tabindex="0">
        <table class="govuk-table">
          <caption class="govuk-table__caption govuk-table__caption--m">${caption}</caption>
          ${head(cols)}
          <tbody class="govuk-table__body">${rows.join('')}
          </tbody>
        </table>
        </div>`
  const MAX_SELECTORS = 4

  const ownRows = own.map(c => `
            <tr class="govuk-table__row">
              <th scope="row" class="govuk-table__header"><code>${esc(c.name)}</code></th>
              <td class="govuk-table__cell">${c.variants.length ? c.variants.map(esc).join(', ') : '<span class="app-muted">None</span>'}</td>
              <td class="govuk-table__cell govuk-table__cell--numeric">${num(c.pages)}</td>
              <td class="govuk-table__cell">${shot(c)}</td>
            </tr>`)
  const customRows = customised.map(c => `
            <tr class="govuk-table__row">
              <th scope="row" class="govuk-table__header"><code>${esc(c.name)}</code></th>
              <td class="govuk-table__cell"><ul class="govuk-list govuk-body-s">${c.customised.selectors.slice(0, MAX_SELECTORS).map(s => `<li><code>${esc(s)}</code></li>`).join('')}${c.customised.selectors.length > MAX_SELECTORS ? `<li>and ${c.customised.selectors.length - MAX_SELECTORS} more</li>` : ''}</ul></td>
              <td class="govuk-table__cell govuk-table__cell--numeric">${num(c.customised.pages)} of ${num(c.pages)}</td>
              <td class="govuk-table__cell">${shot(c)}</td>
            </tr>`)
  const issueRows = m.issues.map(i => `
            <tr class="govuk-table__row">
              <th scope="row" class="govuk-table__header">${esc(i.rule)}</th>
              <td class="govuk-table__cell"><code>${esc(i.component)}</code></td>
              <td class="govuk-table__cell">${esc(i.description)}</td>
              <td class="govuk-table__cell govuk-table__cell--numeric"><a class="govuk-link" href="${esc(i.examplePage)}">${num(i.pages)}</a></td>
            </tr>`)

  return `<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">
  <title>Component audit of the prototype</title>
  <meta name="description" content="The component audit playbook run automatically on every v4 page of the prototype: our own components, the design system components we have customised, and issues by component.">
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
    .govuk-table code { overflow-wrap: anywhere; }
    .app-muted { color: #505a5f; }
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
        <p class="govuk-body">The <a class="govuk-link" href="/docs/design-patterns/guidance/component-audit-playbook">component audit playbook</a>, run by a script on ${num(m.pagesChecked)} v4 pages.</p>
        <ul class="govuk-list govuk-list--bullet">
          <li><strong>${own.length} of our own components</strong>, listed below.</li>
          <li><strong>${customised.length} design system components we have customised</strong>: local CSS changes how they look on at least one page.</li>
          <li><strong>${asSupplied.length} design system components used as supplied</strong>, not listed: ${asSupplied.map(c => esc(c.name.replace(/^(govuk|moj)-/, ''))).join(', ')}.</li>
          <li><strong>${m.issues.length} issues</strong>, one per rule and component.</li>
          ${m.redirectedOut.length ? `<li><strong>${m.redirectedOut.length} v4 links go to pages outside v4</strong>, so were not audited: ${m.redirectedOut.map(r => '<code>' + esc(r) + '</code>').join(', ')}.</li>` : ''}
        </ul>
      </section>

      <section id="own">
        <h2 class="govuk-heading-l">Our own components</h2>
        ${table('Components built for the prototype (app- and defra-)', ['Component', 'Variants', { t: 'Pages', num: true }, 'Example'], ownRows)}
      </section>

      <section id="customised">
        <h2 class="govuk-heading-l">Customised design system components</h2>
        <p class="govuk-body">A component is customised when a rule in the prototype's CSS that is not in the design system's own CSS targets it and matches something on a v4 page.</p>
        ${table('GOV.UK and MoJ components changed by local CSS', ['Component', 'Local CSS rules', { t: 'Pages', num: true }, 'Example'], customRows)}
      </section>

      <section id="issues">
        <h2 class="govuk-heading-l">Issues by component</h2>
        ${table('Issues found automatically, one per rule and component', ['Rule', 'Component', 'What it means', { t: 'Pages', num: true }], issueRows)}
        <p class="govuk-body">The pages number links to an example. Rules are described in the <a class="govuk-link" href="/docs/design-patterns/guidance/component-audit-playbook#rules">playbook</a>.</p>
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
    // Keep only the screenshots the doc shows.
    const shown = new Set(m.components.filter(c => c.own || c.customised).map(c => c.shot))
    fs.readdirSync(SHOTS).filter(f => !shown.has(f)).forEach(f => fs.unlinkSync(path.join(SHOTS, f)))
  }
  fs.writeFileSync(DOC, build(m))
  console.log('Wrote ' + path.relative(ROOT, DOC) + ': ' + m.components.length + ' components, ' + m.issues.length + ' issues, ' + m.pagesChecked + ' pages')
})().catch(e => { console.error(e); process.exit(1) })
