/*
 * lib.js — shared helpers for capturing screens from a live (authenticated)
 * service using a session saved by login.js. Never handles credentials.
 *
 *   const { open } = require('./lib')
 *   const s = await open()            // throws with instructions if no valid session
 *   await s.go('/regulators/home'); await s.shot('01-home', 'home', 'note')
 *   await s.close()
 *
 * Env:
 *   LIVE_SERVICE_URL   base URL (default rwd-dev9 regulator home; only origin is used)
 *   LIVE_AUTH_STATE    session file (default ~/.config/live-service-screens/<host>.auth.json)
 *   LIVE_OUT_DIR       output folder (default ~/Desktop/<host>-screens)
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const { chromium } = require('playwright')

const START = process.env.LIVE_SERVICE_URL || 'https://rwd-dev9.azure.defra.cloud/regulators/home'
const ORIGIN = new URL(START).origin
const HOST = new URL(START).hostname
const AUTH = process.env.LIVE_AUTH_STATE || path.join(os.homedir(), '.config', 'live-service-screens', HOST.split('.')[0] + '.auth.json')
const OUT = process.env.LIVE_OUT_DIR || path.join(os.homedir(), 'Desktop', HOST.split('.')[0] + '-screens')
const MANIFEST = path.join(OUT, 'manifest.json')

function loadManifest () { try { return JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) } catch (e) { return [] } }

function noSession (why) {
  return new Error(why + '\n\nSign in yourself and save a session (no password is stored):\n  npm run live-login\nThen re-run this capture.')
}

async function open (opts) {
  opts = opts || {}
  if (!fs.existsSync(AUTH)) throw noSession('No saved session at ' + AUTH)
  const browser = await chromium.launch({ headless: opts.headless !== false })
  const context = await browser.newContext({ storageState: AUTH, viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  page.setDefaultTimeout(60000)
  page.setDefaultNavigationTimeout(120000)

  // Validate the session once: an expired one bounces to the identity provider.
  await page.goto(START, { waitUntil: 'networkidle' })
  if (new URL(page.url()).hostname !== HOST) { await browser.close(); throw noSession('Session at ' + AUTH + ' has expired (redirected to ' + new URL(page.url()).hostname + ').') }

  const manifest = loadManifest()
  const go = async function (u) { await page.goto(u.startsWith('http') ? u : ORIGIN + u, { waitUntil: 'networkidle' }) }

  const shot = async function (flow, name, note) {
    const dir = path.join(OUT, flow); fs.mkdirSync(dir, { recursive: true })
    const n = String(manifest.filter(function (m) { return m.flow === flow }).length + 1).padStart(2, '0')
    const file = n + '-' + name + '.png'
    await page.evaluate(function () { window.scrollTo(0, 0) })
    await page.screenshot({ path: path.join(dir, file), fullPage: true })
    const h1 = (await page.locator('h1').first().innerText().catch(function () { return '' })).trim().replace(/\s+/g, ' ')
    manifest.push({ flow: flow, file: file, url: page.url(), title: await page.title(), h1: h1, note: note || '' })
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1))
    console.log('  📸 ' + flow + '/' + file + '  ← ' + h1)
  }

  const dismissCookies = async function () {
    const r = page.locator('button:has-text("Reject analytics cookies")')
    if (await r.isVisible().catch(function () { return false })) { await r.click(); await page.waitForTimeout(400); const h = page.locator('button:has-text("Hide")'); if (await h.isVisible().catch(function () { return false })) await h.click() }
  }

  // List filters on this service are POSTed and stick in the session — always clear first.
  const clearFilters = async function (listUrl) {
    await go(listUrl)
    const btn = page.getByRole('button', { name: 'Clear filters' }); const lnk = page.getByRole('link', { name: 'Clear filters' })
    if (await btn.count()) { await btn.click(); await page.waitForLoadState('networkidle') } else if (await lnk.count()) { await lnk.click(); await page.waitForLoadState('networkidle') }
  }
  const applyFilter = async function (listUrl, names) {
    await clearFilters(listUrl)
    for (const n of names) await page.locator('input[type=checkbox][name="' + n + '"]').check() // hidden false inputs share the name
    await page.getByRole('button', { name: 'Apply filters' }).click(); await page.waitForLoadState('networkidle')
  }
  // Rows are <button type=submit> styled as links; detail pages are session-scoped, so click through.
  const clickRow = async function (selector) { await page.locator(selector || 'main form[method=post] button:not([name])').first().click(); await page.waitForLoadState('networkidle') }
  const clickLink = async function (name) { await page.getByRole('link', { name: name }).click(); await page.waitForLoadState('networkidle') }
  const clickButton = async function (name) { await page.getByRole('button', { name: name }).first().click(); await page.waitForLoadState('networkidle') }
  // Submits the visible form with NOTHING filled in, to capture a validation error. Only use on forms known to validate — see SKILL.md.
  const submitEmpty = async function () { const b = page.locator('main form button[type=submit], main button.govuk-button').last(); await b.scrollIntoViewIfNeeded(); await Promise.all([page.waitForLoadState('networkidle'), b.click()]) }

  const close = async function () { await context.storageState({ path: AUTH }); await browser.close() }
  return { browser: browser, context: context, page: page, go: go, shot: shot, dismissCookies: dismissCookies, clearFilters: clearFilters, applyFilter: applyFilter, clickRow: clickRow, clickLink: clickLink, clickButton: clickButton, submitEmpty: submitEmpty, close: close, ORIGIN: ORIGIN, OUT: OUT }
}

module.exports = { open: open, START: START, ORIGIN: ORIGIN, HOST: HOST, AUTH: AUTH, OUT: OUT, MANIFEST: MANIFEST, loadManifest: loadManifest }
