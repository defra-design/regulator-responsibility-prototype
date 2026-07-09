#!/usr/bin/env node
/*
 * build-flow-diagram.js — turn a captured userflow (flow-capture.json +
 * screenshots from capture-flow.js) into ONE self-contained HTML doc for the
 * docs library: each scenario rendered as an inline SVG lane of screens with
 * arrows drawn from the actual button on each screenshot to the next screen,
 * a label above every screen, and client-side "Download PNG" buttons (no
 * external libraries — the SVG is serialised and rasterised onto a canvas;
 * every image is a data URI so the canvas never taints).
 *
 * Usage:
 *   node build-flow-diagram.js <shotsDir>/flow-capture.json [outHtml]
 *
 * Default output: app/docs/<topic>/flows/<slug>.html (served at
 * /docs/<topic>/flows/<slug> by the docs router — unknown type folders are
 * picked up automatically).
 *
 * Zero dependencies. PNG dimensions come from the capture manifest (CSS px),
 * so no image library is needed.
 */
const path = require('path')
const fs = require('fs')

const capturePath = process.argv[2]
if (!capturePath) {
  console.error('Usage: node build-flow-diagram.js <shotsDir>/flow-capture.json [outHtml]')
  process.exit(1)
}
const shotsDir = path.dirname(path.resolve(capturePath))
const flow = JSON.parse(fs.readFileSync(capturePath, 'utf8'))

const repoRoot = path.resolve(__dirname, '..', '..', '..')
const outHtml = process.argv[3] ||
  path.join(repoRoot, 'app', 'docs', flow.topic || 'shared', 'flows', (flow.slug || 'userflow') + '.html')

// ---- layout constants (CSS px inside the SVG) ----
// Tile width is the legibility lever: bigger tiles = more readable screens,
// more horizontal scrolling. Override per flow with "tileWidth" in the manifest.
const TILE_W = Number(flow.tileWidth) || 480
const GAP_X = 130
const MARGIN = 32
const LABEL_FONT = 15
const NOTE_FONT = 13
const CHIP_R = 13
const ARROW_COLOUR = '#1d70b8'
const HIGHLIGHT_COLOUR = '#f47738'
const BACK_ROUTE_GAP = 46 // clearance under the lane for backward arrows

function esc (s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Approximate text wrap — good enough for short labels at a known font size.
function wrap (text, fontSize, maxWidth, maxLines) {
  const charW = fontSize * 0.56
  const perLine = Math.max(8, Math.floor(maxWidth / charW))
  const words = String(text || '').split(/\s+/).filter(Boolean)
  const lines = []
  let line = ''
  for (const w of words) {
    if (line && (line + ' ' + w).length > perLine) {
      lines.push(line)
      line = w
    } else {
      line = line ? line + ' ' + w : w
    }
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) {
    lines.length = maxLines
    lines[maxLines - 1] = lines[maxLines - 1].replace(/.{2}$/, '') + '…'
  }
  return lines
}

function dataUri (file) {
  const buf = fs.readFileSync(path.join(shotsDir, file))
  return 'data:image/png;base64,' + buf.toString('base64')
}

// ---- build one scenario SVG ----
function buildScenarioSvg (scenario, sIndex) {
  const steps = scenario.steps.filter(function (st) { return st.image && !st.error })
  if (!steps.length) return { svg: '<p class="govuk-body">No screens captured for this scenario.</p>', id: 'scenario-' + (sIndex + 1) }
  const stepIndexById = {}
  steps.forEach(function (st, i) { stepIndexById[st.id] = i })

  // Per-step geometry. Tiles share a top edge; label block sits above.
  let labelLinesMax = 1
  steps.forEach(function (st) {
    st._labelLines = wrap(st.label || st.id, LABEL_FONT, TILE_W - 40, 2)
    st._noteLines = st.note ? wrap(st.note, NOTE_FONT, TILE_W, 2) : []
    labelLinesMax = Math.max(labelLinesMax, st._labelLines.length + st._noteLines.length)
  })
  const labelBlockH = 14 + labelLinesMax * (LABEL_FONT + 5) + 10
  const tileTop = MARGIN + labelBlockH

  let maxTileH = 0
  steps.forEach(function (st, i) {
    st._scale = TILE_W / st.pageW
    let cropH = st.pageH
    if (st.maxHeight && st.maxHeight < cropH) cropH = st.maxHeight
    // never crop above an arrow source
    if (cropH < st.pageH) {
      for (const nx of st.next || []) {
        if (nx.rect) cropH = Math.max(cropH, Math.min(st.pageH, nx.rect.y + nx.rect.h + 40))
      }
    }
    st._cropH = cropH
    st._tileH = cropH * st._scale
    st._x = MARGIN + i * (TILE_W + GAP_X)
    maxTileH = Math.max(maxTileH, st._tileH)
  })

  const hasBackward = steps.some(function (st) {
    return (st.next || []).some(function (nx) {
      return nx.to != null && stepIndexById[nx.to] != null && stepIndexById[nx.to] <= stepIndexById[st.id]
    })
  })
  const width = MARGIN * 2 + steps.length * TILE_W + (steps.length - 1) * GAP_X
  const height = tileTop + maxTileH + MARGIN + (hasBackward ? BACK_ROUTE_GAP + 14 : 0)

  const parts = []
  const svgId = 'flow-svg-' + (sIndex + 1)
  parts.push('<svg id="' + svgId + '" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="' + width + '" height="' + Math.ceil(height) + '" viewBox="0 0 ' + width + ' ' + Math.ceil(height) + '" role="img" aria-label="' + esc(scenario.name) + ' — userflow diagram">')
  parts.push('<defs><marker id="arr-' + sIndex + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="' + ARROW_COLOUR + '"/></marker></defs>')
  parts.push('<rect x="0" y="0" width="' + width + '" height="' + Math.ceil(height) + '" fill="#f3f2f1"/>')

  const fontStack = '&quot;GDS Transport&quot;, arial, sans-serif'

  // Tiles + labels
  steps.forEach(function (st, i) {
    const x = st._x
    let ty = MARGIN + 14

    // step number chip + label
    parts.push('<circle cx="' + (x + CHIP_R) + '" cy="' + (ty + 2) + '" r="' + CHIP_R + '" fill="#0b0c0c"/>')
    parts.push('<text x="' + (x + CHIP_R) + '" y="' + (ty + 7) + '" text-anchor="middle" font-family=\'' + fontStack + '\' font-size="14" font-weight="700" fill="#ffffff">' + (i + 1) + '</text>')
    st._labelLines.forEach(function (line, li) {
      parts.push('<text x="' + (x + CHIP_R * 2 + 10) + '" y="' + (ty + 7 + li * (LABEL_FONT + 5)) + '" font-family=\'' + fontStack + '\' font-size="' + LABEL_FONT + '" font-weight="700" fill="#0b0c0c">' + esc(line) + '</text>')
    })
    ty += st._labelLines.length * (LABEL_FONT + 5) + 2
    st._noteLines.forEach(function (line, li) {
      parts.push('<text x="' + (x + CHIP_R * 2 + 10) + '" y="' + (ty + 7 + li * (NOTE_FONT + 4)) + '" font-family=\'' + fontStack + '\' font-size="' + NOTE_FONT + '" fill="#505a5f">' + esc(line) + '</text>')
    })

    // screenshot tile (clipped if cropped), linked to the live page
    const clipId = 'clip-' + sIndex + '-' + i
    parts.push('<clipPath id="' + clipId + '"><rect x="' + x + '" y="' + tileTop + '" width="' + TILE_W + '" height="' + st._tileH + '"/></clipPath>')
    const href = st.capturedUrl || st.url
    if (href) parts.push('<a href="' + esc(href) + '" target="_blank">')
    parts.push('<image x="' + x + '" y="' + tileTop + '" width="' + TILE_W + '" height="' + (st.pageH * st._scale) + '" clip-path="url(#' + clipId + ')" preserveAspectRatio="xMidYMin meet" href="' + dataUri(st.image) + '"/>')
    if (href) parts.push('</a>')
    parts.push('<rect x="' + x + '" y="' + tileTop + '" width="' + TILE_W + '" height="' + st._tileH + '" fill="none" stroke="#b1b4b6" stroke-width="1.5"/>')
    if (st._cropH < st.pageH) {
      parts.push('<text x="' + (x + TILE_W / 2) + '" y="' + (tileTop + st._tileH + 16) + '" text-anchor="middle" font-family=\'' + fontStack + '\' font-size="12" fill="#505a5f" font-style="italic">Page continues</text>')
    }
  })

  // Arrows (drawn after tiles so they sit on top)
  steps.forEach(function (st, i) {
    for (const nx of st.next || []) {
      const targetIdx = nx.to != null ? stepIndexById[nx.to] : (i + 1 < steps.length ? i + 1 : null)
      if (targetIdx == null || targetIdx === undefined) continue
      const target = steps[targetIdx]
      if (!target) continue

      let sx, sy
      if (nx.rect) {
        const r = nx.rect
        const hx = st._x + r.x * st._scale
        const hy = tileTop + r.y * st._scale
        const hw = r.w * st._scale
        const hh = r.h * st._scale
        // highlight the source button on the screenshot
        parts.push('<rect x="' + (hx - 3) + '" y="' + (hy - 3) + '" width="' + (hw + 6) + '" height="' + (hh + 6) + '" rx="4" fill="none" stroke="' + HIGHLIGHT_COLOUR + '" stroke-width="2.5"/>')
        sx = hx + hw + 4
        sy = hy + hh / 2
      } else {
        sx = st._x + TILE_W + 2
        sy = tileTop + 60
      }

      const dashed = nx.style === 'dashed' || !nx.click
      const dash = dashed ? ' stroke-dasharray="7 5"' : ''

      if (targetIdx > i) {
        // forward: curve to the top-left edge of the target tile
        const ex = target._x - 6
        const ey = tileTop + 26
        const c = Math.max(40, (ex - sx) / 2)
        parts.push('<path d="M' + sx + ' ' + sy + ' C ' + (sx + c) + ' ' + sy + ', ' + (ex - c) + ' ' + ey + ', ' + ex + ' ' + ey + '" fill="none" stroke="' + ARROW_COLOUR + '" stroke-width="2.5"' + dash + ' marker-end="url(#arr-' + sIndex + ')"/>')
        if (nx.label) {
          const mx = (sx + ex) / 2
          const my = (sy + ey) / 2 - 10
          parts.push('<text x="' + mx + '" y="' + my + '" text-anchor="middle" font-family=\'' + fontStack + '\' font-size="13" font-weight="700" fill="' + ARROW_COLOUR + '" stroke="#ffffff" stroke-width="4" paint-order="stroke">' + esc(nx.label) + '</text>')
        }
      } else {
        // backward: route below the lane, arrive at the bottom of the target
        const routeY = tileTop + maxTileH + BACK_ROUTE_GAP
        const ex = target._x + TILE_W / 2
        const ey = tileTop + target._tileH + 6
        parts.push('<path d="M' + sx + ' ' + sy + ' L ' + (sx + 24) + ' ' + sy + ' L ' + (sx + 24) + ' ' + routeY + ' L ' + ex + ' ' + routeY + ' L ' + ex + ' ' + (ey + 4) + '" fill="none" stroke="' + ARROW_COLOUR + '" stroke-width="2.5"' + dash + ' marker-end="url(#arr-' + sIndex + ')"/>')
        if (nx.label) {
          parts.push('<text x="' + ((sx + 24 + ex) / 2) + '" y="' + (routeY - 8) + '" text-anchor="middle" font-family=\'' + fontStack + '\' font-size="13" font-weight="700" fill="' + ARROW_COLOUR + '" stroke="#ffffff" stroke-width="4" paint-order="stroke">' + esc(nx.label) + '</text>')
        }
      }
    }
  })

  parts.push('</svg>')
  return { svg: parts.join('\n'), id: svgId }
}

// ---- assemble the page ----
const contentsLinks = flow.scenarios.length > 1
  ? [
      '<nav aria-label="Contents" class="govuk-!-margin-bottom-6 govuk-!-margin-top-8">',
      '  <h2 class="govuk-heading-s govuk-!-margin-bottom-1">Contents</h2>',
      '  <ul class="govuk-list govuk-!-margin-bottom-0">',
      flow.scenarios.map(function (s, i) {
        return '    <li>&mdash; <a class="govuk-link govuk-link--no-visited-state" href="#scenario-h-' + (i + 1) + '">' + esc(s.name) + '</a></li>'
      }).join('\n'),
      '  </ul>',
      '</nav>'
    ].join('\n')
  : ''

const scenarioBlocks = flow.scenarios.map(function (scenario, si) {
  const built = buildScenarioSvg(scenario, si)
  return [
    '<section class="flow-scenario" aria-labelledby="scenario-h-' + (si + 1) + '">',
    '  <div class="flow-scenario__head">',
    '    <h2 class="govuk-heading-l govuk-!-margin-bottom-1" id="scenario-h-' + (si + 1) + '">' + esc(scenario.name) + '</h2>',
    '    <button type="button" class="govuk-button govuk-button--secondary" data-download-svg="' + built.id + '" data-filename="' + esc((flow.slug || 'userflow') + '-' + (si + 1)) + '.png">Download scenario as PNG</button>',
    '  </div>',
    scenario.description ? '  <p class="govuk-body">' + esc(scenario.description) + '</p>' : '',
    '  <div class="flow-scroll">',
    built.svg,
    '  </div>',
    '</section>'
  ].filter(Boolean).join('\n')
}).join('\n\n')

const today = flow.date || new Date().toISOString().slice(0, 10)

const html = `<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">

  <title>${esc(flow.title)}</title>
  <meta name="description" content="${esc(flow.description || 'Userflow diagram: ' + flow.title)}">
  <meta name="artifact-type" content="flow-map">
  <meta name="artifact-date" content="${esc(today)}">

  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">

  <style>
    body { font-family: "GDS Transport", arial, sans-serif; }
    .flow-container { padding: 0 30px; max-width: none; }
    .flow-scenario { margin-bottom: 50px; }
    .flow-scenario__head { display: flex; align-items: baseline; justify-content: space-between; gap: 20px; flex-wrap: wrap; }
    .flow-scenario__head .govuk-button { margin-bottom: 0; }
    .flow-scenario__head + .govuk-body { margin-bottom: 10px; }
    .flow-scroll { overflow-x: auto; padding: 10px; background: #f3f2f1; }
    .flow-scroll svg { display: block; }
    @media print {
      .govuk-header, .govuk-phase-banner, .govuk-back-link, .govuk-footer, .govuk-button { display: none; }
    }
  </style>
</head>
<body class="govuk-template__body">
  <script>document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');</script>

  <a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>

  <header class="govuk-header" data-module="govuk-header">
    <div class="govuk-header__container govuk-width-container">
      <div class="govuk-header__content">
        <a href="/docs" class="govuk-header__link govuk-header__service-name">pEPR: Regulator capability</a>
      </div>
    </div>
  </header>

  <div class="flow-container">
    <div class="govuk-phase-banner">
      <p class="govuk-phase-banner__content">
        <strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">Userflow</strong>
        <span class="govuk-phase-banner__text"></span>
      </p>
    </div>

    <a href="/docs" class="govuk-back-link">&larr; Documentation</a>

    <main class="govuk-main-wrapper" id="main-content">
      <span class="govuk-caption-xl">Userflow diagram</span>
      <h1 class="govuk-heading-xl govuk-!-margin-bottom-2">${esc(flow.title)}</h1>
      ${flow.intro ? '<p class="govuk-body govuk-!-margin-bottom-4">' + esc(flow.intro) + '</p>' : ''}
${contentsLinks}
      <button type="button" class="govuk-button govuk-!-margin-bottom-8" data-download-all data-filename="${esc(flow.slug || 'userflow')}.png">Download all scenarios as PNG</button>

${scenarioBlocks}
    </main>
  </div>

  <footer class="govuk-footer">
    <div class="govuk-width-container">
      <div class="govuk-footer__meta">
        <div class="govuk-footer__meta-item govuk-footer__meta-item--grow">
          <ul class="govuk-footer__inline-list">
            <li class="govuk-footer__inline-list-item"><a class="govuk-footer__link" href="/docs">Documentation</a></li>
          </ul>
        </div>
      </div>
    </div>
  </footer>

  <script>
  (function () {
    var EXPORT_SCALE = 4
    var MAX_CANVAS_PX = 32000 // browsers reject canvases beyond ~32767px per side

    // Largest scale (up to EXPORT_SCALE) that keeps both canvas sides legal.
    function exportScaleFor (w, h) {
      return Math.max(1, Math.min(EXPORT_SCALE, Math.floor(MAX_CANVAS_PX / w), Math.floor(MAX_CANVAS_PX / h)))
    }

    // Serialise with explicit scaled pixel dimensions so every browser
    // rasterises the SVG (and the screenshots inside it) at retina
    // resolution, instead of rasterising at CSS size and upscaling.
    function svgToImage (svgEl, scale) {
      var clone = svgEl.cloneNode(true)
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
      clone.setAttribute('width', svgEl.viewBox.baseVal.width * scale)
      clone.setAttribute('height', svgEl.viewBox.baseVal.height * scale)
      var xml = new XMLSerializer().serializeToString(clone)
      var uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml)
      var img = new Image()
      img.src = uri
      return img.decode().then(function () { return img })
    }

    function download (canvas, filename) {
      canvas.toBlob(function (blob) {
        var a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = filename
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        setTimeout(function () { URL.revokeObjectURL(a.href) }, 5000)
      }, 'image/png')
    }

    document.querySelectorAll('[data-download-svg]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var svg = document.getElementById(btn.getAttribute('data-download-svg'))
        var w = svg.viewBox.baseVal.width
        var h = svg.viewBox.baseVal.height
        var scale = exportScaleFor(w, h)
        svgToImage(svg, scale).then(function (img) {
          var canvas = document.createElement('canvas')
          canvas.width = w * scale
          canvas.height = h * scale
          var ctx = canvas.getContext('2d')
          ctx.imageSmoothingQuality = 'high'
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
          download(canvas, btn.getAttribute('data-filename'))
        })
      })
    })

    var allBtn = document.querySelector('[data-download-all]')
    if (allBtn) {
      allBtn.addEventListener('click', function () {
        var sections = Array.prototype.slice.call(document.querySelectorAll('.flow-scenario'))
        var TITLE_H = 56
        var PAD = 30
        var items = sections.map(function (sec) {
          return {
            title: sec.querySelector('h2').textContent,
            svg: sec.querySelector('svg')
          }
        }).filter(function (it) { return it.svg })

        var width = 0
        var height = PAD
        items.forEach(function (it) {
          width = Math.max(width, it.svg.viewBox.baseVal.width)
          height += TITLE_H + it.svg.viewBox.baseVal.height + PAD
        })
        var scale = exportScaleFor(width + PAD * 2, height)
        Promise.all(items.map(function (it) { return svgToImage(it.svg, scale) })).then(function (imgs) {
          var canvas = document.createElement('canvas')
          canvas.width = (width + PAD * 2) * scale
          canvas.height = height * scale
          var ctx = canvas.getContext('2d')
          ctx.imageSmoothingQuality = 'high'
          ctx.scale(scale, scale)
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, width + PAD * 2, height)
          var y = PAD
          items.forEach(function (it, i) {
            ctx.fillStyle = '#0b0c0c'
            ctx.font = '700 26px "GDS Transport", arial, sans-serif'
            ctx.fillText(it.title, PAD, y + 30)
            y += TITLE_H
            ctx.drawImage(imgs[i], PAD, y, it.svg.viewBox.baseVal.width, it.svg.viewBox.baseVal.height)
            y += it.svg.viewBox.baseVal.height + PAD
          })
          download(canvas, allBtn.getAttribute('data-filename'))
        })
      })
    }
  })()
  </script>
</body>
</html>
`

fs.mkdirSync(path.dirname(outHtml), { recursive: true })
fs.writeFileSync(outHtml, html)
const relOut = path.relative(repoRoot, outHtml)
const urlPath = '/' + relOut.replace(/^app\//, '').replace(/\.html$/, '')
console.log('Wrote ' + relOut + ' (' + Math.round(fs.statSync(outHtml).size / 1024) + ' KB)')
console.log('View at ' + urlPath)
if (flow.warnings && flow.warnings.length) {
  console.log('Capture had ' + flow.warnings.length + ' warning(s):')
  flow.warnings.forEach(function (w) { console.log('  ! ' + w) })
}
