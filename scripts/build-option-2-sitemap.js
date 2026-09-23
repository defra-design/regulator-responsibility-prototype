#!/usr/bin/env node
/*
 * build-option-2-sitemap.js — render the CDP option 2 sitemap doc from its
 * model, in three views the reader toggles between:
 *   - diagram: one box per page, typed by its role (start, page, question,
 *     result, outside option 2)
 *   - shots: the same layout with a cropped screenshot of each option 2 page
 *     in place of the box
 *   - live: the same layout again, with the equivalent screen of the current
 *     service (rwd-dev9) in place of each box, so the two can be compared
 *     page for page; pages with no equivalent show a note instead
 *
 * The model (app/docs/cdp-across-journeys/flows/cdp-option-2-sitemap.sitemap.json)
 * holds the bands, nodes and edges. Each node's `shot` names the captured
 * screen it shows, as "<group>|<scenario name>|<step id>" — a step in one of
 * the userflow captures produced by .claude/skills/userflow-diagram/capture-flow.js.
 * Each node's `live` is the repo path of the current-service screenshot for
 * that page (the "before" screenshots the gap audits use, plus a few under
 * app/assets/images/docs/cdp-option-2-sitemap/); `liveNote` replaces it
 * where there is no equivalent screen.
 *
 * Usage (dev server running):
 *   node .claude/skills/userflow-diagram/capture-flow.js app/docs/cdp-across-journeys/flows/cdp-option-2-journeys.flow.json <scratch>/shots
 *   node .claude/skills/userflow-diagram/capture-flow.js app/docs/cdp-across-journeys/flows/cdp-option-2-sitemap-extra.flow.json <scratch>/shots-extra
 *   node scripts/build-option-2-sitemap.js <scratch>/shots <scratch>/shots-extra
 *
 * Writes app/docs/cdp-across-journeys/flows/cdp-option-2-sitemap.html.
 * Capture at CAPTURE_SCALE=1 — the tiles are downscaled anyway.
 */
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright')

const ROOT = path.join(__dirname, '..')
const MODEL = path.join(ROOT, 'app/docs/cdp-across-journeys/flows/cdp-option-2-sitemap.sitemap.json')
const OUT = path.join(ROOT, 'app/docs/cdp-across-journeys/flows/cdp-option-2-sitemap.html')

const captureDirs = process.argv.slice(2)
if (!captureDirs.length) {
  console.error('Usage: node scripts/build-option-2-sitemap.js <captureDir> [<captureDir>...]')
  process.exit(1)
}
const model = JSON.parse(fs.readFileSync(MODEL, 'utf8'))

// ---------------------------------------------------------------------------
// Captured screens, keyed "group|scenario|step"
// ---------------------------------------------------------------------------
const shots = {}
captureDirs.forEach(function (dir) {
  const cap = JSON.parse(fs.readFileSync(path.join(dir, 'flow-capture.json'), 'utf8'))
  cap.scenarios.forEach(function (sc) {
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
  const bands = model.bands.map(function (band) {
    const rows = Math.max.apply(null, band.nodes.map(function (n) { return n.row })) + 1
    const hasUnder = band.edges.some(function (e) { return e.route === 'under' })
    const h = BAND_PAD_TOP + Math.ceil(rows) * g.rowPitch - g.rowGap + BAND_PAD_BOTTOM + (hasUnder ? LOOP_EXTRA : 0)
    const nodes = {}
    band.nodes.forEach(function (n) {
      const nx = colX(n.col)
      const ny = y + BAND_PAD_TOP + n.row * g.rowPitch
      nodes[n.id] = Object.assign({}, n, { x: nx, y: ny, w: g.nodeW, h: g.nodeH, cx: nx + g.nodeW / 2, cy: ny + g.nodeH / 2 })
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
    x: hubX, y: (totalH - g.nodeH) / 2, w: g.nodeW, h: g.nodeH, cx: hubX + g.nodeW / 2, cy: totalH / 2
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
    parts.push('<image x="' + n.x + '" y="' + r1(tileY) + '" width="' + n.w + '" height="' + img.h + '" preserveAspectRatio="none" href="' + img.dataUri + '"/>')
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
    '" role="img" aria-labelledby="sm-title-' + view + '"><title id="sm-title-' + view + '">Sitemap of CDP option 2: the regulator index and the pages in each of its 7 workflows' +
    (view === 'shots' ? ', shown as screenshots' : view === 'live' ? ', each shown as the equivalent screen of the current service' : '') + '</title>')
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
// Tables — the same content as text
// ---------------------------------------------------------------------------
function renderTables () {
  return model.bands.map(function (band) {
    const byId = {}
    band.nodes.forEach(function (n) { byId[n.id] = n })
    const rows = band.nodes.filter(function (n) { return n.type !== 'outcome' }).map(function (n) {
      const edges = band.edges.filter(function (e) { return e.from === n.id })
      const goes = edges.length ? edges.map(function (e) {
        const t = byId[e.to]
        const target = t.type === 'outcome' && t.sub ? t.title + ' (' + t.sub + ')' : t.title
        return '<strong>' + esc(e.label) + '</strong> &rarr; ' + esc(target)
      }).join('<br>') : '&mdash;'
      const page = (n.url ? '<a class="govuk-link" href="' + esc(n.url) + '">' + esc(n.title) + '</a>' : esc(n.title)) +
        (n.sub ? '<br><span class="govuk-hint govuk-!-font-size-16 govuk-!-margin-bottom-0">' + esc(n.sub) + '</span>' : '')
      return '<tr class="govuk-table__row"><td class="govuk-table__cell">' + page + '</td><td class="govuk-table__cell">' + goes + '</td></tr>'
    })
    const gaps = (band.gapsLinks || []).map(function (l) {
      return '<a class="govuk-link" href="' + esc(l.href) + '">' + esc(l.text) + '</a>'
    }).join(' &middot; ')
    return '<section id="' + esc(band.id) + '" class="govuk-!-margin-bottom-6">\n' +
      '<h3 class="govuk-heading-m">' + esc(band.title) + '</h3>\n' +
      '<div class="doc-scroll"><table class="govuk-table"><caption class="govuk-table__caption govuk-visually-hidden">Pages in ' + esc(band.title) + '</caption>' +
      '<thead class="govuk-table__head"><tr class="govuk-table__row"><th scope="col" class="govuk-table__header">Page</th><th scope="col" class="govuk-table__header">Goes to</th></tr></thead>' +
      '<tbody class="govuk-table__body">' + rows.join('') + '</tbody></table></div>\n' +
      (gaps ? '<p class="govuk-body govuk-!-font-size-16">' + gaps + '</p>\n' : '') +
      '</section>'
  }).join('\n')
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
// Page
// ---------------------------------------------------------------------------
function renderHtml (svgDiagram, svgShots, svgLive) {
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
    .sm-band { font: 700 19px "GDS Transport", arial, sans-serif; fill: #0b0c0c; }
    .sm-title { font: 700 15px "GDS Transport", arial, sans-serif; fill: #0b0c0c; }
    .sm-title--inv { fill: #ffffff; }
    .sm-title--good { fill: #005a30; }
    .sm-sub { font: 400 12.5px "GDS Transport", arial, sans-serif; fill: #505a5f; }
    .sm-sub--inv { fill: #ffffff; }
    .sm-elabel { font: 400 12.5px "GDS Transport", arial, sans-serif; fill: #0b0c0c; }
    .sm-link:hover rect:first-of-type, .sm-link:focus rect:first-of-type { stroke: #0b0c0c; stroke-width: 3; }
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
      .defra-internal-header, .govuk-service-navigation, .govuk-phase-banner, .govuk-back-link, .defra-internal-footer, .sm-controls .govuk-form-group { display: none; }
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
      <p class="govuk-body-l">${pageCount} pages across the 7 workflows on option 2's regulator index. Select a page on the map to open it in the prototype.</p>
      <p class="govuk-body"><a class="govuk-link" href="/docs/cdp-across-journeys/flows/cdp-option-2-journeys">Every journey, screen by screen</a> &middot; <a class="govuk-link" href="/docs/cdp-across-journeys/audits/cdp-option-2-every-screen-side-by-side">Every screen side by side with the current service</a></p>

      <section id="map" class="sm-bleed">
        <h2 class="govuk-heading-l govuk-!-margin-top-6">The map</h2>
        <div class="sm-controls">
          <div class="govuk-form-group">
            <fieldset class="govuk-fieldset">
              <legend class="govuk-fieldset__legend govuk-fieldset__legend--s govuk-!-margin-bottom-1">Show pages as</legend>
              <div class="govuk-radios govuk-radios--inline govuk-radios--small" data-module="govuk-radios">
                <div class="govuk-radios__item">
                  <input class="govuk-radios__input" id="sm-view-diagram" name="sm-view" type="radio" value="diagram" checked>
                  <label class="govuk-label govuk-radios__label" for="sm-view-diagram">Boxes</label>
                </div>
                <div class="govuk-radios__item">
                  <input class="govuk-radios__input" id="sm-view-shots" name="sm-view" type="radio" value="shots">
                  <label class="govuk-label govuk-radios__label" for="sm-view-shots">Option 2 screenshots</label>
                </div>
                <div class="govuk-radios__item">
                  <input class="govuk-radios__input" id="sm-view-live" name="sm-view" type="radio" value="live">
                  <label class="govuk-label govuk-radios__label" for="sm-view-live">Current service screenshots</label>
                </div>
              </div>
            </fieldset>
          </div>
          <ul class="sm-legend">
            <li><span class="sm-key sm-key--hub"></span>Where a workflow starts</li>
            <li><span class="sm-key sm-key--page"></span>Page</li>
            <li><span class="sm-key sm-key--decision"></span>Question or confirmation</li>
            <li><span class="sm-key sm-key--outcome"></span>Result of a decision</li>
            <li><span class="sm-key sm-key--external"></span>Outside option 2</li>
          </ul>
        </div>
        <div class="sm-scroll" id="sm-map-diagram">
${svgDiagram}
        </div>
        <div class="sm-scroll" id="sm-map-shots" hidden>
${svgShots}
        </div>
        <div class="sm-scroll" id="sm-map-live" hidden>
${svgLive}
        </div>
        <p class="govuk-body govuk-!-font-size-16">Arrow labels are the button or link that goes there. Every question page also has a Back link, and Cancel or No returns to the page before. Screenshots show the top of each page. Current service screenshots show the same map with each option 2 page replaced by the equivalent screen from the current service (rwd-dev9), captured for the gap audits. Where there is no equivalent, the box says so.</p>
      </section>

      <section id="pages">
        <h2 class="govuk-heading-l govuk-!-margin-top-8">Every page, as text</h2>
${renderTables()}
      </section>
    </main>
  </div>

  <script>
    (function () {
      var views = ['diagram', 'shots', 'live']
      var radios = document.querySelectorAll('input[name="sm-view"]')
      function show (view) {
        views.forEach(function (v) { document.getElementById('sm-map-' + v).hidden = v !== view })
        try { localStorage.setItem('sm-view', view) } catch (e) {}
      }
      var saved = null
      try { saved = localStorage.getItem('sm-view') } catch (e) {}
      for (var i = 0; i < radios.length; i++) {
        radios[i].addEventListener('change', function () { show(this.value) })
        if (saved && radios[i].value === saved) { radios[i].checked = true; show(saved) }
      }
    })()
  </script>
</body>
</html>
`
}

;(async () => {
  const images = await buildImages()
  const html = renderHtml(renderSvg('diagram', {}), renderSvg('shots', images), renderSvg('live', images))
  fs.writeFileSync(OUT, html)
  console.log('Wrote ' + path.relative(ROOT, OUT) + ' (' + Math.round(html.length / 1024) + ' KB) → /docs/cdp-across-journeys/flows/cdp-option-2-sitemap')
})().catch(function (err) { console.error(err); process.exit(1) })
