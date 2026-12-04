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
 * The model (<slug>.sitemap.json, saved where the page is built) holds the bands,
 * nodes and edges, plus the doc's own copy (intro, links, legend, view labels,
 * footnote). Each node's `shot` names the captured screen it shows, as
 * "<group>|<scenario name>|<step id>" — a step in one of the userflow captures
 * produced by the userflow-diagram skill's capture-flow.js. Each node's
 * `live` is the project path of an equivalent screenshot; `liveNote` replaces it
 * where there is no equivalent screen. A view is only drawn when the model
 * lists it in `views`.
 *
 * A model with `sections` draws one map per section on the same page (e.g.
 * one per persona). Each section has an `id` and a `heading`, and its own
 * hub and bands, plus any of title, intro, mapLabel, legend and footnote.
 *
 * Usage (dev server running):
 *   node <skills>/userflow-diagram/capture-flow.js <journeys.flow.json> <scratch>/shots
 *   node <skills>/sitemap-diagram/build-sitemap.js <model.sitemap.json> <scratch>/shots [<more captureDirs>...]
 *
 * Writes <slug>.html next to the model. Capture at CAPTURE_SCALE=1 — the
 * tiles are downscaled anyway.
 */
const fs = require('fs')
const path = require('path')
// Settings, the project root and the page header are shared with the
// userflow-diagram skill, which sits beside this one.
const project = require('../userflow-diagram/project')
const { chromium } = project.requireFromProject('playwright')
const SM = project.config.sitemap || {}

const ROOT = project.root
// Browser side of Download as PNG and Copy to Mural
const DOC_EXPORT_JS = fs.readFileSync([
  path.join(__dirname, '..', 'userflow-diagram', 'doc-export-client.js'),
  path.join(__dirname, '..', '_shared', 'doc-export-client.js')
].find(function (f) { return fs.existsSync(f) }), 'utf8')
// Browser side of Copy to FigJam, found the same way
const FIGJAM_JS = fs.readFileSync([
  path.join(__dirname, '..', 'userflow-diagram', 'figjam-client.js'),
  path.join(__dirname, '..', '_shared', 'figjam-client.js')
].find(function (f) { return fs.existsSync(f) }), 'utf8')

const MODEL = process.argv[2] ? path.resolve(process.argv[2]) : null
// --reuse-images <doc.html>: take the already-cropped tiles from a previous
// build of this doc instead of from captures, so a change to the page (not
// the screens) can be rebuilt without capturing again.
const extraArgs = process.argv.slice(3)
const reuseAt = extraArgs.indexOf('--reuse-images')
const REUSE_HTML = reuseAt >= 0 ? path.resolve(extraArgs[reuseAt + 1]) : null
const captureDirs = reuseAt >= 0 ? extraArgs.slice(0, reuseAt).concat(extraArgs.slice(reuseAt + 2)) : extraArgs
if (!MODEL || !/\.sitemap\.json$/.test(MODEL)) {
  console.error('Usage: node build-sitemap.js <model.sitemap.json> [<captureDir>...] [--reuse-images <doc.html>]')
  process.exit(1)
}
const DOC = JSON.parse(fs.readFileSync(MODEL, 'utf8'))
// The map being drawn. Layout, SVG, images and Mural read it, so the page
// is drawn one section at a time with this pointed at each in turn.
let model = DOC
const SECTIONS = DOC.sections
  ? DOC.sections.map(function (sec) { return Object.assign({}, DOC, { links: [], intro: '', footnote: '' }, sec, { prefix: sec.id + '-' }) })
  : [Object.assign({}, DOC, { prefix: '' })]
const OUT = path.join(path.dirname(MODEL), DOC.slug + '.html')
const DOC_URL = project.urlFor(model)

// Views in the order their maps sit in the page; the model's `views` array
// sets which are drawn, their radio labels and order, and `defaultView` the
// one shown first.
const VIEW_ORDER = ['diagram', 'shots', 'live']
const viewConfig = {}
;(model.views || [{ id: 'diagram', label: 'Boxes' }, { id: 'shots', label: 'Screenshots' }]).forEach(function (v) { viewConfig[v.id] = v })
const activeViews = VIEW_ORDER.filter(function (v) { return viewConfig[v] })
const radioViews = (model.views || []).map(function (v) { return v.id }).filter(function (v) { return VIEW_ORDER.includes(v) && viewConfig[v] })
const defaultView = model.defaultView || activeViews[0]
// IDs go into attributes, selectors and a page script: letters, numbers, _ and - only
const SAFE_ID = /^[A-Za-z0-9_-]+$/
SECTIONS.forEach(function (m) {
  ;[m, m.hub].concat(m.bands).concat([].concat.apply([], m.bands.map(function (b) { return b.nodes }))).forEach(function (x) {
    if (x === m && !m.prefix) return
    if (!SAFE_ID.test(String(x.id))) throw new Error('id "' + x.id + '" may use letters, numbers, _ and - only')
  })
})
const storageKey = SAFE_ID.test(model.storageKey || '') ? model.storageKey : 'sm-view-' + String(model.slug).replace(/[^A-Za-z0-9_-]/g, '-')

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
  return n.url ? '<a href="' + esc(project.safeHref(n.url)) + '" class="sm-link"><title>' + esc(n.title) + '</title>' + body + '</a>' : body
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
    parts.push('<image x="' + n.x + '" y="' + r1(tileY) + '" width="' + n.w + '" height="' + img.h + '" preserveAspectRatio="none" data-node="' + n.uid + '" href="' + esc(img.src) + '"/>')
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
  return n.url ? '<a href="' + esc(project.safeHref(n.url)) + '" class="sm-link sm-link--tile"><title>' + esc(n.title) + '</title>' + body + '</a>' : body
}

// ---------------------------------------------------------------------------
// SVG
// ---------------------------------------------------------------------------
function renderSvg (view, images) {
  const L = layout(view)
  const g = L.g
  const out = []
  out.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + L.width + '" height="' + L.height + '" viewBox="0 0 ' + L.width + ' ' + L.height +
    '" role="img" aria-labelledby="sm-title-' + model.prefix + view + '"><title id="sm-title-' + model.prefix + view + '">' + esc(model.mapLabel || model.title) +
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
// `have`: tiles already reused from a previous build, so only the rest (e.g. a
// `live` path newly added to the model) are made from their files.
async function buildImages (have) {
  have = have || {}
  const g = VIEWS.shots
  const sources = {}
  function addShot (key) { if (key && !have[key] && !sources[key]) sources[key] = shots[key] ? shots[key].file : null }
  // Live screens must come from inside the project: they're built into a page
  // the project commits, and captures of a live service kept elsewhere can
  // show real people's details.
  function addLive (rel) {
    if (!rel || have[rel] || sources[rel]) return
    const file = path.resolve(ROOT, rel)
    const fromRoot = fs.existsSync(file) ? path.relative(fs.realpathSync(ROOT), fs.realpathSync(file)) : '..'
    const inside = !fromRoot.startsWith('..') && !path.isAbsolute(fromRoot)
    if (!inside) { console.warn('  ! "' + rel + '" is missing or outside the project, so it is left out'); sources[rel] = null; return }
    sources[rel] = file
  }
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
    images[key] = { src: project.saveImage(DOC, Buffer.from(r.dataUri.split(',')[1], 'base64')), h: Math.round(r.cropH * (g.nodeW / r.natW)), cropped: r.natH > r.cropH }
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
    const start = html.indexOf('id="sm-map-' + model.prefix + view + '"')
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
      // a doc built before screenshots were files carries them as data URIs
      const src = /^data:/.test(m[2]) ? project.saveImage(DOC, Buffer.from(m[2].split(',')[1], 'base64')) : m[2]
      // only this map's own screenshot files, never a link to somewhere else
      if (!/^data:/.test(m[2]) && !project.isOwnImage(DOC, src)) { console.warn('  ! tile for "' + key + '" is not one of this map\'s screenshots: taking it again'); return }
      images[key] = { src: src, h: h, cropped: svg.indexOf('y="' + r1(tileY + h - 28) + '" width="' + n.w + '" height="28" fill="url(#fade)"') >= 0 }
    })
  })
  return images
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
function countPages (m) {
  return m.bands.reduce(function (n, b) { return n + b.nodes.filter(function (x) { return x.type !== 'outcome' }).length }, 0)
}
function introHtml (m, pageCount, cls) {
  return (m.intro ? '      <p class="' + cls + '">' + escText(m.intro.replace('{pageCount}', pageCount)) + '</p>\n' : '') +
    ((m.links || []).length ? '      <p class="govuk-body">' + m.links.map(function (l) { return '<a class="govuk-link" href="' + esc(project.safeHref(l.href)) + '">' + escText(l.text) + '</a>' }).join(' &middot; ') + '</p>\n' : '')
}

// One map with its controls. A plain model's map is "The map"; a section's
// is headed by its own heading and intro, and its IDs carry its prefix.
function sectionHtml (m, svgs, muralModels) {
  const P = m.prefix
  return `      <section id="${P ? esc(m.id) : 'map'}" class="sm-bleed" data-sm-section="${P}">
        <h2 class="govuk-heading-l govuk-!-margin-top-6">${P ? escText(m.heading) : 'The map'}</h2>
${P ? introHtml(m, countPages(m), 'govuk-body') : ''}        <div class="sm-controls">
          <div class="govuk-form-group">
            <fieldset class="govuk-fieldset">
              <legend class="govuk-fieldset__legend govuk-fieldset__legend--s govuk-!-margin-bottom-1">Show pages as</legend>
              <div class="govuk-radios govuk-radios--inline govuk-radios--small" data-module="govuk-radios">
${radioViews.map(function (v) {
    return `                <div class="govuk-radios__item">
                  <input class="govuk-radios__input" id="sm-view-${P}${v}" name="sm-view${P ? '-' + m.id : ''}" type="radio" value="${v}"${v === defaultView ? ' checked' : ''}>
                  <label class="govuk-label govuk-radios__label" for="sm-view-${P}${v}">${escText(viewConfig[v].label)}</label>
                </div>
`
  }).join('')}              </div>
            </fieldset>
          </div>
          <ul class="sm-legend">
${LEGEND_ORDER.filter(function (k) { return m.legend && m.legend[k] }).map(function (k) {
    return '            <li><span class="sm-key sm-key--' + k + '"></span>' + escText(m.legend[k]) + '</li>\n'
  }).join('')}          </ul>
          <button type="button" class="govuk-button govuk-button--secondary govuk-!-margin-bottom-0 sm-download" data-sm-download data-filename="${esc(DOC.slug + (P ? '-' + m.id : ''))}">Download as PNG</button>
          <button type="button" class="govuk-button govuk-button--secondary govuk-!-margin-bottom-0 sm-mural" data-sm-mural>Copy to Mural</button>
          <button type="button" class="govuk-button govuk-button--secondary govuk-!-margin-bottom-0 sm-mural" data-sm-figjam>Copy to FigJam</button>
        </div>
${activeViews.map(function (v) {
    return '        <div class="sm-scroll" id="sm-map-' + P + v + '"' + (v === defaultView ? '' : ' hidden') + '>\n' + svgs[v] + '\n        </div>\n' +
      '        <script type="application/json" data-mural-model="' + P + v + '">' + JSON.stringify(muralModels[v]).replace(/</g, '\\u003c') + '</script>\n'
  }).join('')}${m.footnote ? '        <p class="govuk-body govuk-!-font-size-16">' + escText(m.footnote) + '</p>' : ''}
      </section>
`
}

function renderHtml (svgs, muralModels) {
  const model = DOC
  const pageCount = SECTIONS.reduce(function (n, m) { return n + countPages(m) }, 0)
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
      body > header, body > footer, .govuk-service-navigation, .govuk-phase-banner, .govuk-back-link, .sm-controls .govuk-form-group, .sm-download, .sm-mural { display: none; }
    }
  </style>
</head>
<body class="govuk-template__body${SM.bodyClass ? ' ' + esc(SM.bodyClass) : ''}">
  <script>document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');</script>

  <a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>

${SM.chrome ? '  ' + SM.chrome + '\n' : project.pageHeader(esc)}
  <div class="govuk-width-container">
    <div class="govuk-phase-banner">
      <p class="govuk-phase-banner__content">
        <strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">
          ${esc(SM.tag || 'Sitemap')}
        </strong>
        <span class="govuk-phase-banner__text"></span>
      </p>
    </div>

    <a href="${esc(project.safeHref(SM.backHref || project.config.homeHref))}" class="govuk-back-link">${esc(SM.backLabel || project.config.homeLabel)}</a>

    <main class="govuk-main-wrapper" id="main-content">
      <h1 class="govuk-heading-xl govuk-!-margin-bottom-4">${esc(model.title)}</h1>
${introHtml(model, pageCount, 'govuk-body-l')}
${SECTIONS.map(function (m) { return sectionHtml(m, svgs[m.prefix], muralModels[m.prefix]) }).join('\n')}
    </main>
  </div>

  <script>
${DOC_EXPORT_JS}
${FIGJAM_JS}
${project.config.mural ? '    DocExport.mural.setIds(' + JSON.stringify(project.config.mural).replace(/</g, '\\u003c') + ')\n' : ''}  </script>
  <script>
    // One set of controls per map; a plain sitemap has one, with no prefix
    ${JSON.stringify(SECTIONS.map(function (m) { return m.prefix })).replace(/"/g, "'")}.forEach(function (P) {
      var root = document.querySelector('[data-sm-section="' + P + '"]')
      var views = ${JSON.stringify(activeViews).replace(/"/g, "'").replace(/,/g, ', ')}
      var radios = root.querySelectorAll('input[type="radio"]')
      function show (view) {
        views.forEach(function (v) { document.getElementById('sm-map-' + P + v).hidden = v !== view })
        try { localStorage.setItem('${storageKey}' + P, view) } catch (e) {}
      }
      var saved = null
      try { saved = localStorage.getItem('${storageKey}' + P) } catch (e) {}
      for (var i = 0; i < radios.length; i++) {
        radios[i].addEventListener('change', function () { show(this.value) })
        if (saved && radios[i].value === saved) { radios[i].checked = true; show(saved) }
      }

      function viewShowing () {
        return views.filter(function (v) { return !document.getElementById('sm-map-' + P + v).hidden })[0] || views[0]
      }

      // Download as PNG: the view that is showing. Tiles are embedded at 2x,
      // so a larger scale adds nothing.
      var SVG_CSS = ${JSON.stringify(SVG_CSS.join(' '))}
      var btn = root.querySelector('[data-sm-download]')
      btn.addEventListener('click', function () {
        var view = viewShowing()
        DocExport.downloadSvgAsPng(document.querySelector('#sm-map-' + P + view + ' svg'), {
          filename: btn.getAttribute('data-filename') + '-' + view + '.png', maxScale: 2, css: SVG_CSS
        })
      })

      // Copy to Mural: the view that is showing. The clipboard format and each
      // widget's proven properties live in doc-export-client.js;
      // this lays out the map.
      var M = DocExport.mural
      var MURAL_SCALE = 2 // SVG CSS px -> Mural board px; tiles are embedded at 2x
      var MURAL_BOX = {
        index: { bg: 'rgba(29,112,184,1)', border: '#1d70b8', thick: 2 },
        hub: { bg: 'rgba(255,255,255,1)', border: '#1d70b8', thick: 6 },
        page: { bg: 'rgba(255,255,255,1)', border: '#0b0c0c', thick: 2 },
        decision: { bg: 'rgba(255,255,255,1)', border: '#f47738', thick: 4 },
        outcome: { bg: 'rgba(204,226,216,1)', border: '#00703c', thick: 2 },
        external: { bg: 'rgba(255,255,255,1)', border: '#505a5f', thick: 2 }
      }
      var muralCache = {}

      function buildMuralPayload (view) {
        if (muralCache[view]) return Promise.resolve(muralCache[view])
        var model = JSON.parse(document.querySelector('script[data-mural-model="' + P + view + '"]').textContent)
        var S = MURAL_SCALE
        var now = Date.now()
        var widgets = []
        var ids = {}
        var order = 100
        function textWidget (id, x, y, w, h, lines, o) {
          widgets.push(M.text({
            id: id, now: now, order: order++, x: x, y: y, w: w, h: h, lines: lines,
            size: o.size, align: o.align, bg: o.bg, border: o.border, thick: o.thick
          }))
        }

        // One image at a time, to keep memory flat
        return model.nodes.reduce(function (chain, n) {
          return chain.then(function (sizes) {
            if (!n.img) { sizes.push(null); return sizes }
            var href = document.querySelector('#sm-map-' + P + view + ' image[data-node="' + n.uid + '"]').getAttribute('href')
            return Promise.all([M.decodeImage(href, 0), M.toDataUri(href)]).then(function (r) {
              sizes.push({ uri: r[1], w: r[0].naturalWidth, h: r[0].naturalHeight })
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
              widgets.push(M.photo({ id: id, now: now, order: order++, x: x, y: y, w: w, h: h, image: sizes[i] }))
            } else {
              textWidget(id, x, y, w, h, [{ text: n.note }], { size: 24, align: 'center', bg: 'rgba(243,242,241,1)', border: '#b1b4b6', thick: 2 })
            }
            if (n.sub) textWidget('s' + i + '-' + now, x, y + h + 8, w, 64, [{ text: n.sub }], { size: 20 })
          })

          model.arrows.forEach(function (a, i) {
            widgets.push(M.arrow({
              id: 'a' + i + '-' + now, now: now, order: 1000 + i,
              points: a.points.map(function (p) { return { x: p.x * S, y: p.y * S } }),
              fromId: ids[a.from], toId: ids[a.to], label: a.label, dashed: a.dashed,
              color: a.dashed ? '#505a5f' : '#1d70b8'
            }))
          })

          muralCache[view] = M.clipboardHtml(M.inArea(widgets, now))
          return muralCache[view]
        })
      }

      M.wireButton(root.querySelector('[data-sm-mural]'), function () { return buildMuralPayload(viewShowing()) }, 'Sitemap — paste into Mural')

      // Copy to FigJam: the view that is showing, laid out as Copy to Mural
      // does, at the map's own size. The format lives in figjam-client.js.
      var FJ = DocExport.figjam
      var figjamCache = {}
      // The side of a box a route's end point sits on
      function sideOf (n, p) {
        var d = { LEFT: Math.abs(p.x - n.x), RIGHT: Math.abs(p.x - n.x - n.w), TOP: Math.abs(p.y - n.y), BOTTOM: Math.abs(p.y - n.y - n.h) }
        return Object.keys(d).sort(function (a, b) { return d[a] - d[b] })[0]
      }

      function buildFigjamPayload (view) {
        if (figjamCache[view]) return figjamCache[view]
        var model = JSON.parse(document.querySelector('script[data-mural-model="' + P + view + '"]').textContent)
        var scene = FJ.scene()
        var ids = {}
        var byUid = {}
        figjamCache[view] = model.nodes.reduce(function (chain, n) {
          return chain.then(function (imgs) {
            if (!n.img) { imgs.push(null); return imgs }
            var href = document.querySelector('#sm-map-' + P + view + ' image[data-node="' + n.uid + '"]').getAttribute('href')
            return Promise.all([M.decodeImage(href, 0), M.toDataUri(href)]).then(function (r) {
              imgs.push({ uri: r[1], w: r[0].naturalWidth, h: r[0].naturalHeight })
              return imgs
            })
          })
        }, Promise.resolve([])).then(function (imgs) {
          var head = model.title + '\\n' + model.viewLabel
          scene.text({ x: model.left, y: model.top - 40 - FJ.textHeight(head, 32, 1200), w: 1200, text: head, size: 32, bold: true })
          model.bands.forEach(function (b) { scene.text({ x: b.x, y: b.y, w: 800, text: b.title, size: 20, bold: true }) })
          model.nodes.forEach(function (n, i) {
            byUid[n.uid] = n
            if (!model.tiles) {
              var box = MURAL_BOX[n.type] || MURAL_BOX.page
              ids[n.uid] = scene.rect({ x: n.x, y: n.y, w: n.w, h: n.h, fill: box.bg === 'rgba(29,112,184,1)' ? '#1d70b8' : box.bg === 'rgba(204,226,216,1)' ? '#cce2d8' : '#ffffff', stroke: box.border, thick: box.thick })
              var text = n.title + (n.sub ? '\\n' + n.sub : '')
              scene.text({ x: n.x + 10, y: n.y + 8, w: n.w - 20, text: text, size: 12, bold: true, color: n.type === 'index' ? '#ffffff' : '#0b0c0c', align: n.type === 'outcome' ? 'CENTER' : 'LEFT' })
              return
            }
            scene.text({ x: n.x, y: n.labelY, w: n.w, text: n.title, size: 13, bold: true })
            ids[n.uid] = imgs[i]
              ? scene.image({ x: n.x, y: n.y, w: n.w, h: n.h, pxW: imgs[i].w, pxH: imgs[i].h, png: FJ.pngBytes(imgs[i].uri) })
              : scene.rect({ x: n.x, y: n.y, w: n.w, h: n.h, fill: '#f3f2f1', stroke: '#b1b4b6', thick: 2 })
            if (!imgs[i] && n.note) scene.text({ x: n.x + 10, y: n.y + n.h / 2 - 12, w: n.w - 20, text: n.note, size: 12, align: 'CENTER' })
            if (n.sub) scene.text({ x: n.x, y: n.y + n.h + 4, w: n.w, text: n.sub, size: 10 })
          })
          model.arrows.forEach(function (a) {
            var pts = a.points
            scene.connector({
              from: ids[a.from], to: ids[a.to], label: a.label, dashed: a.dashed, color: a.dashed ? '#505a5f' : '#1d70b8',
              // points run from the end back to the start
              fromSide: sideOf(byUid[a.from], pts[pts.length - 1]), toSide: sideOf(byUid[a.to], pts[0])
            })
          })
          return scene.html()
        })
        figjamCache[view].catch(function () { delete figjamCache[view] })
        return figjamCache[view]
      }

      FJ.wireButton(root.querySelector('[data-sm-figjam]'), function () { return buildFigjamPayload(viewShowing()) }, 'Sitemap — paste into FigJam')
    })
  </script>
</body>
</html>
`
}

;(async () => {
  const needsImages = activeViews.some(function (v) { return v !== 'diagram' })
  const svgs = {}
  const muralModels = {}
  for (const m of SECTIONS) {
    model = m
    const reused = needsImages && REUSE_HTML ? reuseImages() : {}
    const images = !needsImages ? {} : Object.assign(await buildImages(reused), reused)
    svgs[m.prefix] = {}
    muralModels[m.prefix] = {}
    activeViews.forEach(function (v) { svgs[m.prefix][v] = renderSvg(v, v === 'diagram' ? {} : images) })
    activeViews.forEach(function (v) { muralModels[m.prefix][v] = muralModel(v, v === 'diagram' ? {} : images) })
  }
  model = DOC
  const html = renderHtml(svgs, muralModels)
  fs.writeFileSync(OUT, html)
  project.pruneImages(DOC, html)
  console.log('Wrote ' + path.relative(ROOT, OUT) + ' (' + Math.round(html.length / 1024) + ' KB) → ' + DOC_URL)
})().catch(function (err) { console.error(err); process.exit(1) })
