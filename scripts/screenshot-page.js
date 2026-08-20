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
 *
 *   SCREENSHOT_WIDTH=800 node scripts/screenshot-page.js /v3/.../report
 *   # → captures at an 800px viewport rather than the 1280px default
 */

const path = require('path')
const fs = require('fs')
const os = require('os')
const { chromium } = require('playwright')

const SERVER_URL = process.env.PROTOTYPE_URL || 'http://localhost:3000'
// A change that only shows at one breakpoint cannot be captured at the default
// desktop width — before and after come out identical. SCREENSHOT_WIDTH sets
// the viewport instead, and passes through capture-change.js unchanged, so the
// same width can be used for both halves of a pair.
const VIEWPORT_WIDTH = Number(process.env.SCREENSHOT_WIDTH) || 1280
const VIEWPORT_HEIGHT = 900
// Retina by default, for dragging into a PR or a doc. capture-change.js drops
// this to 1 — before/after shots are committed to the repo and only need to be
// readable on screen, and scale 2 roughly quadruples the file size.
const DEVICE_SCALE_FACTOR = Number(process.env.SCREENSHOT_SCALE) || 2

function usage () {
  console.error('Usage: node scripts/screenshot-page.js <page-url> [output-path] [--selector=<css>|--section=<heading>]')
  console.error('Example: node scripts/screenshot-page.js /v3/certificates-of-compliance/main/certificate-details?orgId=100061')
  console.error('')
  console.error('By default the whole page is captured. To show only the part that')
  console.error('matters — a before/after pair of a full page is mostly unchanged')
  console.error('chrome — narrow it with one of:')
  console.error('  --selector=.v3-search-panel   crop to the first element matching a CSS selector')
  console.error('  --section="Current year"      crop to a heading and everything under it, down to')
  console.error('                                the next rule or heading. For GOV.UK pages, whose')
  console.error('                                sections are an <h2> and an <hr> with no wrapper.')
  process.exit(1)
}

const args = process.argv.slice(2)
const flags = args.filter(function (a) { return a.startsWith('--') })
const positional = args.filter(function (a) { return !a.startsWith('--') })

function flagValue (name) {
  const hit = flags.find(function (f) { return f.startsWith('--' + name + '=') })
  return hit ? hit.slice(name.length + 3) : null
}

const selector = flagValue('selector')
const section = flagValue('section')

const inputUrl = positional[0]
if (!inputUrl || !inputUrl.startsWith('/')) { usage() }

// Derive default output path from the URL's last path segment.
const [pathOnly] = inputUrl.split('?')
const parts = pathOnly.split('/').filter(Boolean)
const baseName = parts.length > 0 ? parts[parts.length - 1] : 'page'
const defaultOut = path.join(os.tmpdir(), baseName + '.png')
const outPath = positional[1] || defaultOut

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

    // A section clip is measured in the page: GOV.UK sections are a heading
    // followed by content and an <hr>, with no element wrapping them, so there
    // is nothing to hand to a selector. Walk from the heading to the next rule
    // or heading and union the boxes.
    let clip = null
    if (section) {
      clip = await page.evaluate(function (heading) {
        const headings = Array.from(document.querySelectorAll('h1, h2, h3'))
        const start = headings.find(function (h) {
          return h.textContent.trim().toLowerCase() === heading.trim().toLowerCase()
        })
        if (!start) return null

        let top = start.getBoundingClientRect().top + window.scrollY
        let bottom = start.getBoundingClientRect().bottom + window.scrollY
        let left = start.getBoundingClientRect().left + window.scrollX
        let right = start.getBoundingClientRect().right + window.scrollX

        let node = start.nextElementSibling
        while (node && !/^(HR|H2)$/.test(node.tagName)) {
          const r = node.getBoundingClientRect()
          if (r.height > 0) {
            bottom = Math.max(bottom, r.bottom + window.scrollY)
            left = Math.min(left, r.left + window.scrollX)
            right = Math.max(right, r.right + window.scrollX)
          }
          node = node.nextElementSibling
        }
        const pad = 12
        return {
          x: Math.max(0, left - pad),
          y: Math.max(0, top - pad),
          width: (right - left) + pad * 2,
          height: (bottom - top) + pad * 2
        }
      }, section)

      if (!clip) {
        console.error('No heading matching --section="' + section + '" on this page.')
        process.exit(1)
      }
    }

    if (selector) {
      const target = page.locator(selector).first()
      if (await target.count() === 0) {
        console.error('No element matching --selector="' + selector + '" on this page.')
        process.exit(1)
      }
      await target.screenshot({ path: outPath })
    } else if (clip) {
      // fullPage as well as clip: the clip is in page coordinates, and without
      // it anything below the fold is outside the shot and the capture fails.
      await page.screenshot({ path: outPath, clip: clip, fullPage: true })
    } else {
      await page.screenshot({ path: outPath, fullPage: true })
    }
    console.log('Wrote', outPath)
  } catch (err) {
    console.error('Capture failed:', err.message)
    console.error('Is the dev server running at', SERVER_URL + '?')
    process.exit(1)
  } finally {
    await browser.close()
  }
})()
