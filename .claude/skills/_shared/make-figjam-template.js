#!/usr/bin/env node
/*
 * make-figjam-template.js — refresh the node templates Copy to FigJam clones,
 * when FigJam changes its format and pastes stop working.
 *
 *   1. In a FigJam board you can throw away, add one pasted screenshot, one
 *      text box, two shapes joined by a connector. Select them all and copy.
 *   2. Paste into tools/clipboard-inspector.html and Download JSON.
 *   3. node make-figjam-template.js <that file>
 *
 * Writes the template into figjam-client.js. The copy names your FigJam file:
 * its ID, image links and node names are not kept. Delete the download after.
 * Needs Node 22.15+ (FigJam compresses the copy with zstd).
 */
const fs = require('fs')
const path = require('path')
const zlib = require('zlib')
const { kiwi } = require('./figjam-client')

const dump = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'))
const html = (dump.pasteEvent || dump).find(x => x.type === 'text/html').data
const bytes = kiwi.fromB64(html.split('<!--(figma)')[1].split('(/figma)-->')[0])
const { version, chunks } = kiwi.readArchive(bytes)
const unpack = b => b[0] === 0x28 && b[1] === 0xb5 ? zlib.zstdDecompressSync(b) : zlib.inflateRawSync(b)
const S = kiwi.decodeSchema(new Uint8Array(unpack(chunks[0])))
const m = kiwi.decode(S, 'Message', new Uint8Array(unpack(chunks[1])))

const of = type => {
  const n = m.nodeChanges.find(x => x.type === type)
  if (!n) throw new Error('The copy has no ' + type + ': copy a screenshot, a text box and two shapes joined by a connector')
  return n
}
const canvases = m.nodeChanges.filter(n => n.type === 'CANVAS')
const image = of('ROUNDED_RECTANGLE')
const imagePaint = image.fillPaints.find(p => p.type === 'IMAGE')
if (!imagePaint) throw new Error('The rectangle has no picture in it: copy a pasted screenshot')
delete imagePaint.image; delete imagePaint.imageThumbnail; delete imagePaint.thumbHash
imagePaint.altText = ''
image.fillPaints = []
const text = of('TEXT')
text.textData.characters = ''
delete text.derivedTextData
const isText = o => JSON.stringify(o.guidPath.guids) === JSON.stringify([{ sessionID: 40000000, localID: 1 }])
const connectorLabel = of('SHAPE_WITH_TEXT').nodeGenerationData.overrides.find(isText)
connectorLabel.textData.characters = ''
const connector = of('CONNECTOR')
connector.nodeGenerationData.overrides = connector.nodeGenerationData.overrides.filter(o => !isText(o))
;[image, text, connector].forEach(n => { delete n.guid; delete n.parentIndex; n.name = '' })

// Keep only what a paste needs: anything new FigJam adds stays out
const MESSAGE_KEYS = ['type', 'sessionID', 'ackID', 'pasteIsPartiallyOutsideEnclosingFrame', 'pastePageId', 'isCut', 'pasteEditorType', 'publishedAssetGuids', 'pasteAssetType', 'nodeChangeOrder']
const message = {}
MESSAGE_KEYS.forEach(k => { if (k in m) message[k] = m[k] })
const NODE_KEYS = ['guid', 'phase', 'parentIndex', 'type', 'name', 'visible', 'opacity', 'transform', 'backgroundOpacity', 'backgroundEnabled', 'internalOnly']
const bare = n => { const o = {}; NODE_KEYS.forEach(k => { if (k in n) o[k] = n[k] }); return o }

// Keep only the blobs the connector's line geometry points at; empty the rest
const used = new Set()
;(function walk (v) {
  if (!v || typeof v !== 'object' || v instanceof Uint8Array) return
  for (const k in v) { if (/Blob$/.test(k) && typeof v[k] === 'number') used.add(v[k]); else walk(v[k]) }
})(connector.derivedImmutableFrameData)
const PNG = [0x89, 0x50, 0x4e, 0x47]
const blobs = (m.blobs || []).map((b, i) => {
  if (!used.has(i)) return new Uint8Array(0)
  if (PNG.every((x, j) => b.bytes[j] === x)) throw new Error('A picture is in the connector geometry: copy again')
  return b.bytes
})

const T = {
  version,
  schema: kiwi.toB64(new Uint8Array(zlib.deflateRawSync(unpack(chunks[0])))),
  message,
  nodes: { document: bare(of('DOCUMENT')), canvas: bare(canvases[0]), internalCanvas: bare(canvases[canvases.length - 1]), image, text, connector },
  imagePaint,
  connectorLabel,
  blobs
}
// Style IDs could point at a real team library: reset them to unset
const UNSET = { guid: { sessionID: 4294967295, localID: 4294967295 } }
;(function reset (v) {
  if (!v || typeof v !== 'object' || v instanceof Uint8Array) return
  for (const k in v) { if (/^styleId/.test(k) && v[k] && v[k].guid) v[k] = UNSET; else reset(v[k]) }
})(T)
// Refuse anything that looks like a person, a link or a key
;(function scan (v, at) {
  if (typeof v === 'string') {
    if (/@|https?:|figma\.com|s3-|[A-Za-z0-9]{20,}/.test(v)) throw new Error('Something that may identify the board is in ' + at + ': ' + v.slice(0, 40))
    return
  }
  if (!v || typeof v !== 'object' || v instanceof Uint8Array) return
  for (const k in v) if (k !== 'schema') scan(v[k], at + '.' + k)
})(T, 'template')
const json = kiwi.toJson(T).replace(/</g, '\\u003c')

const client = path.join(__dirname, 'figjam-client.js')
const src = fs.readFileSync(client, 'utf8')
const out = src.replace(/(\/\/ TEMPLATE-START\n)[^]*?(\n *\/\/ TEMPLATE-END)/, function (all, start, end) {
  return start + '  // Made ' + new Date().toISOString().slice(0, 10) + ' by make-figjam-template.js, format version ' + version + '\n  var TEMPLATE = ' + json + end
})
if (out === src) throw new Error('No TEMPLATE-START / TEMPLATE-END markers in figjam-client.js')
fs.writeFileSync(client, out)
console.log('Template written: format version ' + version + ', ' + Math.round(json.length / 1024) + ' KB')
