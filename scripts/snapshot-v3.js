#!/usr/bin/env node

/**
 * Snapshot the rendered HTML of every v3 and v4 page, so a refactor can prove
 * nothing visible changed, or show exactly what did.
 *
 * It crawls the running prototype from a set of start pages, following
 * every /v3 and /v4 link. Each page is fetched with GET in a fresh session (no
 * cookie), so pages never affect each other and nothing is ever posted.
 * Only the <main> element is kept, with tokens and today's date masked.
 *
 * Usage:
 *   node scripts/snapshot-v3.js capture <name> [--base=http://localhost:3000] [--max=2500]
 *   node scripts/snapshot-v3.js compare <before> <after>
 *
 * Snapshots are written to tmp/snapshots/<name>/ (gitignored).
 */

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const ROOT = path.join(__dirname, '..')
const OUT = path.join(ROOT, 'tmp', 'snapshots')

const args = process.argv.slice(2)
const flags = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')))
const [mode, a, b] = args.filter(a => !a.startsWith('--'))

const BASE = flags.base || 'http://localhost:3000'
const MAX = parseInt(flags.max || '2500', 10)
// Pages per path with different query strings. Keeps the crawl bounded on
// lists that link to hundreds of detail pages, while still covering a spread.
const VARIANTS_PER_PATH = parseInt(flags.variants || '12', 10)

// Start from the home page plus every page template under app/views/v3 and v4
// (the Prototype Kit serves each one at its own path), so journeys nothing
// links to are still reached.
function templatePages (dir, url) {
  let out = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) {
      if (!/^(includes|macros|archive|partials|components|_)/.test(e.name)) out = out.concat(templatePages(path.join(dir, e.name), url + '/' + e.name))
    } else if (/\.(njk|html)$/.test(e.name) && !e.name.startsWith('_')) {
      const name = e.name.replace(/\.(njk|html)$/, '')
      out.push(name === 'index' ? url : url + '/' + name)
    }
  }
  return out
}
const START = ['/'].concat(...['v3', 'v4'].map(v => templatePages(path.join(ROOT, 'app', 'views', v), '/' + v)))

// Links that change state on GET, or that leave the prototype.
const SKIP = [/\/(sign-out|logout|reset|clear-data|clear-session)/i, /\/prototype-admin/, /\.(csv|xlsx|pdf|png|jpg|zip|json)(\?|$)/i, /\/download/i, /\/export/i]

function slug (url) {
  const h = crypto.createHash('md5').update(url).digest('hex').slice(0, 8)
  return url.replace(/[^a-z0-9]+/gi, '_').slice(0, 120) + '-' + h + '.html'
}

function normalise (html) {
  const m = html.match(/<main[\s\S]*<\/main>/i)
  let s = m ? m[0] : html
  const now = new Date()
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  const today = now.getDate() + ' ' + months[now.getMonth()] + ' ' + now.getFullYear()
  s = s.split(today).join('[today]')
  s = s.replace(/name="_csrf" value="[^"]*"/g, 'name="_csrf" value=""')
  s = s.replace(/\b\d{1,2}:\d{2}(am|pm)\b/gi, '[time]')
  // A 24-hour time stamped today (approved people history) changes every run.
  s = s.replace(/(\[today\](?:\s|<[^>]*>)*at )\d{1,2}:\d{2}\b/g, '$1[time]')
  return s.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n')
}

function links (html) {
  const out = []
  const re = /href="(\/v[34][^"#]*)"/g
  let m
  while ((m = re.exec(html))) out.push(m[1].replace(/&amp;/g, '&'))
  return out
}

// The dev server restarts whenever any file in app/ changes (other sessions
// share the working tree), so wait for it rather than record a failure.
async function fetchRetrying (url, opts) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fetch(url, opts)
    } catch (e) {
      if (attempt >= 30) throw e
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
  }
}

async function capture (name) {
  const dir = path.join(OUT, name)
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })
  const seen = new Set()
  const perPath = {}
  const queue = [...START]
  const index = {}
  while (queue.length && Object.keys(index).length < MAX) {
    const url = queue.shift()
    if (seen.has(url)) continue
    seen.add(url)
    if (SKIP.some(r => r.test(url))) continue
    const p = url.split('?')[0]
    perPath[p] = (perPath[p] || 0) + 1
    if (perPath[p] > VARIANTS_PER_PATH) continue
    let res, html
    try {
      // Follow redirects by hand in one session, so a GET that picks a persona
      // and redirects lands on the page that persona sees.
      let target = BASE + url
      let cookie = ''
      for (let hop = 0; hop < 4; hop++) {
        res = await fetchRetrying(target, { redirect: 'manual', headers: cookie ? { cookie } : {} })
        const set = res.headers.getSetCookie ? res.headers.getSetCookie() : []
        if (set.length) cookie = set.map(c => c.split(';')[0]).join('; ')
        if (res.status < 300 || res.status >= 400) break
        target = new URL(res.headers.get('location'), target).href
      }
      html = await res.text()
    } catch (e) {
      index[url] = { status: 'ERR ' + e.message }
      continue
    }
    const file = slug(url)
    index[url] = { status: res.status, file }
    fs.writeFileSync(path.join(dir, file), normalise(html))
    if (res.status === 200) for (const l of links(html)) if (!seen.has(l)) queue.push(l)
    if (Object.keys(index).length % 100 === 0) process.stdout.write(Object.keys(index).length + ' pages\n')
  }
  fs.writeFileSync(path.join(dir, '_index.json'), JSON.stringify(index, null, 1))
  const errors = Object.entries(index).filter(([, v]) => v.status !== 200 && !(v.status >= 300 && v.status < 400))
  console.log(`Captured ${Object.keys(index).length} pages to ${path.relative(ROOT, dir)}`)
  if (errors.length) {
    console.log(`${errors.length} pages did not return 200:`)
    errors.forEach(([u, v]) => console.log('  ' + v.status + '  ' + u))
  }
}

function compare (before, after) {
  const A = JSON.parse(fs.readFileSync(path.join(OUT, before, '_index.json')))
  const B = JSON.parse(fs.readFileSync(path.join(OUT, after, '_index.json')))
  const changed = []
  const statusChanged = []
  const missing = []
  for (const url of Object.keys(A)) {
    if (!B[url]) { missing.push(url); continue }
    if (A[url].status !== B[url].status) { statusChanged.push(`${A[url].status} -> ${B[url].status}  ${url}`); continue }
    if (!A[url].file) continue
    const x = fs.readFileSync(path.join(OUT, before, A[url].file), 'utf8')
    const y = fs.readFileSync(path.join(OUT, after, B[url].file), 'utf8')
    if (x !== y) changed.push(url)
  }
  const added = Object.keys(B).filter(u => !A[u])
  console.log(`Compared ${Object.keys(A).length} pages: ${changed.length} changed, ${statusChanged.length} status changed, ${missing.length} not reached, ${added.length} new`)
  statusChanged.forEach(l => console.log('STATUS  ' + l))
  changed.forEach(u => console.log('CHANGED ' + u + '\n        diff ' + path.relative(ROOT, path.join(OUT, before, A[u].file)) + ' ' + path.relative(ROOT, path.join(OUT, after, B[u].file))))
  if (missing.length) console.log('Not reached in ' + after + ':\n  ' + missing.slice(0, 40).join('\n  ') + (missing.length > 40 ? `\n  …and ${missing.length - 40} more` : ''))
  process.exitCode = changed.length || statusChanged.length ? 1 : 0
}

if (mode === 'capture' && a) capture(a)
else if (mode === 'compare' && a && b) compare(a, b)
else {
  console.log('Usage:\n  node scripts/snapshot-v3.js capture <name> [--base=URL] [--max=N]\n  node scripts/snapshot-v3.js compare <before> <after>')
  process.exitCode = 1
}
