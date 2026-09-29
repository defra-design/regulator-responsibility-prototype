/*
 * lib.js — shared helpers for capturing screens from a live (authenticated)
 * service using a session saved by login.js. Never handles credentials.
 * Service-agnostic: the start URL comes from (in order) LIVE_SERVICE_URL,
 * the flow file's `start`, or the last sign-in with login.js.
 *
 *   const { open } = require('./lib')
 *   const s = await open({ start: 'https://service.example/home' })   // throws with instructions if no valid session
 *   await s.go('/some/page'); await s.shot('01-home', 'home', 'note')
 *   await s.close()
 *
 * Env:
 *   LIVE_SERVICE_URL   start URL (origin is used for relative paths)
 *   LIVE_AUTH_STATE    session file (default ~/.config/capture-a-site/<host>.auth.json)
 *   LIVE_OUT_DIR       output folder (default ~/capture-a-site/<host>-screens)
 *
 * Safety (see SKILL.md "The data rule" and "The credential rule"):
 *   - the session file must sit outside the project, not be a symlink, and is
 *     written owner-only (600)
 *   - WRITE BLOCK: the browser refuses every POST, PUT, PATCH and DELETE, and
 *     every sign-out address, unless a guarded helper below has just checked
 *     the real button and issued a one-time permit for that one submit.
 *     WebSockets are closed and service workers blocked, so nothing slips
 *     past it. A blocked form submit stops the flow; blocked background calls
 *     from page scripts (analytics, live reload) are reported, never sent.
 *   - permits go only to an allow-list of names (Continue, Search, Apply
 *     filters ...) and to row links inside a table
 *   - flows get a wrapped `page` without Playwright's request, context or
 *     routing tools, and never the browser or context. A flow file is still
 *     code: one written to cause harm could get round any guard, so only run
 *     flow files you or your team wrote.
 *   - the helpers refuse final-confirm names (Yes, Confirm, Send, Submit,
 *     Save, Delete, Accept and send ...) checked on the element actually
 *     clicked, and follow action names (Accept, Remove, Assign ...) only when
 *     they open the next page without submitting
 *   - submitEmpty refuses on a confirmation page
 *   - addresses are saved without their query or fragment
 * These are a safety net, not permission: flow files must still never reach for a final confirm.
 */
const fs = require('fs')
const path = require('path')
const os = require('os')

// The project being worked in: the nearest folder up with a package.json.
function projectRoot () {
  let dir = process.cwd()
  for (;;) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir
    const up = path.dirname(dir)
    if (up === dir) return process.cwd()
    dir = up
  }
}
// Load a package (playwright) from the project, not from wherever this skill
// is installed: a plugin lives outside the project.
function requireFromProject (name) {
  return require('module').createRequire(path.join(projectRoot(), 'package.json'))(name)
}
// Write a file only its owner can read (sessions, the last-used URL). The
// mode applies from creation, and chmod covers a file that already existed.
function writePrivate (file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 })
  fs.writeFileSync(file, data, { mode: 0o600 })
  fs.chmodSync(file, 0o600)
}
// An address without its query or fragment, where sign-in codes ride
function withoutQuery (u) { const x = new URL(u); return x.origin + x.pathname }
const { chromium } = requireFromProject('playwright')
const LOGIN = 'node ' + path.join(__dirname, 'login.js')

const CONFIG_DIR = path.join(os.homedir(), '.config', 'capture-a-site')
const LAST = path.join(CONFIG_DIR, 'last.json')

function readLast () { try { return JSON.parse(fs.readFileSync(LAST, 'utf8')) } catch (e) { return null } }

// Resolve the service settings. `start` is optional (from a flow file).
function settings (start) {
  const last = readLast()
  const url = process.env.LIVE_SERVICE_URL || start || (last && last.url)
  if (!url) throw new Error('No service URL. Pass one in the flow file (`start`), set LIVE_SERVICE_URL, or sign in first: ' + LOGIN + ' <url>')
  const HOST = new URL(url).hostname
  // The full host names the files, so two services never share a session.
  // Screens go under the home folder, not the Desktop, which is often synced
  // to a cloud service.
  const safe = HOST.replace(/[^a-z0-9.-]/gi, '')
  return {
    START: url,
    ORIGIN: new URL(url).origin,
    HOST: HOST,
    AUTH: process.env.LIVE_AUTH_STATE || path.join(CONFIG_DIR, safe + '.auth.json'),
    OUT: process.env.LIVE_OUT_DIR || path.join(os.homedir(), 'capture-a-site', safe + '-screens')
  }
}

// Never keep a session inside the working directory or the project: it is a
// bearer credential and could be committed.
// Compared as real paths, so a symlink (macOS /var -> /private/var, or a
// linked project folder) can't make a path inside look like one outside.
function realPath (p) {
  let dir = path.resolve(p); const rest = []
  while (!fs.existsSync(dir)) { rest.unshift(path.basename(dir)); dir = path.dirname(dir) }
  return path.join.apply(null, [fs.realpathSync(dir)].concat(rest))
}
function assertOutsideRepo (file, what) {
  what = what || 'a session file'
  // A symlink at the session path could point the write anywhere: refuse it
  let link = false
  try { link = fs.lstatSync(file).isSymbolicLink() } catch (e) {}
  if (link) throw new Error('Refusing to use ' + what + ' that is a symlink (' + file + '). Delete it and try again.')
  const abs = realPath(file)
  ;[process.cwd(), projectRoot()].forEach(function (dir) {
    const rel = path.relative(realPath(dir), abs)
    if (!rel.startsWith('..') && !path.isAbsolute(rel)) throw new Error('Refusing to use ' + what + ' inside the project (' + file + '). ' + (what === 'a session file' ? 'Keep sessions in ' + CONFIG_DIR + '.' : 'It could be committed.'))
  })
}

// Names that press a final confirm. Never clicked; the capture stops on the page before.
// "Yes" only at the start; the rest anywhere in the name, so "Accept and send" is refused too.
const FINAL_CONFIRM = /^\s*yes\b|\b(confirm|approve|send|resend|submit|delete|pay|save|publish|upload|agree|register|complete|invite|sign[- ]?out|log ?(?:out|off))\b/i
// Names of actions that usually open a confirmation page, but might act at
// once. Followed only when they open the next page without submitting: the
// write block stops them if they try.
const ACTION = /\b(accept|reject|refuse|grant|query|cancel|remove|withdraw|revoke|assign|unassign|allocate|transfer|archive|close|add|mark)\b/i
// The only names a guarded helper may submit a form with (once, with a permit)
const PERMIT = /^\s*(continue|next|search|find|apply( filters)?|clear( filters)?|filter|sort|show|view|go)\b/i
// Addresses that sign out, even by a plain link
const SIGN_OUT_PATH = /(^|[/_-])(sign|log)[-_]?(out|off)([/_.-]|$)/i

function loadManifest (OUT) { try { return JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8')) } catch (e) { return [] } }

function noSession (why, url) {
  return new Error(why + '\n\nSign in yourself and save a session (no password is stored):\n  ' + LOGIN + ' ' + withoutQuery(url) + '\nThen re-run this capture.')
}

async function open (opts) {
  opts = opts || {}
  const S = settings(opts.start)
  assertOutsideRepo(S.AUTH)
  if (!fs.existsSync(S.AUTH)) throw noSession('No saved session at ' + S.AUTH, S.START)
  const browser = await chromium.launch({ headless: opts.headless !== false })
  // Service workers are blocked: requests they handle would skip the route below
  const context = await browser.newContext({ storageState: S.AUTH, viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' })
  // WebSockets aren't routed, and some services send clicks over one: close them all
  if (typeof context.routeWebSocket === 'function') await context.routeWebSocket(/.*/, function (ws) { ws.close() })
  else { await browser.close(); throw new Error('This capture needs Playwright 1.48 or later, to block WebSockets. Run: npm install --save-dev playwright@latest') }

  // The write block. Every request that could change data is refused unless a
  // guarded helper has just issued a one-time permit for one form submit.
  let permits = 0
  const blocked = [] // form submits and sign-outs: these stop the flow
  const background = new Set() // blocked calls made by page scripts (analytics, live reload, keep-alive): reported, never sent
  let reported = 0
  await context.route('**/*', function (route) {
    const req = route.request()
    const method = req.method()
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      if (req.isNavigationRequest() && SIGN_OUT_PATH.test(new URL(req.url()).pathname)) {
        blocked.push('sign-out address ' + withoutQuery(req.url()))
        return route.abort('blockedbyclient')
      }
      return route.continue()
    }
    if (method === 'POST' && req.isNavigationRequest() && permits > 0) { permits--; return route.continue() }
    if (req.isNavigationRequest()) blocked.push(method + ' ' + withoutQuery(req.url()))
    else if (!background.has(new URL(req.url()).origin)) { background.add(new URL(req.url()).origin); console.log('  · blocked background ' + method + ' calls to ' + new URL(req.url()).origin + ' (nothing sent)') }
    return route.abort('blockedbyclient')
  })
  // Stop the flow as soon as anything was blocked, so a capture never carries on from an error page
  const checkBlocked = function () {
    if (blocked.length > reported) {
      const what = blocked.slice(reported).join(', ')
      reported = blocked.length
      throw new Error('Blocked ' + what + ': it could have changed data, so nothing was sent. The capture stops on the page before.')
    }
  }

  const page = await context.newPage()
  page.setDefaultTimeout(60000)
  page.setDefaultNavigationTimeout(120000)
  // Wait for the page, then up to 5 seconds of quiet: a page whose scripts
  // keep retrying a blocked call never goes fully quiet.
  const settle = async function () {
    await page.waitForLoadState('load')
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(function () {})
  }

  // Validate the session once: an expired one bounces to the identity provider or a sign-in path.
  await page.goto(S.START, { waitUntil: 'load' }); await settle()
  const landed = new URL(page.url())
  if (landed.hostname !== S.HOST || /sign[-_]?in|login/i.test(landed.pathname)) { await browser.close(); throw noSession('Session at ' + S.AUTH + ' has expired (landed on ' + landed.origin + landed.pathname + ').', S.START) }

  const MANIFEST = path.join(S.OUT, 'manifest.json')
  // Stay on the service: a path or an address on the same origin only
  const go = async function (u) {
    const to = new URL(u, S.ORIGIN)
    if (to.origin !== S.ORIGIN) throw new Error('Refused to open ' + to.origin + ': a capture stays on ' + S.ORIGIN + '.')
    await page.goto(to.href, { waitUntil: 'load' }); await settle()
    checkBlocked()
  }

  // flow is 'NN-journey' or 'NN-journey/NN-sub-journey'; steps are numbered within that folder
  const shot = async function (flow, name, note) {
    checkBlocked()
    if (!/^[\w-]+(\/[\w-]+)?$/.test(flow) || !/^[\w-]+$/.test(name)) throw new Error('Folder and step names may use letters, numbers, _ and - only: ' + flow + ', ' + name)
    const manifest = loadManifest(S.OUT) // re-read each time: other steps may have written to it
    const dir = path.join(S.OUT, flow); fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
    const n = String(manifest.filter(function (m) { return m.flow === flow }).length + 1).padStart(2, '0')
    const file = n + '-' + name + '.png'
    await page.evaluate(function () { window.scrollTo(0, 0) })
    await page.screenshot({ path: path.join(dir, file), fullPage: true })
    const h1 = (await page.locator('h1').first().innerText().catch(function () { return '' })).trim().replace(/\s+/g, ' ')
    manifest.push({ flow: flow, journey: flow.split('/')[0], sub: flow.split('/')[1] || '', file: file, url: withoutQuery(page.url()), title: await page.title(), h1: h1, note: note || '' })
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1))
    console.log('  📸 ' + flow + '/' + file + '  ← ' + h1)
  }

  // Run an action that navigates and wait for the NEW page. A bare waitForLoadState resolves against the old page.
  const nav = async function (action) { await Promise.all([page.waitForNavigation({ waitUntil: 'load' }).catch(function () {}), action()]); await settle() }
  // Click with a one-time permit for a single form submit; the permit never outlives the click
  const submitting = async function (action) {
    permits = 1
    try { await nav(action) } finally { permits = 0 }
    checkBlocked()
  }
  const following = async function (action) { await nav(action); checkBlocked() }

  // The name a person sees on the element that will actually be clicked
  const nameOf = async function (loc) {
    return (await loc.evaluate(function (el) { return el.getAttribute('aria-label') || el.innerText || el.value || el.textContent || '' })).trim().replace(/\s+/g, ' ')
  }
  const guard = function (name) { if (FINAL_CONFIRM.test(name)) throw new Error('Refused to press "' + name + '": it looks like a final confirm, and this skill never changes data. Capture the page before it instead.') }

  const dismissCookies = async function () {
    // Rejecting cookies may submit a form, so these exact names get a permit
    const r = page.getByRole('button', { name: /^Reject (analytics|additional) cookies$/ }).first()
    if (await r.isVisible().catch(function () { return false })) {
      await submitting(function () { return r.click() })
      const h = page.getByRole('button', { name: /^Hide (this )?(message|cookie message)$/i }).first()
      if (await h.isVisible().catch(function () { return false })) await submitting(function () { return h.click() })
    }
  }

  // GOV.UK-style list filters. On some services they are POSTed and stick in the session — always clear first.
  const clearFilters = async function (listUrl) {
    await go(listUrl)
    const btn = page.getByRole('button', { name: 'Clear filters', exact: true }); const lnk = page.getByRole('link', { name: 'Clear filters', exact: true })
    if (await btn.count()) await submitting(function () { return btn.first().click() }); else if (await lnk.count()) await following(function () { return lnk.first().click() })
  }
  const applyFilter = async function (listUrl, names) {
    await clearFilters(listUrl)
    for (const n of names) await page.locator('input[type=checkbox][name="' + n + '"]').check() // hidden false inputs may share the name
    await submitting(function () { return page.getByRole('button', { name: 'Apply filters', exact: true }).first().click() })
  }
  // Rows may be <button type=submit> styled as links and detail pages session-scoped, so click through rather than open URLs.
  const clickRow = async function (selector) {
    const loc = page.locator(selector || 'main form[method=post] button:not([name])').first()
    const label = await nameOf(loc)
    if (!label) throw new Error('Refused to click a row control with no name: it can\'t be checked.')
    guard(label)
    // A row link inside a table (often a POST button styled as a link) may submit once
    const inTable = await loc.evaluate(function (el) { return !!el.closest('table, .govuk-summary-list') })
    if (inTable && !ACTION.test(label)) await submitting(function () { return loc.click() })
    else await following(function () { return loc.click() })
  }
  const clickLink = async function (name) {
    guard(String(name))
    const loc = page.getByRole('link', { name: name }).first()
    guard(await nameOf(loc))
    await following(function () { return loc.click() })
  }
  // Buttons: checked by the name the flow asks for AND the name of the button actually clicked.
  // Only allow-listed names (Continue, Search ...) may submit, once; anything else may only open the next page.
  const clickButton = async function (name) {
    guard(String(name))
    const loc = page.getByRole('button', { name: name }).first()
    const label = await nameOf(loc)
    guard(label)
    if (PERMIT.test(label) && !ACTION.test(label)) await submitting(function () { return loc.click() })
    else await following(function () { return loc.click() })
  }
  // Submits the visible form with NOTHING filled in, to capture a validation error. Only use on forms known to validate — see SKILL.md.
  const submitEmpty = async function () {
    const h1 = (await page.locator('h1').first().innerText().catch(function () { return '' })).trim()
    if (/are you sure|confirm|check your answers|declaration/i.test(h1) || await page.getByRole('radio', { name: /^\s*yes\b/i }).count()) throw new Error('Refused to submit "' + h1 + '": it is a confirmation page, one step from changing data.')
    const form = page.locator('main form').filter({ has: page.locator('input:visible, textarea:visible, select:visible') }).first()
    if (!await form.count()) throw new Error('Refused to submit: no form with fields on this page.')
    const b = form.locator('button[type=submit], button:not([type]), input[type=submit]').last()
    const label = await nameOf(b)
    if (!label) throw new Error('Refused to submit with a button that has no name: it can\'t be checked.')
    guard(label)
    if (ACTION.test(label) || !PERMIT.test(label)) throw new Error('Refused to submit "' + label + '": only a form with a button like Continue can be submitted empty.')
    await b.scrollIntoViewIfNeeded()
    await submitting(function () { return b.click() })
  }

  const close = async function () { writePrivate(S.AUTH, JSON.stringify(await context.storageState())); await browser.close() }
  // Flows get the page without Playwright's own request, context and routing
  // tools, which could send a change past the write block
  const HIDDEN = ['request', 'context', 'route', 'unroute', 'unrouteAll', 'routeWebSocket', 'routeFromHAR']
  const safePage = new Proxy(page, {
    get: function (target, prop) {
      if (HIDDEN.includes(prop)) throw new Error('page.' + String(prop) + ' is not available in a capture: it could get round the write block.')
      const value = Reflect.get(target, prop)
      return typeof value === 'function' ? value.bind(target) : value
    }
  })
  return Object.assign({ page: safePage, go: go, shot: shot, nav: nav, dismissCookies: dismissCookies, clearFilters: clearFilters, applyFilter: applyFilter, clickRow: clickRow, clickLink: clickLink, clickButton: clickButton, submitEmpty: submitEmpty, close: close }, S)
}

module.exports = { requireFromProject: requireFromProject, writePrivate: writePrivate, withoutQuery: withoutQuery, projectRoot: projectRoot, open: open, settings: settings, loadManifest: loadManifest, assertOutsideRepo: assertOutsideRepo, CONFIG_DIR: CONFIG_DIR }
