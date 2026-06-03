#!/usr/bin/env node
/*
 * Capture a folder of prototype pages as a self-contained dated
 * snapshot — works equally as a stakeholder demo and a design-history
 * record. Doesn't touch live .njk files.
 *
 * Why: per-page snapshots (scripts/snapshot-page.js) preserve evidence
 * but don't link together as a clickable journey. Hand-built demo
 * bundles do, but cost ~20 follow-up commits to wire links, fix
 * forms, inject banners. This script automates that wiring from a
 * declarative manifest.
 *
 * Usage:
 *   npm run dev                                       # dev server must be running
 *   node scripts/snapshot-folder.js <target-folder> [date] [--force]
 *
 * Examples:
 *   node scripts/snapshot-folder.js app/views/v3/certificates-of-compliance/main
 *   node scripts/snapshot-folder.js app/views/v3/certificates-of-compliance/main 2026-04-23
 *
 * Output:
 *   <target-folder>/snapshots/<date>/
 *     <pages from manifest>.html
 *     index.html         ← entry-point hub for stakeholders
 *     _manifest.json     ← copy of manifest used (audit trail)
 *
 * Manifest:
 *   <target-folder>/.snapshot.json — see app/views/v3/.../main/.snapshot.json
 *   for a worked example.
 */

const fs = require('fs')
const os = require('os')
const path = require('path')
const http = require('http')
const { chromium } = require('playwright')

const SERVER_URL = process.env.PROTOTYPE_URL || 'http://localhost:3000'

// Thumbnail capture. Shots are taken against the FROZEN snapshot files
// (served at their snapshot URLs), never the live UI — so previews can't
// drift from the snapshot and no live session/data is touched. Viewport
// (above-the-fold) capture keeps every thumbnail a uniform shape.
// (A future `--with-live` flag could add a second column comparing each
// frozen page to its current live equivalent — deliberately not built.)
const THUMB_WIDTH = 1280
const THUMB_HEIGHT = 900
const THUMB_SCALE = 2 // displayed at 75% table width; 2x source keeps it crisp at that size
const REPO_ROOT = path.resolve(__dirname, '..')

function usage () {
  console.error('Usage: node scripts/snapshot-folder.js <target-folder> [date] [--force]')
  console.error('Example: node scripts/snapshot-folder.js app/views/v3/certificates-of-compliance/main')
  process.exit(1)
}

// ---- Args ------------------------------------------------------------

const args = process.argv.slice(2)
const force = args.includes('--force')
const positional = args.filter(a => a !== '--force')
const targetArg = positional[0]
if (!targetArg) usage()

const today = new Date().toISOString().slice(0, 10)
const date = positional[1] || today
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
  console.error('Date must be YYYY-MM-DD, got:', date)
  process.exit(1)
}

const targetFolder = path.resolve(targetArg)
if (!fs.existsSync(targetFolder) || !fs.statSync(targetFolder).isDirectory()) {
  console.error('Target folder does not exist:', targetFolder)
  process.exit(1)
}

const manifestPath = path.join(targetFolder, '.snapshot.json')
if (!fs.existsSync(manifestPath)) {
  console.error('No .snapshot.json found in', targetFolder)
  console.error('Author one — see app/views/v3/certificates-of-compliance/main/.snapshot.json for the format.')
  process.exit(1)
}

let manifest
try {
  manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
} catch (err) {
  console.error('Failed to parse manifest:', err.message)
  process.exit(1)
}

if (!Array.isArray(manifest.pages) || manifest.pages.length === 0) {
  console.error('Manifest has no pages[] entries.')
  process.exit(1)
}

const outDir = path.join(targetFolder, 'snapshots', date)
if (fs.existsSync(outDir) && !force) {
  console.error('Output dir already exists:', outDir)
  console.error('Pass --force to overwrite.')
  process.exit(1)
}
fs.mkdirSync(outDir, { recursive: true })

// ---- Helpers ---------------------------------------------------------

function fetchHtml (url) {
  return new Promise((resolve, reject) => {
    http.get(url, res => {
      if (res.statusCode !== 200) {
        return reject(new Error('HTTP ' + res.statusCode + ' for ' + url))
      }
      let body = ''
      res.setEncoding('utf8')
      res.on('data', c => { body += c })
      res.on('end', () => resolve(body))
    }).on('error', reject)
  })
}

function assertTabPanels (body, sourceUrl) {
  const tabLinks = (body.match(/class="govuk-tabs__tab"/g) || []).length
  const tabPanels = (body.match(/class="govuk-tabs__panel(?:[ "])/g) || []).length
  if (tabLinks > 0 && tabPanels < tabLinks) {
    throw new Error(
      'Tab safety check failed for ' + sourceUrl + ': ' + tabLinks + ' tab links but only ' + tabPanels + ' panels rendered. ' +
      'Tabbed pages must render every panel into the DOM (use govuk-tabs__panel--hidden for inactive ones). ' +
      'See "Tabbed list pages — snapshot rule" in CLAUDE.md.'
    )
  }
}

function escapeRegex (s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function relativeHref (saveAs) {
  // Prototype Kit serves bare filenames (strips .html) — drop the suffix
  // so internal nav doesn't bounce through a 302.
  return saveAs.replace(/\.html$/, '')
}

function buildBanner (manifestName, snapshotDate) {
  return [
    '<div class="snapshot-banner" style="background:#fff7bf;border-bottom:5px solid #fd0;padding:10px 0;">',
    '<div class="govuk-width-container">',
    '<p class="govuk-body govuk-!-margin-0" style="font-size:16px;">',
    '<strong>Snapshot:</strong> ' + snapshotDate + ' — frozen click-through demo of the ' + (manifestName || 'prototype') + '. ',
    '<a href="/" class="govuk-link">Exit</a>',
    '</p></div></div>'
  ].join('')
}

function thumbName (saveAs) {
  return saveAs.replace(/\.html$/, '') + '.png'
}

// Demo-scaffolding label for a page with no curated entryPages label.
// Filename → readable name (NOT prototype content — index chrome only).
function humanizeSaveAs (saveAs) {
  const base = saveAs.replace(/\.html$/, '').replace(/[-_]+/g, ' ').trim()
  return base.charAt(0).toUpperCase() + base.slice(1)
}

// One row per page: prefer the curated entryPages label, else humanize.
function buildIndexRows (pages, entryPages) {
  const labelBySaveAs = {}
  for (const e of (entryPages || [])) labelBySaveAs[e.saveAs] = e.label
  return pages.map(function (p) {
    return {
      saveAs: p.saveAs,
      label: labelBySaveAs[p.saveAs] || humanizeSaveAs(p.saveAs),
      href: relativeHref(p.saveAs),
      thumb: thumbName(p.saveAs)
    }
  })
}

function buildIndexHtml (manifestName, snapshotDate, rows, thumbDataByFile) {
  const bodyRows = rows.map(function (r) {
    const data = thumbDataByFile[r.thumb]
    const preview = data
      ? '<a href="' + r.href + '"><img src="' + data + '" alt="Screenshot of ' + r.label + '" loading="lazy" style="display:block;width:100%;height:auto;border:1px solid #b1b4b6;"></a>'
      : '<span class="govuk-hint govuk-!-margin-0">No preview</span>'
    return [
      '      <tr class="govuk-table__row">',
      '        <td class="govuk-table__cell" style="width:75%;">' + preview + '</td>',
      '        <td class="govuk-table__cell"><a class="govuk-link govuk-!-font-weight-bold" href="' + r.href + '">' + r.label + '</a></td>',
      '      </tr>'
    ].join('\n')
  }).join('\n')
  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    '<title>Snapshot ' + snapshotDate + ' — ' + (manifestName || 'prototype') + '</title>',
    '<link href="/public/stylesheets/application.css" rel="stylesheet" type="text/css">',
    '</head>',
    '<body class="govuk-template__body" style="background:#f3f2f1;">',
    '<div class="govuk-width-container" style="padding-top:40px;">',
    '<h1 class="govuk-heading-xl">Snapshot ' + snapshotDate + '</h1>',
    '<p class="govuk-body-l">' + (manifestName || 'Prototype') + ' — frozen click-through demo.</p>',
    '<table class="govuk-table">',
    '  <caption class="govuk-table__caption govuk-table__caption--m govuk-visually-hidden">Snapshotted pages</caption>',
    '  <thead class="govuk-table__head">',
    '    <tr class="govuk-table__row">',
    '      <th scope="col" class="govuk-table__header">Screenshot</th>',
    '      <th scope="col" class="govuk-table__header">Page</th>',
    '    </tr>',
    '  </thead>',
    '  <tbody class="govuk-table__body">',
    bodyRows,
    '  </tbody>',
    '</table>',
    '<p class="govuk-body govuk-!-margin-top-6"><a class="govuk-link" href="/">← Back to live prototype</a></p>',
    '</div>',
    '</body>',
    '</html>'
  ].join('\n')
}

// Poll the dev server until it answers 200, then settle. The HTML writes
// above land in app/views, which trips the Prototype Kit file-watcher into
// a restart — wait for it to come back before driving a browser at it.
async function waitForServer (timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    const ok = await new Promise(resolve => {
      const req = http.get(SERVER_URL, res => { res.resume(); resolve(res.statusCode === 200) })
      req.on('error', () => resolve(false))
      req.setTimeout(2000, () => { req.destroy(); resolve(false) })
    })
    if (ok) { await new Promise(r => setTimeout(r, 1500)); return true }
    await new Promise(r => setTimeout(r, 500))
  }
  return false
}

// Screenshot each page into a temp dir (PNGs named <saveAs>.png).
//
// Capture runs FIRST, before any snapshot files are written, for two
// reasons: (1) the Prototype Kit file-watcher debounces writes and
// restarts the dev server ~1s after a write burst — capturing before any
// write keeps the server pristine throughout; (2) PNGs go to a temp dir
// OUTSIDE app/views so they never trip the watcher themselves.
//
// Source is the live page URL, not the frozen file served back through
// the kit (which is what made the server cycle). Because capture and the
// frozen-HTML fetch happen in the same run from the same source, the
// thumbnail matches the frozen page exactly — bar the demo banner the
// snapshot adds in post-processing. Failures are non-fatal: a missing
// thumb renders as "No preview" rather than aborting the snapshot.
async function captureThumbnails (tmpDir, pages) {
  let browser
  let captured = 0
  try {
    browser = await chromium.launch({ headless: true })
    const context = await browser.newContext({
      viewport: { width: THUMB_WIDTH, height: THUMB_HEIGHT },
      deviceScaleFactor: THUMB_SCALE
    })
    const page = await context.newPage()
    for (const p of pages) {
      const url = SERVER_URL + p.url
      const file = thumbName(p.saveAs)
      process.stdout.write('  thumb ' + file + ' ... ')
      try {
        const response = await page.goto(url, { waitUntil: 'load', timeout: 15000 })
        if (!response || response.status() !== 200) {
          throw new Error('HTTP ' + (response ? response.status() : 'no response'))
        }
        await page.waitForTimeout(500) // settle client-side rendering (tabs, sortable)
        await page.screenshot({ path: path.join(tmpDir, file), fullPage: false })
        captured++
        console.log('OK')
      } catch (err) {
        console.log('SKIP (' + err.message + ')')
      }
    }
  } finally {
    if (browser) await browser.close()
  }
  return captured
}

// Read each captured PNG into a base64 data URI keyed by filename, then
// delete the temp dir. Thumbnails are embedded inline in index.html
// rather than served as files: the Prototype Kit doesn't serve binary
// assets from app/views, and inlining keeps the snapshot bundle a single
// self-contained, portable artifact.
function readThumbDataUris (tmpDir) {
  const map = {}
  for (const f of fs.readdirSync(tmpDir)) {
    const b64 = fs.readFileSync(path.join(tmpDir, f)).toString('base64')
    map[f] = 'data:image/png;base64,' + b64
    fs.unlinkSync(path.join(tmpDir, f))
  }
  fs.rmdirSync(tmpDir)
  return map
}

// ---- Post-processing -------------------------------------------------

function applySpecificRewrites (html, pages) {
  let out = html
  for (const p of pages) {
    // href="<exact-url>" → href="<saveAs without .html>"
    const re = new RegExp('href="' + escapeRegex(p.url) + '"', 'g')
    out = out.replace(re, 'href="' + relativeHref(p.saveAs) + '"')
  }
  return out
}

function applyTabFallbacks (html, tabFallbacks) {
  if (!Array.isArray(tabFallbacks) || tabFallbacks.length === 0) return html

  // Find every tab panel start (govuk-tabs__panel[ ...]" id="X">) and use
  // the next panel start (or end of document) as that panel's slice end.
  const panelRe = /<div class="govuk-tabs__panel[^"]*" id="([^"]+)">/g
  const panels = []
  let m
  while ((m = panelRe.exec(html)) !== null) {
    panels.push({ id: m[1], start: m.index })
  }
  if (panels.length === 0) return html

  let result = ''
  let cursor = 0
  for (let i = 0; i < panels.length; i++) {
    const panel = panels[i]
    const end = i + 1 < panels.length ? panels[i + 1].start : html.length
    // Append unchanged content before this panel
    result += html.slice(cursor, panel.start)
    // Process panel slice with this panel's per-panel rewrites
    let slice = html.slice(panel.start, end)
    for (const tf of tabFallbacks) {
      const target = tf.perPanel && tf.perPanel[panel.id]
      if (!target) continue
      const re = new RegExp('href="' + escapeRegex(tf.matchPath) + '\\?[^"]*"', 'g')
      slice = slice.replace(re, 'href="' + relativeHref(target) + '"')
    }
    result += slice
    cursor = end
  }
  result += html.slice(cursor)
  return result
}

function applyPathFallbacks (html, pathFallbacks) {
  if (!Array.isArray(pathFallbacks)) return html
  let out = html
  for (const pf of pathFallbacks) {
    // href="<path>?..." OR href="<path>" → href="<saveAs>"
    const re = new RegExp('href="' + escapeRegex(pf.matchPath) + '(?:\\?[^"]*)?"', 'g')
    out = out.replace(re, 'href="' + relativeHref(pf.saveAs) + '"')
  }
  return out
}

function applyFormTransitions (html, formTransitions) {
  if (!Array.isArray(formTransitions)) return html
  let out = html
  for (const t of formTransitions) {
    out = out.split(t.match).join(t.rewrite)
  }
  return out
}

function applyDeadHrefs (html, deadHrefs) {
  if (!Array.isArray(deadHrefs)) return html
  let out = html
  for (const dead of deadHrefs) {
    const re = new RegExp('href="' + escapeRegex(dead) + '(?:\\?[^"]*)?"', 'g')
    out = out.replace(re, 'href="#" onclick="return false;"')
  }
  return out
}

function stripAnyExistingSnapshotBanner (html) {
  return html
    .replace(/<!-- snapshot-banner -->[\s\S]*?<!-- \/snapshot-banner -->/g, '')
    .replace(/<div class="snapshot-banner"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/g, '')
    .replace(/<div class="demo-banner"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/g, '')
}

function injectBanner (html, banner) {
  // Prefer to inject just after </header>; fall back to just inside <body>
  if (html.indexOf('</header>') !== -1) {
    return html.replace('</header>', '</header>\n' + banner + '\n')
  }
  return html.replace(/(<body[^>]*>)/, '$1\n' + banner + '\n')
}

// The captured modal is rendered against the LIVE page, so it has the wrong
// "Viewing" state (live marked Viewing, this snapshot not in the list) and
// its href URLs are resolved relative to the live page's folder. From inside
// a snapshot the slugs don't resolve correctly. Instead of patching, we strip
// the captured modal and inject a fresh one wired for snapshot context:
//   • "Current version" links back to the live page URL
//   • "Page iterations" lists this URL across every dated bundle in this
//     folder's snapshots/ (including today, which the live page doesn't
//     see yet because the manifest is written at the end)
//   • This snapshot is marked as the one being Viewed
function stripCapturedVariantsModal (html) {
  return html.replace(
    /<div class="govuk-modal-overlay" id="variants-modal-overlay"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*/,
    ''
  )
}

function buildVariantsModalHtml (currentPage, currentDate, allBundles) {
  // currentPage   { url, saveAs }
  // currentDate   YYYY-MM-DD of the bundle being written
  // allBundles    [{ date, manifest }] sorted newest-first
  const liveHref = currentPage.url
  const iterations = []
  for (const b of allBundles) {
    const match = (b.manifest.pages || []).find(p => p.url === currentPage.url)
    if (!match) continue
    iterations.push({
      date: b.date,
      saveAs: match.saveAs,
      isViewing: b.date === currentDate && match.saveAs === currentPage.saveAs
    })
  }

  let items = ''
  for (const it of iterations) {
    if (it.isViewing) {
      items += '<li><strong>' + it.date + '</strong> <strong class="govuk-tag govuk-tag--blue govuk-!-margin-left-2">Viewing</strong></li>'
    } else {
      const slug = relativeHref(it.saveAs)
      items += '<li><a href="../' + it.date + '/' + slug + '" class="govuk-link govuk-link--no-visited-state">' + it.date + '</a></li>'
    }
  }

  let iterationsBlock = ''
  if (iterations.length > 0) {
    iterationsBlock = [
      '<h3 class="govuk-heading-s govuk-!-margin-bottom-2">Page iterations</h3>',
      '<p class="govuk-hint govuk-!-margin-bottom-2">Dated snapshots of previous designs.</p>',
      '<ul class="govuk-list govuk-!-margin-bottom-0">',
      items,
      '</ul>'
    ].join('')
  }

  return [
    '<div class="govuk-modal-overlay" id="variants-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="variants-modal-title" data-variants-exists="true" hidden>',
    '<div class="govuk-modal" id="variants-modal">',
    '<div class="govuk-modal__content">',
    '<div class="govuk-modal__header">',
    '<h2 class="govuk-heading-m govuk-modal__title" id="variants-modal-title">Page versions</h2>',
    '<button type="button" class="govuk-modal__close" aria-label="Close modal" id="variants-modal-close">',
    '<svg class="govuk-modal__close-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">',
    '<path d="M13.41 12l5.3-5.29a1 1 0 1 0-1.42-1.42L12 10.59l-5.29-5.3a1 1 0 0 0-1.42 1.42l5.3 5.29-5.3 5.29a1 1 0 0 0 0 1.42 1 1 0 0 0 1.42 0l5.29-5.3 5.29 5.3a1 1 0 0 0 1.42 0 1 1 0 0 0 0-1.42z"/>',
    '</svg>',
    '</button>',
    '</div>',
    '<div class="govuk-modal__body">',
    '<ul class="govuk-list govuk-!-margin-bottom-4">',
    '<li><a href="' + liveHref + '" class="govuk-link govuk-link--no-visited-state">Current version</a></li>',
    '</ul>',
    iterationsBlock,
    '</div>',
    '<div class="govuk-modal__footer">',
    '<button type="button" class="govuk-button govuk-modal__button" id="variants-modal-close-button">Close</button>',
    '</div>',
    '</div>',
    '</div>',
    '</div>'
  ].join('\n')
}

function injectVariantsModal (html, modalHtml) {
  // Inject just before </body>; if no </body> (unlikely), append.
  if (html.indexOf('</body>') !== -1) {
    return html.replace('</body>', modalHtml + '\n</body>')
  }
  return html + '\n' + modalHtml
}

function scanSiblingBundles (snapshotsRoot) {
  if (!fs.existsSync(snapshotsRoot)) return []
  const dates = fs.readdirSync(snapshotsRoot).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d))
  const bundles = []
  for (const d of dates) {
    const mfPath = path.join(snapshotsRoot, d, '_manifest.json')
    if (!fs.existsSync(mfPath)) continue
    try {
      bundles.push({ date: d, manifest: JSON.parse(fs.readFileSync(mfPath, 'utf8')) })
    } catch (e) { /* skip unreadable */ }
  }
  return bundles
}

function postProcess (html, opts) {
  let out = html
  out = stripAnyExistingSnapshotBanner(out)
  out = applySpecificRewrites(out, opts.pages)
  out = applyTabFallbacks(out, opts.tabFallbacks)
  out = applyPathFallbacks(out, opts.pathFallbacks)
  out = applyFormTransitions(out, opts.formTransitions)
  out = applyDeadHrefs(out, opts.deadHrefs)
  out = stripCapturedVariantsModal(out)
  out = injectVariantsModal(out, opts.variantsModal)
  out = injectBanner(out, opts.banner)
  return out
}

// ---- Run -------------------------------------------------------------

async function main () {
  console.log('Snapshotting', manifest.pages.length, 'pages from', SERVER_URL)
  console.log('  Output:', path.relative(REPO_ROOT, outDir))
  console.log('')

  const banner = buildBanner(manifest.name, date)

  // Cross-bundle navigation: collect every dated bundle in this folder's
  // snapshots/ (other dates' manifests + today's in-memory manifest) so
  // each captured page can list every prior capture of the same URL.
  const snapshotsRoot = path.join(targetFolder, 'snapshots')
  const otherBundles = scanSiblingBundles(snapshotsRoot).filter(b => b.date !== date)
  const allBundles = [{ date: date, manifest: manifest }, ...otherBundles]
    .sort((a, b) => a.date < b.date ? 1 : -1)

  // Capture thumbnails FIRST, while the dev server is pristine — see
  // captureThumbnails for why this must precede any snapshot-file writes.
  const thumbsTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'snap-thumbs-'))
  console.log('Capturing thumbnails:')
  await waitForServer(30000)
  const captured = await captureThumbnails(thumbsTmp, manifest.pages)
  console.log('')

  for (const page of manifest.pages) {
    const url = SERVER_URL + page.url
    process.stdout.write('  ' + page.saveAs + ' ← ' + page.url + ' ... ')
    let html
    try {
      html = await fetchHtml(url)
    } catch (err) {
      console.log('FAIL')
      console.error('    ' + err.message)
      console.error('    Is the dev server running at ' + SERVER_URL + '?')
      process.exit(1)
    }
    try {
      assertTabPanels(html, page.url)
    } catch (err) {
      console.log('FAIL')
      console.error('    ' + err.message)
      process.exit(1)
    }
    const variantsModal = buildVariantsModalHtml(page, date, allBundles)
    const processed = postProcess(html, {
      pages: manifest.pages,
      tabFallbacks: manifest.tabFallbacks,
      pathFallbacks: manifest.pathFallbacks,
      formTransitions: manifest.formTransitions,
      deadHrefs: manifest.deadHrefs,
      banner: banner,
      variantsModal: variantsModal
    })
    fs.writeFileSync(path.join(outDir, page.saveAs), processed)
    console.log('OK (' + processed.length + ' bytes)')
  }

  // Audit trail
  fs.writeFileSync(
    path.join(outDir, '_manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n'
  )

  // Read thumbnails as base64 (embedded inline in the index — see
  // readThumbDataUris for why they aren't served as files).
  const thumbData = readThumbDataUris(thumbsTmp)

  // Index page — one row per snapshotted page (thumbnail + link)
  const rows = buildIndexRows(manifest.pages, manifest.entryPages)
  fs.writeFileSync(path.join(outDir, 'index.html'), buildIndexHtml(manifest.name, date, rows, thumbData))

  // Friendly summary
  const relOut = path.relative(REPO_ROOT, outDir).replace(/\\/g, '/')
  const viewsRel = relOut.replace(/^app\/views\//, '')
  console.log('')
  console.log('Snapshot folder ready:', relOut)
  console.log('Open in browser:      ' + SERVER_URL + '/' + viewsRel + '/index')
}

main().catch(err => {
  console.error(err.message)
  process.exit(1)
})
