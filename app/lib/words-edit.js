/**
 * Edit the words on the page itself (v4, local only, never on Heroku).
 *
 * A switch in the v4 footer turns edit mode on for your session. Then every
 * value a v4 page reads from a words file comes marked (page-content.js).
 * Here the marks are taken out of places they must not be (attributes, the
 * page title, scripts), and the page is given each marked value's file, key,
 * words as written and the pages that use it. The script
 * public/javascripts/words-edit.js outlines each piece and opens the panel.
 *
 * Saving rewrites only that key's line(s) in the .content.md file, keeping
 * every comment and every other line, and only if the file then reads back
 * exactly as before apart from that one value.
 *
 * Never on Heroku: the routes are not registered there, and saving also needs
 * a request that says it comes from a page this prototype served on localhost.
 */
const fs = require('fs')
const path = require('path')
const yaml = require('js-yaml')
const pageContent = require('./page-content')
const { atThisComputer } = require('./words-edit-local')

const VIEWS = path.join(__dirname, '..', 'views')
const SESSION_KEY = 'words-edit'
const allowed = () => !process.env.DYNO && ['', 'development', 'test'].includes(process.env.NODE_ENV || '')
const { START, SEP, END, ZERO, ONE } = pageContent.MARKS

// ---- Saving one value -------------------------------------------------

const frontMatter = text => /^(---\r?\n)([\s\S]*?)(\r?\n---)/.exec(text)
const parse = body => yaml.load(body, { schema: yaml.FAILSAFE_SCHEMA }) || {}
const indentOf = line => line.match(/^ */)[0].length
const isContent = line => line.trim() !== '' && !/^\s*#/.test(line)
// "  key: …" → the key as YAML reads it, plain or quoted
const KEY = /^ *("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s#'"][^:#]*?) *:(?: |$)/
function keyOf (line) {
  const m = KEY.exec(line)
  if (!m) return null
  const k = m[1]
  if (k[0] === '"') return JSON.parse(k)
  if (k[0] === "'") return k.slice(1, -1).replace(/''/g, "'")
  return k
}

// Plain when YAML reads it back the same, otherwise double quoted (JSON's
// escapes are YAML's), so a colon, quote, # or new line is always safe.
function scalar (value) {
  if (!/[\n\r]/.test(value) && value === value.trim() && value !== '') {
    try {
      const back = parse('k: ' + value)
      if (back.k === value) return value
    } catch (e) {}
  }
  return JSON.stringify(value)
}

// The words file's text with keys (['options', 'incorrect-signer', 'label'])
// set to value. Throws when the key is not there.
function setValue (text, keys, value) {
  const fm = frontMatter(text)
  if (!fm) throw new Error('No words between --- lines')
  const lines = fm[2].split('\n')
  let from = 0
  let to = lines.length
  let at = -1
  for (const key of keys) {
    // The block's own keys are at the indent of its first line
    const first = lines.slice(from, to).findIndex(isContent)
    if (first < 0) throw new Error('No key ' + keys.join('.'))
    const depth = indentOf(lines[from + first])
    at = -1
    for (let i = from + first; i < to; i++) {
      if (isContent(lines[i]) && indentOf(lines[i]) === depth && keyOf(lines[i]) === key) { at = i; break }
    }
    if (at < 0) throw new Error('No key ' + keys.join('.'))
    // The key's block: the lines after it that are indented further
    let end = at + 1
    for (let i = at + 1; i < to; i++) {
      if (lines[i].trim() === '') continue
      if (indentOf(lines[i]) <= depth) break
      end = i + 1
    }
    from = at + 1
    to = end
  }
  const line = lines[at]
  const head = line.slice(0, KEY.exec(line)[0].length).replace(/ $/, '')
  lines.splice(at, to - at, head + ' ' + scalar(value))
  return text.slice(0, fm.index) + fm[1] + lines.join('\n') + fm[3] + text.slice(fm.index + fm[0].length)
}

const get = (obj, keys) => keys.reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), obj)

// Writes the value, or throws without writing. name is the words file's
// template path, as page-content.js takes it.
function save (name, keys, value) {
  if (!/^v4\/[\w/-]+$/.test(name)) throw new Error('Not a v4 words file')
  const file = pageContent.fileFor(name)
  if (!path.resolve(file).startsWith(VIEWS + path.sep) || !fs.existsSync(file)) throw new Error('No such words file')
  const text = fs.readFileSync(file, 'utf8')
  const before = parse(frontMatter(text)[2])
  if (!Array.isArray(keys) || !keys.length || typeof get(before, keys) !== 'string') throw new Error('No such words in the file')
  const next = setValue(text, keys, value)
  const after = parse(frontMatter(next)[2])
  const expected = JSON.parse(JSON.stringify(before))
  keys.slice(0, -1).reduce((o, k) => o[k], expected)[keys[keys.length - 1]] = value
  if (JSON.stringify(after) !== JSON.stringify(expected)) throw new Error('The file would not read back the same')
  const tmp = file + '.saving'
  fs.writeFileSync(tmp, next)
  fs.renameSync(tmp, file)
}

// Only from a page served on localhost (not another website). The port can
// differ: npm run dev serves pages on 3000 through a proxy that changes the
// Host to the app's own port.
// Who really sent it, before that proxy, is checked by atThisComputer.
const LOCALHOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/
function isLocal (req) {
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
  const origin = String(req.headers.origin || '')
  return local && LOCALHOST.test(req.headers.host || '') && origin.startsWith('http://') && LOCALHOST.test(origin.slice(7))
}

// ---- The page in edit mode ------------------------------------------------

const ALL_MARKS = new RegExp('[' + START + SEP + END + ZERO + ONE + ']', 'g')
const unmark = s => s.replace(ALL_MARKS, '')
// Places a mark must never be: inside a tag (attributes), and the contents of
// title, script, style, textarea, option and comments.
const NO_MARKS = /<(title|script|style|textarea|option)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->|<[^>]*>/gi
const MARKED = new RegExp(START + '([' + ZERO + ONE + ']+)' + SEP, 'g')

function finish (html, reach) {
  html = html.replace(NO_MARKS, unmark)
  const words = {}
  for (const m of html.matchAll(MARKED)) {
    const id = parseInt(m[1].replace(new RegExp(ZERO, 'g'), '0').replace(new RegExp(ONE, 'g'), '1'), 2)
    if (words[id]) continue
    const place = pageContent.placeOf(id)
    if (!place) continue
    words[id] = {
      name: place.name,
      keys: place.keys,
      file: place.name + '.content.md',
      words: get(pageContent.load(place.name), place.keys),
      usedOn: (reach[place.name] || []).map(p => '/' + p)
    }
  }
  // So words holding "</script>" cannot end the script early
  const data = JSON.stringify(words).replace(/</g, '\\u003c')
  // A function, so "$&" in someone's words is not read as a pattern
  return html.replace('</body>', () => '<script type="application/json" id="app-words-edit-data">' + data + '</script></body>')
}

function middleware (req, res, next) {
  // POST too: error messages show only on the page a failed form POST renders
  if (!allowed() || !atThisComputer(req) || !['GET', 'POST'].includes(req.method) || !req.path.startsWith('/v4/')) return next()
  const on = Boolean(req.session && req.session.data && req.session.data[SESSION_KEY] === 'on')
  // The switch, in the v4 footer beside the link to the words view
  res.locals.wordsEdit = { on, returnTo: req.originalUrl }
  // Not on /content, which shows the words files, not the page
  if (!on || req.originalUrl.startsWith('/content/')) return next()
  pageContent.store().editing = true
  const render = res.render.bind(res)
  res.render = function (view, locals, callback) {
    if (typeof locals === 'function') { callback = locals; locals = {} }
    render(view, locals || {}, function (err, html) {
      if (err) return callback ? callback(err) : next(err)
      html = finish(html, require('./content-view').reach())
      return callback ? callback(null, html) : res.send(html)
    })
  }
  next()
}

function routes (router) {
  if (!allowed()) return
  // The kit keeps every posted field in session data, so each one is named
  // for this tool and taken out again.
  const FIELDS = ['words-edit-return-to', 'words-edit-name', 'words-edit-keys', 'words-edit-words']
  const forget = req => FIELDS.forEach(f => delete req.session.data[f])
  router.use('/words-edit', (req, res, next) => atThisComputer(req) ? next() : res.status(403).json({ error: 'Only from this computer' }))
  router.post('/words-edit/switch', function (req, res) {
    req.session.data[SESSION_KEY] = req.session.data[SESSION_KEY] === 'on' ? 'off' : 'on'
    const back = req.body['words-edit-return-to']
    forget(req)
    res.redirect(typeof back === 'string' && /^\/v4\//.test(back) ? back : '/v4/')
  })
  router.post('/words-edit/save', function (req, res) {
    forget(req)
    if (!isLocal(req)) return res.status(403).json({ error: 'Only from this computer' })
    try {
      save(String(req.body['words-edit-name'] || ''), JSON.parse(req.body['words-edit-keys'] || 'null'), String(req.body['words-edit-words'] || '').replace(/\r\n/g, '\n'))
    } catch (e) {
      return res.status(422).json({ error: e.message })
    }
    res.json({ ok: true })
  })
}

module.exports = { middleware, routes, setValue, save, isLocal, finish, allowed }
