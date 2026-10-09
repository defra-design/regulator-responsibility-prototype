#!/usr/bin/env node
/*
 * capture-scenario.js — run hand-written screenshot scenarios against the
 * user's own prototype. It has the same guards as capture-pages.js: the
 * address must be localhost or 127.0.0.1. A page or form submission that
 * would leave it is stopped before it is sent; a redirect away is caught and
 * fails the scenario.
 *
 * Usage:
 *   node capture-scenario.js <scenarios.js> <outDir>
 *
 * scenarios.js exports a list of scenarios. Each runs in a fresh browser
 * context (a clean session) and gets a page already on the prototype's start
 * address, plus `shot(name)` to save a full-page PNG into outDir:
 *
 *   module.exports = [
 *     {
 *       name: 'empty-form-errors',
 *       run: async function ({ page, base, shot }) {
 *         await page.goto(base + '/apply/your-details')
 *         await Promise.all([page.waitForNavigation({ waitUntil: 'domcontentloaded' }), page.click('button[type=submit]')])
 *         await shot('02-your-details-errors')
 *       }
 *     }
 *   ]
 *
 * Loads Playwright from the project, so run it from the project root with
 * the prototype running. PROTOTYPE_URL: where it runs (default
 * http://localhost:3000).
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

const scenarioPath = process.argv[2]
const outDir = process.argv[3]
if (!scenarioPath || !outDir) fail('Usage: node capture-scenario.js <scenarios.js> <outDir>')
let scenarios
try { scenarios = require(path.resolve(scenarioPath)) } catch (e) { fail('Could not load ' + scenarioPath + ': ' + e.message.split('\n')[0]) }
if (!Array.isArray(scenarios) || !scenarios.length) fail(scenarioPath + ' must export a list of { name, run }')
scenarios.forEach(function (s) {
  if (!s || typeof s.name !== 'string' || !/^[\w.'-]+$/.test(s.name) || typeof s.run !== 'function') fail('Each scenario needs a "name" of letters, numbers, dots, dashes, apostrophes or underscores, and a "run" function')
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
  for (const s of scenarios) {
    const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: SCALE })
    const blocked = []
    await require('./lib-local.js').stayLocal(ctx, ORIGIN, function (o) { blocked.push(o) })
    const page = await ctx.newPage()
    const shots = []
    try {
      await page.goto(BASE + '/', { waitUntil: 'load', timeout: 20000 })
      await s.run({
        page: page,
        base: BASE,
        shot: async function (name) {
          if (typeof name !== 'string' || !/^[\w.'-]+$/.test(name)) throw new Error('Use only letters, numbers, dots, dashes, apostrophes or underscores in a screenshot name')
          if (blocked.length) throw new Error('blocked')
          if (new URL(page.url()).origin !== ORIGIN) throw new Error('The page is not on the prototype')
          await page.waitForTimeout(300)
          await page.screenshot({ path: path.join(outDir, name + '.png'), fullPage: true })
          shots.push(name)
        }
      })
      if (blocked.length) throw new Error('blocked')
      if (new URL(page.url()).origin !== ORIGIN) throw new Error('The page is not on the prototype')
      ok.push(s.name + (shots.length ? ' → ' + shots.join(', ') : ' (no screenshot taken)'))
    } catch (e) {
      // A stopped navigation makes the scenario throw first, so the reason wins
      const why = blocked.length ? 'Stopped a page leaving the prototype. It tried to reach: ' + blocked.join(', ') : shown(e.message.split('\n')[0])
      bad.push(s.name + ' (' + why + ')')
    } finally {
      await ctx.close()
    }
  }
  await browser.close()
  console.log('Ran ' + ok.length + ' of ' + scenarios.length + ' scenarios. Screenshots are in ' + outDir)
  ok.forEach(function (n) { console.log('  ✓ ' + n) })
  if (bad.length) { console.log('Failed:'); bad.forEach(function (n) { console.log('  ✗ ' + n) }) }
  process.exitCode = bad.length ? 1 : 0
})()
