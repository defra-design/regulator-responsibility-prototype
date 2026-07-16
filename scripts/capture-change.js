#!/usr/bin/env node
/*
 * Capture the before and after screenshots for a change record.
 *
 * Why this exists: a Business Analyst should be able to see what changed
 * without clicking through the prototype. The record at /changes/<slug>
 * pairs these two images side by side.
 *
 * The catch: "before" has to be captured BEFORE you edit anything. Once the
 * template has changed the old design is gone from the working tree — you'd
 * have to check out an earlier commit to get it back. So this is step 1 of
 * the process, not an afterthought — see "Recording changes" in CLAUDE.md.
 *
 * Images land in app/assets/images/changes/<slug>/ and are committed. They
 * are captured at scale 1 rather than screenshot-page.js's retina default,
 * because they only need to be readable on screen and the repo already
 * carries 25MB of images.
 *
 * Usage:
 *   npm run dev                                    # dev server must be running
 *   node scripts/capture-change.js <slug> before <page-url> [label]
 *   node scripts/capture-change.js <slug> after  <page-url> [label]
 *
 * Example:
 *   node scripts/capture-change.js unassign-from-search before /v3/.../search "Search results"
 *   ... make the change ...
 *   node scripts/capture-change.js unassign-from-search after  /v3/.../search "Search results"
 *
 * Then add to app/data/changes/<slug>.json:
 *   "beforeAfter": [
 *     { "label": "Search results",
 *       "before": "changes/unassign-from-search/before--search-results.png",
 *       "after":  "changes/unassign-from-search/after--search-results.png" }
 *   ]
 */

const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const ROOT = path.join(__dirname, '..')
const IMAGES_DIR = path.join(ROOT, 'app', 'assets', 'images', 'changes')
const SCREENSHOT_SCRIPT = path.join(__dirname, 'screenshot-page.js')

function usage (message) {
  if (message) console.error('Error: ' + message + '\n')
  console.error('Usage: node scripts/capture-change.js <slug> <before|after> <page-url> [label] [--selector=<css>|--section=<heading>]')
  console.error('Example: node scripts/capture-change.js unassign-from-search before /v3/caseworking/homepage/combined "Homepage"')
  console.error('')
  console.error('Crop to the part that changed, rather than shipping two near-identical')
  console.error('full pages — pass the same flag to both before and after:')
  console.error('  --section="Declaration"       a heading and its content, down to the next rule')
  console.error('  --selector=.v3-search-panel   the first element matching a CSS selector')
  process.exit(1)
}

function slugify (value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

// Falls back to the URL's last path segment, so a label is optional.
function labelFromUrl (pageUrl) {
  const [pathOnly] = pageUrl.split('?')
  const parts = pathOnly.split('/').filter(Boolean)
  return parts.length ? parts[parts.length - 1] : 'page'
}

function main () {
  // Split flags from positional args rather than reading fixed indexes, so a
  // --section with no label in front of it isn't mistaken for the label.
  const argv = process.argv.slice(2)
  const positional = argv.filter(function (a) { return !a.startsWith('--') })
  const flags = argv.filter(function (a) { return a.startsWith('--') })

  const slug = positional[0]
  const phase = positional[1]
  const pageUrl = positional[2]
  const label = positional[3]

  if (!slug) usage('missing <slug>')
  if (phase !== 'before' && phase !== 'after') usage('<before|after> must be "before" or "after"')
  if (!pageUrl || !pageUrl.startsWith('/')) usage('<page-url> must start with /')

  const labelSlug = slugify(label || labelFromUrl(pageUrl))
  const changeDir = path.join(IMAGES_DIR, slugify(slug))
  const outPath = path.join(changeDir, phase + '--' + labelSlug + '.png')

  // Capturing "after" with no matching "before" almost always means the
  // before step was skipped — and by now the old design is unrecoverable.
  // Say so loudly rather than quietly writing half a pair.
  if (phase === 'after') {
    const beforePath = path.join(changeDir, 'before--' + labelSlug + '.png')
    if (!fs.existsSync(beforePath)) {
      console.warn('')
      console.warn('  WARNING: no matching "before" image for this page.')
      console.warn('  Expected: ' + path.relative(ROOT, beforePath))
      console.warn('')
      console.warn('  The before shot has to be captured before the change is made.')
      console.warn('  To recover it, check out an earlier commit, run the dev server,')
      console.warn('  and capture from there. Otherwise this change has an after only.')
      console.warn('')
    }
  }

  fs.mkdirSync(changeDir, { recursive: true })

  // Pass --selector / --section straight through. A before/after pair of two
  // full pages is mostly identical chrome with the change buried somewhere in
  // it, so narrowing the shot to the part that changed is usually what you
  // want. Use the same flag for both phases or the pair will not line up.
  //
  // Not every change can be narrowed: where the change is that a section now
  // exists at all, there is no heading to anchor the "before" to, and the shot
  // has to stay full-page to show the absence.
  const narrowing = flags.filter(function (a) {
    return a.startsWith('--selector=') || a.startsWith('--section=')
  })

  execFileSync('node', [SCREENSHOT_SCRIPT, pageUrl, outPath].concat(narrowing), {
    cwd: ROOT,
    stdio: 'inherit',
    env: Object.assign({}, process.env, { SCREENSHOT_SCALE: '1' })
  })

  // The path as the change record needs it — relative to app/assets/images,
  // which is served at /public/images.
  const recordPath = path.relative(path.join(ROOT, 'app', 'assets', 'images'), outPath)
  console.log('')
  console.log('For app/data/changes/' + slugify(slug) + '.json:')
  console.log('  "' + phase + '": "' + recordPath.split(path.sep).join('/') + '"')
}

main()
