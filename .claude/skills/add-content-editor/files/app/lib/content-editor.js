/**
 * The content markdown editor: see, and change, the markdown behind each page
 * from the page itself. For your own computer only: it is off on Heroku, whenever
 * NODE_ENV is anything but development, and for every request from anywhere else
 * (content-editor-local.js).
 *
 * link(file, words, keys) ties words to the markdown file they come from. The
 * prototype calls it wherever it hands words to a page:
 *
 *   link(file, words)                              every string in the front matter
 *   link(file, option.label, ['options', 0, 'label'])   one value
 *   link(file, html, [])                           the text below the front matter
 *
 * A .yaml or .yml file is all front matter: it has no text below.
 *
 * It notes the file for the page being rendered. In edit mode it also wraps the
 * words in invisible characters, which survive escaping, markdown and macros,
 * so the browser script can outline the words and knows what to save.
 *
 * Saving replaces only that value. Every other line stays as it is, and nothing
 * is written unless the file then reads back the same apart from that value.
 */
const fs = require('fs')
const path = require('path')
const { isDeepStrictEqual } = require('util')
const { AsyncLocalStorage } = require('async_hooks')
const YAML = require('yaml')
const { atThisComputer } = require('./content-editor-local')

const PROJECT = path.join(__dirname, '..', '..')
const VIEWS = path.join(PROJECT, 'app', 'views')
const PREFIX = '/content-markdown'
const SESSION_KEY = 'content-editor'
const FAILED_KEY = 'content-editor-failed'
// Both are kept beside the kit's session data, not in it: any address can set
// session data, with ?name=value
// Put in the page itself, only in edit mode, so nothing extra is loaded
const SCRIPT = fs.readFileSync(path.join(PROJECT, 'app', 'assets', 'content-editor', 'content-editor.js'), 'utf8')
const TEMPLATES = 'includes/content-editor/'
const allowed = () => !process.env.DYNO && ['', 'development'].includes(process.env.NODE_ENV || '')
const relative = file => path.relative(PROJECT, file).split(path.sep).join('/')

// ---- Linking words to their file --------------------------------------

// START, the id in binary (ZERO and ONE), SEP, the words, END
const START = '\u2063'
const SEP = '\u2062'
const END = '\u2064'
const ZERO = '\u200B'
const ONE = '\u200C'

const request = new AsyncLocalStorage()
const ids = new Map()
const places = []
// Files linked since the prototype started (only these can be saved), each
// with the pages seen using it
const linked = new Map()

function idFor (file, keys) {
  const k = JSON.stringify([file, keys])
  if (!ids.has(k)) ids.set(k, places.push({ file, keys }) - 1)
  return ids.get(k)
}

function link (file, words, keys = []) {
  const store = request.getStore()
  if (!store) return words
  const full = path.resolve(PROJECT, file)
  const inside = path.relative(PROJECT, full)
  if (!/\.(md|ya?ml)$/i.test(full) || inside.startsWith('..') || path.isAbsolute(inside)) {
    console.warn('Content editor: ' + file + ' is not a markdown or YAML file in this project, so it cannot be edited.')
    return words
  }
  if (!linked.has(full)) linked.set(full, new Set())
  linked.get(full).add(store.page)
  return walk(full, words, keys, store)
}

function walk (file, words, keys, store) {
  if (typeof words === 'string') {
    // A blank value stays as it is: a marked "" would be truthy
    if (!words.trim()) return words
    const id = idFor(file, keys)
    store.used.add(id)
    if (!store.editing) return words
    return START + id.toString(2).replace(/0/g, ZERO).replace(/1/g, ONE) + SEP + words + END
  }
  if (Array.isArray(words)) return words.map((w, i) => walk(file, w, keys.concat(i), store))
  if (words && Object.getPrototypeOf(words) === Object.prototype) {
    return Object.fromEntries(Object.entries(words).map(([k, w]) => [k, walk(file, w, keys.concat(k), store)]))
  }
  return words
}

// ---- Reading and saving one value -------------------------------------

const isYaml = file => /\.ya?ml$/i.test(file)

function parts (text, file) {
  if (isYaml(file)) return { start: 0, yaml: text, body: text.length }
  const m = /^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?\r?\n)??---[ \t]*(?:\r?\n|$)/.exec(text)
  return m ? { start: m[1].length, yaml: m[2] || '', body: m[0].length } : { start: 0, yaml: '', body: 0 }
}

// Where the value is in the file's text, and the words it holds. Null when
// there is no text there: a missing key, a group, a number.
function find (text, keys, file) {
  const p = parts(text, file)
  if (!keys.length) {
    if (isYaml(file)) return null
    const from = p.body + /^\uFEFF?(?:[ \t]*\r?\n)*/.exec(text.slice(p.body))[0].length
    const words = text.slice(from).trimEnd()
    return { from, to: from + words.length, words }
  }
  const node = YAML.parseDocument(p.yaml).getIn(keys, true)
  if (!YAML.isScalar(node) || typeof node.value !== 'string') return null
  return { from: p.start + node.range[0], to: p.start + node.range[1], words: node.value }
}

function read (text, file) {
  return { words: YAML.parse(parts(text, file).yaml), body: isYaml(file) ? '' : find(text, [], file).words }
}

// Safe without quotes in any YAML reader; anything else is double quoted
// (JSON's escapes are YAML's)
const plain = value => /^[A-Za-z][^\r\n\t]*$/.test(value) && value === value.trimEnd() &&
  !/:( |$)| #/.test(value) && !/^(true|false|null|yes|no|on|off|y|n)$/i.test(value)

// The file's text with one value changed, or throws
function setValue (text, keys, value, file) {
  const at = find(text, keys, file)
  if (!at) throw new Error('No words at ' + keys.join('.'))
  const expected = read(text, file)
  if (keys.length) keys.slice(0, -1).reduce((o, k) => o[k], expected.words)[keys[keys.length - 1]] = value
  else expected.body = value = (text.includes('\r\n') ? value.replace(/\n/g, '\r\n') : value).trimEnd()
  const tries = keys.length ? [...(plain(value) ? [value] : []), JSON.stringify(value)] : [value]
  // A block value (|, >) ends after its last new line
  const end = keys.length && text.slice(at.from, at.to).endsWith('\n') ? '\n' : ''
  for (const t of tries) {
    const next = text.slice(0, at.from) + t + end + text.slice(at.to)
    try {
      if (isDeepStrictEqual(read(next, file), expected)) return next
    } catch (e) {}
  }
  throw new Error('The file would not read back the same')
}

// was: the words the page was showing. Refused if the file has changed since,
// so a change made in a code editor is never lost.
function save (name, keys, was, value) {
  const file = path.resolve(PROJECT, name)
  if (!linked.has(file)) throw new Error('Not a file this prototype has linked: ' + name)
  if (!Array.isArray(keys)) throw new Error('No keys')
  const bytes = fs.readFileSync(file)
  const text = bytes.toString('utf8')
  if (!Buffer.from(text).equals(bytes)) throw new Error('The file is not UTF-8, so saving would damage it')
  const at = find(text, keys, file)
  // A form sends every new line as \r\n, whatever the file has
  if (!at || at.words.replace(/\r\n/g, '\n') !== was) throw new Error('The file has changed since the page was shown')
  fs.writeFileSync(file, setValue(text, keys, value, file))
}

// Only from a page served on localhost, not another website. The port can
// differ: the kit serves pages through a proxy that changes the Host.
// Who really sent it, before that proxy, is checked by atThisComputer.
const LOCALHOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/
function isLocal (req) {
  const origin = String(req.headers.origin || '')
  return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) &&
    LOCALHOST.test(req.headers.host || '') && origin.startsWith('http://') && LOCALHOST.test(origin.slice(7))
}

// ---- The other pages that use a file ----------------------------------

const walkDir = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walkDir(path.join(dir, e.name)) : [path.join(dir, e.name)])

// Every page template, with the source of everything it extends and includes.
// shortcut: a template name built from variables is not followed, so pages
// found only that way are listed once someone has opened them.
function pageSources () {
  const src = {}
  for (const f of walkDir(VIEWS)) {
    if (/\.(njk|html)$/.test(f)) src[path.relative(VIEWS, f).split(path.sep).join('/').replace(/\.\w+$/, '')] = fs.readFileSync(f, 'utf8')
  }
  const refs = name => [...src[name].matchAll(/["']([\w./ -]+)\.(?:njk|html)["']/g)]
    .map(m => /^\.\.?\//.test(m[1]) ? path.posix.join(path.posix.dirname(name), m[1]) : m[1]).filter(n => n in src)
  return Object.keys(src).filter(n => /\{%-?\s*extends\b/.test(src[n]) && !/(^|\/)(layouts|includes)\//.test(n)).map(page => {
    const seen = new Set([page])
    for (const n of seen) refs(n).forEach(r => seen.add(r))
    return { path: '/' + page.replace(/(^|\/)index$/, ''), src: [...seen].map(n => src[n]).join('\n') }
  })
}

// Pages whose templates ask for the file by name, such as words("apply/start"),
// and pages seen using it since the prototype started. named: a template does
// ask for it. If none does, other pages may use it without this knowing.
const ENDING = /(\.content)?\.(md|ya?ml)$/i
function usedOn (file, sources, thisPage) {
  const bare = '/' + relative(file).replace(ENDING, '')
  const asks = src => [...src.matchAll(/\w\(\s*["']([^"'\n]+)["']/g)].some(m => bare.endsWith('/' + m[1].replace(/^\//, '').replace(ENDING, '')))
  const asking = sources.filter(s => asks(s.src)).map(s => s.path)
  return { named: asking.length > 0, usedOn: [...new Set([...asking, ...linked.get(file)])].filter(p => p !== thisPage).sort() }
}

// ---- The page ---------------------------------------------------------

const unmark = html => html.replace(/[\u2062-\u2064\u200B\u200C]/g, '')
// Places a mark must never be: inside a tag (attributes), and the contents of
// title, script, style, textarea, option and comments
const NO_MARKS = /<(title|script|style|textarea|option)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->|<[^>]*>/gi

// What the page used: { id: { file, keys, words, usedOn, named } }
function details (store) {
  const texts = new Map()
  const sources = pageSources()
  const out = {}
  for (const id of store.used) {
    const { file, keys } = places[id]
    if (!texts.has(file)) texts.set(file, { text: fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '', ...usedOn(file, sources, store.page) })
    const at = find(texts.get(file).text, keys, file)
    if (!at) {
      console.warn('Content editor: ' + relative(file) + ' has no words at "' + keys.join('.') + '", so they cannot be edited. Check the keys given to link().')
      continue
    }
    out[id] = { file: relative(file), keys, words: at.words, usedOn: texts.get(file).usedOn, named: texts.get(file).named }
  }
  return out
}

// The markdown view: one table per file, in the order the page used them
function viewModel (store, html) {
  const files = new Map()
  for (const d of Object.values(details(store))) {
    if (!files.has(d.file)) files.set(d.file, { file: d.file, usedOn: d.usedOn, named: d.named, editUrl: 'vscode://file' + path.join(PROJECT, d.file), rows: [] })
    files.get(d.file).rows.push([{ text: d.keys.join('.') || 'body' }, { text: d.words, classes: 'app-content-editor-words' }])
  }
  const all = [...files.values()]
  const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(html)
  return {
    pageUrl: store.url,
    pagePath: store.page,
    pageName: h1 ? { html: h1[1].replace(/<[^>]+>/g, '').trim() } : { html: store.page },
    unsure: all.filter(f => !f.usedOn.length && !f.named),
    own: all.filter(f => !f.usedOn.length && f.named),
    shared: all.filter(f => f.usedOn.length)
  }
}

function middleware (req, res, next) {
  // A page shown inside another gets no editor: a preview does not need it, and
  // another website could hide it under something to click
  if (!allowed() || !atThisComputer(req) || req.method !== 'GET' || ['iframe', 'frame', 'object', 'embed'].includes(req.headers['sec-fetch-dest'])) return next()
  const viewing = req.path.startsWith(PREFIX + '/')
  if (viewing) req.url = req.url.slice(PREFIX.length)
  // One slash at the start, so a link to it never leads to another website
  const url = (viewing ? req.originalUrl.slice(PREFIX.length) : req.originalUrl).replace(/^\/+/, '/')
  const page = decodeURI(url.split('?')[0]).replace(/(.)\/$/, '$1')
  const editing = !viewing && Boolean(req.session && req.session[SESSION_KEY] === 'on')
  const store = { page, url, editing, used: new Set() }
  const render = res.render.bind(res)
  res.render = function (view, locals, callback) {
    if (typeof locals === 'function') { callback = locals; locals = {} }
    const done = (err, html) => callback ? callback(err, html) : err ? next(err) : res.send(html)
    render(view, locals || {}, function (err, html) {
      if (err) return done(err)
      try {
        if (viewing) return render(TEMPLATES + 'view', viewModel(store, html), done)
        // Part of a page, such as one fetched by a script: no editor
        const at = html.lastIndexOf('</body>')
        if (at < 0) return done(null, unmark(html))
        if (editing) html = html.replace(NO_MARKS, unmark)
        // So words holding "</script>" cannot end the script early
        const failed = editing ? req.session[FAILED_KEY] : null
        if (editing) delete req.session[FAILED_KEY]
        const data = editing ? JSON.stringify({ words: details(store), failed }).replace(/</g, '\\u003c') : null
        const end = html.lastIndexOf('</body>')
        render(TEMPLATES + 'bar', { contentEditor: { editing, data, script: SCRIPT, viewUrl: PREFIX + url, returnTo: url } }, (err, bar) =>
          err ? done(err) : done(null, html.slice(0, end) + bar + html.slice(end)))
      } catch (e) { done(e) }
    })
  }
  request.run(store, next)
}

// In app/routes.js, before every other route: require('./lib/content-editor').routes(router)
function routes (router) {
  if (!allowed()) return
  router.use(middleware)
  // The kit keeps every posted field in session data, so each is taken out again
  const FIELDS = ['return-to', 'file', 'keys', 'was', 'words'].map(f => 'content-editor-' + f)
  const forget = req => FIELDS.forEach(f => req.session.data && delete req.session.data[f])
  const field = (req, f) => String(req.body['content-editor-' + f] || '').replace(/\r\n/g, '\n')
  // A path on this prototype, never another website (//example.com)
  const goBack = (req, res) => res.redirect(/^\/(?![/\\])/.test(field(req, 'return-to')) ? field(req, 'return-to') : '/')
  router.use('/content-editor', (req, res, next) => atThisComputer(req) ? next() : res.sendStatus(403))
  router.post('/content-editor/switch', function (req, res) {
    req.session[SESSION_KEY] = req.session[SESSION_KEY] === 'on' ? 'off' : 'on'
    forget(req)
    goBack(req, res)
  })
  router.post('/content-editor/save', function (req, res) {
    forget(req)
    if (!isLocal(req)) return res.sendStatus(403)
    const [file, was, words] = ['file', 'was', 'words'].map(f => field(req, f))
    let keys = null
    try {
      keys = JSON.parse(field(req, 'keys'))
      save(file, keys, was, words)
    } catch (e) {
      // The page opens the panel again with what was typed, so it is not lost
      req.session[FAILED_KEY] = { file, keys: Array.isArray(keys) ? keys : [], was, words, reason: e.message }
    }
    goBack(req, res)
  })
}

module.exports = { link, routes, setValue, find, isLocal }
