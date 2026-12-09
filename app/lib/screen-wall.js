/**
 * The screen wall (/screen-wall/v4-csoc): every v4 CSoC regulator screen as a
 * live card, for content designers working locally. Never on Heroku.
 * Brief: briefs/2026-12-08-screen-wall.md.
 *
 * Card sandbox: a request whose query has `_wall` runs on a throwaway session
 * built only from its own query, and that session is never saved, so a card
 * cannot change the viewer's session or another card's (S1-S3, S10, S29).
 * The kit merges the query into the session in memory (autoStoreData) and
 * saves only when the response ends, so a no-op save keeps the stored session
 * as it was. The flag starts with `_`, so the kit never stores it.
 *
 * The cards come from a card table per area (app/data/screen-wall/<area>.json).
 * When the wall loads, it renders each card once with `_wallWords` to learn
 * the words files the card reads (page-content.js notes them), and whether it
 * redirected or failed. Ready marks are one committed file, screen-wall-ready-marks.json.
 */
const fs = require('fs')
const path = require('path')
const { execFile } = require('child_process')
const { autoStoreData } = require('govuk-prototype-kit/lib/session')
const pageContent = require('./page-content')
const { reach } = require('./content-view')
const { enrichCertificates } = require('./data/certificates')
const { nationOf } = require('./v4/regulator-nation')

const FLAG = '_wall'
const ROOT = path.join(__dirname, '..', '..')
const VIEWS = path.join(ROOT, 'app', 'views')
const DATA = path.join(ROOT, 'app', 'data', 'screen-wall')
// Outside app/: the kit restarts on any .json written there, mid-reload
const MARKS = path.join(ROOT, 'screen-wall-ready-marks.json')
const AREAS = { 'v4-csoc': 'v4-csoc.json' }
const allowed = () => !process.env.DYNO && process.env.NODE_ENV !== 'production'

// ---- The card sandbox -----------------------------------------------------

// url with the card flag added, so a redirect stays in the sandbox
function withFlag (url) {
  const hash = url.indexOf('#')
  const [base, tail] = hash === -1 ? [url, ''] : [url.slice(0, hash), url.slice(hash)]
  if (new URLSearchParams(base.split('?')[1] || '').has(FLAG)) return url
  return base + (base.includes('?') ? '&' : '?') + FLAG + '=1' + tail
}

function sandbox (req, res, next) {
  if (!allowed() || !(FLAG in req.query)) return next()
  // Routes check this, never the query, so a state flag does nothing outside the sandbox
  req.wallCard = true
  req.session.save = function (callback) { if (callback) callback() }
  const redirect = res.redirect.bind(res)
  res.redirect = function (...args) {
    args[args.length - 1] = withFlag(String(args[args.length - 1]))
    return redirect(...args)
  }
  // When the wall loads: the words files the card read and the template, not the page
  if ('_wallWords' in req.query) {
    const render = res.render.bind(res)
    res.render = function (view, locals, callback) {
      const card = pageContent.store()
      render(view, typeof locals === 'function' ? {} : locals || {}, function (err) {
        if (err) return next(err)
        res.json({ view: String(view).replace(/^\//, '').replace(/\.(njk|html)$/, ''), words: (card && card.used) || [] })
      })
    }
  }
  // The kit's own rules rebuild the session data and res.locals.data from this request alone
  req.session.data = {}
  autoStoreData(req, res, next)
}

// ---- Words and error keys -------------------------------------------------

// S12: a key named error or errors, or with Error in its name, or any key in
// a words file named for errors. A file's top-level `section` names its table.
const isErrorKey = (name, keys) => /error/i.test(path.basename(name)) ||
  keys.some(k => k === 'error' || k === 'errors' || /Error/.test(k))

function errorKeysOf (name, words) {
  const out = []
  const walk = (o, keys) => Object.entries(o).forEach(([k, v]) => {
    if (!keys.length && k === 'section') return
    if (typeof v === 'object') return walk(v, keys.concat(k))
    if (isErrorKey(name, keys.concat(k))) out.push({ key: name + '#' + keys.concat(k).join('.'), message: v })
  })
  walk(words, [])
  return out
}

// "file#a.b" → the words there, or undefined
function wordsAt (key) {
  const [name, keys] = key.split('#')
  try {
    return keys.split('.').reduce((o, k) => (o == null ? undefined : o[k]), pageContent.load(name))
  } catch (e) {
    return undefined
  }
}

const wordsFile = name => 'app/views/' + name + '.content.md'
const hasWords = name => fs.existsSync(pageContent.fileFor(name))

// ---- Git: ready marks -----------------------------------------------------

function git (args, cwd = ROOT) {
  return new Promise((resolve, reject) => execFile('git', args, { cwd }, (err, out) => err ? reject(err) : resolve(out)))
}
// Any of these files with uncommitted changes (S19)
async function dirty (files, cwd) {
  return files.length > 0 && (await git(['status', '--porcelain', '--', ...files], cwd)).trim() !== ''
}
// Any of these files different now from the commit (committed since, or not
// committed yet). A commit git no longer knows counts as changed (S22).
async function changedSince (commit, files, cwd) {
  if (!files.length) return false
  try {
    return (await git(['diff', '--name-only', commit, '--', ...files], cwd)).trim() !== ''
  } catch (e) {
    return true
  }
}

const readMarks = () => fs.existsSync(MARKS) ? JSON.parse(fs.readFileSync(MARKS, 'utf8')) : {}
const showDate = iso => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

// ---- The model ------------------------------------------------------------

function table (area) {
  if (!Object.prototype.hasOwnProperty.call(AREAS, area)) return null
  return JSON.parse(fs.readFileSync(path.join(DATA, AREAS[area]), 'utf8'))
}

// { a: '1', b: { c: '2' } } → a=1&b[c]=2, with {gaps} filled
function toQuery (query, gaps) {
  const fillGaps = v => String(v).replace(/\{(\w+)\}/g, (g, k) => gaps[k] !== undefined ? gaps[k] : g)
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(query)) {
    if (v && typeof v === 'object') for (const [k2, v2] of Object.entries(v)) params.append(k + '[' + k2 + ']', fillGaps(v2))
    else params.append(k, fillGaps(v))
  }
  return params.toString()
}

const anchorOf = s => s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '')

// Every page template in the area, as the /content view walks them (S25)
function templatesIn (area) {
  return Object.values(reach()).flat()
    .filter((p, i, all) => all.indexOf(p) === i && p.startsWith(area + '/'))
    .map(p => p.slice(area.length + 1))
}

// Every *~<copy>.content.md under v4: a copy of a page's own words file (S15-S17)
function variantFiles () {
  const dir = path.join(VIEWS, 'v4')
  return fs.readdirSync(dir, { recursive: true })
    .filter(f => /~[a-z]+\.content\.md$/.test(f))
    .map(f => {
      const m = /^(.*)~([a-z]+)\.content\.md$/.exec(path.join('v4', f).split(path.sep).join('/'))
      return { base: m[1], copy: m[2], file: path.join('v4', f) }
    })
}

// The card: renders it once with _wallWords, to learn what it read and
// whether it landed (S4, S26)
async function probe (origin, url) {
  try {
    const res = await fetch(origin + url + '&_wallWords=1', { redirect: 'manual' })
    if (res.status >= 300 && res.status < 400) {
      return { problem: 'redirected', detail: new URL(res.headers.get('location'), origin).pathname }
    }
    if (!res.ok) return { problem: 'failed', detail: String(res.status) }
    const { view, words } = await res.json()
    return { view, words }
  } catch (e) {
    return { problem: 'failed', detail: e.message }
  }
}

async function model (area, origin) {
  const t = table(area)
  if (!t) return null
  const wallUrl = '/screen-wall/' + area
  const problems = []
  const certs = enrichCertificates({})

  // Sample records: there, the status each page needs, in England (S5, S7, S32)
  const sampleProblem = {}
  for (const [kind, byType] of Object.entries(t.samples)) {
    for (const [type, orgId] of Object.entries(byType)) {
      const cert = certs.find(c => c.orgId === orgId)
      const fits = cert && cert.type === type && nationOf(orgId) === 'England' &&
        (kind === 'pending' ? cert.reviewStatus === 'Pending' : cert.reviewStatus === 'Cancelled')
      if (!fits) {
        sampleProblem[kind + '|' + type] = orgId
        problems.push({ kind: 'sample', detail: kind + ' ' + type + ' ' + orgId })
      }
    }
  }

  const templates = templatesIn(t.area)
  const rows = t.pages.map(page => {
    const id = page.id || page.template
    const template = t.area + '/' + page.template
    const cards = []
    for (const persona of page.personas) {
      for (const type of t.types) {
        const gaps = { persona, type }
        for (const kind of Object.keys(t.samples)) gaps[kind] = t.samples[kind][type]
        const orgId = page.query.orgId ? toQuery({ v: page.query.orgId }, gaps).slice(2) : null
        gaps.orgId = orgId
        const missing = Object.keys(t.samples).find(kind => String(page.query.orgId || '').includes('{' + kind + '}') && sampleProblem[kind + '|' + type])
        const pathOf = path => t.urlBase + path.replace('{persona}', persona)
        const cardPath = pathOf(page.path)
        const urlFor = (extra, at = cardPath) => at + '?' + toQuery(Object.assign({}, page.query, extra, { [FLAG]: '1' }), gaps)
        const base = {
          id,
          producerType: type,
          type: persona + ' · ' + type + (orgId ? ' · ' + orgId : ''),
          path: cardPath,
          url: urlFor({}),
          errors: Object.entries(page.errors || {}).map(([key, query]) => ({ key, query: urlFor(query) })),
          problem: missing ? { kind: 'sample', detail: t.samples[missing][type] } : null
        }
        base.anchor = anchorOf(id + '-' + persona + '-' + type)
        cards.push(base)
        for (const [key, state] of Object.entries(page.states || {})) {
          if (!state.personas.includes(persona)) continue
          // A state can sit at its own address, on another record: cancelled submission is certificate details, cancelled
          const at = state.path ? pathOf(state.path) : cardPath
          const stateOrgId = state.query.orgId ? toQuery({ v: state.query.orgId }, gaps).slice(2) : orgId
          cards.push(Object.assign({}, base, {
            type: persona + ' · ' + type + (stateOrgId ? ' · ' + stateOrgId : '') + ' · ' + key.split('#')[1],
            path: at,
            url: urlFor(state.query, at),
            errors: [],
            state: key,
            anchor: anchorOf(id + '-' + persona + '-' + type + '-' + key.split('#')[1])
          }))
        }
      }
    }
    return { id, template, cards }
  })

  // Render each page's own cards once, all at once (S26, S27). A state card
  // reads its page's files; the browser checks where it lands (S4).
  const all = rows.flatMap(r => r.cards)
  await Promise.all(all.filter(c => !c.problem && !c.state).map(async c => {
    const found = await probe(origin, c.url)
    if (found.problem) c.problem = { kind: found.problem, detail: found.detail }
    else Object.assign(c, found)
  }))

  // The words files each page reads: what its cards read, what its templates
  // reach and the files its error states show (S12, S22)
  const usedOn = reach()
  const marks = readMarks()
  const variants = variantFiles()
  const pageTemplates = new Set(rows.map(r => r.template))
  for (const v of variants) {
    if (!pageTemplates.has(v.base) || !hasWords(v.base)) problems.push({ kind: 'variant', detail: v.file })
  }
  const shownAnywhere = new Set(t.pages.flatMap(p => Object.keys(p.errors || {})))
  for (const row of rows) {
    const names = new Set(row.cards.flatMap(c => c.words || []))
    for (const [n, pages] of Object.entries(usedOn)) if (pages.includes(row.template) && hasWords(n)) names.add(n)
    for (const c of row.cards) for (const e of c.errors) names.add(e.key.split('#')[0])
    row.files = [...names].sort().map(wordsFile)
    const mark = marks[row.template]
    row.mark = mark ? { on: showDate(mark.on), changed: await changedSince(mark.commit, row.files) } : null
    row.copies = variants.filter(v => v.base === row.template && hasWords(v.base)).map(v => v.copy)
    const read = new Set(row.cards.flatMap(c => c.words || []))
    for (const c of row.cards) {
      // Every error key in the files the card read that no page of the table
      // can show yet is listed but cannot be picked, so the gap is seen (S12)
      const found = [...read].flatMap(n => errorKeysOf(n, pageContent.load(n))).map(e => e.key)
        .filter(k => !t.notErrors.includes(k) && !shownAnywhere.has(k))
      c.errors = c.errors.map(e => Object.assign(e, { message: wordsAt(e.key) }))
        .concat(found.map(key => ({ key, message: wordsAt(key), query: null })))
      c.noWords = !hasWords(row.template)
      c.file = wordsFile(row.template).replace('app/views/', '')
      c.template = row.template
      c.compareUrl = wallUrl + '/compare?card=' + c.anchor
    }
    // A variant card beside the page's first card, for each copy (S15)
    const first = row.cards[0]
    row.cards = row.cards.concat(row.copies.map(copy => Object.assign({}, first, {
      type: first.type,
      url: first.url + '&_copy=' + copy,
      errors: [],
      copy,
      problem: null,
      anchor: first.anchor + '-' + copy,
      file: first.file.replace(/\.content\.md$/, '~' + copy + '.content.md')
    })))
    // One line of cards per producer type: compliance schemes under direct producers
    row.lines = t.types.map(type => row.cards.filter(c => c.producerType === type)).filter(line => line.length)
  }

  // Pages in the area with no row and not left off on purpose (S25)
  const covered = new Set(t.pages.map(p => p.template).concat(Object.keys(t.off)))
  for (const tpl of templates) if (!covered.has(tpl)) problems.push({ kind: 'no-row', detail: t.area + '/' + tpl })
  // Marks for a page that is no longer there (S24)
  const lostMarks = Object.keys(marks).filter(tpl => tpl.startsWith(t.area + '/') && !fs.existsSync(path.join(VIEWS, tpl + '.njk')))

  const flowNodes = rows.map((r, i) => ({ id: r.id, heading: r.cards[0] ? r.cards[0].path : '', kind: i === 0 ? 'start' : 'main', path: r.cards[0] ? r.cards[0].url : wallUrl, onMainChain: true }))
  const flowEdges = (t.flow || []).map(([from, to], i) => ({ id: 'e' + i, fromId: from, toId: to, label: '', onMainChain: i < 3 }))

  return {
    area,
    wallUrl,
    markUrl: wallUrl + '/mark',
    origin,
    rows,
    problems,
    failedCount: all.filter(c => c.problem).length,
    lostMarks,
    graphJson: JSON.stringify({ main: { nodes: flowNodes, edges: flowEdges } }).replace(/</g, '\\u003c')
  }
}

// ---- Routes ---------------------------------------------------------------

// The pages the wall serves come from this computer; the port can differ
const originOf = req => 'http://127.0.0.1:' + req.socket.localPort

function routes (router) {
  // The wall's templates are not pages of their own, anywhere
  router.get(/^\/tools\/screen-wall(\/|$)/, (req, res) => res.sendStatus(404))
  if (!allowed()) return
  // Pages link to the wall only where it is served (the home page's CSoC links)
  router.use((req, res, next) => { res.locals.screenWall = true; next() })

  router.get('/screen-wall/:area', async (req, res, next) => {
    try {
      const m = await model(req.params.area, originOf(req))
      if (!m) return res.sendStatus(404)
      res.render('tools/screen-wall/index', m)
    } catch (e) { next(e) }
  })

  router.get('/screen-wall/:area/compare', async (req, res, next) => {
    try {
      const m = await model(req.params.area, originOf(req))
      const row = m && m.rows.find(r => r.cards.some(c => c.anchor === req.query.card))
      if (!row) return res.sendStatus(404)
      const card = row.cards.find(c => c.anchor === req.query.card)
      const base = row.cards.find(c => !c.copy && c.id === card.id && c.path === card.path && !c.state) || card
      const shown = base.errors.find(e => e.query)
      res.render('tools/screen-wall/compare', {
        wallUrl: m.wallUrl,
        page: { id: card.id },
        errorQuery: shown ? shown.query : null,
        copies: [{ file: base.file, url: base.url }].concat(row.copies.map(copy => ({ file: base.file.replace(/\.content\.md$/, '~' + copy + '.content.md'), url: base.url + '&_copy=' + copy, copy }))),
        cardPath: base.path
      })
    } catch (e) { next(e) }
  })

  // Mark a page ready for dev: today's date and the commit (S19-S21)
  router.post('/screen-wall/:area/mark', async (req, res) => {
    try {
      if (!require('./words-edit').isLocal(req)) return res.status(403).send('')
      const m = await model(req.params.area, originOf(req))
      const row = m && m.rows.find(r => r.template === req.query.page)
      if (!row) return res.status(404).send('')
      if (await dirty(row.files)) return res.status(409).send('[Placeholder text]')
      const commit = (await git(['rev-parse', 'HEAD'])).trim()
      const marks = readMarks()
      marks[row.template] = { on: new Date().toISOString().slice(0, 10), commit }
      fs.writeFileSync(MARKS, JSON.stringify(marks, null, 2) + '\n')
      res.sendStatus(204)
    } catch (e) {
      res.status(500).send(e.message)
    }
  })
}

module.exports = { sandbox, routes, withFlag, allowed, FLAG, errorKeysOf, isErrorKey, dirty, changedSince, toQuery, model }
