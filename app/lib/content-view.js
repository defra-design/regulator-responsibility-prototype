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
// Opens the words file in VS Code at the table's first line. Uses this
// computer's path, so it works where the prototype runs locally.
const editorUrl = (file, line) => 'vscode://file' + file + ':' + line
const PREFIX = '/content'

const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])

// What a template reaches: any template name written in it (an include, or
// one set in a variable and included later, such as allocationPanelInclude),
// one built from the version (version ~ "/includes/before-content.njk"), and
// the words of another template it reads (pageContent("…/list-body")).
const refsOf = src => [
  ...[...src.matchAll(/"(v4\/[^"]+)\.njk"/g)].map(m => m[1]),
  ...[...src.matchAll(/version\s*[~+]\s*"(\/[^"]+)\.njk"/g)].map(m => 'v4' + m[1]),
  ...[...src.matchAll(/pageContent\("([^"]+)"\)/g)].map(m => m[1])
]

// Every v4 page template (not an include or macro) and the templates it
// reaches, read fresh each time so new words files show without a restart.
function reach () {
  const names = walk(path.join(VIEWS, 'v4'))
    .filter(f => f.endsWith('.njk'))
    .map(f => path.relative(VIEWS, f).replace(/\.njk$/, ''))
  const refs = {}
  for (const n of names) {
    const src = fs.readFileSync(path.join(VIEWS, n + '.njk'), 'utf8')
    // A macro's include "./template.njk" is beside it
    const local = [...src.matchAll(/"\.\/([^"]+)\.njk"/g)].map(m => path.posix.join(path.posix.dirname(n), m[1]))
    refs[n] = refsOf(src).concat(local)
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

// { options: { a: { label: 'x' } } } as rows: options.a.label → x. The
// top-level `section` names the table, so it is not a row.
function rows (words, prefix = '') {
  return Object.entries(words).flatMap(([k, v]) => !prefix && k === 'section' ? []
    : typeof v === 'object' ? rows(v, prefix + k + '.')
      : [[{ text: prefix + k }, { text: v }]])
}

// The pieces of a file's words that can be found in the page's text: the
// words between gaps and tags, at least 6 characters long.
const pieces = words => Object.entries(words).flatMap(([k, v]) => k === 'section' ? []
  : typeof v === 'object' ? pieces(v)
    : String(v).split(/\{\w+\}|<[^>]+>/).map(t => t.replace(/\s+/g, ' ').trim()).filter(t => t.length >= 6))

// Files in page order: where each file's own words (not ones another file on
// the page also has, such as "No data") first appear in the page's text.
// Files with nothing found keep their place at the end.
function pageOrder (files, text) {
  const counts = {}
  for (const f of files) for (const t of new Set(f.pieces)) counts[t] = (counts[t] || 0) + 1
  const at = f => Math.min(...f.pieces.filter(t => counts[t] === 1).map(t => text.indexOf(t)).filter(i => i >= 0))
  return files.map(f => ({ f, i: at(f) })).sort((a, b) => a.i === b.i ? 0 : a.i < b.i ? -1 : 1).map(x => x.f)
}

const textOf = html => html.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()

// A words file as its tables: the top level, then each group with its own
// `section` line (one table per part of the page).
const isGroup = v => v && typeof v === 'object' && v.section
function groups (words) {
  const top = Object.fromEntries(Object.entries(words).filter(([, v]) => !isGroup(v)))
  return [
    { key: null, section: words.section, rows: rows(top), pieces: pieces(top) },
    ...Object.entries(words).filter(([, v]) => isGroup(v)).map(([k, v]) => {
      const { section, ...rest } = v
      return { key: k, section, rows: rows(rest, k + '.'), pieces: pieces(rest) }
    })
  ].filter(g => g.rows.length)
}

function model (target, view, html, used) {
  const usedOn = reach()
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html)
  const body = /<main\b[\s\S]*<\/main>/i.exec(html)
  // Files in page order; a file's own groups keep the order they are written in.
  const files = pageOrder(used.map(name => ({
    name,
    file: name + '.content.md',
    pieces: pieces(pageContent.load(name)),
    // A words file with no template beside it has an unknown reach: never "only this page"
    known: Boolean(usedOn[name]),
    usedOn: (usedOn[name] || [view]).map(p => '/' + p)
  })), textOf(body ? body[0] : html)).flatMap(f => groups(pageContent.load(f.name)).map(g => ({
    ...f,
    ...g,
    // The anchor the side navigation links to, one per table
    id: (f.name + (g.key ? '-' + g.key : '')).replace(/[^a-z0-9]+/gi, '-'),
    editUrl: editorUrl(path.join(VIEWS, f.file), 1)
  })))
  const own = files.filter(f => f.known && f.usedOn.length === 1 && f.usedOn[0] === '/' + view)
  return {
    // The file the top button opens; a table from any other file gets its own link
    mainFile: own.length ? own[0].file : null,
    pagePath: target.split('?')[0],
    pageUrl: target,
    pageName: h1 ? textOf(h1[1]) : target.split('?')[0],
    hasWords: files.length > 0,
    // One button opens the page's own words file, the first in page order
    editUrl: own.length ? editorUrl(path.join(VIEWS, own[0].file), 1) : null,
    own,
    shared: files.filter(f => !own.includes(f))
  }
}

// Middleware: /content/v4/… renders the page at /v4/…, then shows its words.
function middleware (req, res, next) {
  // The "Words on this page" link in the v4 footer: CSoC pages only, and not
  // after a POST, whose page /content could not show (it renders by GET)
  if (req.method === 'GET' && req.path.startsWith('/v4/certificates-of-compliance/')) res.locals.wordsUrl = PREFIX + req.originalUrl
  if (!req.path.startsWith(PREFIX + '/v4/')) return next()
  const target = req.originalUrl.slice(PREFIX.length)
  req.url = req.url.slice(PREFIX.length)
  // Words the route reads before it renders (tab labels, column headings)
  // count too, so the list starts with the request.
  // shortcut: one list for the whole app, so two requests at once could mix
  // their files; fine for one person running it locally, use AsyncLocalStorage
  // if /content is ever served to many.
  const used = []
  pageContent.record(used)
  // A redirect or an error never reaches the render below
  res.on('close', () => pageContent.record(null))
  const render = res.render.bind(res)
  res.render = function (view, locals, callback) {
    if (typeof locals === 'function') { callback = locals; locals = {} }
    render(view, locals || {}, function (err, html) {
      pageContent.record(null)
      if (err) return callback ? callback(err) : next(err)
      render('tools/content/view', model(target, view.replace(/^\//, '').replace(/\.(njk|html)$/, ''), html, used), callback)
    })
  }
  next()
}

module.exports = { middleware, reach, rows, pieces, pageOrder, groups }
