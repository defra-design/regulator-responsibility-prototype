/*
 * doc-export-client.js — the browser side of "Download as PNG" and
 * "Copy to Mural", shared by the diagram skills.
 * Each builder inlines this file into the page it writes (the docs are
 * self-contained), so a fix here reaches a doc the next time it is built.
 *
 * Exposes window.DocExport:
 *   downloadSvgAsPng(svgEl, { filename, maxScale, css })
 *   mural.text / shape / photo / arrow — one Mural widget each
 *   mural.inArea(widgets, now)   — wrap them all in one Mural area
 *   mural.setIds({ owner, muralId, canvasLink }) — the provenance IDs a paste carries
 *   mural.decodeImage / cropAndScale / toDataUri
 *   mural.wireButton(btn, buildHtml, plainText)
 */
(function () {
  // ---- Download as PNG ----
  // Serialise with explicit scaled pixel dimensions so every browser
  // rasterises the SVG (and the screenshots inside it) at full resolution.
  // Screenshots are files served beside the doc; an SVG drawn as an image
  // can't load files, so each one is read into a data URI first (same origin,
  // so the canvas never taints).
  var MAX_SIDE = 32000 // browsers reject canvases beyond ~32767px per side
  var MAX_AREA = 100e6 // and very large areas, depending on the browser

  function downloadSvgAsPng (svgEl, opts) {
    var w = svgEl.viewBox.baseVal.width
    var h = svgEl.viewBox.baseVal.height
    var scale = Math.min(opts.maxScale || 2, MAX_SIDE / w, MAX_SIDE / h, Math.sqrt(MAX_AREA / (w * h)))
    var cw = Math.round(w * scale)
    var ch = Math.round(h * scale)
    var clone = svgEl.cloneNode(true)
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
    clone.setAttribute('width', cw)
    clone.setAttribute('height', ch)
    if (opts.css) {
      var style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
      style.textContent = opts.css
      clone.insertBefore(style, clone.firstChild)
    }
    var img = new Image()
    // one image at a time, to keep memory flat
    return Array.prototype.reduce.call(clone.querySelectorAll('image'), function (chain, el) {
      return chain.then(function () {
        return toDataUri(el.getAttribute('href')).then(function (uri) { el.setAttribute('href', uri) })
      })
    }, Promise.resolve()).then(function () {
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone))
      return img.decode()
    }).then(function () {
      var canvas = document.createElement('canvas')
      canvas.width = cw
      canvas.height = ch
      var ctx = canvas.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, cw, ch)
      ctx.drawImage(img, 0, 0, cw, ch)
      canvas.toBlob(function (blob) {
        var a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = opts.filename
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        setTimeout(function () { URL.revokeObjectURL(a.href) }, 5000)
      }, 'image/png')
    })
  }

  // ---- Copy to Mural ----
  // Writes Mural's own clipboard format (reverse-engineered 9 Jul 2026 by
  // copying a mixed selection out of Mural and inspecting the clipboard):
  // text/html containing <murally hiddenContent="mly://<base64 widget JSON>">.
  // Verified by pasting a synthesized payload into a live board: text
  // widgets arrive editable, arrows arrive bound to their widgets via
  // startRefId/endRefId, and PhotoWidgets render from data-URI photoURLs.
  // The arrowHEAD renders at the START end, so startRefId = the target.
  // Mural does not crop a PhotoWidget: send the image already cut to the
  // frame's shape, or it is squashed to fit.
  //
  // Provenance a real Mural copy carries. Empty strings paste fine; a
  // project sets its own with the `mural` setting, and a page can swap them
  // with setIds(). (They are not secrets: muralId and canvasLink appear in
  // every board URL.)
  var MURAL_OWNER = 'uc5ab6691c4958a0886fb5970'
  var MURAL_SOURCE_ID = 'coredefra2548.1782737732912'
  var MURAL_SOURCE_LINK = 'https://app.mural.co/t/coredefra2548/m/coredefra2548/1782737732912/23b26e2d7b17617f5d6b3601d2e054cd1263e0a1'

  function setIds (ids) {
    if ('owner' in ids) MURAL_OWNER = ids.owner
    if ('muralId' in ids) MURAL_SOURCE_ID = ids.muralId
    if ('canvasLink' in ids) MURAL_SOURCE_LINK = ids.canvasLink
  }

  function baseProps (now) {
    return {
      appMetadataUpdatedAt: null, createdAt: now, hidden: false, hideEditor: false,
      hideOwner: false, instruction: '', lastContentEdited: null, lastContentEditedBy: null,
      lastUpdate: now, lastUpdateBy: MURAL_OWNER, lastUpdateWithAI: null, lastUpdateWithAIBy: null,
      locked: false, lockedByFacilitator: false, parentId: null, partOf: null,
      presentationIndex: -1, title: '', withAI: null
    }
  }

  function esc (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;') }

  function widget (type, o, props) {
    return {
      height: o.h, id: o.id, invisible: false, owner: MURAL_OWNER, rotation: 0,
      stackingOrder: o.order, type: type, width: o.w, x: o.x, y: o.y, properties: props
    }
  }

  // A text box. lines: [{ text, bold }], one <div> each. textType must be
  // 'stickyNote' — only a live paste proves another value works.
  function text (o) {
    var props = baseProps(o.now)
    props.fontFamily = 'proxima-nova'; props.textAlign = o.align || 'left'; props.fontSize = o.size
    props.backgroundColor = o.bg || 'rgba(255,255,255,0)'; props.textType = 'stickyNote'
    props.bold = false; props.italic = false; props.strike = false; props.underline = false
    props.text = '<html v="1">' + o.lines.map(function (l) {
      return '<div>' + (l.bold ? '<b><span>' + esc(l.text) + '</span></b>' : '<span>' + esc(l.text) + '</span>') + '</div>'
    }).join('') + '</html>'
    props.link = null; props.borderColor = o.border || null; props.borderThickness = o.thick || 0
    props.cornerRadius = 0; props.fixedWidth = true; props.padding = null; props.shadow = false
    return widget('murally.widget.TextWidget', o, props)
  }

  // An empty rectangle outline, as copied from a board (30 Sep 2026). Unlike
  // an empty text box, Mural keeps the height it is given.
  function shape (o) {
    var props = baseProps(o.now)
    props.fontFamily = 'proxima-nova'; props.textAlign = 'center'; props.fontSize = 24; props.color = ''
    props.bold = false; props.italic = false; props.strike = false; props.underline = false
    props.text = ''; props.htmlText = '<html v="1"><div><br></div></html>'
    props.background = o.bg || 'rgba(255,255,255,0)'
    props.shapeType = 'rectangle'; props.strokeSize = o.thick; props.strokeColor = o.border
    props.strokeStyle = 'solid'; props.verticalAlign = 'middle'
    return widget('murally.widget.ShapeWidget', o, props)
  }

  // A screenshot. image: { uri, w, h } — already cut to the frame's shape.
  function photo (o) {
    var props = baseProps(o.now)
    props.aspectRatio = o.w / o.h
    props.border = true; props.contentPrivate = false; props.footer = ''
    props.link = null; props.mask = null
    props.naturalHeight = o.image.h; props.naturalWidth = o.image.w
    props.photoURL = o.image.uri
    props.privateImage = false; props.scanning = false; props.showCaption = true
    props.tags = []; props.thumbURL = ''
    return widget('murally.widget.PhotoWidget', o, props)
  }

  // An arrow bound to two widgets. points: board px, TARGET end first, as
  // Mural draws it. The caller lays out the orthogonal elbows. Solid
  // arrowhead on the target, solid circle on the source; tip counts the tips.
  // An unfixed bound arrow is re-routed by Mural around the widgets it joins;
  // fixed keeps the elbows given, so it draws over them and stays bound
  // (live paste test, 30 Sep 2026).
  function arrow (o) {
    var xs = o.points.map(function (p) { return p.x })
    var ys = o.points.map(function (p) { return p.y })
    var bx = Math.min.apply(null, xs); var by = Math.min.apply(null, ys)
    var props = baseProps(o.now)
    props.title = o.label || ''
    props.arrowType = 2
    props.startRefId = o.toId
    props.endRefId = o.fromId
    props.startTipType = 'arrow-solid'; props.endTipType = 'circle-solid'
    props.tip = 2
    props.points = o.points.map(function (p) { return { x: p.x - bx, y: p.y - by } })
    props.stackable = true
    props.strategy = { fixed: !!o.fixed, type: 'orthogonal' }
    props.strokeColor = o.color
    props.strokeStyle = o.dashed ? 'dashed' : 'solid'
    props.strokeWidth = 3
    return widget('murally.widget.arrow', {
      id: o.id, order: o.order, x: bx, y: by,
      w: Math.max(1, Math.max.apply(null, xs) - bx), h: Math.max(1, Math.max.apply(null, ys) - by)
    }, props)
  }

  // Put every widget inside one Mural area (a ClusterWidget), styled as a
  // user set one up by hand: light grey, black border. Copied from a real
  // area (28 Sep 2026): children carry parentId = the area's id. That copy
  // had the area at 0,0, so it can't show whether children are placed on
  // the board or relative to the area — the area goes at 0,0 here too, which
  // makes both readings the same.
  var AREA_PAD = 120

  function inArea (widgets, now) {
    var minX = Infinity; var minY = Infinity; var maxX = -Infinity; var maxY = -Infinity
    widgets.forEach(function (w) {
      minX = Math.min(minX, w.x); minY = Math.min(minY, w.y)
      maxX = Math.max(maxX, w.x + w.width); maxY = Math.max(maxY, w.y + w.height)
    })
    var id = 'area-' + now
    var dx = AREA_PAD - minX; var dy = AREA_PAD - minY
    widgets.forEach(function (w) {
      w.x += dx; w.y += dy
      w.properties.parentId = id
    })
    var props = baseProps(now)
    props.strokeColor = '#000000'; props.strokeWidth = 3; props.strokeStyle = 'solid'
    props.background = '#f7f7f7'
    props.showTitle = false; props.titleFontSize = 36; props.layout = 'free'; props.group = false
    return [widget('murally.widget.ClusterWidget', {
      id: id, order: 0, x: 0, y: 0, w: maxX - minX + AREA_PAD * 2, h: maxY - minY + AREA_PAD * 2
    }, props)].concat(widgets)
  }

  function clipboardHtml (widgets) {
    var payload = {
      canvasLink: MURAL_SOURCE_LINK, isAleActivated: false, isTemplate: false, labels: [],
      muralId: MURAL_SOURCE_ID, tags: [], widgets: widgets, zone: 'eu'
    }
    var b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/=+$/, '')
    return "<meta charset='utf-8'>" + '<murally hiddenContent="mly://' + b64 + '"></murally>'
  }

  // A screenshot file as a data URI — Mural can't fetch the prototype's
  // files. Redrawn on a canvas: same origin, so it never taints.
  function toDataUri (href) {
    if (/^data:/.test(href)) return Promise.resolve(href)
    return decodeImage(href, 0).then(function (img) {
      var c = document.createElement('canvas')
      c.width = img.naturalWidth; c.height = img.naturalHeight
      c.getContext('2d').drawImage(img, 0, 0)
      var uri = c.toDataURL('image/png')
      c.width = 0; c.height = 0
      return uri
    })
  }

  // Decoding several 2560px-wide retina screenshots at once can fail with
  // EncodingError under memory pressure — decode with a retry, and callers
  // process images one at a time rather than in parallel.
  function decodeImage (href, attempt) {
    var img = new Image()
    img.src = href
    return img.decode().then(function () { return img }).catch(function (err) {
      if (attempt >= 2) throw err
      return new Promise(function (resolve) { setTimeout(resolve, 400) })
        .then(function () { return decodeImage(href, (attempt || 0) + 1) })
    })
  }

  // Cut a screenshot to the frame's shape (from the top, as the SVG clip
  // does) and downscale it to maxW for payload size.
  function cropAndScale (href, frameW, frameH, maxW) {
    return decodeImage(href, 0).then(function (img) {
      var srcW = img.naturalWidth
      var srcH = Math.min(img.naturalHeight, Math.round(srcW * (frameH / frameW)))
      if (srcW <= maxW && srcH >= img.naturalHeight) {
        return toDataUri(href).then(function (uri) { return { uri: uri, w: srcW, h: img.naturalHeight } })
      }
      var w = Math.min(srcW, maxW)
      var h = Math.round(srcH * (w / srcW))
      var c = document.createElement('canvas')
      c.width = w; c.height = h
      var ctx = c.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, srcW, srcH, 0, 0, w, h)
      var uri = c.toDataURL('image/png')
      c.width = 0; c.height = 0 // release canvas memory before the next image
      return { uri: uri, w: w, h: h }
    })
  }

  // buildHtml() returns a promise of the clipboard HTML (cache it there).
  function wireButton (btn, buildHtml, plainText) {
    var original = btn.textContent
    btn.addEventListener('click', function () {
      btn.textContent = 'Preparing…'
      buildHtml().then(function (html) {
        return navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plainText], { type: 'text/plain' })
        })])
      }).then(function () {
        btn.textContent = 'Copied — paste into Mural'
        setTimeout(function () { btn.textContent = original }, 4000)
      }).catch(function (err) {
        btn.textContent = 'Copy failed — click again'
        console.error('Copy to Mural failed:', err)
        setTimeout(function () { btn.textContent = original }, 4000)
      })
    })
  }

  window.DocExport = {
    downloadSvgAsPng: downloadSvgAsPng,
    mural: {
      setIds: setIds, text: text, shape: shape, photo: photo, arrow: arrow, inArea: inArea, clipboardHtml: clipboardHtml,
      decodeImage: decodeImage, cropAndScale: cropAndScale, toDataUri: toDataUri, wireButton: wireButton
    }
  }
})()
