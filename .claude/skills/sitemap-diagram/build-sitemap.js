#!/usr/bin/env node
/*
 * build-sitemap.js — render a sitemap doc from its model, in up to three views
 * the reader toggles between:
 *   - diagram: one box per page, typed by its role (hub, page, decision,
 *     outcome, external)
 *   - shots: the same layout with a cropped screenshot of each prototype page
 *     in place of the box
 *   - live: the same layout again, with the equivalent screen of another
 *     service (e.g. the current live service) in place of each box, so the two
 *     can be compared page for page; pages with no equivalent show a note
 *
 * The model (app/docs/<topic>/flows/<slug>.sitemap.json) holds the bands,
 * nodes and edges, plus the doc's own copy (intro, links, legend, view labels,
 * footnote). Each node's `shot` names the captured screen it shows, as
 * "<group>|<scenario name>|<step id>" — a step in one of the userflow captures
 * produced by .claude/skills/userflow-diagram/capture-flow.js. Each node's
 * `live` is the repo path of an equivalent screenshot; `liveNote` replaces it
 * where there is no equivalent screen. A view is only drawn when the model
 * lists it in `views`.
 *
 * Usage (dev server running):
 *   node .claude/skills/userflow-diagram/capture-flow.js <journeys.flow.json> <scratch>/shots
 *   node .claude/skills/sitemap-diagram/build-sitemap.js <model.sitemap.json> <scratch>/shots [<more captureDirs>...]
 *
 * Writes <slug>.html next to the model. Capture at CAPTURE_SCALE=1 — the
 * tiles are downscaled anyway.
 */
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const ROOT = path.join(__dirname, '../../..')

const MODEL = process.argv[2] ? path.resolve(process.argv[2]) : null
// --reuse-images <doc.html>: take the already-cropped tiles from a previous
// build of this doc instead of from captures, so a change to the page (not
// the screens) can be rebuilt without capturing again.
const extraArgs = process.argv.slice(3)
const reuseAt = extraArgs.indexOf('--reuse-images')
const REUSE_HTML = reuseAt >= 0 ? path.resolve(extraArgs[reuseAt + 1]) : null
const captureDirs = reuseAt >= 0 ? extraArgs.slice(0, reuseAt).concat(extraArgs.slice(reuseAt + 2)) : extraArgs
if (!MODEL || !/\.sitemap\.json$/.test(MODEL)) {
  console.error('Usage: node .claude/skills/sitemap-diagram/build-sitemap.js <model.sitemap.json> [<captureDir>...] [--reuse-images <doc.html>]')
  process.exit(1)
}
const model = JSON.parse(fs.readFileSync(MODEL, 'utf8'))
const OUT = path.join(path.dirname(MODEL), model.slug + '.html')
const DOC_URL = '/docs/' + path.relative(path.join(ROOT, 'app/docs'), OUT).replace(/\.html$/, '')

// Views in the order their maps sit in the page; the model's `views` array
// sets which are drawn, their radio labels and order, and `defaultView` the
// one shown first.
const VIEW_ORDER = ['diagram', 'shots', 'live']
const viewConfig = {}
;(model.views || [{ id: 'diagram', label: 'Boxes' }, { id: 'shots', label: 'Screenshots' }]).forEach(function (v) { viewConfig[v.id] = v })
const activeViews = VIEW_ORDER.filter(function (v) { return viewConfig[v] })
const radioViews = (model.views || []).map(function (v) { return v.id }).filter(function (v) { return viewConfig[v] })
const defaultView = model.defaultView || activeViews[0]
const storageKey = model.storageKey || 'sm-view-' + model.slug

// Text styles the SVG depends on. The page carries them in its <style>, and
// the PNG export writes them into the serialised SVG, which can't see the page.
const SVG_CSS = [
  '.sm-band { font: 700 19px "GDS Transport", arial, sans-serif; fill: #0b0c0c; }',
  '.sm-title { font: 700 15px "GDS Transport", arial, sans-serif; fill: #0b0c0c; }',
  '.sm-title--inv { fill: #ffffff; }',
  '.sm-title--good { fill: #005a30; }',
  '.sm-sub { font: 400 12.5px "GDS Transport", arial, sans-serif; fill: #505a5f; }',
  '.sm-sub--inv { fill: #ffffff; }',
  '.sm-elabel { font: 400 12.5px "GDS Transport", arial, sans-serif; fill: #0b0c0c; }'
]
const LEGEND_ORDER = ['hub', 'page', 'decision', 'outcome', 'external']

// ---------------------------------------------------------------------------
// Captured screens, keyed "group|scenario|step"
// ---------------------------------------------------------------------------
const shots = {}
captureDirs.forEach(function (dir) {
  const cap = JSON.parse(fs.readFileSync(path.join(dir, 'flow-capture.json'), 'utf8'))
  // A capture with views holds several services; take the one the model names
  let scenarios = cap.scenarios
  if (cap.views) {
    const view = cap.views.find(function (v) { return v.id === model.captureView })
    if (!view) throw new Error(dir + ' has views; set "captureView" in the model to one of: ' + cap.views.map(function (v) { return v.id }).join(', '))
    scenarios = view.scenarios
  }
  scenarios.forEach(function (sc) {
    sc.steps.forEach(function (st) {
      if (!st.image) return
      shots[[sc.group || '', sc.name, st.id].join('|')] = {
        file: path.join(dir, st.image), pageW: st.pageW, pageH: st.pageH
      }
    })
  })
})

// ---------------------------------------------------------------------------
// Geometry — one set per view
// ---------------------------------------------------------------------------
const CROP_H = 1000 // CSS px of each page kept in the screenshot view
const VIEWS = {
  diagram: { nodeW: 200, nodeH: 80, colGap: 160, rowGap: 32, hubGap: 146, bandInset: 24, titleH: 0, subH: 0, tileH: 0 },
  shots: { nodeW: 260, colGap: 150, rowGap: 44, hubGap: 146, bandInset: 24, titleH: 26, subH: 36 }
}
VIEWS.shots.tileH = Math.round(CROP_H * (VIEWS.shots.nodeW / 1280))
VIEWS.shots.nodeH = VIEWS.shots.titleH + VIEWS.shots.tileH + VIEWS.shots.subH
VIEWS.diagram.rowPitch = VIEWS.diagram.nodeH + VIEWS.diagram.rowGap
VIEWS.shots.rowPitch = VIEWS.shots.nodeH + VIEWS.shots.rowGap
VIEWS.live = VIEWS.shots // same geometry, different pictures

const BAND_PAD_TOP = 58
const BAND_PAD_BOTTOM = 8
const BAND_GAP = 30
const LOOP_EXTRA = 30
const MARGIN = 20

const COLOURS = {
  blue: '#1d70b8', black: '#0b0c0c', grey: '#505a5f', mid: '#b1b4b6', orange: '#f47738',
  green: '#00703c', greenTint: '#cce2d8', band: '#f3f2f1', white: '#ffffff'
}

function esc (s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#x27;')
}
// Body copy only needs &, < and > escaped, so apostrophes stay as written.
function escText (s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}
function r1 (n) { return Math.round(n * 10) / 10 }

// Greedy word wrap on an average glyph width — close enough for GDS Transport
// at these sizes, and it keeps the node text inside its box.
function wrap (text, maxW, perChar) {
  const words = String(text || '').split(' ')
  const lines = []
  let cur = ''
  words.forEach(function (w) {
    const next = cur ? cur + ' ' + w : w
    if (next.length * perChar > maxW && cur) { lines.push(cur); cur = w } else cur = next
  })
  if (cur) lines.push(cur)
  return lines
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------
function layout (view) {
  const g = VIEWS[view]
  const hubX = 30
  const bandX = hubX + g.nodeW + g.hubGap
  const colX = function (c) { return bandX + g.bandInset + c * (g.nodeW + g.colGap) }

  let y = MARGIN
  let maxRight = 0
  const bands = model.bands.map(function (band, bi) {
    const rows = Math.max.apply(null, band.nodes.map(function (n) { return n.row })) + 1
    const hasUnder = band.edges.some(function (e) { return e.route === 'under' })
    const h = BAND_PAD_TOP + Math.ceil(rows) * g.rowPitch - g.rowGap + BAND_PAD_BOTTOM + (hasUnder ? LOOP_EXTRA : 0)
    const nodes = {}
    band.nodes.forEach(function (n) {
      const nx = colX(n.col)
      const ny = y + BAND_PAD_TOP + n.row * g.rowPitch
      nodes[n.id] = Object.assign({}, n, { uid: bi + ':' + n.id, x: nx, y: ny, w: g.nodeW, h: g.nodeH, cx: nx + g.nodeW / 2, cy: ny + g.nodeH / 2 })
      maxRight = Math.max(maxRight, nx + g.nodeW)
    })
    const b = Object.assign({}, band, { x: bandX, y: y, h: h, nodes: nodes, entry: nodes[band.nodes[0].id] })
    y += h + BAND_GAP
    return b
  })
  const totalH = y - BAND_GAP + MARGIN
  const bandW = maxRight + g.bandInset + 6 - bandX
  bands.forEach(function (b) { b.w = bandW })
  const hub = Object.assign({}, model.hub, {
    uid: 'hub', x: hubX, y: (totalH - g.nodeH) / 2, w: g.nodeW, h: g.nodeH, cx: hubX + g.nodeW / 2, cy: totalH / 2
  })
  return { g: g, bands: bands, hub: hub, width: bandX + bandW + 10, height: totalH }
}

// ---------------------------------------------------------------------------
// Edges
// ---------------------------------------------------------------------------
function edgePath (from, to, edge, band, g) {
  const dashed = edge.style === 'dashed'
  const stroke = dashed ? COLOURS.grey : COLOURS.blue
  const attrs = 'fill="none" stroke="' + stroke + '" stroke-width="2"' + (dashed ? ' stroke-dasharray="7 5"' : '') +
    ' marker-end="url(#' + (dashed ? 'ahg' : 'ah') + ')"'
  let d, lx, ly, anchor
  if (edge.route === 'down') {
    d = 'M' + from.cx + ',' + (from.y + from.h) + ' L' + to.cx + ',' + (to.y - 2)
    lx = from.cx + 12; ly = (from.y + from.h + to.y) / 2; anchor = 'start'
  } else if (edge.route === 'under') {
    const yU = band.y + band.h - 14
    const fx = from.cx; const tx = to.cx
    d = 'M' + fx + ',' + (from.y + from.h) + ' L' + fx + ',' + (yU - 8) + ' Q' + fx + ',' + yU + ' ' + (fx + 8) + ',' + yU +
      ' L' + (tx - 8) + ',' + yU + ' Q' + tx + ',' + yU + ' ' + tx + ',' + (yU - 8) + ' L' + tx + ',' + (to.y + to.h + 2)
    lx = (fx + tx) / 2; ly = yU; anchor = 'middle'
  } else {
    const x1 = from.x + from.w; const y1 = from.cy
    const x2 = to.x - 2; const y2 = to.cy
    const k = Math.min(56, (x2 - x1) / 2)
    d = 'M' + x1 + ',' + r1(y1) + ' C' + (x1 + k) + ',' + r1(y1) + ' ' + (x1 + k) + ',' + r1(y2) + ' ' + x2 + ',' + r1(y2)
    if (y1 === y2) { lx = (x1 + x2) / 2; ly = y1; anchor = 'middle' } else { lx = x2 - 10; ly = y2; anchor = 'end' }
  }
  return { path: '<path d="' + d + '" ' + attrs + '/>', lx: lx, ly: ly, anchor: anchor }
}

function edgeLabel (text, lx, ly, anchor) {
  const w = r1(text.length * 6.4 + 12)
  let x = lx - w / 2
  if (anchor === 'start') x = lx
  if (anchor === 'end') x = lx - w
  return '<rect x="' + r1(x) + '" y="' + r1(ly - 11) + '" width="' + w + '" height="20" rx="3" fill="' + COLOURS.white + '" stroke="' + COLOURS.mid + '"/>' +
    '<text x="' + r1(x + w / 2) + '" y="' + r1(ly + 4) + '" class="sm-elabel" text-anchor="middle">' + esc(text) + '</text>'
}

function hubEdge (hub, entry) {
  const x1 = hub.x + hub.w; const x2 = entry.x - 2; const mx = x1 + 85
  return '<path d="M' + x1 + ',' + r1(hub.cy) + ' C' + mx + ',' + r1(hub.cy) + ' ' + mx + ',' + r1(entry.cy) + ' ' + x2 + ',' + r1(entry.cy) +
    '" fill="none" stroke="' + COLOURS.blue + '" stroke-width="2" marker-end="url(#ah)"/>'
}

// ---------------------------------------------------------------------------
// Nodes — diagram view
// ---------------------------------------------------------------------------
function boxNode (n, isIndex) {
  const parts = []
  const outcome = n.type === 'outcome'
  let rect
  if (isIndex) {
    rect = '<rect x="' + n.x + '" y="' + r1(n.y) + '" width="' + n.w + '" height="' + n.h + '" rx="4" fill="' + COLOURS.blue + '" stroke="' + COLOURS.blue + '" stroke-width="2"/>'
  } else if (n.type === 'hub') {
    rect = '<rect x="' + n.x + '" y="' + r1(n.y) + '" width="' + n.w + '" height="' + n.h + '" rx="4" fill="' + COLOURS.white + '" stroke="' + COLOURS.blue + '" stroke-width="3"/>'
  } else if (outcome) {
    rect = '<rect x="' + n.x + '" y="' + r1(n.y) + '" width="' + n.w + '" height="' + n.h + '" rx="34" fill="' + COLOURS.greenTint + '" stroke="' + COLOURS.green + '" stroke-width="1.5"/>'
  } else if (n.type === 'external') {
    rect = '<rect x="' + n.x + '" y="' + r1(n.y) + '" width="' + n.w + '" height="' + n.h + '" rx="4" fill="' + COLOURS.white + '" stroke="' + COLOURS.grey + '" stroke-width="1.5" stroke-dasharray="6 4"/>'
  } else {
    rect = '<rect x="' + n.x + '" y="' + r1(n.y) + '" width="' + n.w + '" height="' + n.h + '" rx="4" fill="' + COLOURS.white + '" stroke="' + COLOURS.black + '" stroke-width="1.5"/>'
    if (n.type === 'decision') rect += '<rect x="' + n.x + '" y="' + r1(n.y) + '" width="6" height="' + n.h + '" fill="' + COLOURS.orange + '"/>'
  }
  parts.push(rect)

  const inner = n.w - 36
  const titleLines = wrap(n.title, inner, 8)
  const subLines = wrap(n.sub, inner, 5.8)
  const block = titleLines.length * 17 + subLines.length * 14 + (subLines.length ? 4 : 0)
  let ty = n.y + (n.h - block) / 2 + 13
  const tx = outcome ? n.cx : n.x + 18
  const anchor = outcome ? ' text-anchor="middle"' : ''
  const titleClass = 'sm-title' + (isIndex ? ' sm-title--inv' : outcome ? ' sm-title--good' : '')
  const subClass = 'sm-sub' + (isIndex ? ' sm-sub--inv' : '')
  titleLines.forEach(function (l, i) {
    parts.push('<text x="' + r1(tx) + '" y="' + r1(ty) + '" class="' + titleClass + '"' + anchor + '>' + esc(l) + '</text>')
    ty += 17
  })
  ty += subLines.length ? 4 : 0
  subLines.forEach(function (l) {
    parts.push('<text x="' + r1(tx) + '" y="' + r1(ty - 3) + '" class="' + subClass + '"' + anchor + '>' + esc(l) + '</text>')
    ty += 14
  })
  const body = parts.join('')
  return n.url ? '<a href="' + esc(n.url) + '" class="sm-link"><title>' + esc(n.title) + '</title>' + body + '</a>' : body
}

// ---------------------------------------------------------------------------
// Nodes — screenshot views (option 2 shots, or the current service)
// ---------------------------------------------------------------------------
function tileNode (n, g, images, isIndex, view) {
  const key = view === 'live' ? n.live : n.shot
  const img = key ? images[key] : null
  const parts = []
  const outcome = n.type === 'outcome'
  const tileY = n.y + g.titleH
  const titleClass = 'sm-title' + (outcome ? ' sm-title--good' : '')
  parts.push('<text x="' + n.x + '" y="' + r1(n.y + 16) + '" class="' + titleClass + '">' + esc(n.title) + '</text>')
  if (img) {
    parts.push('<image x="' + n.x + '" y="' + r1(tileY) + '" width="' + n.w + '" height="' + img.h + '" preserveAspectRatio="none" data-node="' + n.uid + '" href="' + img.dataUri + '"/>')
    if (img.cropped) {
      parts.push('<rect x="' + n.x + '" y="' + r1(tileY + img.h - 28) + '" width="' + n.w + '" height="28" fill="url(#fade)"/>')
    }
  } else {
    parts.push('<rect x="' + n.x + '" y="' + r1(tileY) + '" width="' + n.w + '" height="' + g.tileH + '" fill="' + COLOURS.band + '"/>')
    const note = view === 'live' ? (n.liveNote || 'Not captured') : 'Not captured'
    parts.push('<text x="' + r1(n.cx) + '" y="' + r1(tileY + g.tileH / 2 + 4) + '" class="sm-sub" text-anchor="middle">' + esc(note) + '</text>')
  }
  const th = img ? img.h : g.tileH
  let frame
  if (isIndex || n.type === 'hub') {
    frame = 'stroke="' + COLOURS.blue + '" stroke-width="3"'
  } else if (outcome) {
    frame = 'stroke="' + COLOURS.green + '" stroke-width="3"'
  } else if (n.type === 'external') {
    frame = 'stroke="' + COLOURS.grey + '" stroke-width="1.5" stroke-dasharray="6 4"'
  } else {
    frame = 'stroke="' + COLOURS.black + '" stroke-width="1.5"'
  }
  parts.push('<rect x="' + n.x + '" y="' + r1(tileY) + '" width="' + n.w + '" height="' + th + '" fill="none" ' + frame + '/>')
  if (n.type === 'decision') parts.push('<rect x="' + n.x + '" y="' + r1(tileY) + '" width="6" height="' + th + '" fill="' + COLOURS.orange + '"/>')
  let sy = tileY + th + 15
  wrap(n.sub, n.w, 5.8).forEach(function (l) {
    parts.push('<text x="' + n.x + '" y="' + r1(sy) + '" class="sm-sub">' + esc(l) + '</text>')
    sy += 14
  })
  const body = parts.join('')
  return n.url ? '<a href="' + esc(n.url) + '" class="sm-link sm-link--tile"><title>' + esc(n.title) + '</title>' + body + '</a>' : body
}

// ---------------------------------------------------------------------------
// SVG
// ---------------------------------------------------------------------------
function renderSvg (view, images) {
  const L = layout(view)
  const g = L.g
  const out = []
  out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + L.width + '" height="' + L.height + '" viewBox="0 0 ' + L.width + ' ' + L.height +
    '" role="img" aria-labelledby="sm-title-' + view + '"><title id="sm-title-' + view + '">' + esc(model.mapLabel || model.title) +
    esc(viewConfig[view].labelSuffix || '') + '</title>')
  out.push('<defs>' +
    '<marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="' + COLOURS.blue + '"/></marker>' +
    '<marker id="ahg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="' + COLOURS.grey + '"/></marker>' +
    '<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#ffffff" stop-opacity="1"/></linearGradient>' +
    '</defs>')
  L.bands.forEach(function (b) {
    out.push('<rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" rx="6" fill="' + COLOURS.band + '"/>')
    out.push('<text x="' + (b.x + 18) + '" y="' + (b.y + 32) + '" class="sm-band">' + esc(b.title) + '</text>')
  })
  L.bands.forEach(function (b) { out.push(hubEdge(L.hub, b.entry)) })
  const labels = []
  L.bands.forEach(function (b) {
    b.edges.forEach(function (e) {
      const r = edgePath(b.nodes[e.from], b.nodes[e.to], e, b, g)
      out.push(r.path)
      labels.push(edgeLabel(e.label, r.lx, r.ly, r.anchor))
    })
  })
  out.push(view === 'diagram' ? boxNode(L.hub, true) : tileNode(L.hub, g, images, true, view))
  L.bands.forEach(function (b) {
    Object.keys(b.nodes).forEach(function (id) {
      const n = b.nodes[id]
      out.push(view === 'diagram' ? boxNode(n) : tileNode(n, g, images, false, view))
    })
  })
  out.push(labels.join('\n'))
  out.push('</svg>')
  return out.join('\n')
}

// ---------------------------------------------------------------------------
// Screenshot tiles: crop each page to the top CROP_H CSS px (of a 1280px-wide
// page, so the same proportion whatever the capture's width or pixel ratio)
// and downscale to 2x the tile width, so the doc stays a few MB rather than
// tens. Works from the PNG's own pixel size, so option 2 captures and the
// current-service screenshots (retina, assorted window widths) go through
// the same path.
// ---------------------------------------------------------------------------
async function buildImages () {
  const g = VIEWS.shots
  const sources = {}
  function addShot (key) { if (key && !sources[key]) sources[key] = shots[key] ? shots[key].file : null }
  function addLive (rel) { if (rel && !sources[rel]) sources[rel] = path.join(ROOT, rel) }
  addShot(model.hub.shot); addLive(model.hub.live)
  model.bands.forEach(function (b) { b.nodes.forEach(function (n) { addShot(n.shot); addLive(n.live) }) })
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  await page.setContent('<html><body></body></html>')
  const images = {}
  for (const key of Object.keys(sources)) {
    const file = sources[key]
    if (!file || !fs.existsSync(file)) { console.warn('  ! no screen for "' + key + '"'); continue }
    const src = 'data:image/png;base64,' + fs.readFileSync(file).toString('base64')
    const r = await page.evaluate(function (args) {
      return new Promise(function (resolve, reject) {
        const img = new Image()
        img.onload = function () {
          const natW = img.naturalWidth; const natH = img.naturalHeight
          const cropH = Math.min(natH, Math.round(natW * args.cropRatio))
          const scale = args.outW / natW
          const c = document.createElement('canvas')
          c.width = args.outW; c.height = Math.round(cropH * scale)
          const ctx = c.getContext('2d')
          ctx.drawImage(img, 0, 0, natW, cropH, 0, 0, c.width, c.height)
          resolve({ dataUri: c.toDataURL('image/png'), natW: natW, natH: natH, cropH: cropH })
        }
        img.onerror = reject
        img.src = args.src
      })
    }, { src: src, cropRatio: CROP_H / 1280, outW: g.nodeW * 2 })
    images[key] = { dataUri: r.dataUri, h: Math.round(r.cropH * (g.nodeW / r.natW)), cropped: r.natH > r.cropH }
  }
  await browser.close()
  return images
}

// ---------------------------------------------------------------------------
// Mural model: what the in-page "Copy to Mural" handler needs for one view —
// each page's frame (the tile or the box), its title and sub, the band titles,
// and every arrow as an orthogonal route, target end first, as Mural draws it.
// ---------------------------------------------------------------------------
function muralModel (view, images) {
  const L = layout(view)
  const g = L.g
  const nodes = []
  const rects = {}
  function addNode (n, isIndex) {
    const key = view === 'live' ? n.live : n.shot
    const img = view !== 'diagram' && key ? images[key] : null
    const r = view === 'diagram'
      ? { x: n.x, y: r1(n.y), w: n.w, h: n.h }
      : { x: n.x, y: r1(n.y + g.titleH), w: n.w, h: img ? img.h : g.tileH }
    rects[n.uid] = r
    nodes.push(Object.assign({
      uid: n.uid, type: isIndex ? 'index' : (n.type || 'page'), title: n.title || '', sub: n.sub || '',
      labelY: r1(n.y), img: !!img,
      note: img || view === 'diagram' ? '' : view === 'live' ? (n.liveNote || 'Not captured') : 'Not captured'
    }, r))
  }
  addNode(L.hub, true)
  L.bands.forEach(function (b) { Object.keys(b.nodes).forEach(function (id) { addNode(b.nodes[id]) }) })

  function route (s, t, via) { return [t, { x: via.tx, y: via.ty }, { x: via.sx, y: via.sy }, s] }
  const arrows = []
  L.bands.forEach(function (b) {
    const hs = rects.hub; const ht = rects[b.entry.uid]
    const s0 = { x: hs.x + hs.w, y: r1(hs.y + hs.h / 2) }; const t0 = { x: ht.x, y: r1(ht.y + ht.h / 2) }
    const m0 = r1((s0.x + t0.x) / 2)
    arrows.push({ from: 'hub', to: b.entry.uid, label: '', dashed: false, points: route(s0, t0, { tx: m0, ty: t0.y, sx: m0, sy: s0.y }) })
    b.edges.forEach(function (e) {
      const fr = rects[b.nodes[e.from].uid]; const tr = rects[b.nodes[e.to].uid]
      let s, t, via
      if (e.route === 'down') {
        s = { x: fr.x + fr.w / 2, y: r1(fr.y + fr.h) }; t = { x: tr.x + tr.w / 2, y: tr.y }
        const my = r1((s.y + t.y) / 2)
        via = { tx: t.x, ty: my, sx: s.x, sy: my }
      } else if (e.route === 'under') {
        const yU = b.y + b.h - 14
        s = { x: fr.x + fr.w / 2, y: r1(fr.y + fr.h) }; t = { x: tr.x + tr.w / 2, y: r1(tr.y + tr.h) }
        via = { tx: t.x, ty: yU, sx: s.x, sy: yU }
      } else {
        s = { x: fr.x + fr.w, y: r1(fr.y + fr.h / 2) }; t = { x: tr.x, y: r1(tr.y + tr.h / 2) }
        const mx = r1((s.x + t.x) / 2)
        via = { tx: mx, ty: t.y, sx: mx, sy: s.y }
      }
      arrows.push({ from: b.nodes[e.from].uid, to: b.nodes[e.to].uid, label: e.label || '', dashed: e.style === 'dashed', points: route(s, t, via) })
    })
  })
  return {
    title: model.title, viewLabel: viewConfig[view].label || '', tiles: view !== 'diagram',
    left: L.hub.x, top: MARGIN,
    bands: L.bands.map(function (b) { return { title: b.title, x: b.x + 18, y: b.y + 10 } }),
    nodes: nodes, arrows: arrows
  }
}

// Tiles from a previous build, matched to their node by the tile's position in
// that view's SVG (the same layout places it in the same spot).
function reuseImages () {
  const html = fs.readFileSync(REUSE_HTML, 'utf8')
  const images = {}
  activeViews.filter(function (v) { return v !== 'diagram' }).forEach(function (view) {
    const start = html.indexOf('id="sm-map-' + view + '"')
    if (start < 0) return
    const svg = html.slice(start, html.indexOf('</svg>', start))
    const L = layout(view)
    const nodes = [L.hub]
    L.bands.forEach(function (b) { Object.keys(b.nodes).forEach(function (id) { nodes.push(b.nodes[id]) }) })
    nodes.forEach(function (n) {
      const key = view === 'live' ? n.live : n.shot
      if (!key || images[key]) return
      const tileY = r1(n.y + L.g.titleH)
      const m = svg.match(new RegExp('<image x="' + n.x + '" y="' + tileY + '"[^>]*? height="([\\d.]+)"[^>]*? href="([^"]+)"'))
      if (!m) { console.warn('  ! no tile in ' + path.basename(REUSE_HTML) + ' for "' + key + '"'); return }
      const h = Number(m[1])
      images[key] = { dataUri: m[2], h: h, cropped: svg.indexOf('y="' + r1(tileY + h - 28) + '" width="' + n.w + '" height="28" fill="url(#fade)"') >= 0 }
    })
  })
  return images
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
function renderHtml (svgs, muralModels) {
  const pageCount = model.bands.reduce(function (n, b) { return n + b.nodes.filter(function (x) { return x.type !== 'outcome' }).length }, 0)
  return `<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">

  <title>${esc(model.title)}</title>
  <meta name="description" content="${esc(model.description)}">
  <meta name="artifact-type" content="flow-map">
  <meta name="artifact-date" content="${esc(model.date)}">

  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="icon" sizes="any" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.svg" type="image/svg+xml">
  <link rel="mask-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-mask.svg" color="#0b0c0c">
  <link rel="apple-touch-icon" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/govuk-icon-180.png">

  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">

  <style>
    .sm-bleed { width: 100vw; margin-left: calc(50% - 50vw); padding: 0 30px; box-sizing: border-box; }
    .sm-scroll { overflow-x: auto; border: 1px solid #b1b4b6; background: #ffffff; margin-bottom: 10px; }
    .sm-scroll svg { display: block; }
${SVG_CSS.map(function (r) { return '    ' + r + '\n' }).join('')}    .sm-link:hover rect:first-of-type, .sm-link:focus rect:first-of-type { stroke: #0b0c0c; stroke-width: 3; }
    .sm-link--tile:hover rect, .sm-link--tile:focus rect { stroke: #0b0c0c; stroke-width: 3; }
    .sm-link--tile:hover text:first-of-type, .sm-link--tile:focus text:first-of-type { text-decoration: underline; }
    .sm-link:focus { outline: none; }
    .sm-scroll a, .sm-scroll a text { text-decoration: none !important; }
    .sm-link:focus rect:first-of-type { fill: #ffdd00; }
    .sm-link--tile:focus rect { fill: none; }

    .sm-controls { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 10px 40px; margin-bottom: 10px; }
    .sm-controls .govuk-form-group { margin-bottom: 0; }
    .sm-legend { display: flex; flex-wrap: wrap; gap: 10px 26px; margin: 8px 0 0; padding: 0; list-style: none; font-size: 16px; }
    .sm-legend li { display: flex; align-items: center; gap: 8px; }
    .sm-key { display: inline-block; width: 34px; height: 20px; box-sizing: border-box; background: #fff; }
    .sm-key--hub { border: 3px solid #1d70b8; }
    .sm-key--page { border: 1.5px solid #0b0c0c; }
    .sm-key--decision { border: 1.5px solid #0b0c0c; border-left: 6px solid #f47738; }
    .sm-key--outcome { border: 1.5px solid #00703c; background: #cce2d8; border-radius: 10px; }
    .sm-key--external { border: 1.5px dashed #505a5f; }

    table.govuk-table { font-size: 16px; }
    table.govuk-table td, table.govuk-table th { vertical-align: top; }
    .doc-scroll { overflow-x: auto; }

    @media print {
      .defra-internal-header, .govuk-service-navigation, .govuk-phase-banner, .govuk-back-link, .defra-internal-footer, .sm-controls .govuk-form-group, .sm-download, .sm-mural { display: none; }
    }
  </style>
</head>
<body class="govuk-template__body app-doc">
  <script>document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');</script>

  <a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>

  <!-- docs-chrome -->

  <div class="govuk-width-container">
    <div class="govuk-phase-banner">
      <p class="govuk-phase-banner__content">
        <strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">
          Notes and thinking
        </strong>
        <span class="govuk-phase-banner__text"></span>
      </p>
    </div>

    <a href="/docs" class="govuk-back-link">&larr; All notes and thinking</a>

    <main class="govuk-main-wrapper" id="main-content">
      <h1 class="govuk-heading-xl govuk-!-margin-bottom-4">${esc(model.title)}</h1>
${model.intro ? '      <p class="govuk-body-l">' + escText(model.intro.replace('{pageCount}', pageCount)) + '</p>\n' : ''}${(model.links || []).length ? '      <p class="govuk-body">' + model.links.map(function (l) { return '<a class="govuk-link" href="' + esc(l.href) + '">' + escText(l.text) + '</a>' }).join(' &middot; ') + '</p>\n' : ''}
      <section id="map" class="sm-bleed">
        <h2 class="govuk-heading-l govuk-!-margin-top-6">The map</h2>
        <div class="sm-controls">
          <div class="govuk-form-group">
            <fieldset class="govuk-fieldset">
              <legend class="govuk-fieldset__legend govuk-fieldset__legend--s govuk-!-margin-bottom-1">Show pages as</legend>
              <div class="govuk-radios govuk-radios--inline govuk-radios--small" data-module="govuk-radios">
${radioViews.map(function (v) {
    return `                <div class="govuk-radios__item">
                  <input class="govuk-radios__input" id="sm-view-${v}" name="sm-view" type="radio" value="${v}"${v === defaultView ? ' checked' : ''}>
                  <label class="govuk-label govuk-radios__label" for="sm-view-${v}">${escText(viewConfig[v].label)}</label>
                </div>
`
  }).join('')}              </div>
            </fieldset>
          </div>
          <ul class="sm-legend">
${LEGEND_ORDER.filter(function (k) { return model.legend && model.legend[k] }).map(function (k) {
    return '            <li><span class="sm-key sm-key--' + k + '"></span>' + escText(model.legend[k]) + '</li>\n'
  }).join('')}          </ul>
          <button type="button" class="govuk-button govuk-button--secondary govuk-!-margin-bottom-0 sm-download" data-sm-download data-filename="${esc(model.slug)}">Download as PNG</button>
          <button type="button" class="govuk-button govuk-button--secondary govuk-!-margin-bottom-0 sm-mural" data-sm-mural>Copy to Mural</button>
        </div>
${activeViews.map(function (v) {
    return '        <div class="sm-scroll" id="sm-map-' + v + '"' + (v === defaultView ? '' : ' hidden') + '>\n' + svgs[v] + '\n        </div>\n' +
      '        <script type="application/json" data-mural-model="' + v + '">' + JSON.stringify(muralModels[v]).replace(/</g, '\\u003c') + '</script>\n'
  }).join('')}${model.footnote ? '        <p class="govuk-body govuk-!-font-size-16">' + escText(model.footnote) + '</p>' : ''}
      </section>

    </main>
  </div>

  <script>
    (function () {
      var views = ${JSON.stringify(activeViews).replace(/"/g, "'").replace(/,/g, ', ')}
      var radios = document.querySelectorAll('input[name="sm-view"]')
      function show (view) {
        views.forEach(function (v) { document.getElementById('sm-map-' + v).hidden = v !== view })
        try { localStorage.setItem('${storageKey}', view) } catch (e) {}
      }
      var saved = null
      try { saved = localStorage.getItem('${storageKey}') } catch (e) {}
      for (var i = 0; i < radios.length; i++) {
        radios[i].addEventListener('change', function () { show(this.value) })
        if (saved && radios[i].value === saved) { radios[i].checked = true; show(saved) }
      }

      // Download as PNG: serialise the view that is showing and rasterise it
      // onto a canvas. Every image is a data URI, so the canvas never taints.
      var SVG_CSS = ${JSON.stringify(SVG_CSS.join(' '))}
      var EXPORT_SCALE = 2 // tiles are embedded at 2x, so more adds nothing
      var MAX_SIDE = 32000 // browsers reject canvases beyond ~32767px per side
      var MAX_AREA = 100e6 // and very large areas, depending on the browser
      var btn = document.querySelector('[data-sm-download]')
      btn.addEventListener('click', function () {
        var view = views.filter(function (v) { return !document.getElementById('sm-map-' + v).hidden })[0] || views[0]
        var svg = document.querySelector('#sm-map-' + view + ' svg')
        var w = svg.viewBox.baseVal.width
        var h = svg.viewBox.baseVal.height
        var scale = Math.min(EXPORT_SCALE, MAX_SIDE / w, MAX_SIDE / h, Math.sqrt(MAX_AREA / (w * h)))
        var clone = svg.cloneNode(true)
        clone.setAttribute('width', Math.round(w * scale))
        clone.setAttribute('height', Math.round(h * scale))
        var style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
        style.textContent = SVG_CSS
        clone.insertBefore(style, clone.firstChild)
        var img = new Image()
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone))
        img.decode().then(function () {
          var canvas = document.createElement('canvas')
          canvas.width = Math.round(w * scale)
          canvas.height = Math.round(h * scale)
          var ctx = canvas.getContext('2d')
          ctx.imageSmoothingQuality = 'high'
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          canvas.toBlob(function (blob) {
            var a = document.createElement('a')
            a.href = URL.createObjectURL(blob)
            a.download = btn.getAttribute('data-filename') + '-' + view + '.png'
            document.body.appendChild(a)
            a.click()
            document.body.removeChild(a)
            setTimeout(function () { URL.revokeObjectURL(a.href) }, 5000)
          }, 'image/png')
        })
      })

      // Copy to Mural: writes Mural's own clipboard format for the view that
      // is showing. Format, provenance constants and the proven widget props
      // are the ones the userflow-diagram skill worked out (build-flow-diagram.js).
      var MURAL_SCALE = 2 // SVG CSS px -> Mural board px; tiles are embedded at 2x
      var MURAL_OWNER = 'uc5ab6691c4958a0886fb5970'
      var MURAL_SOURCE_ID = 'coredefra2548.1782737732912'
      var MURAL_SOURCE_LINK = 'https://app.mural.co/t/coredefra2548/m/coredefra2548/1782737732912/23b26e2d7b17617f5d6b3601d2e054cd1263e0a1'
      var MURAL_BOX = {
        index: { bg: 'rgba(29,112,184,1)', border: '#1d70b8', thick: 2 },
        hub: { bg: 'rgba(255,255,255,1)', border: '#1d70b8', thick: 6 },
        page: { bg: 'rgba(255,255,255,1)', border: '#0b0c0c', thick: 2 },
        decision: { bg: 'rgba(255,255,255,1)', border: '#f47738', thick: 4 },
        outcome: { bg: 'rgba(204,226,216,1)', border: '#00703c', thick: 2 },
        external: { bg: 'rgba(255,255,255,1)', border: '#505a5f', thick: 2 }
      }
      var muralCache = {}

      function muralBaseProps (now) {
        return {
          appMetadataUpdatedAt: null, createdAt: now, hidden: false, hideEditor: false,
          hideOwner: false, instruction: '', lastContentEdited: null, lastContentEditedBy: null,
          lastUpdate: now, lastUpdateBy: MURAL_OWNER, lastUpdateWithAI: null, lastUpdateWithAIBy: null,
          locked: false, lockedByFacilitator: false, parentId: null, partOf: null,
          presentationIndex: -1, title: '', withAI: null
        }
      }
      function muralEsc (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;') }

      function buildMuralPayload (view) {
        if (muralCache[view]) return Promise.resolve(muralCache[view])
        var model = JSON.parse(document.querySelector('script[data-mural-model="' + view + '"]').textContent)
        var S = MURAL_SCALE
        var now = Date.now()
        var widgets = []
        var ids = {}
        var order = 100

        function textWidget (id, x, y, w, h, lines, o) {
          var props = muralBaseProps(now)
          props.fontFamily = 'proxima-nova'; props.textAlign = o.align || 'left'; props.fontSize = o.size
          props.backgroundColor = o.bg || 'rgba(255,255,255,0)'; props.textType = 'stickyNote'
          props.bold = false; props.italic = false; props.strike = false; props.underline = false
          props.text = '<html v="1">' + lines.map(function (l) {
            return '<div>' + (l.bold ? '<b><span>' + muralEsc(l.text) + '</span></b>' : '<span>' + muralEsc(l.text) + '</span>') + '</div>'
          }).join('') + '</html>'
          props.link = null; props.borderColor = o.border || null; props.borderThickness = o.thick || 0
          props.cornerRadius = 0; props.fixedWidth = true; props.padding = null; props.shadow = false
          widgets.push({
            height: h, id: id, invisible: false, owner: MURAL_OWNER, rotation: 0,
            stackingOrder: order++, type: 'murally.widget.TextWidget', width: w, x: x, y: y, properties: props
          })
        }

        // Sequential decode, as in the userflow copy, to keep memory flat
        return model.nodes.reduce(function (chain, n) {
          return chain.then(function (sizes) {
            if (!n.img) { sizes.push(null); return sizes }
            var img = new Image()
            img.src = document.querySelector('#sm-map-' + view + ' image[data-node="' + n.uid + '"]').getAttribute('href')
            return img.decode().then(function () {
              sizes.push({ uri: img.src, w: img.naturalWidth, h: img.naturalHeight })
              return sizes
            })
          })
        }, Promise.resolve([])).then(function (sizes) {
          // Map title, then the view, above everything
          textWidget('h-' + now, model.left * S, model.top * S - 260, 2400, 200,
            [{ text: model.title, bold: true }, { text: model.viewLabel }], { size: 64 })
          model.bands.forEach(function (b, i) {
            textWidget('b' + i + '-' + now, b.x * S, b.y * S, 1600, 70, [{ text: b.title, bold: true }], { size: 40 })
          })

          model.nodes.forEach(function (n, i) {
            var id = 'n' + i + '-' + now
            ids[n.uid] = id
            var x = n.x * S; var y = n.y * S; var w = n.w * S; var h = n.h * S
            if (!model.tiles) {
              var box = MURAL_BOX[n.type] || MURAL_BOX.page
              var lines = [{ text: n.title, bold: true }]
              if (n.sub) lines.push({ text: n.sub })
              textWidget(id, x, y, w, h, lines, { size: 24, bg: box.bg, border: box.border, thick: box.thick, align: n.type === 'outcome' ? 'center' : 'left' })
              return
            }
            textWidget('l' + i + '-' + now, x, n.labelY * S, w, (n.y - n.labelY) * S, [{ text: n.title, bold: true }], { size: 26 })
            if (sizes[i]) {
              var props = muralBaseProps(now)
              props.aspectRatio = w / h
              props.border = true; props.contentPrivate = false; props.footer = ''
              props.link = null; props.mask = null
              props.naturalHeight = sizes[i].h; props.naturalWidth = sizes[i].w
              props.photoURL = sizes[i].uri
              props.privateImage = false; props.scanning = false; props.showCaption = true
              props.tags = []; props.thumbURL = ''
              widgets.push({
                height: h, id: id, invisible: false, owner: MURAL_OWNER, rotation: 0,
                stackingOrder: order++, type: 'murally.widget.PhotoWidget', width: w, x: x, y: y, properties: props
              })
            } else {
              textWidget(id, x, y, w, h, [{ text: n.note }], { size: 24, align: 'center', bg: 'rgba(243,242,241,1)', border: '#b1b4b6', thick: 2 })
            }
            if (n.sub) textWidget('s' + i + '-' + now, x, y + h + 8, w, 64, [{ text: n.sub }], { size: 20 })
          })

          model.arrows.forEach(function (a, i) {
            var pts = a.points.map(function (p) { return { x: p.x * S, y: p.y * S } })
            var bx = Math.min.apply(null, pts.map(function (p) { return p.x }))
            var by = Math.min.apply(null, pts.map(function (p) { return p.y }))
            var mx = Math.max.apply(null, pts.map(function (p) { return p.x }))
            var my = Math.max.apply(null, pts.map(function (p) { return p.y }))
            var props = muralBaseProps(now)
            props.title = a.label
            props.arrowType = 2
            props.startRefId = ids[a.to]   // arrowhead end = the target page
            props.endRefId = ids[a.from]
            props.startTipType = 'arrow-solid'; props.endTipType = 'circle-solid'
            props.tip = 2
            props.points = pts.map(function (p) { return { x: p.x - bx, y: p.y - by } })
            props.stackable = true
            props.strategy = { fixed: false, type: 'orthogonal' }
            props.strokeColor = a.dashed ? '#505a5f' : '#1d70b8'
            props.strokeStyle = a.dashed ? 'dashed' : 'solid'
            props.strokeWidth = 3
            widgets.push({
              height: Math.max(1, my - by), id: 'a' + i + '-' + now, invisible: false,
              owner: MURAL_OWNER, rotation: 0, stackingOrder: 1000 + i, type: 'murally.widget.arrow',
              width: Math.max(1, mx - bx), x: bx, y: by, properties: props
            })
          })

          var payload = {
            canvasLink: MURAL_SOURCE_LINK, isAleActivated: false, isTemplate: false, labels: [],
            muralId: MURAL_SOURCE_ID, tags: [], widgets: widgets, zone: 'eu'
          }
          var b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/=+$/, '')
          var html = "<meta charset='utf-8'>" + '<murally hiddenContent="mly://' + b64 + '"></murally>'
          muralCache[view] = html
          return html
        })
      }

      var muralBtn = document.querySelector('[data-sm-mural]')
      var muralLabel = muralBtn.textContent
      muralBtn.addEventListener('click', function () {
        var view = views.filter(function (v) { return !document.getElementById('sm-map-' + v).hidden })[0] || views[0]
        muralBtn.textContent = 'Preparing…'
        buildMuralPayload(view).then(function (html) {
          return navigator.clipboard.write([new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob(['Sitemap — paste into Mural'], { type: 'text/plain' })
          })])
        }).then(function () {
          muralBtn.textContent = 'Copied — paste into Mural'
          setTimeout(function () { muralBtn.textContent = muralLabel }, 4000)
        }).catch(function (err) {
          muralBtn.textContent = 'Copy failed — click again'
          console.error('Copy to Mural failed:', err)
          setTimeout(function () { muralBtn.textContent = muralLabel }, 4000)
        })
      })
    })()
  </script>
</body>
</html>
`
}

;(async () => {
  const needsImages = activeViews.some(function (v) { return v !== 'diagram' })
  const images = !needsImages ? {} : REUSE_HTML ? reuseImages() : await buildImages()
  const svgs = {}
  activeViews.forEach(function (v) { svgs[v] = renderSvg(v, v === 'diagram' ? {} : images) })
  const muralModels = {}
  activeViews.forEach(function (v) { muralModels[v] = muralModel(v, v === 'diagram' ? {} : images) })
  const html = renderHtml(svgs, muralModels)
  fs.writeFileSync(OUT, html)
  console.log('Wrote ' + path.relative(ROOT, OUT) + ' (' + Math.round(html.length / 1024) + ' KB) → ' + DOC_URL)
})().catch(function (err) { console.error(err); process.exit(1) })
