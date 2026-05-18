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
 *   node scripts/snapshot-folder.js app/views/v3/certificates-of-compliance/mvp
 *   node scripts/snapshot-folder.js app/views/v3/certificates-of-compliance/mvp 2026-04-23
 *
 * Output:
 *   <target-folder>/snapshots/<date>/
 *     <pages from manifest>.html
 *     index.html         ← entry-point hub for stakeholders
 *     _manifest.json     ← copy of manifest used (audit trail)
 *
 * Manifest:
 *   <target-folder>/.snapshot.json — see app/views/v3/.../mvp/.snapshot.json
 *   for a worked example.
 */

const fs = require('fs')
const path = require('path')
const http = require('http')

const SERVER_URL = process.env.PROTOTYPE_URL || 'http://localhost:3000'
const REPO_ROOT = path.resolve(__dirname, '..')

function usage () {
  console.error('Usage: node scripts/snapshot-folder.js <target-folder> [date] [--force]')
  console.error('Example: node scripts/snapshot-folder.js app/views/v3/certificates-of-compliance/mvp')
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
  console.error('Author one — see app/views/v3/certificates-of-compliance/mvp/.snapshot.json for the format.')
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

function buildIndexHtml (manifestName, snapshotDate, entries) {
  const items = entries.map(function (e) {
    return '<li><a class="govuk-link" href="' + relativeHref(e.saveAs) + '">' + e.label + '</a></li>'
  }).join('\n        ')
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
    '<h2 class="govuk-heading-m">Start here</h2>',
    '<ul class="govuk-list govuk-list--bullet">',
    '        ' + items,
    '</ul>',
    '<p class="govuk-body govuk-!-margin-top-6"><a class="govuk-link" href="/">← Back to live prototype</a></p>',
    '</div>',
    '</body>',
    '</html>'
  ].join('\n')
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

// The variants modal is frozen at capture time with currentVariantSlug=null,
// so inside a snapshot it incorrectly marks "Current version" as Viewing
// (and its iterations list is missing this snapshot's own date because the
// folder didn't exist yet at capture). Flip the data-attribute the modal JS
// keys off so the trigger button stays hidden — the snapshot banner is the
// "you're on a snapshot" affordance.
function suppressVariantsModal (html) {
  return html.replace(/data-variants-exists="true"/g, 'data-variants-exists="false"')
}

function postProcess (html, opts) {
  let out = html
  out = stripAnyExistingSnapshotBanner(out)
  out = applySpecificRewrites(out, opts.pages)
  out = applyTabFallbacks(out, opts.tabFallbacks)
  out = applyPathFallbacks(out, opts.pathFallbacks)
  out = applyFormTransitions(out, opts.formTransitions)
  out = applyDeadHrefs(out, opts.deadHrefs)
  out = suppressVariantsModal(out)
  out = injectBanner(out, opts.banner)
  return out
}

// ---- Run -------------------------------------------------------------

async function main () {
  console.log('Snapshotting', manifest.pages.length, 'pages from', SERVER_URL)
  console.log('  Output:', path.relative(REPO_ROOT, outDir))
  console.log('')

  const banner = buildBanner(manifest.name, date)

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
    const processed = postProcess(html, {
      pages: manifest.pages,
      tabFallbacks: manifest.tabFallbacks,
      pathFallbacks: manifest.pathFallbacks,
      formTransitions: manifest.formTransitions,
      deadHrefs: manifest.deadHrefs,
      banner: banner
    })
    fs.writeFileSync(path.join(outDir, page.saveAs), processed)
    console.log('OK (' + processed.length + ' bytes)')
  }

  // Audit trail
  fs.writeFileSync(
    path.join(outDir, '_manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n'
  )

  // Index page
  const entries = (manifest.entryPages && manifest.entryPages.length > 0)
    ? manifest.entryPages
    : [{ saveAs: manifest.pages[0].saveAs, label: 'Start' }]
  fs.writeFileSync(path.join(outDir, 'index.html'), buildIndexHtml(manifest.name, date, entries))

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
