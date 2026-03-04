#!/usr/bin/env node

/**
 * Journey screenshot capture script for GOV.UK Prototype Kit
 *
 * Parses journey definitions from docs/USER-JOURNEYS.md and uses Playwright
 * to follow multi-step user flows, capturing screenshots at specified points.
 *
 * Each journey gets a fresh browser context (clean session) so role selection
 * and session state build up naturally through the prototype's own form handling.
 *
 * Usage:
 *   node scripts/journey-screenshot.js [journey-id]
 *
 * Examples:
 *   node scripts/journey-screenshot.js caseworker-queue-processing
 *   node scripts/journey-screenshot.js                              # Run all journeys
 *
 * Environment variables:
 *   PROTOTYPE_URL  — Base URL (default: http://localhost:3000)
 */

const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

// Configuration — matches existing screenshot.js settings
const SERVER_URL = process.env.PROTOTYPE_URL || 'http://localhost:3000'
const VIEWPORT_WIDTH = 1280
const VIEWPORT_HEIGHT = 720
const DEVICE_SCALE_FACTOR = 2
const DEFAULT_WAIT = 500

const journeyFile = path.join(__dirname, '..', 'docs', 'USER-JOURNEYS.md')
const outputDir = path.join(__dirname, '..', 'docs', 'screenshots')

// ── Parse journey definitions from markdown ───────────

function parseJourneys (markdown) {
  const journeys = []
  const sections = markdown.split(/^## Journey: /m).slice(1)

  for (const section of sections) {
    const lines = section.split('\n')
    const title = lines[0].trim()

    // Parse metadata (key: value lines after title, skipping blank lines)
    const meta = {}
    let i = 1
    // Skip blank lines between title and metadata
    while (i < lines.length && lines[i].trim() === '') {
      i++
    }
    while (i < lines.length) {
      const metaMatch = lines[i].match(/^- (\w+):\s*(.+)$/)
      if (metaMatch) {
        meta[metaMatch[1]] = metaMatch[2].trim()
        i++
      } else {
        break
      }
    }

    // Parse steps table
    const steps = []
    let inTable = false
    let headerParsed = false

    for (; i < lines.length; i++) {
      const line = lines[i].trim()

      // Detect table start (header row)
      if (line.startsWith('| #') || line.startsWith('| `#`')) {
        inTable = true
        headerParsed = false
        continue
      }

      // Skip separator row
      if (inTable && (line.startsWith('|---') || line.startsWith('| ---'))) {
        headerParsed = true
        continue
      }

      // Parse data rows — use raw split (index 0 is empty before first |)
      // so columns are at indices 1-6: #, action, target, data, screenshot, wait
      if (inTable && headerParsed && line.startsWith('|')) {
        const cells = line.split('|').map(c => c.trim())
        if (cells.length >= 6) {
          const step = {
            num: parseInt(cells[1], 10),
            action: cells[2] || '',
            target: cleanCell(cells[3] || ''),
            data: cleanCell(cells[4] || ''),
            screenshot: cleanCell(cells[5] || ''),
            wait: parseInt(cells[6], 10) || 0
          }
          if (!isNaN(step.num)) {
            steps.push(step)
          }
        }
      }

      // Stop at next section
      if (line.startsWith('## ') || line === '---') {
        break
      }
    }

    if (meta.id) {
      journeys.push({
        id: meta.id,
        title: title,
        role: meta.role || '',
        team: meta.team || '',
        description: meta.description || '',
        steps: steps
      })
    }
  }

  return journeys
}

/**
 * Remove backticks and trim whitespace from a table cell value.
 */
function cleanCell (value) {
  return value.replace(/`/g, '').trim()
}

// ── Execute a single journey ──────────────────────────

async function executeJourney (journey, browser) {
  const journeyDir = path.join(outputDir, journey.id)
  if (!fs.existsSync(journeyDir)) {
    fs.mkdirSync(journeyDir, { recursive: true })
  }

  console.log(`\nJourney: ${journey.title}`)
  console.log(`  ID: ${journey.id}`)
  console.log(`  Role: ${journey.role} | Team: ${journey.team}`)
  console.log(`  Steps: ${journey.steps.length}`)
  console.log()

  // Fresh browser context per journey (clean session)
  const context = await browser.newContext({
    viewport: { width: VIEWPORT_WIDTH, height: VIEWPORT_HEIGHT },
    deviceScaleFactor: DEVICE_SCALE_FACTOR
  })
  const page = await context.newPage()

  let screenshotCount = 0
  let errorCount = 0

  for (const step of journey.steps) {
    const prefix = `  [${step.num}]`

    try {
      switch (step.action) {
        case 'goto':
          console.log(`${prefix} goto ${step.target}`)
          await page.goto(`${SERVER_URL}${step.target}`, {
            waitUntil: 'load',
            timeout: 15000
          })
          break

        case 'select':
          console.log(`${prefix} select ${step.target}`)
          if (step.target.startsWith('[') || step.target.startsWith('.') || step.target.startsWith('#')) {
            // CSS selector
            await page.click(step.target)
          } else {
            // Label text
            await page.getByLabel(step.target).check()
          }
          break

        case 'click':
          console.log(`${prefix} click ${step.target}`)
          if (step.target.startsWith('[') || step.target.startsWith('.') || step.target.startsWith('#') || step.target.startsWith('a[')) {
            // CSS selector — use first match
            await page.locator(step.target).first().click()
          } else {
            // Button or link text — try role first, then text content
            const buttonOrLink = page.getByRole('button', { name: step.target }).or(
              page.getByRole('link', { name: step.target })
            )
            await buttonOrLink.first().click()
          }
          // Wait for navigation if the click triggers one
          await page.waitForLoadState('load', { timeout: 10000 }).catch(() => {})
          break

        case 'fill':
          console.log(`${prefix} fill ${step.target} = "${step.data}"`)
          if (step.target.startsWith('[') || step.target.startsWith('#')) {
            await page.fill(step.target, step.data)
          } else {
            await page.getByLabel(step.target).fill(step.data)
          }
          break

        case 'submit':
          console.log(`${prefix} submit form`)
          if (step.target) {
            await page.locator(step.target).evaluate(form => form.submit())
          } else {
            await page.locator('form').first().evaluate(form => form.submit())
          }
          await page.waitForLoadState('load', { timeout: 10000 })
          break

        case 'screenshot':
          // Screenshot-only step (capture without interaction)
          console.log(`${prefix} screenshot (capture only)`)
          break

        case 'wait':
          console.log(`${prefix} wait ${step.wait || DEFAULT_WAIT}ms`)
          await page.waitForTimeout(step.wait || DEFAULT_WAIT)
          break

        default:
          console.log(`${prefix} unknown action: ${step.action}`)
      }

      // Wait after action
      const waitTime = step.wait || DEFAULT_WAIT
      if (step.action !== 'wait') {
        await page.waitForTimeout(waitTime)
      }

      // Capture screenshot if specified
      if (step.screenshot) {
        const filename = `${String(step.num).padStart(2, '0')}-${step.screenshot}.png`
        const filepath = path.join(journeyDir, filename)
        await page.screenshot({ path: filepath, fullPage: true })
        console.log(`${prefix} -> saved: ${filename}`)
        screenshotCount++
      }
    } catch (err) {
      console.error(`${prefix} ERROR: ${err.message}`)
      errorCount++

      // Try to capture an error screenshot
      try {
        const errFilename = `${String(step.num).padStart(2, '0')}-ERROR.png`
        await page.screenshot({ path: path.join(journeyDir, errFilename), fullPage: true })
        console.log(`${prefix} -> error screenshot saved: ${errFilename}`)
      } catch (screenshotErr) {
        // Ignore screenshot errors
      }
    }
  }

  await page.close()
  await context.close()

  return { screenshotCount, errorCount }
}

// ── Main ──────────────────────────────────────────────

async function main () {
  const journeyId = process.argv[2]

  console.log('\nJourney screenshot capture')
  console.log('='.repeat(50))
  console.log(`Server: ${SERVER_URL}`)
  console.log(`Output: ${outputDir}`)

  // Parse journey definitions
  if (!fs.existsSync(journeyFile)) {
    console.error(`\nJourney file not found: ${journeyFile}`)
    console.error('Create docs/USER-JOURNEYS.md with journey definitions first.')
    process.exit(1)
  }

  const markdown = fs.readFileSync(journeyFile, 'utf8')
  const allJourneys = parseJourneys(markdown)
  console.log(`Found ${allJourneys.length} journey definitions\n`)

  if (allJourneys.length === 0) {
    console.error('No journeys found. Check the format in docs/USER-JOURNEYS.md')
    process.exit(1)
  }

  // Filter to requested journey
  let journeys = allJourneys
  if (journeyId) {
    journeys = allJourneys.filter(j => j.id === journeyId)
    if (journeys.length === 0) {
      console.error(`Journey not found: ${journeyId}`)
      console.error(`Available journeys: ${allJourneys.map(j => j.id).join(', ')}`)
      process.exit(1)
    }
  }

  // Check server is reachable
  try {
    const http = require('http')
    await new Promise((resolve, reject) => {
      const req = http.get(SERVER_URL, res => {
        res.resume()
        resolve()
      })
      req.on('error', reject)
      req.setTimeout(5000, () => {
        req.destroy()
        reject(new Error('timeout'))
      })
    })
  } catch (err) {
    console.error(`\nCannot reach prototype server at ${SERVER_URL}`)
    console.error('Start the prototype with: npm run dev')
    process.exit(1)
  }

  // Ensure output directory exists
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true })
  }

  // Launch browser
  console.log('Launching browser...')
  const browser = await chromium.launch({ headless: true })

  let totalScreenshots = 0
  let totalErrors = 0

  for (const journey of journeys) {
    const result = await executeJourney(journey, browser)
    totalScreenshots += result.screenshotCount
    totalErrors += result.errorCount
  }

  await browser.close()

  // Summary
  console.log('\n' + '='.repeat(50))
  console.log('Summary')
  console.log('='.repeat(50))
  console.log(`Journeys run: ${journeys.length}`)
  console.log(`Screenshots captured: ${totalScreenshots}`)
  console.log(`Errors: ${totalErrors}`)
  console.log(`Output: ${outputDir}`)
  console.log('='.repeat(50) + '\n')

  if (totalErrors > 0) {
    process.exit(1)
  }
}

main().catch(err => {
  console.error('\nFatal error:', err)
  process.exit(1)
})
