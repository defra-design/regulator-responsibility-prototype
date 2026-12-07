/*
 * figjam-client.js — "Copy to FigJam", shared by the diagram skills.
 * Builders inline it after doc-export-client.js; Node loads it for tests and
 * for make-figjam-template.js.
 *
 * FigJam's clipboard is text/html carrying Figma's own scene format
 * ("fig-kiwi": a kiwi-encoded message, github.com/evanw/kiwi). Proved by
 * pasting test copies into FigJam (4 Dec 2026):
 *   - a copy made outside Figma pastes, with the data deflate-compressed
 *   - a screenshot pastes when its PNG travels in the copy (Image.dataBlob)
 *   - text shows only with its layout data removed AND its name changed to
 *     match (autoRename off); sizes are not recomputed, so set them here
 *   - connectors stay joined to the nodes they name, labelled and coloured
 * Nodes are cloned from a real FigJam copy (TEMPLATE below, made by
 * make-figjam-template.js), changing only what these tests proved.
 *
 * Exposes DocExport.figjam (browser) or module.exports (Node):
 *   scene()  -> { image, text, rect, connector, html() }
 *   wireButton(btn, buildHtml, plainText)
 *   kiwi: decodeSchema, encode, decode; readArchive, writeArchive
 */
;(function (root) {
  var TYPES = ['bool', 'byte', 'int', 'uint', 'float', 'string', 'int64', 'uint64']
  var KINDS = ['ENUM', 'STRUCT', 'MESSAGE']
  var F32 = new Float32Array(1)
  var I32 = new Int32Array(F32.buffer)
  var NODE = typeof window === 'undefined'

  // ---- kiwi: read ----
  function Reader (bytes) { this.b = bytes; this.i = 0 }
  Reader.prototype.byte = function () { return this.b[this.i++] }
  Reader.prototype.uint = function () {
    var v = 0; var s = 0; var c
    do {
      if (this.i >= this.b.length) throw new Error('Read past the end')
      c = this.b[this.i++]; v |= (c & 127) << s; s += 7
    } while ((c & 128) && s < 35)
    return v >>> 0
  }
  Reader.prototype.int = function () { var v = this.uint(); return v & 1 ? ~(v >>> 1) : v >>> 1 }
  Reader.prototype.float = function () {
    var b = this.b; var i = this.i
    if (b[i] === 0) { this.i++; return 0 }
    var bits = b[i] | b[i + 1] << 8 | b[i + 2] << 16 | b[i + 3] << 24
    this.i += 4
    I32[0] = bits << 23 | bits >>> 9
    return F32[0]
  }
  Reader.prototype.string = function () {
    var s = this.i
    while (this.i < this.b.length && this.b[this.i] !== 0) this.i++
    if (this.i >= this.b.length) throw new Error('Unterminated string')
    return new TextDecoder().decode(this.b.subarray(s, this.i++))
  }
  Reader.prototype.bytes = function () { var n = this.uint(); var r = this.b.slice(this.i, this.i + n); this.i += n; return r }
  Reader.prototype.uint64 = function () {
    var v = BigInt(0); var s = BigInt(0); var c
    for (var k = 0; k < 9; k++) {
      c = this.b[this.i++]
      if (k === 8) { v |= BigInt(c) << s; break }
      v |= BigInt(c & 127) << s; s += BigInt(7)
      if (!(c & 128)) break
    }
    return v
  }
  Reader.prototype.int64 = function () { var v = this.uint64(); return v & BigInt(1) ? ~(v >> BigInt(1)) : v >> BigInt(1) }

  // ---- kiwi: write ----
  function Writer () { this.b = new Uint8Array(1024); this.n = 0 }
  Writer.prototype.grow = function (k) {
    if (this.n + k > this.b.length) { var b = new Uint8Array(Math.max(this.b.length * 2, this.n + k)); b.set(this.b); this.b = b }
  }
  Writer.prototype.byte = function (v) { this.grow(1); this.b[this.n++] = v }
  Writer.prototype.uint = function (v) {
    if (v < 0 || v > 4294967295) throw new Error('Outside uint range: ' + v)
    do { var c = v & 127; v >>>= 7; this.byte(v ? c | 128 : c) } while (v)
  }
  Writer.prototype.int = function (v) { this.uint((v << 1 ^ v >> 31) >>> 0) }
  Writer.prototype.float = function (v) {
    F32[0] = v
    var bits = I32[0]
    bits = bits >>> 23 | bits << 9
    if ((bits & 255) === 0) { this.byte(0); return }
    this.grow(4)
    this.b[this.n++] = bits; this.b[this.n++] = bits >> 8; this.b[this.n++] = bits >> 16; this.b[this.n++] = bits >> 24
  }
  Writer.prototype.raw = function (bytes) { this.grow(bytes.length); this.b.set(bytes, this.n); this.n += bytes.length }
  Writer.prototype.string = function (v) { this.raw(new TextEncoder().encode(v)); this.byte(0) }
  Writer.prototype.bytes = function (v) { this.uint(v.length); this.raw(v) }
  Writer.prototype.uint64 = function (v) {
    v = BigInt(v)
    var mask = BigInt(127)
    for (var i = 0; v > mask && i < 8; i++) { this.byte(Number(v & mask) | 128); v >>= BigInt(7) }
    this.byte(Number(v))
  }
  Writer.prototype.int64 = function (v) { v = BigInt(v); this.uint64(v < 0 ? ~(v << BigInt(1)) : v << BigInt(1)) }
  Writer.prototype.done = function () { return this.b.slice(0, this.n) }

  // ---- kiwi: schema, encode, decode ----
  function decodeSchema (bytes) {
    var r = new Reader(bytes)
    var defs = []
    for (var i = 0, n = r.uint(); i < n; i++) {
      var d = { name: r.string(), kind: KINDS[r.byte()], fields: [] }
      for (var j = 0, m = r.uint(); j < m; j++) {
        d.fields.push({ name: r.string(), type: r.int(), isArray: !!(r.byte() & 1), value: r.uint() })
      }
      defs.push(d)
    }
    // No prototype, so a definition named __proto__ can't change one
    var byName = Object.create(null)
    defs.forEach(function (d) {
      byName[d.name] = d
      d.byName = Object.create(null); d.byValue = Object.create(null)
      d.fields.forEach(function (f) {
        if (d.kind !== 'ENUM') f.type = f.type < 0 ? TYPES[~f.type] : defs[f.type].name
        d.byName[f.name] = f; d.byValue[f.value] = f
      })
    })
    return byName
  }

  function encodeValue (S, w, type, v) {
    if (type === 'bool') return w.byte(v ? 1 : 0)
    if (TYPES.indexOf(type) !== -1) return w[type](v)
    var d = S[type]
    if (d.kind === 'ENUM') {
      if (!d.byName[v]) throw new Error('Invalid value ' + v + ' for enum ' + type)
      return w.uint(d.byName[v].value)
    }
    encodeDef(S, w, d, v)
  }
  function encodeField (S, w, f, v) {
    if (!f.isArray) return encodeValue(S, w, f.type, v)
    if (f.type === 'byte') return w.bytes(v)
    w.uint(v.length)
    for (var i = 0; i < v.length; i++) encodeValue(S, w, f.type, v[i])
  }
  function encodeDef (S, w, d, v) {
    d.fields.forEach(function (f) {
      var x = v[f.name]
      if (d.kind === 'STRUCT') {
        if (x == null) throw new Error('Missing required field ' + d.name + '.' + f.name)
        return encodeField(S, w, f, x)
      }
      if (x == null) return
      w.uint(f.value)
      encodeField(S, w, f, x)
    })
    if (d.kind === 'MESSAGE') w.uint(0)
  }
  function encode (S, type, v) { var w = new Writer(); encodeDef(S, w, S[type], v); return w.done() }

  function decodeValue (S, r, type) {
    if (type === 'bool') return !!r.byte()
    if (TYPES.indexOf(type) !== -1) return r[type]()
    var d = S[type]
    if (d.kind === 'ENUM') return d.byValue[r.uint()].name
    return decodeDef(S, r, d)
  }
  function decodeField (S, r, f) {
    if (!f.isArray) return decodeValue(S, r, f.type)
    if (f.type === 'byte') return r.bytes()
    var out = []
    for (var i = 0, n = r.uint(); i < n; i++) out.push(decodeValue(S, r, f.type))
    return out
  }
  function decodeDef (S, r, d) {
    var o = Object.create(null)
    if (d.kind === 'STRUCT') { d.fields.forEach(function (f) { o[f.name] = decodeField(S, r, f) }); return o }
    for (;;) {
      var tag = r.uint()
      if (tag === 0) return o
      var f = d.byValue[tag]
      if (!f) throw new Error('Unknown field ' + tag + ' in ' + d.name)
      o[f.name] = decodeField(S, r, f)
    }
  }
  function decode (S, type, bytes) { return decodeDef(S, new Reader(bytes), S[type]) }

  // ---- compression and base64, browser or Node ----
  function viaStream (Stream, bytes) {
    return new Response(new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'))).arrayBuffer().then(function (b) { return new Uint8Array(b) })
  }
  function deflate (bytes) { return NODE ? Promise.resolve(new Uint8Array(require('zlib').deflateRawSync(bytes))) : viaStream(CompressionStream, bytes) }
  function inflate (bytes) { return NODE ? Promise.resolve(new Uint8Array(require('zlib').inflateRawSync(bytes))) : viaStream(DecompressionStream, bytes) }
  function toB64 (bytes) {
    if (NODE) return Buffer.from(bytes).toString('base64')
    var s = ''
    for (var i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
    return btoa(s)
  }
  function fromB64 (s) {
    if (NODE) return new Uint8Array(Buffer.from(s, 'base64'))
    var bin = atob(s); var out = new Uint8Array(bin.length)
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out
  }
  function sha1 (bytes) {
    var subtle = (NODE ? require('crypto').webcrypto : root.crypto).subtle
    return subtle.digest('SHA-1', bytes).then(function (b) { return new Uint8Array(b) })
  }

  // ---- the archive: "fig-kiwi", version, then the schema and the message,
  // each as a length and deflated bytes ----
  function readArchive (bytes) {
    var dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    var chunks = []; var o = 12
    while (o < bytes.length) { var n = dv.getUint32(o, true); chunks.push(bytes.subarray(o + 4, o + 4 + n)); o += 4 + n }
    return { version: dv.getUint32(8, true), chunks: chunks }
  }
  function writeArchive (version, chunks) {
    var w = new Writer()
    w.raw(new TextEncoder().encode('fig-kiwi'))
    var head = new Uint8Array(4); new DataView(head.buffer).setUint32(0, version, true); w.raw(head)
    chunks.forEach(function (c) { var l = new Uint8Array(4); new DataView(l.buffer).setUint32(0, c.length, true); w.raw(l); w.raw(c) })
    return w.done()
  }

  // JSON can't hold bytes or 64-bit numbers: { $b: base64 } and { $n: '123' }
  function toJson (v) {
    return JSON.stringify(v, function (k, x) {
      if (x instanceof Uint8Array) return { $b: toB64(x) }
      if (typeof x === 'bigint') return { $n: String(x) }
      return x
    })
  }
  function fromJson (s) {
    return JSON.parse(s, function (k, x) {
      if (x && typeof x === 'object' && typeof x.$b === 'string') return fromB64(x.$b)
      if (x && typeof x === 'object' && typeof x.$n === 'string') return BigInt(x.$n)
      return x
    })
  }

  // ---- the template, made from a real FigJam copy ----
  // TEMPLATE-START
  // Made 2026-12-04 by make-figjam-template.js, format version 106
  var TEMPLATE = {"version":106,"schema":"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","message":{"type":"NODE_CHANGES","sessionID":0,"ackID":0,"pasteIsPartiallyOutsideEnclosingFrame":false,"pastePageId":{"sessionID":0,"localID":1},"isCut":false,"pasteEditorType":"WHITEBOARD","publishedAssetGuids":[],"pasteAssetType":"UNKNOWN","nodeChangeOrder":"GUID"},"nodes":{"document":{"guid":{"sessionID":0,"localID":0},"phase":"CREATED","type":"DOCUMENT","name":"Document","visible":true,"opacity":1,"transform":{"m00":1,"m01":0,"m02":0,"m10":0,"m11":1,"m12":0}},"canvas":{"guid":{"sessionID":0,"localID":1},"phase":"CREATED","parentIndex":{"guid":{"sessionID":0,"localID":0},"position":"!"},"type":"CANVAS","name":"Page 1","visible":true,"opacity":1,"transform":{"m00":1,"m01":0,"m02":0,"m10":0,"m11":1,"m12":0},"backgroundOpacity":1,"backgroundEnabled":true},"internalCanvas":{"guid":{"sessionID":20000002,"localID":2},"phase":"CREATED","parentIndex":{"guid":{"sessionID":0,"localID":0},"position":"\""},"type":"CANVAS","name":"Internal Only Canvas","visible":false,"opacity":1,"transform":{"m00":1,"m01":0,"m02":0,"m10":0,"m11":1,"m12":0},"backgroundOpacity":1,"backgroundEnabled":true,"internalOnly":true},"image":{"phase":"CREATED","type":"ROUNDED_RECTANGLE","name":"","visible":true,"opacity":1,"size":{"x":377,"y":362},"transform":{"m00":1,"m01":0,"m02":-352,"m10":0,"m11":1,"m12":-190},"cornerRadius":4,"strokeWeight":8,"strokeAlign":"OUTSIDE","strokeJoin":"MITER","fillPaints":[],"strokePaints":[{"type":"SOLID","color":{"r":1,"g":1,"b":1,"a":1},"opacity":1,"visible":true,"blendMode":"NORMAL","authoredColor":{"space":"DEFAULT","c0":1,"c1":1,"c2":1,"c3":1}}],"effects":[{"type":"DROP_SHADOW","offset":{"x":0,"y":2},"radius":6,"visible":true,"blendMode":"NORMAL","spread":0,"showShadowBehindNode":true,"color":{"r":0,"g":0,"b":0,"a":0.10000000149011612},"authoredColor":{"space":"DEFAULT","c0":0,"c1":0,"c2":0,"c3":0.10000000149011612}},{"type":"DROP_SHADOW","offset":{"x":0,"y":0},"radius":2,"visible":true,"blendMode":"NORMAL","spread":0,"showShadowBehindNode":true,"color":{"r":0,"g":0,"b":0,"a":0.07999999821186066},"authoredColor":{"space":"DEFAULT","c0":0,"c1":0,"c2":0,"c3":0.07999999821186066}},{"type":"DROP_SHADOW","offset":{"x":0,"y":0},"radius":0,"visible":true,"blendMode":"NORMAL","spread":1,"showShadowBehindNode":true,"color":{"r":0,"g":0,"b":0,"a":0.20000000298023224},"authoredColor":{"space":"DEFAULT","c0":0,"c1":0,"c2":0,"c3":0.20000000298023224}}],"rectangleTopLeftCornerRadius":4,"rectangleTopRightCornerRadius":4,"rectangleBottomLeftCornerRadius":4,"rectangleBottomRightCornerRadius":4,"proportionsConstrained":true,"borderTopWeight":8,"borderBottomWeight":8,"borderLeftWeight":8,"borderRightWeight":8},"text":{"phase":"CREATED","type":"TEXT","name":"","fontSize":16,"textAlignVertical":"TOP","lineHeight":{"value":1.5,"units":"RAW"},"fontName":{"family":"Inter","style":"Medium","postscript":""},"textData":{"characters":"","lines":[{"lineType":"PLAIN","styleId":0,"indentationLevel":0,"sourceDirectionality":"AUTO","listStartOffset":0,"isFirstLineOfList":false}]},"fontVariantCommonLigatures":true,"fontVariantContextualLigatures":true,"letterSpacing":{"value":-1.100000023841858,"units":"PERCENT"},"fontVersion":"","textUserLayoutVersion":5,"textExplicitLayoutVersion":1,"hyperlink":{},"fontVariations":[],"textBidiVersion":1,"emojiImageSet":"NOTO","visible":true,"opacity":1,"size":{"x":33,"y":24},"transform":{"m00":1,"m01":0,"m02":112,"m10":0,"m11":1,"m12":-160},"strokeWeight":1,"strokeAlign":"OUTSIDE","strokeJoin":"MITER","fillPaints":[{"type":"SOLID","color":{"r":0.11764705926179886,"g":0.11764705926179886,"b":0.11764705926179886,"a":1},"opacity":1,"visible":true,"blendMode":"NORMAL","authoredColor":{"space":"DEFAULT","c0":0.11764705926179886,"c1":0.11764705926179886,"c2":0.11764705926179886,"c3":1}}],"textDecorationSkipInk":true,"autoRename":true,"textTracking":-0.010999999940395355,"textAutoResize":"WIDTH_AND_HEIGHT"},"connector":{"phase":"CREATED","type":"CONNECTOR","name":"","visible":true,"opacity":1,"size":{"x":111.5,"y":76},"transform":{"m00":1,"m01":0,"m02":1064,"m10":0,"m11":1,"m12":-148},"rectangleCornerRadiiIndependent":false,"connectorStart":{"endpointNodeID":{"sessionID":2,"localID":11},"position":{"x":0,"y":0},"magnet":"RIGHT","relativePosition":{"x":0,"y":0}},"connectorEnd":{"endpointNodeID":{"sessionID":2,"localID":26},"position":{"x":0,"y":72},"magnet":"LEFT","relativePosition":{"x":0,"y":0}},"connectorLineStyle":"ELBOWED","connectorStartCap":"ROUND","connectorEndCap":"ARROW_LINES","connectorType":"MANUAL","connectorVersion":1,"derivedImmutableFrameData":{"overrides":[{"guidPath":{"guids":[{"sessionID":40000000,"localID":0}]},"size":{"x":111.5,"y":76},"transform":{"m00":1,"m01":0,"m02":0,"m10":0,"m11":1,"m12":0},"fillGeometry":[],"strokeGeometry":[{"windingRule":"NONZERO","commandsBlob":7,"styleID":0}],"vectorData":{"vectorNetworkBlob":6,"normalizedSize":{"x":111.5,"y":76},"styleOverrideTable":[{"styleID":1,"strokeCap":"ROUND"},{"styleID":2,"strokeCap":"ARROW_LINES"}]}},{"guidPath":{"guids":[{"sessionID":40000000,"localID":1}]},"derivedTextData":{"layoutSize":{"x":0,"y":0},"truncationStartIndex":-1,"truncatedHeight":-1},"size":{"x":0,"y":0},"transform":{"m00":1,"m01":0,"m02":0,"m10":0,"m11":1,"m12":0},"strokeGeometry":[]},{"guidPath":{"guids":[{"sessionID":40000000,"localID":2}]},"size":{"x":100,"y":100},"transform":{"m00":1,"m01":0,"m02":-1064,"m10":0,"m11":1,"m12":148},"fillGeometry":[{"windingRule":"NONZERO","commandsBlob":8,"styleID":0}],"strokeGeometry":[]}],"version":1},"nodeGenerationData":{"overrides":[{"guidPath":{"guids":[{"sessionID":40000000,"localID":0}]},"dashPattern":[],"cornerRadius":24,"strokeWeight":4,"strokeCap":"ROUND","strokePaints":[{"type":"SOLID","color":{"r":0.4588235318660736,"g":0.4588235318660736,"b":0.4588235318660736,"a":1},"opacity":1,"visible":true,"blendMode":"NORMAL","authoredColor":{"space":"DEFAULT","c0":0.4588235318660736,"c1":0.4588235318660736,"c2":0.4588235318660736,"c3":1}}]}],"useFineGrainedSyncing":false,"diffOnlyRemovals":[]},"autoRename":true,"frameMaskDisabled":true}},"imagePaint":{"type":"IMAGE","opacity":1,"visible":true,"blendMode":"NORMAL","transform":{"m00":1,"m01":0,"m02":0,"m10":0,"m11":1,"m12":0},"animationFrame":0,"imageScaleMode":"STRETCH","imageShouldColorManage":true,"rotation":0,"scale":0.5,"originalImageWidth":754,"originalImageHeight":724,"altText":""},"connectorLabel":{"styleIdForFill":{"guid":{"sessionID":4294967295,"localID":4294967295}},"styleIdForStrokeFill":{"guid":{"sessionID":4294967295,"localID":4294967295}},"styleIdForText":{"guid":{"sessionID":4294967295,"localID":4294967295}},"guidPath":{"guids":[{"sessionID":40000000,"localID":1}]},"fontSize":16,"paragraphIndent":0,"paragraphSpacing":0,"textAlignHorizontal":"CENTER","textAlignVertical":"TOP","textCase":"ORIGINAL","textDecoration":"NONE","lineHeight":{"value":1.5,"units":"RAW"},"fontName":{"family":"Inter","style":"Medium","postscript":""},"textData":{"characters":"","lines":[{"lineType":"PLAIN","styleId":0,"indentationLevel":0,"sourceDirectionality":"AUTO","listStartOffset":0,"isFirstLineOfList":false}]},"fontVariantCommonLigatures":true,"fontVariantContextualLigatures":true,"fontVariantDiscretionaryLigatures":false,"fontVariantHistoricalLigatures":false,"fontVariantOrdinal":false,"fontVariantSlashedZero":false,"fontVariantNumericFigure":"NORMAL","fontVariantNumericSpacing":"NORMAL","fontVariantNumericFraction":"NORMAL","fontVariantCaps":"NORMAL","fontVariantPosition":"NORMAL","letterSpacing":{"value":-1.100000023841858,"units":"PERCENT"},"fontVersion":"","leadingTrim":"NONE","hangingPunctuation":false,"hangingList":false,"textUserLayoutVersion":5,"hyperlink":{},"fontVariations":[],"textBidiVersion":1,"emojiImageSet":"NOTO","opacity":1,"dashPattern":[],"cornerRadius":0,"strokeWeight":1,"strokeAlign":"OUTSIDE","strokeCap":"NONE","strokeJoin":"MITER","fillPaints":[{"type":"SOLID","color":{"r":0,"g":0,"b":0,"a":1},"opacity":0.800000011920929,"visible":true,"blendMode":"NORMAL","authoredColor":{"space":"DEFAULT","c0":0,"c1":0,"c2":0,"c3":0.800000011920929}}],"strokePaints":[],"effects":[],"textDecorationSkipInk":true,"rectangleTopLeftCornerRadius":0,"rectangleTopRightCornerRadius":0,"rectangleBottomLeftCornerRadius":0,"rectangleBottomRightCornerRadius":0,"rectangleCornerRadiiIndependent":false,"textTracking":-0.010999999940395355,"detachOpticalSizeFromFontSize":false,"listSpacing":0},"blobs":[{"$b":"AAEYXTQ9AAAiPwIYXTQ9jC46PwIYXRs/jC46PwIYXRs/AAAiPwKji8I+AAAiPwKji8I+AAAAAAKji4o+AAAAAAKji4o+AAAiPwIYXTQ9AAAiPwA="},{"$b":"AAG66Jw+GF00vAPSRWc+GF00vOmiKz4AAMA8Ay+64D2ji249AACgPQAA+D0DAABAPS+6PD4AAEA9ddGJPgMAAEA9L7q0PgAAoD1edNU+Ay+64D2MLvY+jC4qPtJFBD8DGF1kPl10DT9GF5k+XXQNPwMvurA+XXQNP7voxj6jiwk/A0YX3T7pogU/L7ruPqOL+j4DjC4AP3XR6T7SRQU/RhfPPgMYXQo/o4u0PhhdCj+ji44+AhhdCj+ji3Y+Arvo2j2ji3Y+Arvo2j0AAKQ+Al503z4AAKQ+A1503z5ddLk+L7rWPgAAyj4DAADOPi+62j6MLr4+GF3kPgOji64+AADuPl10mT4AAO4+A6OLgj4AAO4+u+hiPi+64j4DRhdBPumi1z6jiy4+6aLFPgMYXRw+ddGzPhhdHD666J4+AhhdHD6MLn4+AxhdHD6MLkY+AAAwPrroHj4DAABEPtJF7z3pomc+ddHFPQPpooU+RhedPV10nT5GF509A7vorD5GF5096aK5PqOLrj0DGF3GPi+6wD3pos8+GF3kPQO76Ng+AAAEPnXR3T6MLh4+AumiCD/pogs+A6OLBT8YXbw9Rhf7PgAAcD0D0kXrPl500TzSRdM+L7roOwNddLs+GF00vLronD4YXTS8AA=="},{"$b":"AAG66B4+6aILPwJGF40+o4uqPgLSRcs+6aILPwIYXQM/6aILPwLpoq8+6aKLPgIvugM/AAAAAAIAAMw+AAAAAAJGF40+L7pQPgIvuhw+AAAAAAJ10RU9AAAAAALSRVM+6aKLPgKjix496aILPwK66B4+6aILPwA="},{"$b":"AAG76KY+6aILPwK76KY+6aLrPgJ10eU86aLrPgJ10eU86aILPwK76KY+6aILPwABRhfdPUYXLT8C0kVbPkYXLT8C0kVbPgAAJD4D0kVbPhhdBD4vumQ+L7roPQOMLm4+XXTJPUYXfT510b09A4wuhj676LI9RhePPrvosj0D6aKVPrvosj2ji5o+o4u2PQNddJ8+jC66PYwuoj4YXbw9AgAArD7poos7A9JFpz6MLjo6o4uePowuOrsDddGVPkYX3bsvuog+L7rouwOji2Y+AAAAvF10QT4AAAA8AxhdHD4AAMA8XXQFPnXRZT0DRhfdPXXRtT1GF909XXQNPgJGF909RhctPwA="},{"$b":"AQAAAAAGAMBABAAAAABA7CtANOwrQAAAAAAAAMBAAAAAAAIAAIVDAAAAAAQnqIZDAAAAAAAAiEM07CtAAACIQwAAwEACAACIQwAACkMEAACIQ09QDUMoqIZDAAAQQwAAhUMAABBDAgwAwEAAABBDBEzsK0AAABBDAAAAAE9QDUMAAAAAAAAKQwIAAAAABgDAQAA="},{"$b":"AQAAwEAAAAAAAgAAwEAAAABAAgAAhUMAAABAAgAAhUMAAAAAAgAAhUMAAADAAgAAwEAAAADAAgAAwEAAAAAAAAEAAIhDAADAQAIAAIdDAADAQAIAAIdDAAAKQwIAAIhDAAAKQwIAAIlDAAAKQwIAAIlDAADAQAIAAIhDAADAQAABAACFQwAAEEMCAACFQwAADkMCDADAQAAADkMCDADAQAAAEEMCDADAQAAAEkMCAACFQwAAEkMCAACFQwAAEEMAAQAAAAAAAApDAgAAAEAAAApDAgAAAEAGAMBAAgAAAAAGAMBAAgAAAMAGAMBAAgAAAMAAAApDAgAAAAAAAApDAAEMAMBAAAAQQwIMAMBAAAAOQwSGnXJAAAAOQwAAAECKNQxDAAAAQAAACkMCAAAAAAAACkMCAAAAwAAACkMEAAAAwBRrDkMjdso/AAASQwwAwEAAABJDAgwAwEAAABBDAAEAAIhDAAAKQwIAAIdDAAAKQwQAAIdDijUMQ8UahkMAAA5DAACFQwAADkMCAACFQwAAEEMCAACFQwAAEkMEijWHQwAAEkMAAIlDFGsOQwAAiUMAAApDAgAAiEMAAApDAAEAAIVDAAAAAAIAAIVDAAAAQATFGoZDAAAAQAAAh0ODnXJAAACHQwAAwEACAACIQwAAwEACAACJQwAAwEAEAACJQ8x1yj+KNYdDAAAAwAAAhUMAAADAAgAAhUMAAAAAAAEAAMBAAAAAAAIAAMBAAAAAwATWdco/AAAAwAAAAMABdso/AAAAwAYAwEACAAAAAAYAwEACAAAAQAYAwEAEAAAAQH+dckB9nXJAAAAAQAAAwEAAAABAAgAAwEAAAAAAAA=="},{"$b":"BAAAAAMAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAYEIAAAAAAAAAAAAAYEIAAJhCAgAAAAAA30IAAJhCAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAAwAAAAAAAAAAAAAA"},{"$b":"AQAAAAAAAADABIlijb8AAADAAAAAwIlijb8AAADAAAAAAAQAAADAiWKNP4lijb8AAABAAAAAAAAAAEACAAAAAAAAAAACAAAAAAAAAMAAARTU4UIU1JpCBPlj40IuRJlC+WPjQtK7lkIU1OFC7CuVQgJiX8hCdG53QgR8z8ZCqU50QiBHxEKpTnRCOrfCQnRud0IEVCfBQj+OekJUJ8FC+J5/Qjq3wkJiX4FCAthX2UIAAJhCAjq3wkKeoK5CBFQnwUKEMLBCVCfBQuC4skI6t8JCxki0QgQgR8RCrNi1QnzPxkKs2LVCYl/IQsZItEICFNThQhTUmkIAAQAAAAAAAAAAAgAAAAAAAABAAgAAAEIAAABAAgAAAEIAAAAAAgAAAEIAAADAAgAAAAAAAADAAgAAAAAAAAAAAAEAAGBCAADAQQIAAFhCAADAQQIAAFhCAABQQgIAAGBCAABQQgIAAGhCAABQQgIAAGhCAADAQQIAAGBCAADAQQABAACgQgAAmEICAACgQgAAnEICAADfQgAAnEICAADfQgAAmEICAADfQgAAlEICAACgQgAAlEICAACgQgAAmEIAAQAAYEIAAFBCAgAAWEIAAFBCBAAAWEIEuIRC/EeDQgAAnEIAAKBCAACcQgIAAKBCAACYQgIAAKBCAACUQgQRs4dCAACUQgAAaELwTIBCAABoQgAAUEICAABgQgAAUEIAAQAAAEIAAAAAAgAAAEIAAABABN+ZMEIAAABAAABYQoSYPUEAAFhCAADAQQIAAGBCAADAQQIAAGhCAADAQQQAAGhC4j8aQQhwOUIAAADAAAAAQgAAAMACAAAAQgAAAAAA"},{"$b":"AQAAAAAAAMBABAAAAAA17CtANewrQAAAAAAAAMBAAAAAAAIAALxCAAAAAASeoMJCAAAAAAAAyEI17CtAAADIQgAAwEACAADIQgAAvEIEAADIQp6gwkKeoMJCAADIQgAAvEIAAMhCAgAAwEAAAMhCBDXsK0AAAMhCAAAAAJ6gwkIAAAAAAAC8QgIAAAAAAADAQAA="}]}
  // TEMPLATE-END
  var T = null
  var schemaReady = null
  function template () {
    if (!T) T = fromJson(JSON.stringify(TEMPLATE))
    if (!schemaReady) schemaReady = inflate(fromB64(T.schema)).then(decodeSchema)
    return schemaReady
  }
  function clone (o) { return fromJson(toJson(o)) }

  function hexToColor (hex) {
    var n = parseInt(hex.slice(1), 16)
    return { r: (n >> 16 & 255) / 255, g: (n >> 8 & 255) / 255, b: (n & 255) / 255, a: 1 }
  }
  function solid (hex) {
    var c = hexToColor(hex)
    return { type: 'SOLID', color: c, opacity: 1, visible: true, blendMode: 'NORMAL', authoredColor: { space: 'DEFAULT', c0: c.r, c1: c.g, c2: c.b, c3: 1 } }
  }
  // Ordering among siblings: fractional-index strings, in sequence.
  function position (i) { return String.fromCharCode(34 + Math.floor(i / 90), 34 + i % 90) }
  // Text is laid out by FigJam but not re-sized: estimate the height.
  function textHeight (text, size, w) {
    var lines = 0
    String(text).split('\n').forEach(function (p) { lines += Math.max(1, Math.ceil(p.length * size * 0.56 / w)) })
    return Math.ceil(lines * size * 1.5)
  }
  var T1 = JSON.stringify([{ sessionID: 40000000, localID: 1 }])
  function isTextOverride (o) { return JSON.stringify(o.guidPath.guids) === T1 }

  function scene () {
    var nodes = []
    var images = []
    var nextId = 100
    function add (node, x, y, w, h) {
      var guid = { sessionID: 2, localID: nextId++ }
      node.guid = guid
      node.phase = 'CREATED'
      node.parentIndex = { guid: { sessionID: 0, localID: 1 }, position: position(nodes.length) }
      node.transform = { m00: 1, m01: 0, m02: x, m10: 0, m11: 1, m12: y }
      node.size = { x: w, y: h }
      nodes.push(node)
      return guid
    }
    function noCorners (n) {
      ;['cornerRadius', 'rectangleTopLeftCornerRadius', 'rectangleTopRightCornerRadius', 'rectangleBottomLeftCornerRadius', 'rectangleBottomRightCornerRadius']
        .forEach(function (k) { if (k in n) n[k] = 0 })
    }
    return {
      // A screenshot: o.png is the PNG's bytes, o.pxW/o.pxH its pixel size.
      image: function (o) {
        var n = clone(T.nodes.image)
        noCorners(n)
        n.name = o.name || 'Screen'
        n.strokePaints = []
        var paint = clone(T.imagePaint)
        paint.originalImageWidth = o.pxW; paint.originalImageHeight = o.pxH
        n.fillPaints = [paint]
        images.push({ paint: paint, png: o.png })
        return add(n, o.x, o.y, o.w, o.h)
      },
      // A box with no text: o.fill and o.stroke are #rrggbb or none.
      rect: function (o) {
        var n = clone(T.nodes.image)
        noCorners(n)
        n.name = o.name || 'Box'
        n.fillPaints = o.fill ? [solid(o.fill)] : []
        n.strokePaints = o.stroke ? [solid(o.stroke)] : []
        n.strokeWeight = o.thick || 2
        n.strokeAlign = 'INSIDE'
        n.effects = []
        return add(n, o.x, o.y, o.w, o.h)
      },
      // Text, o.w wide; FigJam shows it only when the name matches it.
      text: function (o) {
        var n = clone(T.nodes.text)
        delete n.derivedTextData
        var chars = String(o.text)
        n.textData.characters = chars
        n.textData.lines = chars.split('\n').map(function () { return clone(T.nodes.text.textData.lines[0]) })
        n.name = chars.slice(0, 200)
        n.autoRename = false
        n.fontSize = o.size || 16
        n.fontName = { family: 'Inter', style: o.bold ? 'Bold' : 'Medium', postscript: '' }
        n.textAutoResize = 'HEIGHT'
        if (o.align) n.textAlignHorizontal = o.align
        if (o.color) n.fillPaints = [solid(o.color)]
        return add(n, o.x, o.y, o.w, o.h || textHeight(chars, n.fontSize, o.w))
      },
      // A connector joined to two nodes; sides are TOP, RIGHT, BOTTOM or LEFT.
      connector: function (o) {
        var n = clone(T.nodes.connector)
        n.name = 'Connector line'
        n.connectorStart = { endpointNodeID: o.from, position: { x: 0, y: 0 }, magnet: o.fromSide || 'RIGHT', relativePosition: { x: 0, y: 0 } }
        n.connectorEnd = { endpointNodeID: o.to, position: { x: 0, y: 0 }, magnet: o.toSide || 'LEFT', relativePosition: { x: 0, y: 0 } }
        var line = n.nodeGenerationData.overrides[0]
        line.strokePaints = [solid(o.color || '#1d70b8')]
        line.dashPattern = o.dashed ? [10, 10] : []
        if (o.label) {
          var label = clone(T.connectorLabel)
          label.textData.characters = String(o.label)
          n.nodeGenerationData.overrides.push(label)
        }
        n.derivedImmutableFrameData.overrides.forEach(function (d) { if (isTextOverride(d)) delete d.derivedTextData })
        return add(n, 0, 0, 1, 1)
      },
      // The clipboard HTML for everything added, as FigJam writes it.
      html: function () {
        return template().then(function (S) {
          return Promise.all(images.map(function (im) { return sha1(im.png) })).then(function (hashes) {
            var blobs = T.blobs.map(function (b) { return { bytes: b } })
            images.forEach(function (im, i) {
              var ref = { hash: hashes[i], name: 'Screen', dataBlob: blobs.length }
              im.paint.image = ref
              im.paint.imageThumbnail = ref
              blobs.push({ bytes: im.png })
            })
            var message = clone(T.message)
            var pasteID = Math.floor(Math.random() * 1e9)
            message.pasteID = pasteID
            message.pasteFileKey = ''
            message.clipboardSelectionRegions = [{
              parent: { sessionID: 0, localID: 1 },
              nodes: nodes.map(function (n) { return n.guid }),
              pasteIsPartiallyOutsideEnclosingFrame: false,
              focusType: 'NONE'
            }]
            message.nodeChanges = [T.nodes.document, T.nodes.canvas].concat(nodes, [T.nodes.internalCanvas])
            message.blobs = blobs
            return deflate(encode(S, 'Message', message)).then(function (data) {
              var fig = toB64(writeArchive(T.version, [fromB64(T.schema), data]))
              var meta = toB64(new TextEncoder().encode(JSON.stringify({
                fileKey: '', pasteID: pasteID, dataType: 'scene', editorType: 'figjam', environment: 'www.figma.com', imageHashes: {}
              })))
              // The markers are split so this inlined script never holds one whole
              var open = '<!-' + '-'; var close = '-' + '->'
              return '<meta charset="utf-8"><span data-metadata="' + open + '(figmeta)' + meta + '(/figmeta)' + close + '"></span>' +
                '<span data-buffer="' + open + '(figma)' + fig + '(/figma)' + close + '"></span>'
            })
          })
        })
      }
    }
  }

  // The PNG bytes of a data URI (the Mural helpers return data URIs).
  function pngBytes (uri) { return fromB64(uri.slice(uri.indexOf(',') + 1)) }

  // Written through the page's copy event: navigator.clipboard.write escapes
  // the comment markers FigJam looks for. The copy event needs a recent
  // click, so preparing starts when the pointer reaches the button, and a
  // copy that takes too long to prepare asks for a second click.
  // buildHtml() returns a promise of the clipboard HTML; cache it there, so
  // the same promise comes back until the content changes.
  function wireButton (btn, buildHtml, plainText) {
    var original = btn.textContent
    var ready = new WeakMap()
    function prepare () {
      var p = buildHtml()
      p.then(function (html) { ready.set(p, html) }, function () {})
      return p
    }
    function copyNow (html) {
      var ok = false
      function onCopy (e) {
        e.clipboardData.setData('text/html', html)
        e.clipboardData.setData('text/plain', plainText)
        e.preventDefault()
        ok = true
      }
      document.addEventListener('copy', onCopy)
      try { document.execCommand('copy') } finally { document.removeEventListener('copy', onCopy) }
      return ok
    }
    function say (text, reset) {
      btn.textContent = text
      if (reset) setTimeout(function () { btn.textContent = original }, 4000)
    }
    btn.addEventListener('pointerenter', prepare)
    btn.addEventListener('focus', prepare)
    btn.addEventListener('click', function () {
      var p = prepare()
      if (ready.has(p)) return copyNow(ready.get(p)) ? say('Copied — paste into FigJam', true) : say('Copy failed — click again', true)
      say('Preparing…')
      p.then(function (html) {
        if (copyNow(html)) say('Copied — paste into FigJam', true)
        else say('Ready — click again to copy')
      }).catch(function (err) {
        say('Copy failed — click again', true)
        console.error('Copy to FigJam failed:', err)
      })
    })
  }

  var api = {
    scene: function () { template(); return scene() },
    pngBytes: pngBytes,
    textHeight: textHeight,
    wireButton: wireButton,
    kiwi: { decodeSchema: decodeSchema, encode: encode, decode: decode, readArchive: readArchive, writeArchive: writeArchive, inflate: inflate, deflate: deflate, toJson: toJson, fromJson: fromJson, toB64: toB64, fromB64: fromB64 }
  }
  if (NODE) module.exports = api
  else { root.DocExport = root.DocExport || {}; root.DocExport.figjam = api }
})(typeof window === 'undefined' ? globalThis : window)
