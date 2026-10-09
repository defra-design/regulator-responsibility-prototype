#!/usr/bin/env node
/*
 * build-confluence-docx.js — assemble a Confluence-importable Word .docx from a
 * set of screenshots + a table manifest.
 *
 * Why: Confluence Cloud strips base64 images out of pasted HTML, so HTML paste
 * loses the pictures. A .docx imported via Confluence's "Import Word document"
 * embeds the images inline — and needs no API token. This builds that .docx.
 *
 * Zero dependencies: a tiny ZIP writer (below) assembles the OOXML package;
 * PNG size is read from the IHDR chunk. Images must be PNGs inside imagesDir.
 * The output is never written inside the project (the current folder).
 *
 * Usage:
 *   node build-confluence-docx.js <manifest.json> [output.docx]
 *
 * Manifest (same as build-confluence-doc.js):
 *   { "title": "...", "intro": "...", "imagesDir": "...optional...",
 *     "rows": [ {"image":"01.png","state":"...","description":"...","status":"Success"}, ... ] }
 *
 * If output omitted, writes <imagesDir>/confluence.docx.
 */
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

// ---- minimal ZIP writer (store/deflate, no deps) ----------------------------
const CRC_TABLE = (function () {
  const t = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
    t[n] = c >>> 0
  }
  return t
})()
function crc32 (buf) {
  let c = 0xFFFFFFFF
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8)
  return (c ^ 0xFFFFFFFF) >>> 0
}
// Fixed DOS date/time (2026-01-01 00:00) so output is deterministic.
const DOS_TIME = 0
const DOS_DATE = ((2026 - 1980) << 9) | (1 << 5) | 1

function zip (entries) {
  // entries: [{ name, data:Buffer, store:bool }]
  const chunks = []
  const central = []
  let offset = 0
  for (const e of entries) {
    const nameBuf = Buffer.from(e.name, 'utf8')
    const crc = crc32(e.data)
    const comp = e.store ? e.data : zlib.deflateRawSync(e.data)
    const method = e.store ? 0 : 8
    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0, 6)
    local.writeUInt16LE(method, 8)
    local.writeUInt16LE(DOS_TIME, 10)
    local.writeUInt16LE(DOS_DATE, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(comp.length, 18)
    local.writeUInt32LE(e.data.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)
    local.writeUInt16LE(0, 28)
    chunks.push(local, nameBuf, comp)

    const cd = Buffer.alloc(46)
    cd.writeUInt32LE(0x02014b50, 0)
    cd.writeUInt16LE(20, 4)
    cd.writeUInt16LE(20, 6)
    cd.writeUInt16LE(0, 8)
    cd.writeUInt16LE(method, 10)
    cd.writeUInt16LE(DOS_TIME, 12)
    cd.writeUInt16LE(DOS_DATE, 14)
    cd.writeUInt32LE(crc, 16)
    cd.writeUInt32LE(comp.length, 20)
    cd.writeUInt32LE(e.data.length, 24)
    cd.writeUInt16LE(nameBuf.length, 28)
    cd.writeUInt16LE(0, 30) // extra
    cd.writeUInt16LE(0, 32) // comment
    cd.writeUInt16LE(0, 34) // disk
    cd.writeUInt16LE(0, 36) // internal attrs
    cd.writeUInt32LE(0, 38) // external attrs
    cd.writeUInt32LE(offset, 42)
    central.push(Buffer.concat([cd, nameBuf]))

    offset += local.length + nameBuf.length + comp.length
  }
  const cdBuf = Buffer.concat(central)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(cdBuf.length, 12)
  eocd.writeUInt32LE(offset, 16)
  return Buffer.concat([Buffer.concat(chunks), cdBuf, eocd])
}

// ---- helpers ----------------------------------------------------------------
const EMU_PER_INCH = 914400
const MAX_IMG_WIDTH_EMU = 6 * EMU_PER_INCH
const CONTENT_WIDTH_TWIPS = 9360
const STATUS_FILL = {
  success: 'CCE2D8', done: 'CCE2D8', pass: 'CCE2D8', baseline: 'F3F2F1',
  error: 'FBDFDF', fail: 'FBDFDF', warn: 'FBDFDF', gap: 'FBDFDF', broken: 'FBDFDF',
  info: 'D2E2F1', note: 'D2E2F1'
}
// Safe in text and in single- or double-quoted attributes; control characters
// are not allowed in XML 1.0, so they go
function esc (s) {
  return String(s == null ? '' : s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')
}
function statusFill (s) { return STATUS_FILL[String(s || '').trim().toLowerCase()] || 'F3F2F1' }
function pngSize (file) {
  try {
    const fd = fs.openSync(file, 'r')
    const buf = Buffer.alloc(24)
    fs.readSync(fd, buf, 0, 24, 0)
    fs.closeSync(fd)
    if (buf.toString('latin1', 0, 8) !== '\x89PNG\r\n\x1a\n') return null
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) }
  } catch (e) { return null }
}

// ---- main -------------------------------------------------------------------
function fail (msg) { console.error('Error: ' + msg); process.exit(1) }
const manifestPath = process.argv[2]
if (!manifestPath) fail('pass a manifest JSON path. Usage: node build-confluence-docx.js <manifest.json> [output.docx]')
let manifest
try { manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) } catch (e) { fail('could not read/parse manifest: ' + e.message) }
const manifestDir = path.dirname(path.resolve(manifestPath))
const imagesDir = manifest.imagesDir ? path.resolve(manifestDir, manifest.imagesDir) : manifestDir
const outPath = path.resolve(process.argv[3] || path.join(imagesDir, 'confluence.docx'))
require('./lib-local.js').outsideProject(outPath, 'the document')
// An image is a PNG inside imagesDir, named in the manifest by its file name
function imageFile (name) {
  if (typeof name !== 'string' || path.isAbsolute(name) || name.split(/[\\/]/).includes('..')) return { bad: 'must be a file name inside the images folder' }
  const abs = path.resolve(imagesDir, name)
  if (abs !== imagesDir && !abs.startsWith(imagesDir + path.sep)) return { bad: 'must be inside the images folder' }
  if (path.extname(abs).toLowerCase() !== '.png') return { bad: 'must be a PNG' }
  if (!fs.existsSync(abs)) return { bad: null }
  if (!pngSize(abs)) return { bad: 'must be a PNG (the file is not one)' }
  return { abs: abs }
}
const rows = Array.isArray(manifest.rows) ? manifest.rows : []
const title = manifest.title || 'Snapshot'
const intro = manifest.intro || ''

const media = []          // { arc, data }
const rels = []           // { rid, target }
const missing = []
const imgForRow = {}      // index -> { rid, cx, cy, name }
let imgN = 0
rows.forEach(function (r, i) {
  if (!r.image) return
  const img = imageFile(r.image)
  if (img.bad) fail('row ' + (i + 1) + ': "image" ' + img.bad + ': ' + r.image)
  if (!img.abs) { missing.push(r.image); return }
  const abs = img.abs
  imgN++
  const arc = 'media/image' + imgN + '.png'
  const rid = 'rIdImg' + imgN
  media.push({ arc: arc, data: fs.readFileSync(abs) })
  rels.push({ rid: rid, target: arc })
  const sz = pngSize(abs)
  const cx = MAX_IMG_WIDTH_EMU
  const cy = Math.round(MAX_IMG_WIDTH_EMU * sz.h / sz.w)
  imgForRow[i] = { rid: rid, cx: cx, cy: cy, n: imgN, name: path.basename(r.image) }
})

function para (text, opts) {
  opts = opts || {}
  const ppr = opts.style ? "<w:pPr><w:pStyle w:val='" + opts.style + "'/></w:pPr>" : ''
  let rpr = ''
  if (opts.bold || opts.size || opts.color) {
    rpr = '<w:rPr>' + (opts.bold ? '<w:b/>' : '') +
      (opts.size ? "<w:sz w:val='" + opts.size + "'/>" : '') +
      (opts.color ? "<w:color w:val='" + opts.color + "'/>" : '') + '</w:rPr>'
  }
  return '<w:p>' + ppr + '<w:r>' + rpr + "<w:t xml:space='preserve'>" + esc(text) + '</w:t></w:r></w:p>'
}
function imagePara (im) {
  return '<w:p><w:r><w:drawing>' +
    "<wp:inline distT='0' distB='0' distL='0' distR='0'>" +
    "<wp:extent cx='" + im.cx + "' cy='" + im.cy + "'/>" +
    "<wp:effectExtent l='0' t='0' r='0' b='0'/>" +
    "<wp:docPr id='" + im.n + "' name='" + esc(im.name) + "'/>" +
    "<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a='http://schemas.openxmlformats.org/drawingml/2006/main' noChangeAspect='1'/></wp:cNvGraphicFramePr>" +
    "<a:graphic xmlns:a='http://schemas.openxmlformats.org/drawingml/2006/main'>" +
    "<a:graphicData uri='http://schemas.openxmlformats.org/drawingml/2006/picture'>" +
    "<pic:pic xmlns:pic='http://schemas.openxmlformats.org/drawingml/2006/picture'>" +
    "<pic:nvPicPr><pic:cNvPr id='" + im.n + "' name='" + esc(im.name) + "'/><pic:cNvPicPr/></pic:nvPicPr>" +
    "<pic:blipFill><a:blip r:embed='" + im.rid + "'/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>" +
    "<pic:spPr><a:xfrm><a:off x='0' y='0'/><a:ext cx='" + im.cx + "' cy='" + im.cy + "'/></a:xfrm>" +
    "<a:prstGeom prst='rect'><a:avLst/></a:prstGeom></pic:spPr>" +
    '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>'
}
function cell (text, width, fill, bold) {
  const shd = fill ? "<w:shd w:val='clear' w:color='auto' w:fill='" + fill + "'/>" : ''
  const tcpr = "<w:tcPr><w:tcW w:w='" + width + "' w:type='dxa'/>" + shd + '</w:tcPr>'
  const rpr = bold ? '<w:rPr><w:b/></w:rPr>' : ''
  return '<w:tc>' + tcpr + '<w:p><w:r>' + rpr + "<w:t xml:space='preserve'>" + esc(text) + '</w:t></w:r></w:p></w:tc>'
}

const body = []
body.push(para(title, { style: 'Heading1', bold: true, size: 40 }))
if (intro) body.push(para(intro))
body.push(para('Imported from a prototype snapshot. Screenshots are embedded below.', { color: '505A5F', size: 18 }))

// summary table
const W = { num: 500, state: 2200, desc: 5160, status: 1500 }
const borders = '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
  .map(function (b) { return '<w:' + b + " w:val='single' w:sz='4' w:space='0' w:color='B1B4B6'/>" }).join('') + '</w:tblBorders>'
const grid = '<w:tblGrid>' + [W.num, W.state, W.desc, W.status].map(function (w) { return "<w:gridCol w:w='" + w + "'/>" }).join('') + '</w:tblGrid>'
const tbl = ["<w:tbl><w:tblPr><w:tblW w:w='" + CONTENT_WIDTH_TWIPS + "' w:type='dxa'/>" + borders + '</w:tblPr>' + grid]
tbl.push('<w:tr>' + cell('#', W.num, 'F3F2F1', true) + cell('State', W.state, 'F3F2F1', true) +
  cell('Description', W.desc, 'F3F2F1', true) + cell('Status', W.status, 'F3F2F1', true) + '</w:tr>')
rows.forEach(function (r, i) {
  tbl.push('<w:tr>' + cell(String(i + 1), W.num) + cell(r.state, W.state, null, true) +
    cell(r.description, W.desc) + cell(r.status, W.status, r.status ? statusFill(r.status) : null) + '</w:tr>')
})
tbl.push('</w:tbl>')
body.push(para('Summary', { style: 'Heading2', bold: true, size: 30 }))
body.push(tbl.join(''))

// per-state screens
body.push(para('Screens', { style: 'Heading2', bold: true, size: 30 }))
rows.forEach(function (r, i) {
  body.push(para((i + 1) + '. ' + (r.state || ''), { style: 'Heading2', bold: true, size: 28 }))
  if (r.description) body.push(para(r.description))
  if (imgForRow[i]) body.push(imagePara(imgForRow[i]))
  else if (r.image) body.push(para('[image not found: ' + r.image + ']', { color: '942514' }))
})

const sect = "<w:sectPr><w:pgSz w:w='12240' w:h='15840'/><w:pgMar w:top='1440' w:right='1440' w:bottom='1440' w:left='1440' w:header='720' w:footer='720' w:gutter='0'/></w:sectPr>"
const documentXml = "<?xml version='1.0' encoding='UTF-8' standalone='yes'?>" +
  "<w:document xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main' " +
  "xmlns:r='http://schemas.openxmlformats.org/officeDocument/2006/relationships' " +
  "xmlns:wp='http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing' " +
  "xmlns:a='http://schemas.openxmlformats.org/drawingml/2006/main' " +
  "xmlns:pic='http://schemas.openxmlformats.org/drawingml/2006/picture'>" +
  '<w:body>' + body.join('') + sect + '</w:body></w:document>'

const stylesXml = "<?xml version='1.0' encoding='UTF-8' standalone='yes'?>" +
  "<w:styles xmlns:w='http://schemas.openxmlformats.org/wordprocessingml/2006/main'>" +
  "<w:style w:type='paragraph' w:default='1' w:styleId='Normal'><w:name w:val='Normal'/></w:style>" +
  "<w:style w:type='paragraph' w:styleId='Heading1'><w:name w:val='heading 1'/><w:basedOn w:val='Normal'/><w:pPr><w:outlineLvl w:val='0'/></w:pPr><w:rPr><w:b/><w:sz w:val='40'/></w:rPr></w:style>" +
  "<w:style w:type='paragraph' w:styleId='Heading2'><w:name w:val='heading 2'/><w:basedOn w:val='Normal'/><w:pPr><w:outlineLvl w:val='1'/></w:pPr><w:rPr><w:b/><w:sz w:val='30'/></w:rPr></w:style>" +
  '</w:styles>'

const contentTypes = "<?xml version='1.0' encoding='UTF-8' standalone='yes'?>" +
  "<Types xmlns='http://schemas.openxmlformats.org/package/2006/content-types'>" +
  "<Default Extension='rels' ContentType='application/vnd.openxmlformats-package.relationships+xml'/>" +
  "<Default Extension='xml' ContentType='application/xml'/>" +
  "<Default Extension='png' ContentType='image/png'/>" +
  "<Override PartName='/word/document.xml' ContentType='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'/>" +
  "<Override PartName='/word/styles.xml' ContentType='application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml'/>" +
  '</Types>'

const rootRels = "<?xml version='1.0' encoding='UTF-8' standalone='yes'?>" +
  "<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'>" +
  "<Relationship Id='rId1' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument' Target='word/document.xml'/>" +
  '</Relationships>'

const docRels = "<?xml version='1.0' encoding='UTF-8' standalone='yes'?>" +
  "<Relationships xmlns='http://schemas.openxmlformats.org/package/2006/relationships'>" +
  "<Relationship Id='rIdStyles' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles' Target='styles.xml'/>" +
  rels.map(function (x) { return "<Relationship Id='" + x.rid + "' Type='http://schemas.openxmlformats.org/officeDocument/2006/relationships/image' Target='" + x.target + "'/>" }).join('') +
  '</Relationships>'

const entries = [
  { name: '[Content_Types].xml', data: Buffer.from(contentTypes, 'utf8') },
  { name: '_rels/.rels', data: Buffer.from(rootRels, 'utf8') },
  { name: 'word/document.xml', data: Buffer.from(documentXml, 'utf8') },
  { name: 'word/styles.xml', data: Buffer.from(stylesXml, 'utf8') },
  { name: 'word/_rels/document.xml.rels', data: Buffer.from(docRels, 'utf8') }
]
media.forEach(function (m) { entries.push({ name: 'word/' + m.arc, data: m.data, store: true }) })

try {
  fs.mkdirSync(path.dirname(outPath), { recursive: true })
  fs.writeFileSync(outPath, zip(entries))
} catch (e) { fail('could not write ' + outPath + ': ' + e.message) }
console.log('Wrote ' + outPath)
console.log('Rows: ' + rows.length + ' | images embedded: ' + media.length)
if (missing.length) console.log('MISSING images (' + missing.length + '): ' + missing.join(', '))
