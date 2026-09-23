#!/usr/bin/env node
/*
 * Run axe-core against pages of the local prototype and report WCAG 2.2 AA
 * violations.
 *
 * Why: public sector services must meet WCAG 2.2 AA (Public Sector Bodies
 * (Websites and Mobile Applications) (No. 2) Accessibility Regulations 2018),
 * and GDS's own monitoring team uses axe as the automated half of a detailed
 * test. Automated testing finds roughly a third of accessibility issues, so
 * this script is the floor, not the ceiling — the manual keyboard, zoom and
 * semantics checks in the accessibility-review skill are the other half.
 *
 * Sibling to scripts/screenshot-page.js — same Playwright setup, same
 * expectation that `npm run dev` is already running.
 *
 * Usage:
 *   npm run dev                                   # dev server must be running
 *   node scripts/a11y-check.js <page-url> [<page-url>...] [flags]
 *
 * Examples:
 *   node scripts/a11y-check.js /v3/certificates-of-compliance/main/certificates
 *
 *   # A whole journey in one browser context, so session state carries over
 *   # from page to page exactly as it does for a real user.
 *   node scripts/a11y-check.js /v3/.../certificates /v3/.../certificate-details?orgId=100061
 *
 *   # Ignore the shared Defra chrome and test only the page's own content.
 *   node scripts/a11y-check.js /v3/.../certificates --include=#main-content
 *
 *   # Machine-readable output for an audit artefact.
 *   node scripts/a11y-check.js /v3/.../certificates --json=/tmp/a11y.json
 *
 * Flags:
 *   --include=<css>     only analyse inside this selector (repeatable)
 *   --exclude=<css>     skip this selector (repeatable)
 *   --best-practice     also report axe's best-practice rules (not WCAG failures)
 *   --width=<px>        viewport width, default 1280. Use 320 to check reflow.
 *   --json=<path>       write the full axe results to a file
 *   --no-fail           always exit 0, even when there are violations
 */

const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')
const { AxeBuilder } = require('@axe-core/playwright')

const SERVER_URL = process.env.PROTOTYPE_URL || 'http://localhost:3000'

// The tag set that adds up to WCAG 2.2 level AA. axe groups rules by the
// version that introduced the criterion, so all five are needed — dropping
// wcag21aa alone loses reflow, non-text contrast and text spacing.
const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

const IMPACT_ORDER = ['critical', 'serious', 'moderate', 'minor']

function usage () {
  console.error('Usage: node scripts/a11y-check.js <page-url> [<page-url>...] [flags]')
  console.error('')
  console.error('  --include=<css>    only analyse inside this selector (repeatable)')
  console.error('  --exclude=<css>    skip this selector (repeatable)')
  console.error('  --best-practice    also report axe best-practice rules')
  console.error('  --width=<px>       viewport width, default 1280 (use 320 for reflow)')
  console.error('  --json=<path>      write full results to a file')
  console.error('  --no-fail          always exit 0')
  console.error('')
  console.error('Page URLs start with a slash. The dev server must be running.')
  process.exit(1)
}

const args = process.argv.slice(2)
const flags = args.filter(function (a) { return a.startsWith('--') })
const urls = args.filter(function (a) { return !a.startsWith('--') })

function flagValues (name) {
  return flags
    .filter(function (f) { return f.startsWith('--' + name + '=') })
    .map(function (f) { return f.slice(name.length + 3) })
}

function flagValue (name) {
  const all = flagValues(name)
  return all.length > 0 ? all[0] : null
}

function hasFlag (name) {
  return flags.indexOf('--' + name) !== -1
}

if (urls.length === 0 || !urls.every(function (u) { return u.startsWith('/') })) { usage() }

const includes = flagValues('include')
const excludes = flagValues('exclude')
const jsonPath = flagValue('json')
const viewportWidth = Number(flagValue('width')) || 1280
const tags = hasFlag('best-practice') ? WCAG_AA_TAGS.concat(['best-practice']) : WCAG_AA_TAGS

function byImpact (a, b) {
  const ai = IMPACT_ORDER.indexOf(a.impact)
  const bi = IMPACT_ORDER.indexOf(b.impact)
  return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi)
}

// axe reports the criterion as a tag like "wcag143". Turn it back into the
// number a reviewer can look up, because the rule id alone ("color-contrast")
// does not tell you which success criterion failed.
function criteriaFor (violation) {
  return violation.tags
    .filter(function (t) { return /^wcag\d{3,4}$/.test(t) })
    .map(function (t) { return t.replace('wcag', '').split('').join('.') })
}

;(async () => {
  const browser = await chromium.launch({ headless: true })
  // One context for every URL: a journey's later pages often depend on session
  // state set by its earlier ones, and a fresh context would land on an empty
  // or redirected page and report a clean bill of health for the wrong screen.
  const context = await browser.newContext({ viewport: { width: viewportWidth, height: 900 } })
  const page = await context.newPage()

  const all = []
  let totalViolations = 0
  let failedToLoad = 0

  try {
    for (const inputUrl of urls) {
      const url = SERVER_URL + inputUrl
      console.log('\n─'.repeat(1) + ' ' + inputUrl)

      const response = await page.goto(url, { waitUntil: 'load', timeout: 15000 })
      if (!response || response.status() !== 200) {
        console.error('  Could not load (status ' + (response ? response.status() : 'none') + ') — skipped')
        failedToLoad++
        continue
      }
      // Brief settle for client-side components (GOV.UK Tabs, MoJ sortable
      // tables, multi-select) — their ARIA state is added by JavaScript.
      await page.waitForTimeout(500)

      let builder = new AxeBuilder({ page }).withTags(tags)
      includes.forEach(function (sel) { builder = builder.include(sel) })
      excludes.forEach(function (sel) { builder = builder.exclude(sel) })

      const results = await builder.analyze()
      all.push({ url: inputUrl, results: results })

      const violations = results.violations.slice().sort(byImpact)
      totalViolations += violations.length

      if (violations.length === 0) {
        console.log('  No automated violations (' + results.passes.length + ' checks passed)')
      }

      violations.forEach(function (v) {
        const criteria = criteriaFor(v)
        console.log('')
        console.log('  [' + (v.impact || 'unknown') + '] ' + v.id +
          (criteria.length ? '  — WCAG ' + criteria.join(', ') : ''))
        console.log('  ' + v.help)
        console.log('  ' + v.helpUrl)
        v.nodes.slice(0, 5).forEach(function (n) {
          console.log('    • ' + n.target.join(' '))
          if (n.failureSummary) {
            console.log('      ' + n.failureSummary.replace(/\n/g, '\n      '))
          }
        })
        if (v.nodes.length > 5) {
          console.log('    … and ' + (v.nodes.length - 5) + ' more element(s)')
        }
      })

      // Rules axe could not decide on its own. These are not passes — each one
      // is a manual check somebody still has to do.
      if (results.incomplete.length > 0) {
        console.log('')
        console.log('  Needs a manual check (axe could not decide):')
        results.incomplete.forEach(function (v) {
          console.log('    • ' + v.id + ' — ' + v.help + ' (' + v.nodes.length + ' element(s))')
        })
      }
    }
  } catch (err) {
    console.error('\nCheck failed:', err.message)
    console.error('Is the dev server running at ' + SERVER_URL + '?')
    await browser.close()
    process.exit(1)
  }

  await browser.close()

  if (jsonPath) {
    fs.mkdirSync(path.dirname(path.resolve(jsonPath)), { recursive: true })
    fs.writeFileSync(jsonPath, JSON.stringify(all, null, 2))
    console.log('\nWrote ' + jsonPath)
  }

  console.log('\n' + '─'.repeat(60))
  console.log(totalViolations + ' violation type(s) across ' + (urls.length - failedToLoad) + ' page(s).')
  console.log('Automated tests find roughly a third of accessibility issues.')
  console.log('Keyboard, 400% zoom, reflow and screen-reader checks are still needed.')

  process.exit(totalViolations > 0 && !hasFlag('no-fail') ? 1 : 0)
})()
