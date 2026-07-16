#!/usr/bin/env node
/*
 * Capture a single-page PNG screenshot of the local prototype.
 *
 * Why: when raising a PR for a feature change, the team wants a quick
 * visual record they can drop into the PR description. This script
 * outputs to /tmp/ by default so screenshots stay out of the repo —
 * GitHub uploads the PNG to user-images.githubusercontent.com when you
 * drag it into a PR body, which gives a stable shareable URL.
 *
 * Sibling to scripts/screenshot.js (which bulk-captures every page in a
 * version folder) and scripts/capture-change.js (which wraps this to save
 * before/after pairs for a change record).
 *
 * Usage:
 *   npm run dev                                   # dev server must be running
 *   node scripts/screenshot-page.js <page-url> [output-path]
 *
 * Examples:
 *   node scripts/screenshot-page.js /v3/certificates-of-compliance/main/certificate-details?orgId=100061
 *   # → writes /tmp/certificate-details.png
 *
 *   node scripts/screenshot-page.js /v3/.../certificates ./before.png
 *   # → writes ./before.png
 */

const path = require('path')
const fs = require('fs')
const os = require('os')
const { chromium } = require('playwright')

const SERVER_URL = process.env.PROTOTYPE_URL || 'http://localhost:3000'
const VIEWPORT_WIDTH = 1280
const VIEWPORT_HEIGHT = 900
// Retina by default, for dragging into a PR or a doc. capture-change.js drops
// this to 1 — before/after shots are committed to the repo and only need to be
// readable on screen, and scale 2 roughly quadruples the file size.
const DEVICE_SCALE_FACTOR = Number(process.env.SCREENSHOT_SCALE) || 2

function usage () {
  console.error('Usage: node scripts/screenshot-page.js <page-url> [output-path]')
  console.error('Example: node scripts/screenshot-page.js /v3/certificates-of-compliance/main/certificate-details?orgId=100061')
  process.exit(1)
}

const inputUrl = process.argv[2]
if (!inputUrl || !inputUrl.startsWith('/')) { usage() }

// Derive default output path from the URL's last path segment.
const [pathOnly] = inputUrl.split('?')
const parts = pathOnly.split('/').filter(Boolean)
const baseName = parts.length > 0 ? parts[parts.length - 1] : 'page'
const defaultOut = path.join(os.tmpdir(), baseName + '.png')
const outPath = process.argv[3] || defaultOut

;(async () => {
  const url = SERVER_URL + inputUrl
  console.log('Capturing', url)

  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    viewport: { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT },
    deviceScaleFactor: DEVICE_SCALE_FACTOR
  })
  const page = await context.newPage()

  try {
    const response = await page.goto(url, { waitUntil: 'load', timeout: 15000 })
    if (!response || response.status() !== 200) {
      console.error('Unexpected status:', response ? response.status() : 'no response')
      process.exit(1)
    }
    // Brief settle for any client-side rendering (GOV.UK Tabs, MoJ sortable, etc).
    await page.waitForTimeout(500)

    fs.mkdirSync(path.dirname(outPath), { recursive: true })
    await page.screenshot({ path: outPath, fullPage: true })
    console.log('Wrote', outPath)
  } catch (err) {
    console.error('Capture failed:', err.message)
    console.error('Is the dev server running at', SERVER_URL + '?')
    process.exit(1)
  } finally {
    await browser.close()
  }
})()
