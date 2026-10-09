#!/usr/bin/env node
/*
 * build-confluence-doc.js — assemble a paste-ready Confluence HTML doc from a
 * set of screenshots + a table manifest.
 *
 * Why: Confluence has no connector here, so the lowest-friction transfer is
 * "open in browser → Select All → Copy → Paste into Confluence". When you copy
 * rendered HTML from a browser, the clipboard carries the real image bitmaps,
 * so Confluence Cloud re-uploads them as attachments and rebuilds the table —
 * table + images in ONE paste, no API token. This script produces that file.
 *
 * Zero dependencies (pure Node). Images are embedded as base64 data URIs so the
 * file is self-contained and copies cleanly.
 *
 * Usage:
 *   node build-confluence-doc.js <manifest.json> [output.html]
 *
 * Manifest shape:
 *   {
 *     "title":     "Apply for a licence: screen states",
 *     "intro":     "Optional one-line intro paragraph.",
 *     "imagesDir": "/abs/path/to/pngs",        // optional; defaults to manifest's dir
 *     "rows": [
 *       { "image": "01-list-pending.png", "state": "Pending list", "description": "...", "status": "Baseline" },
 *       { "state": "Heading only (no image)", "description": "...", "status": "" }
 *     ]
 *   }
 *
 * If "output.html" is omitted it writes <imagesDir>/confluence.html.
 */
const fs = require('fs')
const path = require('path')

function fail (msg) { console.error('Error: ' + msg); process.exit(1) }

const manifestPath = process.argv[2]
if (!manifestPath) fail('pass a manifest JSON path. Usage: node build-confluence-doc.js <manifest.json> [output.html]')

let manifest
try { manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) } catch (e) { fail('could not read/parse manifest: ' + e.message) }

const manifestDir = path.dirname(path.resolve(manifestPath))
const imagesDir = manifest.imagesDir ? path.resolve(manifestDir, manifest.imagesDir) : manifestDir
const outPath = path.resolve(process.argv[3] || path.join(imagesDir, 'confluence.html'))
require('./lib-local.js').outsideProject(outPath, 'the preview')
const rows = Array.isArray(manifest.rows) ? manifest.rows : []

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' }

function esc (s) {
  return String(s == null ? '' : s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

// Status → background colour (kept simple so it survives the paste; the text
// always carries the meaning even if Confluence strips the inline style).
function statusStyle (status) {
  const s = String(status || '').toLowerCase()
  let bg = '#f3f2f1', fg = '#0b0c0c' // grey default
  if (/success|done|pass|baseline|ok/.test(s)) { bg = '#cce2d8'; fg = '#005a30' }
  else if (/error|fail|warn|gap|broken/.test(s)) { bg = '#fbdfdf'; fg = '#942514' }
  else if (/info|note/.test(s)) { bg = '#d2e2f1'; fg = '#144e81' }
  return 'background:' + bg + ';color:' + fg + ';padding:2px 8px;border-radius:3px;font-weight:bold;font-size:13px;'
}

// An image is a file inside imagesDir, named in the manifest by its file name
function dataUri (file) {
  if (typeof file !== 'string' || path.isAbsolute(file) || file.split(/[\\/]/).includes('..')) fail('"image" must be a file name inside the images folder: ' + file)
  const abs = path.resolve(imagesDir, file)
  if (abs !== imagesDir && !abs.startsWith(imagesDir + path.sep)) fail('"image" must be inside the images folder: ' + file)
  if (!fs.existsSync(abs)) return null
  const ext = path.extname(abs).toLowerCase()
  const mime = MIME[ext] || 'image/png'
  const b64 = fs.readFileSync(abs).toString('base64')
  return 'data:' + mime + ';base64,' + b64
}

// ---- Build summary table -----------------------------------------------------
let missing = []
let tableRows = ''
rows.forEach(function (r, i) {
  tableRows += '\n      <tr>' +
    '<td style="text-align:center;">' + (i + 1) + '</td>' +
    '<td><strong>' + esc(r.state) + '</strong></td>' +
    '<td>' + esc(r.description) + '</td>' +
    '<td>' + (r.status ? '<span style="' + statusStyle(r.status) + '">' + esc(r.status) + '</span>' : '') + '</td>' +
    '</tr>'
})

// ---- Build per-state image sections -----------------------------------------
let sections = ''
rows.forEach(function (r, i) {
  if (!r.image) {
    sections += '\n  <h2>' + esc(r.state) + '</h2>' +
      (r.description ? '\n  <p>' + esc(r.description) + '</p>' : '')
    return
  }
  const uri = dataUri(r.image)
  sections += '\n  <h2>' + (i + 1) + '. ' + esc(r.state) + '</h2>'
  if (r.description) sections += '\n  <p>' + esc(r.description) + '</p>'
  if (uri) {
    sections += '\n  <p><img src="' + uri + '" alt="' + esc(r.state) +
      '" style="max-width:900px;width:100%;border:1px solid #b1b4b6;" /></p>'
  } else {
    missing.push(r.image)
    sections += '\n  <p style="color:#942514;"><em>[image not found: ' + esc(r.image) + ']</em></p>'
  }
})

const intro = manifest.intro ? '\n  <p>' + esc(manifest.intro) + '</p>' : ''

const html = '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="utf-8" />\n  <title>' +
  esc(manifest.title || 'Snapshot') + '</title>\n' +
  '  <style>\n' +
  '    body { font-family: Arial, Helvetica, sans-serif; color:#0b0c0c; max-width:1000px; margin:24px auto; padding:0 16px; line-height:1.5; }\n' +
  '    h1 { font-size:28px; } h2 { font-size:20px; margin-top:32px; border-top:1px solid #b1b4b6; padding-top:16px; }\n' +
  '    table { border-collapse:collapse; width:100%; margin:16px 0; }\n' +
  '    th, td { border:1px solid #b1b4b6; padding:8px 10px; text-align:left; vertical-align:top; font-size:14px; }\n' +
  '    th { background:#f3f2f1; }\n' +
  '    .hint { color:#505a5f; font-size:13px; }\n' +
  '  </style>\n</head>\n<body>\n' +
  '  <h1>' + esc(manifest.title || 'Snapshot') + '</h1>' + intro + '\n' +
  '  <p class="hint">This is a local preview. To put this in Confluence <strong>with the images</strong>, import the matching <strong>confluence.docx</strong> in this folder (Confluence page ••• menu → Import Word document). Pasting this HTML brings the table and text but Confluence strips the embedded images on paste — for those, use the .docx or drag the numbered PNGs onto the page.</p>\n' +
  '  <h2 style="border-top:none;padding-top:0;">Summary</h2>\n' +
  '  <table>\n    <thead>\n      <tr><th style="width:36px;">#</th><th>State</th><th>Description</th><th style="width:120px;">Status</th></tr>\n    </thead>\n    <tbody>' +
  tableRows + '\n    </tbody>\n  </table>\n' +
  '  <h2 style="border-top:none;">Screens</h2>' +
  sections + '\n</body>\n</html>\n'

try {
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, html)
} catch (e) { fail('could not write ' + outPath + ': ' + e.message) }

console.log('Wrote ' + outPath)
console.log('Rows: ' + rows.length + ' | images embedded: ' + (rows.filter(function (r) { return r.image }).length - missing.length))
if (missing.length) console.log('MISSING images (' + missing.length + '): ' + missing.join(', '))
