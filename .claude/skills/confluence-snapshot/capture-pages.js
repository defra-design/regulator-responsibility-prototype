#!/usr/bin/env node
/*
 * capture-pages.js — full-page PNG capture of the pages in a snapshot set
 * that a plain visit can reach. Routes that set up a persona or journey on
 * GET need nothing more.
 *
 * For interactive states (errors, success banners reached only through a
 * POST and redirect) write a Playwright scenario instead; see SKILL.md.
 *
 * Only captures the user's own prototype on this computer: the address must
 * be localhost or 127.0.0.1. Loads Playwright from the project, so run it
 * from the project root with the prototype running.
 *
 * Usage:
 *   node capture-pages.js <pages.json> <outDir>
 *
 * pages.json: [ { "name": "01-start", "url": "/apply/start" }, ... ]
 *   - url is a path (leading "/"); a query string is allowed.
 *
 * PROTOTYPE_URL   where the prototype is running (default http://localhost:3000)
 */
const path = require('path')
const fs = require('fs')

function fail (msg) { console.error('Error: ' + msg); process.exit(1) }

const ROOT = process.cwd()
function requireFromProject (name) {
  try { return require('module').createRequire(path.join(ROOT, 'package.json'))(name) } catch (e) {
    fail('Could not load ' + name + ' from the project root. Run this from the project root, and install it first with:\n  npm install --save-dev playwright@1 && npx playwright install chromium')
  }
}

const { BASE, ORIGIN } = require('./lib-local.js')(process.env.PROTOTYPE_URL)

const VIEWPORT = { width: 1280, height: 900 }
const SCALE = 2

const pagesPath = process.argv[2]
const outDir = process.argv[3]
if (!pagesPath || !outDir) fail('Usage: node capture-pages.js <pages.json> <outDir>')

let pages
try { pages = JSON.parse(fs.readFileSync(pagesPath, 'utf8')) } catch (e) { fail('could not read ' + pagesPath + ': ' + e.message) }
if (!Array.isArray(pages) || !pages.length) fail(pagesPath + ' must be a list of { "name", "url" }')
pages.forEach(function (p) {
  if (!p || typeof p.name !== 'string' || !/^[\w.'-]+$/.test(p.name)) fail('Each page needs a "name" of letters, numbers, dots, dashes, apostrophes or underscores: ' + JSON.stringify(p))
  if (typeof p.url !== 'string' || !p.url.startsWith('/') || p.url.startsWith('//')) fail('"url" must be a path starting with "/": ' + JSON.stringify(p))
})
require('./lib-local.js').outsideProject(outDir, 'the screenshots')
fs.mkdirSync(outDir, { recursive: true })

// Addresses are printed without their query or fragment, so nothing in one is shown
function shown (u) { return String(u).replace(/(https?:\/\/[^\s?#]+|^[^\s?#]*)[?#][^\s]*/g, '$1') }

const { chromium } = requireFromProject('playwright')

;(async () => {
  const browser = await chromium.launch({ headless: true })
  const ok = []
  const bad = []
  for (const p of pages) {
    const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: SCALE })
    const blocked = []
    await require('./lib-local.js').stayLocal(ctx, ORIGIN, function (o) { blocked.push(o) })
    const page = await ctx.newPage()
    try {
      const res = await page.goto(BASE + p.url, { waitUntil: 'load', timeout: 20000 })
      if (blocked.length) throw new Error('blocked')
      if (!res || res.status() !== 200) throw new Error('HTTP ' + (res ? res.status() : 'none'))
      if (new URL(page.url()).origin !== ORIGIN) throw new Error('The page is not on the prototype')
      await page.waitForTimeout(500)
      if (blocked.length || new URL(page.url()).origin !== ORIGIN) throw new Error('blocked')
      await page.screenshot({ path: path.join(outDir, p.name + '.png'), fullPage: true })
      ok.push(p.name)
    } catch (e) {
      // A stopped navigation makes the load throw first, so the reason wins
      const why = blocked.length ? 'Stopped a page leaving the prototype. It tried to reach: ' + blocked.join(', ') : shown(e.message.split('\n')[0])
      bad.push(p.name + ' (' + shown(p.url) + ': ' + why + ')')
    } finally {
      await ctx.close()
    }
  }
  await browser.close()
  console.log('Captured ' + ok.length + '/' + pages.length + ' to ' + outDir)
  ok.forEach(function (n) { console.log('  ✓ ' + n) })
  if (bad.length) { console.log('Failed:'); bad.forEach(function (n) { console.log('  ✗ ' + n) }) }
  process.exitCode = bad.length ? 1 : 0
})()
