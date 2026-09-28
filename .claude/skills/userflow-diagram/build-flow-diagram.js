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
 * A flow with "views" renders one set of scenarios per view, with radios at
 * the top to switch between them (e.g. the current service and a redesign).
 * Steps marked "missing" draw a placeholder tile carrying that text.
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
const TILE_W = Number(flow.tileWidth) || 550
const GAP_X = 130
const MARGIN = 32
const LABEL_FONT = 15
const NOTE_FONT = 13
const CHIP_R = 13
const ARROW_COLOUR = '#1d70b8'
const HIGHLIGHT_COLOUR = '#f47738'
const BACK_ROUTE_GAP = 46 // clearance under the lane for backward arrows
const MISSING_TILE_H = 320 // height of a placeholder tile for a screen nobody captured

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
// Also returns a compact layout model (tiles + arrows in SVG coordinates) that
// the in-page "Copy to Mural" handler turns into a Mural clipboard payload.
function buildScenarioSvg (scenario, sIndex) {
  const steps = scenario.steps.filter(function (st) { return (st.image && !st.error) || (st.missing && !st.image) })
  if (!steps.length) return { svg: '<p class="govuk-body">No screens captured for this scenario.</p>', id: 'scenario-' + (sIndex + 1), model: null }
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
    st._x = MARGIN + i * (TILE_W + GAP_X)
    if (!st.image) {
      st._scale = 1
      st._cropH = st.pageH = MISSING_TILE_H
      st._tileH = MISSING_TILE_H
      maxTileH = Math.max(maxTileH, st._tileH)
      return
    }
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

    if (!st.image) {
      // placeholder for a screen nobody captured
      parts.push('<rect x="' + x + '" y="' + tileTop + '" width="' + TILE_W + '" height="' + st._tileH + '" fill="#ffffff" stroke="#b1b4b6" stroke-width="1.5" stroke-dasharray="8 6"/>')
      const lines = wrap(st.missing, 16, TILE_W - 80, 3)
      lines.forEach(function (line, li) {
        parts.push('<text x="' + (x + TILE_W / 2) + '" y="' + (tileTop + st._tileH / 2 - (lines.length - 1) * 11 + li * 22 + 5) + '" text-anchor="middle" font-family=\'' + fontStack + '\' font-size="16" fill="#505a5f">' + esc(line) + '</text>')
      })
      return
    }

    // screenshot tile (clipped if cropped), linked to the live page
    const clipId = 'clip-' + sIndex + '-' + i
    parts.push('<clipPath id="' + clipId + '"><rect x="' + x + '" y="' + tileTop + '" width="' + TILE_W + '" height="' + st._tileH + '"/></clipPath>')
    const href = st.capturedUrl || st.url
    if (href) parts.push('<a href="' + esc(href) + '" target="_blank">')
    parts.push('<image x="' + x + '" y="' + tileTop + '" width="' + TILE_W + '" height="' + ((st.shotH || st.pageH) * st._scale) + '" clip-path="url(#' + clipId + ')" preserveAspectRatio="xMidYMin meet" href="' + dataUri(st.image) + '"/>')
    if (href) parts.push('</a>')
    parts.push('<rect x="' + x + '" y="' + tileTop + '" width="' + TILE_W + '" height="' + st._tileH + '" fill="none" stroke="#b1b4b6" stroke-width="1.5"/>')
    if (st._cropH < st.pageH) {
      parts.push('<text x="' + (x + TILE_W / 2) + '" y="' + (tileTop + st._tileH + 16) + '" text-anchor="middle" font-family=\'' + fontStack + '\' font-size="12" fill="#505a5f" font-style="italic">Page continues</text>')
    }
  })

  // Arrows (drawn after tiles so they sit on top)
  const modelArrows = []
  steps.forEach(function (st, i) {
    for (const nx of st.next || []) {
      const targetIdx = nx.to != null ? stepIndexById[nx.to] : (i + 1 < steps.length ? i + 1 : null)
      if (targetIdx == null || targetIdx === undefined) continue
      const target = steps[targetIdx]
      if (!target) continue
      // A click, or a button position given for a fixed screenshot, is a user action
      const dashed = nx.style === 'dashed' || (!nx.click && !nx.rect)
      const ma = { from: i, to: targetIdx, label: nx.label || '', dashed: dashed }
      modelArrows.push(ma)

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

      ma.sx = sx
      ma.sy = sy

      const dash = dashed ? ' stroke-dasharray="7 5"' : ''

      if (targetIdx > i) {
        // forward: curve to the top-left edge of the target tile
        const ex = target._x - 6
        const ey = tileTop + 26
        ma.ex = ex
        ma.ey = ey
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
        ma.ex = ex
        ma.ey = ey
        parts.push('<path d="M' + sx + ' ' + sy + ' L ' + (sx + 24) + ' ' + sy + ' L ' + (sx + 24) + ' ' + routeY + ' L ' + ex + ' ' + routeY + ' L ' + ex + ' ' + (ey + 4) + '" fill="none" stroke="' + ARROW_COLOUR + '" stroke-width="2.5"' + dash + ' marker-end="url(#arr-' + sIndex + ')"/>')
        if (nx.label) {
          parts.push('<text x="' + ((sx + 24 + ex) / 2) + '" y="' + (routeY - 8) + '" text-anchor="middle" font-family=\'' + fontStack + '\' font-size="13" font-weight="700" fill="' + ARROW_COLOUR + '" stroke="#ffffff" stroke-width="4" paint-order="stroke">' + esc(nx.label) + '</text>')
        }
      }
    }
  })

  parts.push('</svg>')

  const model = {
    group: scenario.group || '',
    name: scenario.name,
    tiles: steps.map(function (st, i) {
      return {
        x: st._x, y: tileTop, w: TILE_W, h: st._tileH,
        label: (i + 1) + '. ' + (st.label || st.id),
        note: st.note || '',
        missing: st.image ? null : st.missing
      }
    }),
    arrows: modelArrows
  }
  return { svg: parts.join('\n'), id: svgId, model: model }
}

// ---- assemble the page ----
// Scenarios may carry an optional "group" (e.g. the workflow they belong to).
// Consecutive scenarios with the same group sit under one group heading, with a
// section break between groups, and the scenario headings drop a level. A flow
// with no groups renders exactly as before.
//
// A flow with "views" renders each view's scenarios in its own block, and
// radios at the top show one block at a time. Scenarios are numbered across
// all views so every id on the page stays unique. A flow without views is a
// single unnamed view.
const views = flow.views || [{ id: null, scenarios: flow.scenarios }]
const defaultView = flow.defaultView || views[0].id
const groupSlug = function (viewId, g) {
  return 'group-' + (viewId ? viewId + '-' : '') + String(g).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function renderView (view, offset) {
  const scenarios = view.scenarios
  const hasGroups = scenarios.some(function (s) { return s.group })
  const contentsId = 'flow-contents' + (view.id ? '-' + view.id : '')

  const contentsLinks = scenarios.length > 1
    ? (function () {
        const scenarioLi = function (s, i) {
          return '<li>&mdash; <a class="govuk-link govuk-link--no-visited-state" href="#scenario-h-' + (offset + i + 1) + '">' + esc(s.name) + '</a></li>'
        }
        let body
        if (hasGroups) {
          const items = []
          let current = null
          scenarios.forEach(function (s, i) {
            if (s.group !== current) {
              if (current !== null) items.push('      </ul>', '    </li>')
              current = s.group
              items.push('    <li class="govuk-!-margin-bottom-2"><a class="govuk-link govuk-link--no-visited-state govuk-!-font-weight-bold" href="#' + groupSlug(view.id, current) + '">' + esc(current) + '</a>',
                '      <ul class="govuk-list govuk-!-margin-top-1 govuk-!-margin-bottom-0 govuk-!-padding-left-4">')
            }
            items.push('        ' + scenarioLi(s, i))
          })
          items.push('      </ul>', '    </li>')
          body = items.join('\n')
        } else {
          body = scenarios.map(function (s, i) { return '    ' + scenarioLi(s, i) }).join('\n')
        }
        return [
          '<nav id="' + contentsId + '" aria-label="Contents" class="govuk-!-margin-bottom-6 govuk-!-margin-top-8">',
          '  <h2 class="govuk-heading-s govuk-!-margin-bottom-1">Contents</h2>',
          '  <ul class="govuk-list govuk-!-margin-bottom-0">',
          body,
          '  </ul>',
          '</nav>'
        ].join('\n')
      })()
    : ''

  let lastGroup = null
  const scenarioBlocks = scenarios.map(function (scenario, i) {
    const si = offset + i
    const built = buildScenarioSvg(scenario, si)
    const modelJson = built.model ? JSON.stringify(built.model).replace(/</g, '\\u003c') : null
    const hTag = hasGroups ? 'h3' : 'h2'
    let groupHead = ''
    if (hasGroups && scenario.group !== lastGroup) {
      groupHead = [
        '<hr class="govuk-section-break govuk-section-break--xl govuk-section-break--visible flow-group__break">',
        '<h2 class="govuk-heading-l flow-group__heading" id="' + groupSlug(view.id, scenario.group) + '">' + esc(scenario.group) + '</h2>'
      ].join('\n')
      lastGroup = scenario.group
    }
    const filename = [flow.slug || 'userflow', view.id, i + 1].filter(Boolean).join('-')
    return [
      groupHead,
      '<section class="flow-scenario" aria-labelledby="scenario-h-' + (si + 1) + '">',
      '  <div class="flow-scenario__head">',
      '    <' + hTag + ' class="govuk-heading-m govuk-!-margin-bottom-2" id="scenario-h-' + (si + 1) + '">' + esc(scenario.name) + '</' + hTag + '>',
      scenario.description ? '    <p class="govuk-hint govuk-!-margin-bottom-3 flow-scenario__description">' + esc(scenario.description) + '</p>' : '',
      '  </div>',
      '  <div class="flow-scenario__actions">',
      modelJson ? '    <button type="button" class="govuk-button govuk-button--secondary" data-copy-mural="' + built.id + '">Copy to Mural</button>' : '',
      '    <button type="button" class="govuk-button govuk-button--secondary" data-download-svg="' + built.id + '" data-filename="' + esc(filename) + '.png">Download scenario as PNG</button>',
      '  </div>',
      modelJson ? '  <script type="application/json" data-mural-model="' + built.id + '">' + modelJson + '</script>' : '',
      '  <div class="flow-scroll">',
      built.svg,
      '  </div>',
      scenarios.length > 1 ? '  <p class="flow-scenario__backtotop govuk-!-margin-top-2"><a class="govuk-link govuk-link--no-visited-state" href="#' + contentsId + '">&uarr; Back to contents</a></p>' : '',
      '</section>'
    ].filter(Boolean).join('\n')
  }).join('\n\n')

  const inner = contentsLinks + '\n\n' + scenarioBlocks
  if (!view.id) return inner
  return '<div class="flow-view" id="flow-view-' + esc(view.id) + '"' + (view.id === defaultView ? '' : ' hidden') + '>\n' + inner + '\n</div>'
}

let scenarioOffset = 0
const viewBlocks = views.map(function (view) {
  const out = renderView(view, scenarioOffset)
  scenarioOffset += view.scenarios.length
  return out
}).join('\n\n')

const viewRadios = views.length > 1
  ? [
      '<div class="govuk-form-group govuk-!-margin-top-6 flow-views">',
      '  <fieldset class="govuk-fieldset">',
      '    <legend class="govuk-fieldset__legend govuk-fieldset__legend--s">' + esc(flow.viewsLegend || 'Show') + '</legend>',
      '    <div class="govuk-radios govuk-radios--inline govuk-radios--small" data-module="govuk-radios">',
      views.map(function (v) {
        return [
          '      <div class="govuk-radios__item">',
          '        <input class="govuk-radios__input" id="flow-view-radio-' + esc(v.id) + '" name="flow-view" type="radio" value="' + esc(v.id) + '"' + (v.id === defaultView ? ' checked' : '') + '>',
          '        <label class="govuk-label govuk-radios__label" for="flow-view-radio-' + esc(v.id) + '">' + esc(v.label || v.id) + '</label>',
          '      </div>'
        ].join('\n')
      }).join('\n'),
      '    </div>',
      '  </fieldset>',
      '</div>'
    ].join('\n')
  : ''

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
    .flow-scenario__head { max-width: 60em; }
    .flow-scenario__actions {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin: 0 0 10px;
      padding-top: 8px;
      border-top: 1px solid #b1b4b6;
    }
    .flow-scenario__actions .govuk-button {
      margin-bottom: 0;
      padding: 7px 14px;
      font-size: 14px;
      line-height: 1.25;
    }
    .flow-group__break { margin-top: 60px; margin-bottom: 40px; border-bottom-width: 4px; border-bottom-color: #0b0c0c; }
    .flow-group__heading { margin-bottom: 30px; }
    .flow-scroll { overflow-x: auto; padding: 10px; background: #f3f2f1; }
    .flow-scroll svg { display: block; }
    .flow-views .govuk-radios__label { white-space: nowrap; }
    @media print {
      .govuk-header, .govuk-phase-banner, .govuk-back-link, .govuk-footer, .govuk-button, .flow-views { display: none; }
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
${viewRadios}
${viewBlocks}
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

    // ---- View radios ----
    var viewRadios = document.querySelectorAll('input[name="flow-view"]')
    var VIEW_KEY = 'flow-view-${esc(flow.slug || 'userflow')}'
    function showView (id) {
      document.querySelectorAll('.flow-view').forEach(function (el) { el.hidden = el.id !== 'flow-view-' + id })
      try { localStorage.setItem(VIEW_KEY, id) } catch (e) {}
    }
    var savedView = null
    try { savedView = localStorage.getItem(VIEW_KEY) } catch (e) {}
    viewRadios.forEach(function (r) {
      r.addEventListener('change', function () { showView(r.value) })
      if (savedView && r.value === savedView) { r.checked = true; showView(savedView) }
    })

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

    // ---- Copy to Mural ----
    // Writes Mural's own clipboard format (reverse-engineered 9 Jul 2026 by
    // copying a mixed selection out of Mural and inspecting the clipboard):
    // text/html containing <murally hiddenContent="mly://<base64 widget JSON>">.
    // Verified by pasting a synthesized payload into a live board: text
    // widgets arrive editable, arrows arrive bound to their widgets via
    // startRefId/endRefId, and PhotoWidgets render from data-URI photoURLs.
    // The arrowHEAD renders at the START end, so startRefId = the target.
    var MURAL_SCALE = 2            // SVG CSS px -> Mural board px
    var MURAL_IMG_MAX_W = 1280     // downscale embedded screenshots for payload size
    // Provenance constants a real Mural copy carries; the values below were
    // proven to paste successfully (they are not secrets — muralId/canvasLink
    // appear in every board URL). Nulls here are untested with Mural's parser.
    var MURAL_OWNER = 'uc5ab6691c4958a0886fb5970'
    var MURAL_SOURCE_ID = 'coredefra2548.1782737732912'
    var MURAL_SOURCE_LINK = 'https://app.mural.co/t/coredefra2548/m/coredefra2548/1782737732912/23b26e2d7b17617f5d6b3601d2e054cd1263e0a1'
    var muralPayloadCache = {}

    function muralBaseProps (now) {
      return {
        appMetadataUpdatedAt: null, createdAt: now, hidden: false, hideEditor: false,
        hideOwner: false, instruction: '', lastContentEdited: null, lastContentEditedBy: null,
        lastUpdate: now, lastUpdateBy: MURAL_OWNER, lastUpdateWithAI: null, lastUpdateWithAIBy: null,
        locked: false, lockedByFacilitator: false, parentId: null, partOf: null,
        presentationIndex: -1, title: '', withAI: null
      }
    }

    // Decoding several 2560px-wide retina screenshots at once can fail with
    // EncodingError under memory pressure — decode with a retry, and the
    // caller processes tiles sequentially rather than in parallel.
    function decodeImage (href, attempt) {
      var img = new Image()
      img.src = href
      return img.decode().then(function () { return img }).catch(function (err) {
        if (attempt >= 2) throw err
        return new Promise(function (resolve) { setTimeout(resolve, 400) })
          .then(function () { return decodeImage(href, (attempt || 0) + 1) })
      })
    }

    // Crop the screenshot to the tile's aspect ratio (from the top, as the
    // SVG clipPath does) and downscale. Mural doesn't crop a PhotoWidget, so
    // sending the full-length page squashes it into the cropped tile.
    function cropAndScaleDataUri (href, tileW, tileH) {
      return decodeImage(href, 0).then(function (img) {
        var srcW = img.naturalWidth
        var srcH = Math.min(img.naturalHeight, Math.round(srcW * (tileH / tileW)))
        if (srcW <= MURAL_IMG_MAX_W && srcH >= img.naturalHeight) {
          return { uri: href, w: srcW, h: img.naturalHeight }
        }
        var w = Math.min(srcW, MURAL_IMG_MAX_W)
        var h = Math.round(srcH * (w / srcW))
        var c = document.createElement('canvas')
        c.width = w; c.height = h
        var ctx = c.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, srcW, srcH, 0, 0, w, h)
        var uri = c.toDataURL('image/png')
        c.width = 0; c.height = 0 // release canvas memory before the next tile
        return { uri: uri, w: w, h: h }
      })
    }

    function buildMuralPayload (svgId) {
      if (muralPayloadCache[svgId]) return Promise.resolve(muralPayloadCache[svgId])
      var model = JSON.parse(document.querySelector('script[data-mural-model="' + svgId + '"]').textContent)
      var svg = document.getElementById(svgId)
      var imageEls = svg.querySelectorAll('image')
      var now = Date.now()
      var widgets = []
      var photoIds = []

      // Sequential, not Promise.all — parallel decode of huge screenshots
      // can exhaust image-decode memory and reject with EncodingError.
      // Placeholder tiles have no <image>, so walk the images separately.
      var imageIdx = 0
      return model.tiles.reduce(function (chain, t, i) {
        return chain.then(function (imgs) {
          if (t.missing) { imgs.push(null); return imgs }
          return cropAndScaleDataUri(imageEls[imageIdx++].getAttribute('href'), t.w, t.h).then(function (r) {
            imgs.push(r)
            return imgs
          })
        })
      }, Promise.resolve([])).then(function (imgs) {
        model.tiles.forEach(function (t, i) {
          var pid = 'p' + i + '-' + now
          photoIds.push(pid)
          if (t.missing) {
            // a screen nobody captured: a text box the size of the tile
            var mprops = muralBaseProps(now)
            mprops.fontFamily = 'proxima-nova'; mprops.textAlign = 'center'; mprops.fontSize = 28
            mprops.backgroundColor = 'rgba(255,255,255,1)'; mprops.textType = 'stickyNote'
            mprops.bold = false; mprops.italic = false; mprops.strike = false; mprops.underline = false
            mprops.text = '<html v="1"><div><span>' + t.missing.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span></div></html>'
            mprops.link = null; mprops.borderColor = '#b1b4b6'; mprops.borderThickness = 2
            mprops.cornerRadius = 0; mprops.fixedWidth = true; mprops.padding = null; mprops.shadow = false
            widgets.push({
              height: t.h * MURAL_SCALE, id: pid, invisible: false, owner: MURAL_OWNER, rotation: 0,
              stackingOrder: 100 + i, type: 'murally.widget.TextWidget',
              width: t.w * MURAL_SCALE, x: t.x * MURAL_SCALE, y: t.y * MURAL_SCALE,
              properties: mprops
            })
          } else {
          var props = muralBaseProps(now)
          props.aspectRatio = (t.w * MURAL_SCALE) / (t.h * MURAL_SCALE)
          props.border = true; props.contentPrivate = false; props.footer = ''
          props.link = null; props.mask = null
          props.naturalHeight = imgs[i].h; props.naturalWidth = imgs[i].w
          props.photoURL = imgs[i].uri
          props.privateImage = false; props.scanning = false; props.showCaption = true
          props.tags = []; props.thumbURL = ''
          widgets.push({
            height: t.h * MURAL_SCALE, id: pid, invisible: false, owner: MURAL_OWNER, rotation: 0,
            stackingOrder: 100 + i, type: 'murally.widget.PhotoWidget',
            width: t.w * MURAL_SCALE, x: t.x * MURAL_SCALE, y: t.y * MURAL_SCALE,
            properties: props
          })
          }

          var tprops = muralBaseProps(now)
          tprops.fontFamily = 'proxima-nova'; tprops.textAlign = 'left'; tprops.fontSize = 33
          tprops.backgroundColor = 'rgba(255,255,255,0)'; tprops.textType = 'stickyNote'
          tprops.bold = false; tprops.italic = false; tprops.strike = false; tprops.underline = false
          var html = '<html v="1"><div><b><span>' + t.label.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span></b></div>'
          if (t.note) html += '<div><span>' + t.note.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span></div>'
          html += '</html>'
          tprops.text = html
          tprops.link = null; tprops.borderColor = null; tprops.borderThickness = 0
          tprops.cornerRadius = 0; tprops.fixedWidth = true; tprops.padding = null; tprops.shadow = false
          widgets.push({
            height: 100, id: 't' + i + '-' + now, invisible: false, owner: MURAL_OWNER, rotation: 0,
            stackingOrder: 300 + i, type: 'murally.widget.TextWidget',
            width: t.w * MURAL_SCALE, x: t.x * MURAL_SCALE, y: t.y * MURAL_SCALE - 120,
            properties: tprops
          })
        })

        // Journey (group) and sub-journey (scenario) names above the tile labels
        var hprops = muralBaseProps(now)
        hprops.fontFamily = 'proxima-nova'; hprops.textAlign = 'left'; hprops.fontSize = 56
        hprops.backgroundColor = 'rgba(255,255,255,0)'; hprops.textType = 'stickyNote'
        hprops.bold = false; hprops.italic = false; hprops.strike = false; hprops.underline = false
        var esc = function (s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;') }
        var hhtml = '<html v="1">'
        if (model.group) hhtml += '<div><b><span>' + esc(model.group) + '</span></b></div>'
        hhtml += '<div><span>' + esc(model.name) + '</span></div></html>'
        hprops.text = hhtml
        hprops.link = null; hprops.borderColor = null; hprops.borderThickness = 0
        hprops.cornerRadius = 0; hprops.fixedWidth = true; hprops.padding = null; hprops.shadow = false
        var first = model.tiles[0]
        var headH = model.group ? 180 : 100
        widgets.push({
          height: headH, id: 'h-' + now, invisible: false, owner: MURAL_OWNER, rotation: 0,
          stackingOrder: 400, type: 'murally.widget.TextWidget',
          width: 1600, x: first.x * MURAL_SCALE,
          y: first.y * MURAL_SCALE - 120 - 40 - headH,
          properties: hprops
        })

        model.arrows.forEach(function (a, i) {
          // Endpoints mirror the diagram exactly: the tail sits on the
          // highlighted button that was clicked (a.sx/a.sy), the head on the
          // target screen's entry edge (a.ex/a.ey). Curved, like the SVG.
          var x1 = a.sx * MURAL_SCALE   // tail: the interaction point
          var y1 = a.sy * MURAL_SCALE
          var x2 = a.ex * MURAL_SCALE   // head: the screen it opens
          var y2 = a.ey * MURAL_SCALE
          var bx = Math.min(x1, x2); var by = Math.min(y1, y2)
          var props = muralBaseProps(now)
          props.title = a.label || ''
          props.arrowType = 2
          props.startRefId = photoIds[a.to]   // arrowhead end = the target screen
          props.endRefId = photoIds[a.from]
          // Mural renders the START tip at points[0] (the target screen);
          // solid circle sits on the source button. tip counts the tips —
          // the dump's single-headed arrow had tip: 1.
          props.startTipType = 'arrow-solid'; props.endTipType = 'circle-solid'
          props.tip = 2
          // Mural renders the supplied points verbatim (it does not re-route
          // on paste), so lay out the orthogonal elbows ourselves — the same
          // H-V-H midpoint route Mural itself writes when copying an
          // orthogonal arrow: target → midX → midX at source height → source.
          var midX = (x1 + x2) / 2
          props.points = [
            { x: x2 - bx, y: y2 - by },
            { x: midX - bx, y: y2 - by },
            { x: midX - bx, y: y1 - by },
            { x: x1 - bx, y: y1 - by }
          ]
          props.stackable = true
          props.strategy = { fixed: false, type: 'orthogonal' }
          props.strokeColor = '#8B008B'
          props.strokeStyle = a.dashed ? 'dashed' : 'solid'
          props.strokeWidth = 3
          widgets.push({
            height: Math.max(1, Math.abs(y2 - y1)), id: 'a' + i + '-' + now, invisible: false,
            owner: MURAL_OWNER, rotation: 0, stackingOrder: 600 + i, type: 'murally.widget.arrow',
            width: Math.max(1, Math.abs(x2 - x1)), x: bx, y: by, properties: props
          })
        })

        var payload = {
          canvasLink: MURAL_SOURCE_LINK, isAleActivated: false, isTemplate: false, labels: [],
          muralId: MURAL_SOURCE_ID, tags: [], widgets: widgets, zone: 'eu'
        }
        var b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/=+$/, '')
        var head = "<meta charset='utf-8'>"
        var html = head + '<murally hiddenContent="mly://' + b64 + '"></murally>'
        muralPayloadCache[svgId] = html
        return html
      })
    }

    document.querySelectorAll('[data-copy-mural]').forEach(function (btn) {
      var original = btn.textContent
      btn.addEventListener('click', function () {
        btn.textContent = 'Preparing…'
        buildMuralPayload(btn.getAttribute('data-copy-mural')).then(function (html) {
          return navigator.clipboard.write([new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob(['Userflow diagram — paste into Mural'], { type: 'text/plain' })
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
    })

  })()
  </script>
</body>
</html>
`

// Per-page content fingerprint, embedded so refresh-flow.js can tell whether
// the underlying UI changed since this diagram was last built (see the skill's
// "Keeping a flow current" section). Signatures come from capture-flow.js with
// dynamic dates/times masked, so a re-capture only reads as changed when the UI
// actually changed.
const fingerprint = views.reduce(function (all, v) { return all.concat(v.scenarios) }, []).reduce(function (acc, scenario, si) {
  (scenario.steps || []).forEach(function (st, i) {
    acc.push({ s: si + 1, i: i + 1, id: st.id, sig: st.contentSig || null, h: st.pageH || null, w: st.pageW || null })
  })
  return acc
}, [])
const fpScript = '  <script type="application/json" id="flow-fingerprint">' +
  JSON.stringify(fingerprint).replace(/</g, '\\u003c') + '</script>\n'
const htmlOut = html.replace('</body>', fpScript + '</body>')

fs.mkdirSync(path.dirname(outHtml), { recursive: true })
fs.writeFileSync(outHtml, htmlOut)
const relOut = path.relative(repoRoot, outHtml)
const urlPath = '/' + relOut.replace(/^app\//, '').replace(/\.html$/, '')
console.log('Wrote ' + relOut + ' (' + Math.round(fs.statSync(outHtml).size / 1024) + ' KB)')
console.log('View at ' + urlPath)
if (flow.warnings && flow.warnings.length) {
  console.log('Capture had ' + flow.warnings.length + ' warning(s):')
  flow.warnings.forEach(function (w) { console.log('  ! ' + w) })
}
