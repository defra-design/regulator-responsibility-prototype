#!/usr/bin/env node

/**
 * Design iteration screenshot capture
 *
 * Reads manifest.json for iteration entries that have screenshot URLs
 * but no PNGs on disk yet, and captures them via Playwright.
 *
 * Usage:
 *
 *   Scan mode (reads manifest, captures missing screenshots):
 *     node scripts/changelog-screenshot.js
 *
 *   Direct mode (add a new iteration with screenshots):
 *     node scripts/changelog-screenshot.js "2026-04-10" "org-single-view" "Description here" "/v3/page1" "/v3/page2"
 *
 *   The direct mode creates the manifest entry, captures screenshots,
 *   and updates manifest.json automatically.
 *
 * Screenshots are saved into:
 *   app/views/v3/iterations/{iteration-id}/screenshots/
 *
 * Environment:
 *   PROTOTYPE_URL — base URL (default: http://localhost:3000)
 */

const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const SERVER_URL = process.env.PROTOTYPE_URL || 'http://localhost:3000'
const VIEWPORT_WIDTH = 1280
const VIEWPORT_HEIGHT = 720
const DEVICE_SCALE_FACTOR = 2
const MANIFEST_PATH = path.join(__dirname, '..', 'app', 'views', 'v3', 'iterations', 'manifest.json')
const ITERATIONS_DIR = path.join(__dirname, '..', 'app', 'views', 'v3', 'iterations')

function slugify (text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function loadManifest () {
  return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'))
}

function saveManifest (manifest) {
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n')
}

function screenshotDir (iterationId) {
  return path.join(ITERATIONS_DIR, iterationId, 'screenshots')
}

/**
 * Find iterations whose screenshots array is non-empty but
 * whose screenshot files don't exist on disk yet.
 */
function findMissing (manifest) {
  var needed = []
  var iterations = manifest.iterations || []
  for (var i = 0; i < iterations.length; i++) {
    var it = iterations[i]
    if (!it.screenshotUrls || it.screenshotUrls.length === 0) continue
    var dir = screenshotDir(it.id)
    var allExist = it.screenshots && it.screenshots.length === it.screenshotUrls.length
    if (!allExist) {
      needed.push(it)
    }
  }
  return needed
}

/**
 * Capture screenshots for an iteration entry.
 * Saves PNGs and returns the filenames.
 */
async function captureForIteration (browser, iteration) {
  var dir = screenshotDir(iteration.id)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }

  var urls = iteration.screenshotUrls || []
  var filenames = []
  var context = await browser.newContext({
    viewport: { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT },
    deviceScaleFactor: DEVICE_SCALE_FACTOR
  })

  for (var i = 0; i < urls.length; i++) {
    var url = urls[i]
    var filename = slugify(url.split('?')[0].replace(/^\/v3\//, '')) || 'page'
    if (urls.length > 1) filename = filename + '-' + (i + 1)
    filename = filename + '.png'

    var page = await context.newPage()
    try {
      await page.goto(SERVER_URL + url, { waitUntil: 'load', timeout: 15000 })
      await page.waitForTimeout(500)
      await page.screenshot({ path: path.join(dir, filename), fullPage: true })
      console.log('  saved ' + iteration.id + '/screenshots/' + filename)
      filenames.push(filename)
    } catch (err) {
      console.error('  FAILED ' + url + ': ' + err.message)
    } finally {
      await page.close()
    }
  }

  await context.close()
  return filenames
}

async function main () {
  var args = process.argv.slice(2)
  var manifest = loadManifest()

  if (args.length >= 4) {
    // Direct mode: date, slug, description, url [url...]
    var date = args[0]
    var slug = slugify(args[1])
    var description = args[2]
    var urls = args.slice(3)
    var id = date + '--' + slug

    // Check if entry already exists
    var existing = (manifest.iterations || []).find(function (it) { return it.id === id })
    if (!existing) {
      existing = {
        id: id,
        date: date,
        version: 'v3',
        title: args[1].replace(/-/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase() }),
        description: description,
        screenshotUrls: urls,
        screenshots: [],
        pages: []
      }
      manifest.iterations.push(existing)
      console.log('Added iteration: ' + id)
    } else {
      existing.screenshotUrls = urls
      console.log('Updated iteration: ' + id)
    }

    var browser = await chromium.launch({ headless: true })
    var filenames = await captureForIteration(browser, existing)
    existing.screenshots = filenames
    await browser.close()

    saveManifest(manifest)
    console.log('\nDone — ' + filenames.length + ' screenshot(s), manifest updated')
    return
  }

  // Scan mode: find entries with screenshotUrls but missing files
  console.log('Scanning manifest for missing screenshots...')
  var needed = findMissing(manifest)

  if (needed.length === 0) {
    console.log('Nothing to capture — all screenshots present.')
    return
  }

  console.log(needed.length + ' iteration(s) need screenshots')
  var browser = await chromium.launch({ headless: true })
  var totalCount = 0

  for (var i = 0; i < needed.length; i++) {
    var filenames = await captureForIteration(browser, needed[i])
    needed[i].screenshots = filenames
    totalCount += filenames.length
  }

  await browser.close()
  saveManifest(manifest)
  console.log('\nDone — ' + totalCount + ' screenshot(s), manifest updated')
}

main().catch(function (err) {
  console.error('Fatal: ' + err.message)
  process.exit(1)
})
