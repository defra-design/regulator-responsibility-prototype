/**
 * The /content view: put /content in front of a v4 page's address to see
 * every words file the page used (app/lib/page-content.js), split into words
 * used only on this page and shared words, with every page a shared change
 * reaches.
 *
 * It renders the real page first (same route, same data), noting each words
 * file pageContent() reads, then renders the view instead.
 */
const fs = require('fs')
const path = require('path')
const pageContent = require('./page-content')

const VIEWS = path.join(__dirname, '..', 'views')
const EDIT_URL = 'https://github.com/defra-design/regulator-responsibility-prototype/edit/main/app/views/'
const PREFIX = '/content'

const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])

// Templates a template includes, imports or extends by a fixed name.
const refsOf = src => [...src.matchAll(/(?:include|import|from)\s+"([^"]+\.njk)"/g)].map(m => m[1].replace(/\.njk$/, ''))

// Every v4 page template (not an include or macro) and the templates it
// reaches, read fresh each time so new words files show without a restart.
function reach () {
  const names = walk(path.join(VIEWS, 'v4'))
    .filter(f => f.endsWith('.njk'))
    .map(f => path.relative(VIEWS, f).replace(/\.njk$/, ''))
  const refs = {}
  for (const n of names) refs[n] = refsOf(fs.readFileSync(path.join(VIEWS, n + '.njk'), 'utf8'))
  // Templates that include another by a name built from data
  // (version + "/includes/detail-materials.njk") are matched by the literal part.
  for (const n of names) {
    const src = fs.readFileSync(path.join(VIEWS, n + '.njk'), 'utf8')
    for (const m of src.matchAll(/version\s*\+\s*"(\/[^"]+)\.njk"/g)) refs[n].push('v4' + m[1])
  }
  const pages = names.filter(n => !/\/(includes|macros)\//.test(n) && !/(^|\/)_/.test(n))
  const usedOn = {}
  for (const page of pages) {
    const seen = new Set()
    const stack = [page]
    while (stack.length) {
      const n = stack.pop()
      if (seen.has(n)) continue
      seen.add(n)
      for (const r of refs[n] || []) stack.push(r)
    }
    for (const n of seen) (usedOn[n] = usedOn[n] || []).push(page)
  }
  return usedOn
}

// { options: { a: { label: 'x' } } } as rows: options.a.label → x
function rows (words, prefix = '') {
  return Object.entries(words).flatMap(([k, v]) => typeof v === 'object'
    ? rows(v, prefix + k + '.')
    : [[{ text: prefix + k }, { text: v }]])
}

const textOf = html => html.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()

function model (target, view, html, used) {
  const usedOn = reach()
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html)
  const files = used.map(name => ({
    name,
    file: name + '.content.md',
    editUrl: EDIT_URL + name + '.content.md',
    rows: rows(pageContent.load(name)),
    usedOn: (usedOn[name] || [view]).map(p => '/' + p)
  }))
  const own = files.filter(f => f.usedOn.length === 1 && f.usedOn[0] === '/' + view)
  return {
    pagePath: target.split('?')[0],
    pageUrl: target,
    pageName: h1 ? textOf(h1[1]) : target.split('?')[0],
    hasWords: files.length > 0,
    own,
    shared: files.filter(f => !own.includes(f))
  }
}

// Middleware: /content/v4/… renders the page at /v4/…, then shows its words.
function middleware (req, res, next) {
  if (!req.path.startsWith(PREFIX + '/v4/')) return next()
  const target = req.originalUrl.slice(PREFIX.length)
  req.url = req.url.slice(PREFIX.length)
  const render = res.render.bind(res)
  res.render = function (view, locals, callback) {
    if (typeof locals === 'function') { callback = locals; locals = {} }
    const used = []
    pageContent.record(used)
    render(view, locals || {}, function (err, html) {
      pageContent.record(null)
      if (err) return callback ? callback(err) : next(err)
      render('content-view', model(target, view.replace(/^\//, '').replace(/\.(njk|html)$/, ''), html, used), callback)
    })
  }
  next()
}

module.exports = { middleware, reach, rows }
