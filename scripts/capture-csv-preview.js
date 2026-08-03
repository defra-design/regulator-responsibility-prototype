#!/usr/bin/env node
/*
 * Capture a picture of a CSV export for a change record.
 *
 * Why this exists: when a change adds or alters a download, the question
 * everyone asks is "what's in the file?". A before/after screenshot of the page
 * shows the link, not the columns. This renders the actual CSV the prototype
 * serves as a spreadsheet-style table and screenshots it, so the record answers
 * the question without anyone downloading anything.
 *
 * The file is fetched live from the running prototype, so the picture cannot
 * drift from what the route actually produces.
 *
 * Images land in app/assets/images/changes/<slug>/ alongside the before/after
 * shots, at scale 1 to match them.
 *
 * Usage:
 *   npm run dev                                   # dev server must be running
 *   node scripts/capture-csv-preview.js <slug> <csv-url> <label> [--rows=6]
 *
 * Example:
 *   node scripts/capture-csv-preview.js download-all-submissions \
 *     "/v3/.../export-submissions?tab=pending&producer-type=direct-producer" \
 *     "Pending"
 *
 * Then add to app/data/changes/<slug>.json:
 *   "samples": [
 *     { "label": "Pending", "image": "changes/<slug>/csv--pending.png",
 *       "caption": "..." }
 *   ]
 */

const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const IMAGES_DIR = path.join(ROOT, 'app', 'assets', 'images', 'changes')
const PROTOTYPE_URL = process.env.PROTOTYPE_URL || 'http://localhost:3000'
// Enough rows to show the shape of the data without turning the record into a
// data dump — the point is the columns, not the contents.
const DEFAULT_ROWS = 6

function usage (message) {
  if (message) console.error('Error: ' + message + '\n')
  console.error('Usage: node scripts/capture-csv-preview.js <slug> <csv-url> <label> [--rows=N]')
  console.error('Example: node scripts/capture-csv-preview.js my-change "/v3/.../export?tab=pending" "Pending"')
  process.exit(1)
}

function slugify (value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

// Minimal CSV reader — enough for the quoted, comma-separated files the
// prototype's export routes emit ("" escapes a quote inside a field).
function parseCsv (text) {
  const rows = []
  let row = []
  let field = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++ } else if (ch === '"') { quoted = false } else { field += ch }
    } else if (ch === '"') {
      quoted = true
    } else if (ch === ',') {
      row.push(field); field = ''
    } else if (ch === '\n') {
      row.push(field); rows.push(row); row = []; field = ''
    } else if (ch !== '\r') {
      field += ch
    }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row) }
  return rows.filter(function (r) { return r.length && r.join('') !== '' })
}

function escapeHtml (s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

// A title row is one populated cell on its own — the export routes put the list
// name and download date there, above the header.
function isTitleRow (row) {
  return row.length === 1 || row.slice(1).every(function (c) { return c === '' })
}

function buildHtml (rows, maxRows) {
  const hasTitle = rows.length && isTitleRow(rows[0])
  const title = hasTitle ? rows[0][0] : null
  const header = rows[hasTitle ? 1 : 0] || []
  const body = rows.slice(hasTitle ? 2 : 1)
  const shown = body.slice(0, maxRows)
  const hidden = body.length - shown.length

  const cells = function (arr, tag) {
    return arr.map(function (c) { return '<' + tag + '>' + escapeHtml(c) + '</' + tag + '>' }).join('')
  }

  return '<!doctype html><meta charset="utf-8"><style>' +
    'body{margin:0;padding:16px;background:#fff;' +
    'font-family:"GDS Transport",arial,sans-serif;font-size:15px;color:#0b0c0c}' +
    'table{border-collapse:collapse}' +
    'caption{text-align:left;font-weight:700;padding:0 0 10px;font-size:16px}' +
    'th,td{border:1px solid #b1b4b6;padding:6px 10px;white-space:nowrap;text-align:left}' +
    'th{background:#f3f2f1;font-weight:700}' +
    'tbody tr:nth-child(even) td{background:#fafafa}' +
    'p.more{margin:10px 0 0;color:#505a5f;font-size:14px}' +
    '</style>' +
    '<table>' +
    (title ? '<caption>' + escapeHtml(title) + '</caption>' : '') +
    '<thead><tr>' + cells(header, 'th') + '</tr></thead>' +
    '<tbody>' + shown.map(function (r) { return '<tr>' + cells(r, 'td') + '</tr>' }).join('') + '</tbody>' +
    '</table>' +
    (hidden > 0 ? '<p class="more">… and ' + hidden + ' more row' + (hidden === 1 ? '' : 's') + '</p>' : '') +
    (body.length === 0 ? '<p class="more">No data rows — this tab is empty.</p>' : '')
}

async function main () {
  const argv = process.argv.slice(2)
  const positional = argv.filter(function (a) { return !a.startsWith('--') })
  const flags = argv.filter(function (a) { return a.startsWith('--') })

  const slug = positional[0]
  const csvUrl = positional[1]
  const label = positional[2]

  if (!slug) usage('missing <slug>')
  if (!csvUrl || !csvUrl.startsWith('/')) usage('<csv-url> must start with /')
  if (!label) usage('missing <label>')

  const rowsFlag = flags.find(function (f) { return f.startsWith('--rows=') })
  const maxRows = rowsFlag ? parseInt(rowsFlag.split('=')[1], 10) : DEFAULT_ROWS

  const res = await fetch(PROTOTYPE_URL + csvUrl)
  if (!res.ok) {
    console.error('Error: ' + PROTOTYPE_URL + csvUrl + ' returned ' + res.status)
    console.error('Is the dev server running? (npm run dev)')
    process.exit(1)
  }
  const rows = parseCsv(await res.text())
  if (!rows.length) usage('that URL returned no CSV rows')

  const changeDir = path.join(IMAGES_DIR, slugify(slug))
  fs.mkdirSync(changeDir, { recursive: true })
  const outPath = path.join(changeDir, 'csv--' + slugify(label) + '.png')

  const { chromium } = require('playwright')
  const browser = await chromium.launch()
  const page = await browser.newPage({ deviceScaleFactor: 1 })
  await page.setContent(buildHtml(rows, maxRows), { waitUntil: 'load' })

  // These tables are wider than a default viewport — a file with contact
  // columns runs past 1280px — and anything past the edge is silently cropped
  // out of the shot. Grow the viewport to the content first, so every column
  // makes it into the picture. That is the whole point of the image.
  const size = await page.evaluate(function () {
    const d = document.documentElement
    return { width: Math.ceil(d.scrollWidth), height: Math.ceil(d.scrollHeight) }
  })
  await page.setViewportSize({ width: size.width + 8, height: size.height + 8 })
  await page.locator('body').screenshot({ path: outPath })
  await browser.close()

  console.log('Wrote ' + outPath)
  const recordPath = path.relative(path.join(ROOT, 'app', 'assets', 'images'), outPath)
  console.log('')
  console.log('For app/data/changes/' + slugify(slug) + '.json:')
  console.log('  { "label": "' + label + '", "image": "' + recordPath.split(path.sep).join('/') + '" }')
}

main()
