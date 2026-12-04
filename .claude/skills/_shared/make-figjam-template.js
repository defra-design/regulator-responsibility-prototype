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

const message = Object.assign({}, m)
;['nodeChanges', 'blobs', 'clipboardSelectionRegions', 'pasteFileKey', 'pasteID'].forEach(k => delete message[k])

const T = {
  version,
  schema: kiwi.toB64(new Uint8Array(zlib.deflateRawSync(unpack(chunks[0])))),
  message,
  nodes: { document: of('DOCUMENT'), canvas: canvases[0], internalCanvas: canvases[canvases.length - 1], image, text, connector },
  imagePaint,
  connectorLabel,
  blobs: (m.blobs || []).map(b => b.bytes)
}
const json = kiwi.toJson(T)
if (/figma\.com\/img|s3-/.test(json)) throw new Error('An image link is still in the template')

const client = path.join(__dirname, 'figjam-client.js')
const src = fs.readFileSync(client, 'utf8')
const out = src.replace(/(\/\/ TEMPLATE-START\n)[^]*?(\n *\/\/ TEMPLATE-END)/, '$1  // Made ' + new Date().toISOString().slice(0, 10) + ' by make-figjam-template.js, format version ' + version + '\n  var TEMPLATE = ' + json + '$2')
if (out === src) throw new Error('No TEMPLATE-START / TEMPLATE-END markers in figjam-client.js')
fs.writeFileSync(client, out)
console.log('Template written: format version ' + version + ', ' + Math.round(json.length / 1024) + ' KB')
