#!/usr/bin/env node
/*
 * Capture a static HTML snapshot of a prototype page and save it as a
 * dated iteration alongside the live .njk file.
 *
 * Why: dated iteration files (e.g. certificate-details--2026-04-23.njk)
 * extend shared layouts and includes, so later edits to those shared
 * files silently change the historical snapshot. Saving rendered HTML
 * freezes the page at the point of capture — no shared include risk.
 *
 * Usage:
 *   npm run dev                         # dev server must be running
 *   node scripts/snapshot-page.js <page-url> [date]
 *
 * Examples:
 *   node scripts/snapshot-page.js /v3/certificates-of-compliance/mvp/certificates
 *   node scripts/snapshot-page.js /v3/certificates-of-compliance/mvp/certificate-details?orgId=554433 2026-04-23
 *
 * Output file:
 *   app/views/<folder>/<basename>--<date>.html
 *   where <folder>/<basename> come from the URL path (without query).
 *
 * GOTCHA — conditional sections depend on the record you capture.
 *   Pages with {% if %} branches only include the active branches in the
 *   snapshot. For example, certificate-details hides the Declaration
 *   block when the chosen orgId has not submitted yet, and shows
 *   different banners for Pending / Accepted / Cancelled certs.
 *   Before capturing, pick a query that triggers the fullest version of
 *   the page (a "happy path" submitted record, an accepted review, etc).
 *   If multiple states matter, take more than one snapshot and
 *   distinguish them with a slug suffix (e.g. --2026-04-23-cancelled).
 *
 * GOTCHA — tabs must render every panel.
 *   For a snapshot to support tab navigation, the template must render
 *   every <div class="govuk-tabs__panel"> into the DOM, with the
 *   inactive ones marked govuk-tabs__panel--hidden. If only the active
 *   panel is rendered, every other tab's content is lost forever. This
 *   script aborts if it detects fewer panels than tab links — fix the
 *   include first, then re-run. See "Tabbed list pages — snapshot rule"
 *   in CLAUDE.md and the reference implementation at
 *   app/views/v3/certificates-of-compliance/mvp/includes/submissions-tabs--simplified.njk.
 */

const fs = require('fs')
const path = require('path')
const http = require('http')

const SERVER_URL = process.env.PROTOTYPE_URL || 'http://localhost:3000'

function usage () {
  console.error('Usage: node scripts/snapshot-page.js <page-url> [date]')
  console.error('Example: node scripts/snapshot-page.js /v3/certificates-of-compliance/mvp/certificates')
  process.exit(1)
}

const inputUrl = process.argv[2]
if (!inputUrl || !inputUrl.startsWith('/')) { usage() }

const today = new Date().toISOString().slice(0, 10)
const date = process.argv[3] || today
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
  console.error('Date must be YYYY-MM-DD, got:', date)
  process.exit(1)
}

// Split path and query
const [pathOnly] = inputUrl.split('?')
const parts = pathOnly.split('/').filter(Boolean) // e.g. ['v3', 'certificates-of-compliance', 'mvp', 'certificates']
if (parts.length < 2) {
  console.error('Page URL must point to a template under app/views/')
  process.exit(1)
}

const baseName = parts[parts.length - 1]
const folderParts = parts.slice(0, -1)
const outDir = path.join(__dirname, '..', 'app', 'views', ...folderParts)
const outFile = path.join(outDir, baseName + '--' + date + '.html')

if (!fs.existsSync(outDir)) {
  console.error('Target folder does not exist:', outDir)
  process.exit(1)
}

// Fetch rendered HTML from the live dev server
const url = SERVER_URL + inputUrl
console.log('Fetching', url)

http.get(url, function (res) {
  if (res.statusCode !== 200) {
    console.error('Unexpected status:', res.statusCode, res.statusMessage)
    res.resume()
    process.exit(1)
  }

  let body = ''
  res.setEncoding('utf8')
  res.on('data', function (chunk) { body += chunk })
  res.on('end', function () {
    // Safety check: tabbed pages must render every panel into the DOM,
    // otherwise tab navigation is dead in the snapshot. Count tab links
    // vs panels and abort if we have fewer panels than tabs.
    const tabLinkCount = (body.match(/class="govuk-tabs__tab"/g) || []).length
    const tabPanelCount = (body.match(/class="govuk-tabs__panel(?:[ "])/g) || []).length
    if (tabLinkCount > 0 && tabPanelCount < tabLinkCount) {
      console.error('')
      console.error('  ✗ Snapshot aborted: tabbed page is not snapshot-safe.')
      console.error('    Found ' + tabLinkCount + ' tab link(s) but only ' + tabPanelCount + ' panel(s).')
      console.error('    Snapshots need every panel rendered into the DOM so the')
      console.error('    GOV.UK Tabs JS can toggle them. Fix the include to render')
      console.error('    all panels (use govuk-tabs__panel--hidden for inactive ones)')
      console.error('    then re-run.')
      console.error('')
      console.error('    Reference implementation:')
      console.error('      app/views/v3/certificates-of-compliance/mvp/includes/submissions-tabs--simplified.njk')
      console.error('')
      process.exit(1)
    }

    // Rewrite variants-modal overlay markers so the snapshot does NOT
    // trigger the "View other versions" phase-banner button on itself —
    // a frozen snapshot should not advertise iterations of itself.
    const cleaned = body
      .replace(/data-variants-exists="true"/g, 'data-variants-exists="false"')
      .replace(/<!-- snapshot-banner -->[\s\S]*?<!-- \/snapshot-banner -->/g, '')

    const banner = '<!-- snapshot-banner -->\n'
      + '<div style="background:#1d70b8;color:#fff;padding:10px 20px;font-family:\'GDS Transport\',arial,sans-serif;font-size:16px;text-align:center;">\n'
      + '  Static snapshot captured ' + date + ' — interactive features are disabled.\n'
      + '</div>\n'
      + '<!-- /snapshot-banner -->'

    const withBanner = cleaned.replace(/(<body[^>]*>)/, '$1\n' + banner + '\n')

    fs.writeFileSync(outFile, withBanner)
    console.log('Wrote', path.relative(path.join(__dirname, '..'), outFile))
  })
}).on('error', function (err) {
  console.error('Fetch failed:', err.message)
  console.error('Is the dev server running at', SERVER_URL + '?')
  process.exit(1)
})
