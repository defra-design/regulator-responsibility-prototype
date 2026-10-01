#!/usr/bin/env node
/*
 * Run axe-core against pages of a GOV.UK Prototype Kit prototype running on
 * this computer, and report WCAG 2.2 AA violations.
 *
 * Why: public sector services must meet WCAG 2.2 AA (Public Sector Bodies
 * (Websites and Mobile Applications) (No. 2) Accessibility Regulations 2018),
 * and GDS's own monitoring team uses axe as the automated half of a detailed
 * test. Automated testing finds roughly a third of accessibility issues, so
 * this script is the floor, not the ceiling — the manual keyboard, zoom and
 * semantics checks in the accessibility-review skill are the other half.
 *
 * Playwright and @axe-core/playwright are loaded from the project, so run it
 * from the prototype's folder. It only reads pages: it never clicks or submits.
 *
 * Usage:
 *   npm run dev                                   # the prototype must be running
 *   node <skill>/a11y-check.js <page-url> [<page-url>...] [flags]
 *
 * Examples:
 *   node <skill>/a11y-check.js /apply-for-a-licence/your-details
 *
 *   # A whole journey in one browser context, so session state carries over
 *   # from page to page exactly as it does for a real user.
 *   node <skill>/a11y-check.js /apply-for-a-licence/your-details /apply-for-a-licence/check-answers
 *
 *   # Ignore the shared header and footer and test only the page's own content.
 *   node <skill>/a11y-check.js /apply-for-a-licence/your-details --include=#main-content
 *
 *   # Machine-readable output for an audit report.
 *   # The results include snippets of each page: keep the file out of git.
 *   node <skill>/a11y-check.js /apply-for-a-licence/your-details --json=accessibility-reviews/a11y.json
 *
 * Flags:
 *   --include=<css>     only analyse inside this selector (repeatable)
 *   --exclude=<css>     skip this selector (repeatable)
 *   --best-practice     also report axe's best-practice rules (not WCAG failures)
 *   --width=<px>        viewport width, default 1280. Use 320 to check reflow.
 *   --json=<path>       write the full axe results to a file
 *   --no-fail           always exit 0, even when there are violations
 *
 * PROTOTYPE_URL sets where the prototype runs (default http://localhost:3000).
 * It must be on this computer, unless HOSTED_PROTOTYPE names the same address:
 * a prototype hosted online. It refuses anything else, and skips any page that
 * redirects away from the prototype.
 */

const fs = require('fs')
const path = require('path')

// The project being worked in: the nearest folder up with a package.json.
function projectRoot () {
  let dir = process.cwd()
  for (;;) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir
    const up = path.dirname(dir)
    if (up === dir) return process.cwd()
    dir = up
  }
}
// Load a package from the project, not from wherever this skill is installed:
// a plugin lives outside the project.
function requireFromProject (name) {
  try {
    return require('module').createRequire(path.join(projectRoot(), 'package.json'))(name)
  } catch (e) {
    console.error('Could not load ' + name + ' from ' + projectRoot() + '. Install it in the prototype:')
    console.error('  npm install --save-dev playwright@1 @axe-core/playwright@4 && npx playwright install chromium')
    process.exit(1)
  }
}
const { chromium } = requireFromProject('playwright')
const { AxeBuilder } = requireFromProject('@axe-core/playwright')

const SERVER_URL = process.env.PROTOTYPE_URL || 'http://localhost:3000'

// Even a GET can change things (a reset or sign-out link), and the results
// hold page content. So it only runs against a prototype: an address on this
// computer, or one HOSTED_PROTOTYPE says is a prototype hosted online.
// Never print the raw value: it could carry a token
function parseAddress (value, name) {
  try { return new URL(value) } catch (e) {
    console.error(name + ' is not a valid address')
    process.exit(1)
  }
}
const SERVER = parseAddress(SERVER_URL, 'PROTOTYPE_URL')
const ORIGIN = SERVER.origin
const HOSTED = process.env.HOSTED_PROTOTYPE ? parseAddress(process.env.HOSTED_PROTOTYPE, 'HOSTED_PROTOTYPE').origin : null
if (!['localhost', '127.0.0.1', '[::1]'].includes(SERVER.hostname) && ORIGIN !== HOSTED) {
  console.error('Refusing to check ' + ORIGIN + ': it is not on this computer.\n' +
    'This check is for prototypes, not live services.\n' +
    'If this is a prototype hosted online, also set HOSTED_PROTOTYPE=' + ORIGIN)
  process.exit(1)
}

// A page address without its query or fragment, where codes and personal
// details can ride. Used for everything printed or saved.
function withoutQuery (u) { return u.split(/[?#]/)[0] }

// The tag set that adds up to WCAG 2.2 level AA. axe groups rules by the
// version that introduced the criterion, so all five are needed — dropping
// wcag21aa alone loses reflow, non-text contrast and text spacing.
const WCAG_AA_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

const IMPACT_ORDER = ['critical', 'serious', 'moderate', 'minor']

function usage () {
  console.error('Usage: node ' + path.relative(process.cwd(), __filename) + ' <page-url> [<page-url>...] [flags]')
  console.error('')
  console.error('  --include=<css>    only analyse inside this selector (repeatable)')
  console.error('  --exclude=<css>    skip this selector (repeatable)')
  console.error('  --best-practice    also report axe best-practice rules')
  console.error('  --width=<px>       viewport width, default 1280 (use 320 for reflow)')
  console.error('  --json=<path>      write full results to a file')
  console.error('  --no-fail          always exit 0')
  console.error('')
  console.error('Page URLs start with a slash. The prototype must be running.')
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
  // The browser can only reach the prototype's own host: every other name
  // fails to resolve, without a lookup being made. So a redirect, link or
  // resource that points elsewhere never leaves this computer.
  const browser = await chromium.launch({
    headless: true,
    args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE ' + SERVER.hostname.replace(/^\[|\]$/g, '')]
  })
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
      const shown = withoutQuery(inputUrl)
      console.log('\n─'.repeat(1) + ' ' + shown)

      let response
      try {
        response = await page.goto(url, { waitUntil: 'load', timeout: 15000 })
      } catch (err) {
        // A redirect to another host, which the browser cannot reach
        if (!/ERR_NAME_NOT_RESOLVED/.test(err.message)) throw err
        console.error('  Redirected away from the prototype — skipped')
        failedToLoad++
        continue
      }
      if (!response || response.status() !== 200) {
        console.error('  Could not load (status ' + (response ? response.status() : 'none') + ') — skipped')
        failedToLoad++
        continue
      }
      if (new URL(page.url()).origin !== ORIGIN) {
        console.error('  Redirected away from the prototype, to ' + new URL(page.url()).origin + ' — skipped')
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
      // Only what a report needs: passes would add a copy of every element
      all.push({ url: shown, results: { violations: results.violations, incomplete: results.incomplete } })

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
    // Playwright's messages include the full address: drop its query
    console.error('\nCheck failed:', String(err.message).replace(/(https?:\/\/[^\s?#]*)[?#]\S*/g, '$1'))
    console.error('Is the prototype running at ' + ORIGIN + '?')
    await browser.close()
    process.exit(1)
  }

  await browser.close()

  if (jsonPath) {
    fs.mkdirSync(path.dirname(path.resolve(jsonPath)), { recursive: true })
    // Readable only by the user: the results include snippets of each page
    fs.writeFileSync(jsonPath, JSON.stringify(all, null, 2), { mode: 0o600 })
    fs.chmodSync(jsonPath, 0o600)
    console.log('\nWrote ' + jsonPath)
  }

  console.log('\n' + '─'.repeat(60))
  console.log(totalViolations + ' violation type(s) across ' + (urls.length - failedToLoad) + ' page(s).')
  console.log('Automated tests find roughly a third of accessibility issues.')
  console.log('Keyboard, 400% zoom, reflow and screen-reader checks are still needed.')

  process.exit(totalViolations > 0 && !hasFlag('no-fail') ? 1 : 0)
})()
