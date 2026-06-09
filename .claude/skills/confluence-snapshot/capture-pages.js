#!/usr/bin/env node
/*
 * capture-pages.js — batch full-page PNG capture for the GET-renderable pages
 * in a Confluence snapshot set. For pages that need a journey/persona context,
 * those routes apply it themselves on GET, so a plain navigation is enough.
 *
 * For INTERACTIVE states (errors, success banners reached only via POST →
 * redirect) write a bespoke Playwright scenario instead — see SKILL.md and the
 * team-lead example pattern. This script is for the simple GET cases.
 *
 * Zero arguments needed beyond a pages JSON + output dir. Requires the dev
 * server running and playwright resolvable (run from repo root, or set
 * NODE_PATH=<repo>/node_modules).
 *
 * Usage:
 *   node capture-pages.js <pages.json> <outDir>
 *
 * pages.json: [ { "name": "01-list", "url": "/v3/.../certificates" }, ... ]
 *   - url is a path (leading "/"); query strings allowed.
 */
const path = require('path')
const fs = require('fs')
const { chromium } = require('playwright')

const BASE = process.env.PROTOTYPE_URL || 'http://localhost:3000'
const VIEWPORT = { width: 1280, height: 900 }
const SCALE = 2

const pagesPath = process.argv[2]
const outDir = process.argv[3]
if (!pagesPath || !outDir) {
  console.error('Usage: node capture-pages.js <pages.json> <outDir>')
  process.exit(1)
}
const pages = JSON.parse(fs.readFileSync(pagesPath, 'utf8'))
fs.mkdirSync(outDir, { recursive: true })

;(async () => {
  const browser = await chromium.launch({ headless: true })
  const ok = [], bad = []
  for (const p of pages) {
    const ctx = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: SCALE })
    const page = await ctx.newPage()
    try {
      const res = await page.goto(BASE + p.url, { waitUntil: 'load', timeout: 20000 })
      if (!res || res.status() !== 200) throw new Error('HTTP ' + (res ? res.status() : 'none'))
      await page.waitForTimeout(500)
      await page.screenshot({ path: path.join(outDir, p.name + '.png'), fullPage: true })
      ok.push(p.name)
    } catch (e) {
      bad.push(p.name + ' (' + p.url + ' → ' + e.message + ')')
    } finally {
      await ctx.close()
    }
  }
  await browser.close()
  console.log('Captured ' + ok.length + '/' + pages.length + ' to ' + outDir)
  ok.forEach(function (n) { console.log('  ✓ ' + n) })
  if (bad.length) { console.log('Failed:'); bad.forEach(function (n) { console.log('  ✗ ' + n) }) }
})()
