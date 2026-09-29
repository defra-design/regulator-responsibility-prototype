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
 *   LIVE_OUT_DIR       output folder (default ~/Desktop/<site>-screens)
 *
 * Safety (see SKILL.md "The data rule" and "The credential rule"):
 *   - the session file must sit outside the current working directory (the repo)
 *   - clickButton/clickLink refuse final-confirm names (Yes, Confirm, Delete, Send, Submit, Save ...)
 *   - submitEmpty refuses on a confirmation page ("Are you sure", or a Yes radio)
 * These are a safety net, not permission: flow files must still never reach for a final confirm.
 */
const fs = require('fs')
const path = require('path')
const os = require('os')

// Load a package (playwright) from the project being worked in, not from
// wherever this skill is installed: a plugin lives outside the project.
function requireFromProject (name) {
  let dir = process.cwd()
  for (;;) {
    if (fs.existsSync(path.join(dir, 'package.json'))) break
    const up = path.dirname(dir)
    if (up === dir) { dir = process.cwd(); break }
    dir = up
  }
  return require('module').createRequire(path.join(dir, 'package.json'))(name)
}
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
  const short = HOST.split('.')[0]
  return {
    START: url,
    ORIGIN: new URL(url).origin,
    HOST: HOST,
    AUTH: process.env.LIVE_AUTH_STATE || path.join(CONFIG_DIR, short + '.auth.json'),
    OUT: process.env.LIVE_OUT_DIR || path.join(os.homedir(), 'Desktop', short + '-screens')
  }
}

// Never keep a session inside the working directory: it is a bearer credential and could be committed.
function assertOutsideRepo (file) {
  const rel = path.relative(process.cwd(), path.resolve(file))
  if (!rel.startsWith('..') && !path.isAbsolute(rel)) throw new Error('Refusing to use a session file inside the working directory (' + file + '). Keep sessions in ' + CONFIG_DIR + '.')
}

// Button and link names that press a final confirm. Refused outright; the capture stops on the page before.
const FINAL_CONFIRM = /^\s*(yes\b|confirm|delete|send\b|send invitation|submit|save\b|save and|approve|pay\b|sign out)/i

function loadManifest (OUT) { try { return JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8')) } catch (e) { return [] } }

function noSession (why, url) {
  return new Error(why + '\n\nSign in yourself and save a session (no password is stored):\n  ' + LOGIN + ' ' + url + '\nThen re-run this capture.')
}

async function open (opts) {
  opts = opts || {}
  const S = settings(opts.start)
  assertOutsideRepo(S.AUTH)
  if (!fs.existsSync(S.AUTH)) throw noSession('No saved session at ' + S.AUTH, S.START)
  const browser = await chromium.launch({ headless: opts.headless !== false })
  const context = await browser.newContext({ storageState: S.AUTH, viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  page.setDefaultTimeout(60000)
  page.setDefaultNavigationTimeout(120000)

  // Validate the session once: an expired one bounces to the identity provider or a sign-in path.
  await page.goto(S.START, { waitUntil: 'networkidle' })
  const landed = new URL(page.url())
  if (landed.hostname !== S.HOST || /sign[-_]?in|login/i.test(landed.pathname)) { await browser.close(); throw noSession('Session at ' + S.AUTH + ' has expired (landed on ' + landed.origin + landed.pathname + ').', S.START) }

  const MANIFEST = path.join(S.OUT, 'manifest.json')
  const go = async function (u) { await page.goto(u.startsWith('http') ? u : S.ORIGIN + u, { waitUntil: 'networkidle' }) }

  // flow is 'NN-journey' or 'NN-journey/NN-sub-journey'; steps are numbered within that folder
  const shot = async function (flow, name, note) {
    const manifest = loadManifest(S.OUT) // re-read each time: other steps may have written to it
    const dir = path.join(S.OUT, flow); fs.mkdirSync(dir, { recursive: true })
    const n = String(manifest.filter(function (m) { return m.flow === flow }).length + 1).padStart(2, '0')
    const file = n + '-' + name + '.png'
    await page.evaluate(function () { window.scrollTo(0, 0) })
    await page.screenshot({ path: path.join(dir, file), fullPage: true })
    const h1 = (await page.locator('h1').first().innerText().catch(function () { return '' })).trim().replace(/\s+/g, ' ')
    manifest.push({ flow: flow, journey: flow.split('/')[0], sub: flow.split('/')[1] || '', file: file, url: page.url(), title: await page.title(), h1: h1, note: note || '' })
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1))
    console.log('  📸 ' + flow + '/' + file + '  ← ' + h1)
  }

  // Run an action that navigates and wait for the NEW page. A bare waitForLoadState resolves against the old page.
  const nav = async function (action) { await Promise.all([page.waitForNavigation({ waitUntil: 'networkidle' }).catch(function () {}), action()]); await page.waitForLoadState('networkidle') }
  const dismissCookies = async function () {
    const r = page.locator('button:has-text("Reject analytics cookies"), button:has-text("Reject additional cookies")').first()
    if (await r.isVisible().catch(function () { return false })) { await r.click(); await page.waitForTimeout(400); const h = page.locator('button:has-text("Hide")').first(); if (await h.isVisible().catch(function () { return false })) await h.click() }
  }

  // GOV.UK-style list filters. On some services they are POSTed and stick in the session — always clear first.
  const clearFilters = async function (listUrl) {
    await go(listUrl)
    const btn = page.getByRole('button', { name: 'Clear filters' }); const lnk = page.getByRole('link', { name: 'Clear filters' })
    if (await btn.count()) await nav(function () { return btn.click() }); else if (await lnk.count()) await nav(function () { return lnk.click() })
  }
  const applyFilter = async function (listUrl, names) {
    await clearFilters(listUrl)
    for (const n of names) await page.locator('input[type=checkbox][name="' + n + '"]').check() // hidden false inputs may share the name
    await nav(function () { return page.getByRole('button', { name: 'Apply filters' }).click() })
  }
  // Rows may be <button type=submit> styled as links and detail pages session-scoped, so click through rather than open URLs.
  const clickRow = async function (selector) { await nav(function () { return page.locator(selector || 'main form[method=post] button:not([name])').first().click() }) }
  const guard = function (name) { if (FINAL_CONFIRM.test(name)) throw new Error('Refused to press "' + name + '": it looks like a final confirm, and this skill never changes data. Capture the page before it instead.') }
  const clickLink = async function (name) { guard(name); await nav(function () { return page.getByRole('link', { name: name }).click() }) }
  const clickButton = async function (name) { guard(name); await nav(function () { return page.getByRole('button', { name: name }).first().click() }) }
  // Submits the visible form with NOTHING filled in, to capture a validation error. Only use on forms known to validate — see SKILL.md.
  const submitEmpty = async function () {
    const h1 = await page.locator('h1').first().innerText().catch(function () { return '' })
    if (/are you sure/i.test(h1) || await page.getByRole('radio', { name: /^yes$/i }).count()) throw new Error('Refused to submit "' + h1.trim() + '": it is a confirmation page, one step from changing data.')
    const b = page.locator('main form button[type=submit], main button.govuk-button').last(); await b.scrollIntoViewIfNeeded(); const label = (await b.innerText().catch(function () { return '' })).trim(); guard(label); await nav(function () { return b.click() })
  }

  const close = async function () { await context.storageState({ path: S.AUTH }); await browser.close() }
  return Object.assign({ browser: browser, context: context, page: page, go: go, shot: shot, nav: nav, dismissCookies: dismissCookies, clearFilters: clearFilters, applyFilter: applyFilter, clickRow: clickRow, clickLink: clickLink, clickButton: clickButton, submitEmpty: submitEmpty, close: close }, S)
}

module.exports = { requireFromProject: requireFromProject, open: open, settings: settings, loadManifest: loadManifest, assertOutsideRepo: assertOutsideRepo, CONFIG_DIR: CONFIG_DIR }
