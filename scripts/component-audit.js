#!/usr/bin/env node
// Runs the component audit playbook on v4 and builds its doc.
//
//   node scripts/component-audit.js            crawl the running prototype, then build
//   node scripts/component-audit.js --build    rebuild the doc from the saved model only
//
// Two passes:
// 1. Rendered pages. Every v4 view is a starting page, plus every v4 link found on
//    the way (up to 2 query strings per path, so a details page is seen with a real
//    record). Each page gets the playbook's page check snippet (read from the
//    playbook, its one source), the list of components in <main> in order, the
//    local CSS rules that change a design system component there, and a 320px check.
// 2. v4 templates. Which GOV.UK and MoJ components are built with their macro and
//    which extend it with their own markup, and which shared includes and macros the pages are made from.
//
// A design system component counts as customised when a rule in the compiled
// stylesheet that is not in GOV.UK or MoJ Frontend's own CSS targets it and
// matches something on a v4 page.
//
// Writes the raw rows in the playbook's format to .tmp/component-audit/*.csv, the
// model to app/docs/design-patterns/audits/_component-audit.json and the doc next
// to it. Never edit the doc by hand: rerun.

const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const BASE = process.env.BASE_URL || 'http://localhost:3000'
const PLAYBOOK = path.join(ROOT, 'app/docs/design-patterns/guidance/component-audit-playbook.html')
const MODEL = path.join(ROOT, 'app/docs/design-patterns/audits/_component-audit.json')
const DOC = path.join(ROOT, 'app/docs/design-patterns/audits/component-audit-prototype.html')
const SHOTS = path.join(ROOT, 'app/assets/images/docs/component-audit')
const RAW = path.join(ROOT, '.tmp/component-audit')
const VIEWS = path.join(ROOT, 'app/views')
const SCOPE = '/v4/'
const SKIP = /^\/(docs|changes|public|plugin-assets|manage-prototype|bugs?|build-guides|change-theme)(\/|$)|\.(csv|xlsx|pdf|json|zip)$|\/(export|download)[^/]*$|clear|reset|sign-?out|logout/i
const MAX_QUERIES_PER_PATH = 2
const WORKERS = 4
const MAX_CODE_LINES = 60

const DESIGN_SYSTEMS = [
  { prefix: 'govuk', title: 'GOV.UK', css: 'node_modules/govuk-frontend/dist/govuk/govuk-frontend.min.css', components: 'node_modules/govuk-frontend/dist/govuk/components', extra: ['summary-card'], docs: n => 'https://design-system.service.gov.uk/components/' + (n === 'summary-card' ? 'summary-list' : n) + '/' },
  { prefix: 'moj', title: 'MoJ', css: 'node_modules/@ministryofjustice/frontend/moj/moj-frontend.min.css', components: 'node_modules/@ministryofjustice/frontend/moj/components', extra: ['scrollable-pane'], docs: n => 'https://design-patterns.service.justice.gov.uk/components/' + n + '/' }
]
const DS_ROOTS = DESIGN_SYSTEMS.flatMap(ds => [...fs.readdirSync(path.join(ROOT, ds.components)).filter(n => !/^_/.test(n)), ...ds.extra].map(n => ds.prefix + '-' + n))
const dsOf = root => DESIGN_SYSTEMS.find(ds => root.startsWith(ds.prefix + '-'))
const OWN = /^(app|defra)-/
const NOT_COMPONENTS = ['defra-internal'] // the brand scope class on <body>
const isComponent = root => DS_ROOTS.includes(root) || (OWN.test(root) && !NOT_COMPONENTS.includes(root))
const rootOf = cls => (cls || '').replace(/(__|--).*$/, '')

// Page patterns: the same job done in each process. Matched on the URL and on the
// template path, which mirror each other in the prototype kit.
const PAGE_PATTERNS = [
  { name: 'Submissions list', doc: '/docs/design-patterns/patterns/_pattern-submissions-list', test: /^\/v4\/((registration|packaging-data|approved-persons)\/(index)?|certificates-of-compliance\/(admin|basic)-user\/certificates)$/ },
  { name: 'Submission details', doc: null, test: /\/(registration-details|submission-details|application-details|certificate-details)$/ },
  { name: 'Make a decision', doc: '/docs/design-patterns/patterns/_pattern-make-a-decision', test: /\/(accept|reject|grant|refuse|query|cancel)-[a-z-]+$/ },
  { name: 'Allocation', doc: '/docs/design-patterns/patterns/_pattern-allocation', test: /\/(assign-count|distribute-settings|distribute-review)$/ },
  { name: 'Check answers', doc: null, test: /\/check-(answers|details)[a-z-]*$/ }
]
const PROCESS_NAMES = { registration: 'Registration', 'packaging-data': 'Packaging data', 'approved-persons': 'Approved people', 'certificates-of-compliance': 'Certificates', 'manage-account': 'Manage account', 'manage-organisation': 'Manage organisation' }
const patternOf = url => PAGE_PATTERNS.find(p => p.test.test(url))
const processOf = url => PROCESS_NAMES[url.split('/')[2]] || url.split('/')[2]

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
const STYLE = ['font-size', 'font-weight', 'color', 'background-color', 'border-top-width', 'border-top-color', 'border-radius', 'padding-top', 'padding-left']

// Longhand CSS properties read back as their shorthand family, so "background-color, background-image…" is "background".
const FAMILIES = [[/^-webkit-/, null], [/^background/, 'background'], [/^border/, 'border'], [/^padding/, 'padding'], [/^margin/, 'margin'], [/^outline/, 'outline'], [/^text-decoration/, 'underline'], [/^font|^-webkit-font/, 'font'], [/^list-style/, 'list style'], [/^flex/, 'flex'], [/^(white-space|text-wrap)/, 'wrapping'], [/^(width|max-width|height)$/, 'size'], [/^(top|bottom|left|right|position)$/, 'position'], [/^box-decoration/, null]]
const family = prop => { const f = FAMILIES.find(([re]) => re.test(prop)); return f ? f[1] : prop }
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const slug = s => s.replace(/[^a-z0-9-]+/gi, '_').replace(/^_|_$/g, '').toLowerCase()
const num = n => n.toLocaleString('en-GB')
// Trim a code sample to something readable: no blank lines, common indent removed, capped.
const tidy = code => {
  const lines = String(code).replace(/\t/g, '  ').split('\n').filter(l => l.trim())
  const indent = Math.min(...lines.map(l => l.match(/^ */)[0].length))
  const out = lines.map(l => l.slice(indent))
  return out.length > MAX_CODE_LINES ? out.slice(0, MAX_CODE_LINES).join('\n') + '\n… ' + (out.length - MAX_CODE_LINES) + ' more lines' : out.join('\n')
}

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

function v4Templates () {
  const files = []
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const full = path.join(d, e.name)
    if (e.isDirectory()) walk(full); else if (e.name.endsWith('.njk')) files.push(path.relative(VIEWS, full))
  })
  walk(path.join(VIEWS, SCOPE))
  return files
}
const isPageTemplate = rel => !/\/(includes|macros|partials|layouts)\//.test(rel) && !path.basename(rel).startsWith('_')
const urlOfTemplate = rel => '/' + rel.replace(/\.njk$/, '')

// Pass 2: what each v4 template is built from.
function scanTemplates () {
  const files = v4Templates()
  const info = {}
  for (const rel of files) {
    const src = fs.readFileSync(path.join(VIEWS, rel), 'utf8').replace(/\{#[\s\S]*?#\}/g, '')
    const deps = [...src.matchAll(/\{%-?\s*(?:include|from|import)\s+"([^"]+)"/g)].map(m => m[1].startsWith('.') ? path.join(path.dirname(rel), m[1]) : m[1]).filter(d => d.startsWith('v4/'))
    const macros = new Set([...src.matchAll(/\b(govuk|moj)([A-Z][A-Za-z]*)\(/g)].map(m => m[1] + m[2].replace(/[A-Z]/g, c => '-' + c.toLowerCase())))
    const byHand = new Set([...src.matchAll(/class="([^"]*)"/g)].flatMap(m => m[1].split(/\s+/)).filter(c => DS_ROOTS.includes(c)))
    info[rel] = { deps, macros: [...macros].filter(r => DS_ROOTS.includes(r)), byHand: [...byHand], src }
  }
  // Everything a page template pulls in, directly or through other files.
  const closure = (rel, seen = new Set()) => { for (const d of (info[rel] || {}).deps || []) if (!seen.has(d)) { seen.add(d); closure(d, seen) } return seen }
  const pages = files.filter(isPageTemplate)
  const usedBy = {}
  pages.forEach(p => closure(p).forEach(d => { (usedBy[d] = usedBy[d] || []).push(p) }))

  const builtWith = {}
  for (const [rel, i] of Object.entries(info)) {
    i.macros.forEach(r => { (builtWith[r] = builtWith[r] || { macro: [], byHand: [] }).macro.push(rel) })
    i.byHand.forEach(r => { (builtWith[r] = builtWith[r] || { macro: [], byHand: [] }).byHand.push(rel) })
  }
  const blocks = Object.entries(usedBy).filter(([rel]) => info[rel]).map(([rel, users]) => ({
    file: rel,
    usedBy: users.map(urlOfTemplate),
    patterns: [...new Set(users.map(u => (patternOf(urlOfTemplate(u)) || {}).name).filter(Boolean))],
    components: [...new Set([...info[rel].macros, ...info[rel].byHand])].sort(),
    code: tidy(info[rel].src)
  })).sort((a, b) => b.usedBy.length - a.usedBy.length || a.file.localeCompare(b.file))
  // Files with the same name in different folders: likely the same thing built twice.
  const byName = {}
  Object.keys(info).filter(r => !isPageTemplate(r)).forEach(r => { (byName[path.basename(r)] = byName[path.basename(r)] || []).push(r) })
  const sameName = Object.entries(byName).filter(([n, rs]) => rs.length > 1 && n !== 'macro.njk' && n !== 'template.njk').map(([name, rs]) => ({ name, files: rs }))
  return { builtWith, blocks, sameName, pages: pages.length }
}

function selectorsIn () {
  const split = text => { const out = []; let depth = 0; let cur = ''; for (const ch of text) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { out.push(cur.trim()); cur = '' } else cur += ch } out.push(cur.trim()); return out }
  const all = []
  const walk = rules => { for (const r of rules) { if (r.selectorText) split(r.selectorText).forEach(s => all.push({ sel: s, css: r.cssText, props: r.style ? [...r.style].filter(p => !p.startsWith('--')) : [] })); if (r.cssRules) walk(r.cssRules) } }
  return { all, walk }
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
    const sheet = new CSSStyleSheet(); sheet.replaceSync(css); walk(sheet.cssRules); return all.map(a => a.sel)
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
  v4Templates().filter(isPageTemplate).map(urlOfTemplate).forEach(enqueue)

  const inventory = []; const findings = []; const failed = []; const shots = {}; const overrides = []; const recipes = []; const patternShots = {}
  let done = 0
  async function worker () {
    const page = await context.newPage()
    while (queue.length) {
      const target = queue.shift()
      try {
        const res = await page.goto(BASE + target, { waitUntil: 'load', timeout: 20000 })
        if (!res || res.status() >= 400) { failed.push({ page: target, status: res ? res.status() : 'none' }); continue }
        const landed = new URL(page.url()).pathname
        if (!landed.startsWith(SCOPE) || SKIP.test(landed)) continue // a v4 link that leaves v4 is not a v4 page
        await page.evaluate(snippet)
        const out = await page.evaluate(() => window.__componentAudit)
        const [inv, fnd] = out.split('### findings.csv\n')
        parseCsv(inv.replace('### inventory.csv\n', '').trim()).forEach(r => inventory.push({ ...r, page: target }))
        parseCsv(fnd.trim()).forEach(r => findings.push({ ...r, page: target }))
        ;(await page.$$eval('a[href]', as => as.map(a => a.href))).forEach(enqueue)

        // Local rules that change a design system component and match something here.
        ;(await page.evaluate(({ reference, dsRoots, helper }) => {
          const { all, walk } = eval('(' + helper + ')')()
          for (const sheet of document.styleSheets) { try { walk(sheet.cssRules) } catch (e) {} }
          const ref = new Set(reference); const found = []
          for (const rule of all) {
            if (ref.has(rule.sel)) continue
            const roots = (rule.sel.match(/\.(govuk|moj)-[a-z0-9-]+/g) || []).map(c => c.slice(1).replace(/(__|--).*$/, '')).filter(r => dsRoots.includes(r))
            if (!roots.length) continue
            let hit = false
            try { hit = !!document.querySelector(rule.sel.replace(/::?(before|after|hover|focus|focus-visible|active|visited|link|placeholder|marker|first-letter|last-child|first-child)\b/g, '') || '*') } catch (e) {}
            if (hit) found.push({ root: roots[roots.length - 1], selector: rule.sel, css: rule.css, props: rule.props.join(' ') })
          }
          return found
        }, { reference, dsRoots: DS_ROOTS, helper: selectorsIn.toString() })).forEach(o => overrides.push({ ...o, page: target }))

        // The components in <main>, in order, with their variants: the page's recipe.
        const pattern = patternOf(landed)
        if (pattern) {
          const recipe = await page.evaluate(dsRoots => {
            const own = /^(app|defra)-/
            const out = []
            document.querySelectorAll('main [class]').forEach(el => {
              const classes = [...el.classList]
              classes.filter(c => !c.includes('__') && !c.includes('--') && (dsRoots.includes(c) || own.test(c))).forEach(root => {
                out.push({ root, variants: classes.filter(c => c.startsWith(root + '--')).map(c => c.slice(root.length + 2)) })
              })
            })
            return out
          }, DS_ROOTS)
          recipes.push({ pattern: pattern.name, process: processOf(landed), page: target, recipe })
          const key = pattern.name + '|' + processOf(landed)
          if (!patternShots[key]) {
            patternShots[key] = slug('pattern-' + key) + '.png'
            await page.screenshot({ path: path.join(SHOTS, patternShots[key]), clip: { x: 0, y: 0, width: 1280, height: 900 } })
          }
        }

        // One screenshot and one HTML sample per component: the first visible instance.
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
            await page.screenshot({ path: path.join(SHOTS, file), clip: { x: Math.max(0, box.x - 8), y: Math.max(0, box.y - 8), width: Math.min(box.width + 16, 1260), height: Math.min(box.height + 16, 700) } })
            const html = await el.evaluate(e => e.outerHTML.replace(/ data-ca="\d+"/g, ''))
            shots[c.root] = { file, html, page: target }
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
  return { inventory, findings, failed, shots, overrides, recipes, patternShots, pages: done }
}

function model ({ inventory, findings, failed, shots, overrides, recipes, patternShots, pages }) {
  const code = scanTemplates()

  const components = {}
  for (const r of inventory) {
    if (!isComponent(r.component_class)) continue
    const c = components[r.component_class] = components[r.component_class] || { name: r.component_class, pages: new Set(), variants: new Set(), looks: {} }
    c.pages.add(r.page)
    if (r.variant) c.variants.add(r.variant)
    const lk = (r.variant || 'default') + ' ' + r.element
    const looks = c.looks[lk] = c.looks[lk] || {}
    STYLE.forEach(p => { (looks[p] = looks[p] || new Set()).add(r[p]) })
  }
  const custom = {}
  for (const o of overrides) {
    const c = custom[o.root] = custom[o.root] || { rules: {}, props: new Set(), pages: new Set() }
    c.rules[o.selector] = o.css; o.props.split(' ').filter(Boolean).forEach(p => c.props.add(p)); c.pages.add(o.page)
  }
  const list = Object.values(components).map(c => {
    const ds = dsOf(c.name)
    const bw = code.builtWith[c.name] || { macro: [], byHand: [] }
    return {
      name: c.name,
      own: !ds,
      library: ds ? ds.title : 'Own',
      docs: ds ? ds.docs(c.name.slice(ds.prefix.length + 1)) : null,
      pages: c.pages.size,
      variants: [...c.variants].sort(),
      builtWithMacro: bw.macro.length,
      builtByHand: bw.byHand.length,
      byHandFiles: bw.byHand,
      // Same variant and element, different computed style: the component drifts in how it looks.
      lookDrift: Object.entries(c.looks).map(([v, props]) => ({ variant: v, props: Object.entries(props).filter(([, vals]) => vals.size > 1).map(([p, vals]) => ({ prop: p, values: [...vals].slice(0, 4) })) })).filter(d => d.props.length),
      shot: shots[c.name] ? { file: shots[c.name].file, html: tidy(shots[c.name].html), page: shots[c.name].page } : null,
      customised: custom[c.name] ? { pages: custom[c.name].pages.size, props: [...new Set([...custom[c.name].props].map(family).filter(Boolean))].sort(), css: [...new Set(Object.values(custom[c.name].rules))].join('\n') } : null
    }
  }).sort((a, b) => a.name.localeCompare(b.name))

  // Each page pattern as a matrix: components down, processes across.
  const patterns = PAGE_PATTERNS.map(p => {
    const rs = recipes.filter(r => r.pattern === p.name)
    const processes = [...new Set(rs.map(r => r.process))]
    const order = []
    const cells = {}
    rs.forEach(r => r.recipe.forEach(({ root, variants }) => {
      if (!order.includes(root)) order.push(root)
      const cell = cells[root + '|' + r.process] = cells[root + '|' + r.process] || new Set()
      variants.forEach(v => cell.add(v))
    }))
    const rows = order.map(root => {
      const byProcess = processes.map(pr => cells[root + '|' + pr] ? [...cells[root + '|' + pr]].sort() : null)
      const used = byProcess.filter(Boolean)
      const drift = processes.length < 2 ? '' : used.length < processes.length ? 'Not in every process' : new Set(used.map(v => v.join(' '))).size > 1 ? 'Different variants' : ''
      return { root, byProcess, drift }
    })
    return {
      name: p.name,
      doc: p.doc,
      processes,
      pages: rs.length,
      rows,
      shots: processes.map(pr => ({ process: pr, file: patternShots[p.name + '|' + pr], page: (rs.find(r => r.process === pr) || {}).page })),
      blocks: code.blocks.filter(b => b.patterns.includes(p.name) && b.usedBy.length > 1).map(b => b.file)
    }
  }).filter(p => p.pages)

  const issues = {}
  for (const f of findings) {
    const component = rootOf(f.component) || f.element
    const key = f.rule + '|' + component
    const i = issues[key] = issues[key] || { rule: f.rule, component, pages: new Set(), examplePage: f.page }
    i.pages.add(f.page)
  }
  return {
    date: new Date().toISOString().slice(0, 10),
    pagesChecked: pages - failed.length,
    templates: code.pages,
    components: list,
    patterns,
    blocks: code.blocks.filter(b => b.usedBy.length > 1),
    sameName: code.sameName,
    issues: Object.values(issues).map(i => ({ rule: i.rule, description: RULES[i.rule] || '', component: i.component, pages: i.pages.size, examplePage: i.examplePage })).sort((a, b) => b.pages - a.pages || a.rule.localeCompare(b.rule))
  }
}

function build (m) {
  const ds = m.components.filter(c => !c.own)
  const own = m.components.filter(c => c.own)
  const customised = ds.filter(c => c.customised)
  const both = ds.filter(c => c.builtWithMacro && c.builtByHand)
  const lookDrift = m.components.filter(c => c.lookDrift.length)
  const driftRows = m.patterns.reduce((n, p) => n + p.rows.filter(r => r.drift).length, 0)
  const short = root => root.replace(/^(govuk|moj)-/, '')
  const file = f => '<code>' + esc(f.replace(/^v4\//, '')) + '</code>'

  const img = (f, alt) => f ? `<img class="app-shot" src="/public/images/docs/component-audit/${esc(f)}" alt="${esc(alt)}" loading="lazy">` : ''
  const codeBox = (summary, code) => code ? `
          <details class="govuk-details">
            <summary class="govuk-details__summary"><span class="govuk-details__summary-text">${esc(summary)}</span></summary>
            <div class="govuk-details__text"><pre class="app-code"><code>${esc(code)}</code></pre></div>
          </details>` : ''
  let tableN = 0
  const table = (caption, cols, rows) => (tableN++, `
        <div class="moj-scrollable-pane" role="region" tabindex="0" aria-labelledby="table-${tableN}">
        <table class="govuk-table">
          <caption class="govuk-table__caption govuk-table__caption--m" id="table-${tableN}">${caption}</caption>
          <thead class="govuk-table__head"><tr class="govuk-table__row">${cols.map(c => `<th scope="col" class="govuk-table__header${c.num ? ' govuk-table__header--numeric' : ''}">${c.t || c}</th>`).join('')}</tr></thead>
          <tbody class="govuk-table__body">${rows.join('')}
          </tbody>
        </table>
        </div>`)
  const td = (html, n) => `<td class="govuk-table__cell${n ? ' govuk-table__cell--numeric' : ''}">${html}</td>`
  const list = items => items.length ? `<ul class="govuk-list govuk-list--bullet">${items.join('')}</ul>` : '<p class="govuk-body">None found.</p>'

  const dsRows = ds.map(c => `
            <tr class="govuk-table__row">
              <th scope="row" class="govuk-table__header"><a class="govuk-link" href="${esc(c.docs)}">${esc(short(c.name))}</a></th>
              ${td(c.library)}
              ${td(num(c.pages), true)}
              ${td(c.variants.length ? c.variants.map(esc).join(', ') : '<span class="app-muted">None</span>')}
              ${td(c.builtWithMacro && c.builtByHand ? 'Macro and extended by us' : c.builtByHand ? 'Extended by us' : c.builtWithMacro ? 'Macro' : '<span class="app-muted">In the page layout</span>')}
              ${td(c.customised ? '<a class="govuk-link" href="#custom-' + esc(c.name) + '">Customised</a>' : 'Not customised')}
            </tr>`)

  const customBlocks = customised.map(c => `
        <div class="app-item" id="custom-${esc(c.name)}">
          <h3 class="govuk-heading-m">${esc(short(c.name))} <span class="govuk-caption-m">${esc(c.library)}</span></h3>
          <p class="govuk-body">Changed on ${num(c.customised.pages)} of the ${num(c.pages)} pages that use it. Our CSS changes its ${c.customised.props.map(esc).join(', ')}.</p>
          ${img(c.shot && c.shot.file, c.name)}
          ${codeBox('Our CSS', c.customised.css)}
          ${codeBox('Rendered HTML', c.shot && c.shot.html)}
        </div>`).join('')

  const patternBlocks = m.patterns.map(p => {
    const cell = v => v === null ? '<span class="app-muted">Not used</span>' : v.length ? v.map(esc).join(', ') : 'Used'
    const rows = p.rows.map(r => `
              <tr class="govuk-table__row${r.drift ? ' app-drift' : ''}">
                <th scope="row" class="govuk-table__header"><code>${esc(r.root)}</code></th>
                ${r.byProcess.map(v => td(cell(v))).join('')}
                ${td(r.drift ? esc(r.drift) : '')}
              </tr>`)
    return `
        <div class="app-item" id="pattern-${slug(p.name)}">
          <h3 class="govuk-heading-m">${esc(p.name)}</h3>
          <p class="govuk-body">${num(p.pages)} pages in ${p.processes.length} ${p.processes.length === 1 ? 'process' : 'processes'}. ${p.doc ? `Documented in the <a class="govuk-link" href="${esc(p.doc)}">pattern library</a>.` : '<strong>Not in the pattern library yet.</strong>'}${p.blocks.length ? ' Built from ' + p.blocks.map(file).join(', ') + '.' : ''}</p>
          <div class="app-shots">${p.shots.map(s => `<figure class="app-figure">${img(s.file, p.name + ': ' + s.process)}<figcaption class="govuk-body-s"><a class="govuk-link" href="${esc(s.page)}">${esc(s.process)}</a></figcaption></figure>`).join('')}</div>
          ${table('Components in ' + esc(p.name.toLowerCase()) + ' pages, by process', ['Component', ...p.processes, 'Difference'], rows)}
        </div>`
  }).join('')

  const ownBlocks = own.map(c => `
        <div class="app-item" id="own-${esc(c.name)}">
          <h4 class="govuk-heading-m"><code>${esc(c.name)}</code></h4>
          <p class="govuk-body">Used on ${c.pages === 1 ? 'one page' : num(c.pages) + ' pages'}.${c.variants.length ? ' Variants: ' + c.variants.map(esc).join(', ') + '.' : ''}${c.shot ? ` <a class="govuk-link" href="${esc(c.shot.page)}">Example page</a>` : ''}</p>
          ${img(c.shot && c.shot.file, c.name)}
          ${codeBox('Rendered HTML', c.shot && c.shot.html)}
        </div>`).join('')

  const blockItems = m.blocks.map(b => `
        <div class="app-item">
          <h4 class="govuk-heading-s">${file(b.file)}</h4>
          <p class="govuk-body">Used by ${num(b.usedBy.length)} pages${b.patterns.length ? ' (' + b.patterns.map(esc).join(', ') + ')' : ''}.${b.components.length ? ' Uses ' + b.components.map(r => esc(short(r))).join(', ') + '.' : ''}</p>
          ${codeBox('Nunjucks source', b.code)}
        </div>`).join('')

  const driftItems = m.patterns.flatMap(p => p.rows.filter(r => r.drift).map(r => `<li><a class="govuk-link" href="#pattern-${slug(p.name)}">${esc(p.name)}</a>: <code>${esc(r.root)}</code>, ${esc(r.drift.toLowerCase())}</li>`))
  const lookItems = lookDrift.map(c => `<li><code>${esc(c.name)}</code>, ${c.lookDrift.map(d => esc(d.variant) + ': ' + d.props.map(p => esc(p.prop) + ' ' + p.values.map(esc).join(' or ')).join('; ')).join(' · ')}</li>`)
  const issueRows = m.issues.map(i => `
            <tr class="govuk-table__row">
              <th scope="row" class="govuk-table__header">${esc(i.rule)}</th>
              ${td('<code>' + esc(i.component) + '</code>')}
              ${td(esc(i.description))}
              ${td(num(i.pages), true)}
              ${td('<a class="govuk-link" href="' + esc(i.examplePage) + '">Example page<span class="govuk-visually-hidden">: ' + esc(i.rule) + ' on ' + esc(i.component) + '</span></a>')}
            </tr>`)

  return `<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">
  <title>Component audit of the prototype</title>
  <meta name="description" content="The component audit playbook run on every v4 page: the GOV.UK and MoJ components we use, which we customise, how they combine into page patterns, our own components, and where they differ between processes or are duplicated.">
  <meta name="artifact-type" content="audit">
  <meta name="artifact-date" content="${m.date}">
  <meta name="generated-by" content="scripts/component-audit.js">
  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">
  <style>
    body, .govuk-body, .govuk-heading-xl, .govuk-heading-l, .govuk-heading-m, .govuk-table, .govuk-list { font-family: Arial, sans-serif; }
    section { margin-bottom: 60px; }
    h3 { margin-top: 40px; }
    .govuk-table { margin-bottom: 30px; }
    .govuk-table__head .govuk-table__row { background: #f3f2f1; }
    .govuk-table__header, .govuk-table__cell { padding: 10px; vertical-align: top; }
    .app-drift { background: #fff7e6; }
    .app-item { border-top: 1px solid #b1b4b6; padding-top: 10px; margin-bottom: 40px; }
    .app-shot { display: block; max-width: 100%; height: auto; border: 1px solid #b1b4b6; background: #fff; padding: 16px; box-sizing: border-box; margin-bottom: 15px; }
    .app-shots { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(460px, 100%), 1fr)); gap: 20px; margin-bottom: 20px; }
    .app-figure { margin: 0; }
    .app-code { background: #f3f2f1; padding: 16px; overflow: auto; font-size: 14px; line-height: 1.4; max-height: 520px; margin: 0; }
    .app-muted { color: #505a5f; }
    code { overflow-wrap: anywhere; }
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
        <span class="govuk-phase-banner__text">Generated on ${new Date(m.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })} by <code>scripts/component-audit.js</code>. An automated run of the playbook, not reviewed by a person yet.</span>
      </p>
    </div>
    <a href="/docs" class="govuk-back-link">&larr; Notes and thinking</a>
    <main class="govuk-main-wrapper" id="main-content">
      <span class="govuk-caption-xl">Design patterns</span>
      <h1 class="govuk-heading-xl">Component audit of the prototype</h1>

      <section id="summary">
        <h2 class="govuk-heading-l">Summary</h2>
        <p class="govuk-body">A script ran the <a class="govuk-link" href="/docs/design-patterns/guidance/component-audit-playbook">component audit playbook</a> on ${num(m.pagesChecked)} pages of prototype version 4 (v4). Those pages come from ${num(m.templates)} page templates.</p>
        <ol class="govuk-list govuk-list--number">
          <li><a class="govuk-link" href="#design-system">${ds.length} GOV.UK and Ministry of Justice (MoJ) components</a> in use.</li>
          <li><a class="govuk-link" href="#customised">${customised.length} components customised with our own CSS</a>.</li>
          <li><a class="govuk-link" href="#both">${both.length} components use the macro and are also extended by us</a>.</li>
          <li><a class="govuk-link" href="#patterns">${m.patterns.length} page patterns</a> combine them, across ${num(new Set(m.patterns.flatMap(p => p.processes)).size)} processes.</li>
          <li><a class="govuk-link" href="#own">${own.length} of our own components and ${m.blocks.length} shared building blocks</a>.</li>
          <li><a class="govuk-link" href="#drift">${driftRows} differences between processes in the page patterns</a>.</li>
          <li><a class="govuk-link" href="#drift">${lookDrift.length} components that look different on different pages</a>.</li>
          <li><a class="govuk-link" href="#drift">${m.sameName.length === 1 ? 'One set' : m.sameName.length + ' sets'} of files with the same name in different folders, which may be duplicates</a>.</li>
        </ol>
      </section>

      <section id="design-system">
        <h2 class="govuk-heading-l">1. GOV.UK and MoJ components we use</h2>
        <p class="govuk-body">Every component here comes from the GOV.UK Design System or MoJ Frontend. The table shows how each one is used in the v4 templates. "Macro" means the page calls the design system's own template for the component. "Extended by us" means one of our shared templates writes the component's HTML itself, because the macro cannot do what the page needs, such as putting a tag in a tab label or a checkbox column in a table. The component is still the design system's. "Customised" is different: our own CSS changes how the component looks. "In the page layout" means no v4 page calls it itself: the shared layout renders it, such as the phase banner and the skip link.</p>
        ${table('Design system components on v4 pages', ['Component', 'Design system', { t: 'Pages', num: true }, 'Variants', 'How it is used', 'Our CSS'], dsRows)}
      </section>

      <section id="customised">
        <h2 class="govuk-heading-l">2. Components we have customised</h2>
        <p class="govuk-body">A component counts as customised when our own CSS targets it on at least one v4 page. Styles that come with the design system do not count.</p>
        ${customBlocks}
      </section>

      <section id="patterns">
        <h2 class="govuk-heading-l">3. How we combine them into page patterns</h2>
        <p class="govuk-body">Each pattern is the same job done in each process. The screenshots show the top of one page from each process. The table lists the components in the page's main content and the variants each process uses. Highlighted rows are where processes differ.</p>
        ${patternBlocks}
      </section>

      <section id="own">
        <h2 class="govuk-heading-l">4. Our own components and building blocks</h2>
        <h3 class="govuk-heading-m">Components</h3>
        ${ownBlocks}
        <h3 class="govuk-heading-m">Shared building blocks</h3>
        <p class="govuk-body">v4 includes and macros used by more than one page. They are our patterns in code.</p>
        ${blockItems}
      </section>

      <section id="drift">
        <h2 class="govuk-heading-l">5. Duplication and inconsistency</h2>
        <h3 class="govuk-heading-m">Differences between processes</h3>
        ${list(driftItems)}
        <h3 class="govuk-heading-m" id="both">Components that use the macro and are also extended by us</h3>
        ${list(both.map(c => `<li><code>${esc(c.name)}</code>: used as a macro in ${c.builtWithMacro === 1 ? 'one template' : c.builtWithMacro + ' templates'} and extended by us in ${c.byHandFiles.map(file).join(', ')}</li>`))}
        <h3 class="govuk-heading-m">Same file name in different folders</h3>
        ${list(m.sameName.map(s => `<li><code>${esc(s.name)}</code>: ${s.files.map(file).join(', ')}</li>`))}
        <h3 class="govuk-heading-m">Components that look different on different pages</h3>
        <p class="govuk-body">The same component, in the same variant, can look different from page to page. Some differences are expected, such as a tag inside a table. Others may be unintended and need checking.</p>
        ${list(lookItems)}
        <h3 class="govuk-heading-m">Issues found on the pages</h3>
        ${table('Issues, one per rule and component', ['Rule', 'Component', 'What it means', { t: 'Pages', num: true }, 'Example'], issueRows)}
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
    const shown = new Set([...m.components.filter(c => c.own || c.customised).map(c => c.shot && c.shot.file), ...m.patterns.flatMap(p => p.shots.map(s => s.file))])
    fs.readdirSync(SHOTS).filter(f => !shown.has(f)).forEach(f => fs.unlinkSync(path.join(SHOTS, f)))
  }
  fs.writeFileSync(DOC, build(m))
  console.log('Wrote ' + path.relative(ROOT, DOC) + ': ' + m.components.length + ' components, ' + m.patterns.length + ' patterns, ' + m.blocks.length + ' blocks, ' + m.pagesChecked + ' pages')
})().catch(e => { console.error(e); process.exit(1) })
