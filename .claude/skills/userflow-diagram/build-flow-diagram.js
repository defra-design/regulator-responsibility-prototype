#!/usr/bin/env node
/*
 * build-flow-diagram.js — turn a captured userflow (flow-capture.json +
 * screenshots from capture-flow.js) into ONE HTML doc for the prototype to
 * serve, with its screenshots written as files beside it (see project.js): each scenario rendered as an inline SVG lane of screens with
 * arrows drawn from the actual button on each screenshot to the next screen,
 * a label above every screen, and client-side "Download PNG" buttons (no
 * external libraries — the SVG is serialised and rasterised onto a canvas,
 * reading each same-origin screenshot into a data URI first).
 *
 * Usage:
 *   node build-flow-diagram.js <shotsDir>/flow-capture.json [outHtml]
 *
 * Default output: the "out" setting filled in for the flow (see project.js),
 * served at its "url" setting.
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

const project = require('./project')
const UF = project.config.userflow || {}
const repoRoot = project.root
// Browser side of Download as PNG and Copy to Mural
// (beside this script in a shared copy of the skill, in ../_shared in the repo)
const DOC_EXPORT_JS = fs.readFileSync([
  path.join(__dirname, 'doc-export-client.js'),
  path.join(__dirname, '..', '_shared', 'doc-export-client.js')
].find(function (f) { return fs.existsSync(f) }), 'utf8')
// Browser side of Copy to FigJam, found the same way
const FIGJAM_JS = fs.readFileSync([
  path.join(__dirname, 'figjam-client.js'),
  path.join(__dirname, '..', '_shared', 'figjam-client.js')
].find(function (f) { return fs.existsSync(f) }), 'utf8')
const outHtml = process.argv[3] ||
  project.outPath(flow)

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

function imageUrl (file) {
  return project.saveImage(flow, fs.readFileSync(path.join(shotsDir, file)))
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
    if (href) parts.push('<a href="' + esc(project.safeHref(href)) + '" target="_blank" rel="noopener">')
    parts.push('<image x="' + x + '" y="' + tileTop + '" width="' + TILE_W + '" height="' + ((st.shotH || st.pageH) * st._scale) + '" clip-path="url(#' + clipId + ')" preserveAspectRatio="xMidYMin meet" href="' + esc(imageUrl(st.image)) + '"/>')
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
        ma.hl = { x: hx - 3, y: hy - 3, w: hw + 6, h: hh + 6 }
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
        stage: st.stage || '',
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
// View ids go into ids, links and file names: letters, numbers, _ and - only
views.forEach(function (v) { if (v.id != null && !/^[A-Za-z0-9_-]+$/.test(String(v.id))) throw new Error('view id "' + v.id + '" may use letters, numbers, _ and - only') })
const defaultView = flow.defaultView || views[0].id
const groupSlug = function (viewId, g) {
  return 'group-' + (viewId ? String(viewId).replace(/[^A-Za-z0-9_-]/g, '-') + '-' : '') + String(g).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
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
      modelJson ? '    <button type="button" class="govuk-button govuk-button--secondary" data-copy-figjam="' + built.id + '">Copy to FigJam</button>' : '',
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
      body > header, body > footer, .govuk-header, .govuk-service-navigation, .govuk-phase-banner, .govuk-back-link, .govuk-footer, .govuk-button, .flow-views { display: none; }
    }
  </style>
</head>
<body class="govuk-template__body${UF.bodyClass ? ' ' + esc(UF.bodyClass) : ''}">
  <script>document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');</script>

  <a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>

${UF.chrome ? '  ' + UF.chrome + '\n' : project.pageHeader(esc)}
  <div class="flow-container">
    <div class="govuk-phase-banner">
      <p class="govuk-phase-banner__content">
        <strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">Userflow</strong>
        <span class="govuk-phase-banner__text"></span>
      </p>
    </div>

    <a href="${esc(project.safeHref(project.config.homeHref))}" class="govuk-back-link">${esc(project.config.homeLabel)}</a>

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
            <li class="govuk-footer__inline-list-item"><a class="govuk-footer__link" href="${esc(project.safeHref(project.config.homeHref))}">${esc(project.config.homeLabel)}</a></li>
          </ul>
        </div>
      </div>
    </div>
  </footer>

  <script>
${DOC_EXPORT_JS}
${FIGJAM_JS}
${project.config.mural ? '    DocExport.mural.setIds(' + JSON.stringify(project.config.mural).replace(/</g, '\\u003c') + ')\n' : ''}  </script>
  <script>
  (function () {
    // ---- View radios ----
    var viewRadios = document.querySelectorAll('input[name="flow-view"]')
    var VIEW_KEY = ${JSON.stringify('flow-view-' + (flow.slug || 'userflow')).replace(/</g, '\\u003c')}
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
        DocExport.downloadSvgAsPng(document.getElementById(btn.getAttribute('data-download-svg')), {
          filename: btn.getAttribute('data-filename'), maxScale: 4
        })
      })
    })

    // ---- Copy to Mural ----
    // The clipboard format and each widget's proven properties live in
    // doc-export-client.js; this lays out one scenario.
    var M = DocExport.mural
    var MURAL_SCALE = 2            // SVG CSS px -> Mural board px
    var MURAL_IMG_MAX_W = 1280     // downscale embedded screenshots for payload size
    var muralPayloadCache = {}

    function buildMuralPayload (svgId) {
      if (muralPayloadCache[svgId]) return Promise.resolve(muralPayloadCache[svgId])
      var model = JSON.parse(document.querySelector('script[data-mural-model="' + svgId + '"]').textContent)
      var imageEls = document.getElementById(svgId).querySelectorAll('image')
      var S = MURAL_SCALE
      var now = Date.now()
      var widgets = []
      var photoIds = []

      // One image at a time; placeholder tiles have no <image>, so walk the
      // images separately.
      var imageIdx = 0
      return model.tiles.reduce(function (chain, t) {
        return chain.then(function (imgs) {
          if (t.missing) { imgs.push(null); return imgs }
          return M.cropAndScale(imageEls[imageIdx++].getAttribute('href'), t.w, t.h, MURAL_IMG_MAX_W).then(function (r) {
            imgs.push(r)
            return imgs
          })
        })
      }, Promise.resolve([])).then(function (imgs) {
        model.tiles.forEach(function (t, i) {
          var pid = 'p' + i + '-' + now
          photoIds.push(pid)
          var frame = { id: pid, now: now, order: 100 + i, x: t.x * S, y: t.y * S, w: t.w * S, h: t.h * S }
          if (t.missing) {
            // a screen nobody captured: a text box the size of the tile
            widgets.push(M.text(Object.assign(frame, {
              lines: [{ text: t.missing }], size: 28, align: 'center', bg: 'rgba(255,255,255,1)', border: '#b1b4b6', thick: 2
            })))
          } else {
            widgets.push(M.photo(Object.assign(frame, { image: imgs[i] })))
          }
          var lines = [{ text: t.label, bold: true }]
          if (t.note) lines.push({ text: t.note })
          widgets.push(M.text({ id: 't' + i + '-' + now, now: now, order: 300 + i, x: t.x * S, y: t.y * S - 120, w: t.w * S, h: 100, lines: lines, size: 33 }))
        })

        // Journey (group) and sub-journey (scenario) names above the tile labels
        var first = model.tiles[0]
        var headLines = []
        if (model.group) headLines.push({ text: model.group, bold: true })
        headLines.push({ text: model.name })
        var headH = model.group ? 180 : 100
        widgets.push(M.text({
          id: 'h-' + now, now: now, order: 400, x: first.x * S, y: first.y * S - 120 - 40 - headH,
          w: 1600, h: headH, lines: headLines, size: 56
        }))

        model.arrows.forEach(function (a, i) {
          // The orange box around the button that was clicked, above the screenshot
          if (a.hl) {
            widgets.push(M.shape({
              id: 'hl' + i + '-' + now, now: now, order: 500 + i, x: a.hl.x * S, y: a.hl.y * S, w: a.hl.w * S, h: a.hl.h * S,
              border: '${HIGHLIGHT_COLOUR}', thick: 5
            }))
          }
          // Endpoints mirror the diagram exactly: the tail sits on the
          // highlighted button that was clicked (a.sx/a.sy), the head on the
          // target screen's entry edge (a.ex/a.ey). Routed as the same H-V-H
          // midpoint elbows Mural itself writes for an orthogonal arrow, fixed
          // so it runs over the screenshots as the diagram's own arrows do.
          var x1 = a.sx * S; var y1 = a.sy * S
          var x2 = a.ex * S; var y2 = a.ey * S
          var midX = (x1 + x2) / 2
          widgets.push(M.arrow({
            id: 'a' + i + '-' + now, now: now, order: 600 + i,
            points: [{ x: x2, y: y2 }, { x: midX, y: y2 }, { x: midX, y: y1 }, { x: x1, y: y1 }],
            fromId: photoIds[a.from], toId: photoIds[a.to], label: a.label, dashed: a.dashed, color: '#be1a64', fixed: true
          }))
        })

        muralPayloadCache[svgId] = M.clipboardHtml(M.inArea(widgets, now))
        return muralPayloadCache[svgId]
      })
    }

    document.querySelectorAll('[data-copy-mural]').forEach(function (btn) {
      M.wireButton(btn, function () { return buildMuralPayload(btn.getAttribute('data-copy-mural')) }, 'Userflow diagram — paste into Mural')
    })

    // ---- Copy to FigJam ----
    // The format and the nodes it proved live in figjam-client.js; this lays
    // out one scenario as Copy to Mural does, at the diagram's own size.
    var FJ = DocExport.figjam
    var figjamCache = {}

    function buildFigjamPayload (svgId) {
      if (figjamCache[svgId]) return figjamCache[svgId]
      var model = JSON.parse(document.querySelector('script[data-mural-model="' + svgId + '"]').textContent)
      var imageEls = document.getElementById(svgId).querySelectorAll('image')
      var scene = FJ.scene()
      var screens = []
      var hls = []
      var imageIdx = 0
      figjamCache[svgId] = model.tiles.reduce(function (chain, t) {
        return chain.then(function (imgs) {
          if (t.missing) { imgs.push(null); return imgs }
          return M.cropAndScale(imageEls[imageIdx++].getAttribute('href'), t.w, t.h, MURAL_IMG_MAX_W).then(function (r) { imgs.push(r); return imgs })
        })
      }, Promise.resolve([])).then(function (imgs) {
        var first = model.tiles[0]
        var last = model.tiles[model.tiles.length - 1]
        var PAD = 12
        // A header box across the top of each screen holds its label and
        // note; every header in the lane is as tall as the tallest
        var parts = model.tiles.map(function (t) {
          var labelH = FJ.textHeight(t.label, 18, t.w - 2 * PAD)
          return { labelH: labelH, noteH: t.note ? FJ.textHeight(t.note, 15, t.w - 2 * PAD) : 0 }
        })
        var headerH = 2 * PAD + Math.max.apply(null, parts.map(function (p) { return p.labelH + p.noteH }))
        var headerY = first.y - headerH
        // Above the headers, one box per run of screens in the same stage
        var STAGE_H = 52
        var hasStages = model.tiles.some(function (t) { return t.stage })
        var stageY = headerY - 12 - STAGE_H
        if (hasStages) {
          model.tiles.forEach(function (t, i) {
            if (!t.stage || (i > 0 && model.tiles[i - 1].stage === t.stage)) return
            var j = i
            while (j + 1 < model.tiles.length && model.tiles[j + 1].stage === t.stage) j++
            var w = model.tiles[j].x + model.tiles[j].w - t.x
            scene.rect({ x: t.x, y: stageY, w: w, h: STAGE_H, fill: '#1d70b8', stroke: '#1d70b8', thick: 2, name: t.stage })
            scene.text({ x: t.x + PAD, y: stageY + 13, w: w - 2 * PAD, h: 27, text: t.stage, size: 20, bold: true, color: '#ffffff' })
          })
        }
        var head = (model.group ? model.group + '\\n' : '') + model.name
        var headTop = (hasStages ? stageY : headerY) - 40 - FJ.textHeight(head, 28, Math.max(1200, last.x + last.w - first.x))
        scene.text({ x: first.x, y: headTop, w: Math.max(1200, last.x + last.w - first.x), text: head, size: 28, bold: true })
        model.tiles.forEach(function (t, i) {
          scene.rect({ x: t.x, y: headerY, w: t.w, h: headerH, fill: '#d2e2f1', stroke: '#1d70b8', thick: 2, name: t.label })
          scene.text({ x: t.x + PAD, y: headerY + PAD, w: t.w - 2 * PAD, h: parts[i].labelH, text: t.label, size: 18, bold: true })
          if (t.note) scene.text({ x: t.x + PAD, y: headerY + PAD + parts[i].labelH, w: t.w - 2 * PAD, h: parts[i].noteH, text: t.note, size: 15 })
          if (t.missing) {
            screens.push(scene.rect({ x: t.x, y: t.y, w: t.w, h: t.h, fill: '#ffffff', stroke: '#b1b4b6', thick: 2 }))
            scene.text({ x: t.x + 16, y: t.y + t.h / 2 - 20, w: t.w - 32, text: t.missing, size: 16, align: 'CENTER' })
          } else {
            screens.push(scene.image({ x: t.x, y: t.y, w: t.w, h: t.h, pxW: imgs[i].w, pxH: imgs[i].h, png: FJ.pngBytes(imgs[i].uri) }))
          }
        })
        model.arrows.forEach(function (a, i) {
          // The orange box around the button that was clicked, above the screen
          hls[i] = a.hl ? scene.rect({ x: a.hl.x, y: a.hl.y, w: a.hl.w, h: a.hl.h, stroke: '${HIGHLIGHT_COLOUR}', thick: 3 }) : null
        })
        model.arrows.forEach(function (a, i) {
          // From the highlighted button to the next screen; a backward arrow
          // goes under the lane, as in the diagram
          var back = model.tiles[a.to].x <= model.tiles[a.from].x
          scene.connector({
            from: hls[i] || screens[a.from], to: screens[a.to], label: a.label, dashed: a.dashed, color: '#be1a64',
            fromSide: back ? 'BOTTOM' : 'RIGHT', toSide: back ? 'BOTTOM' : 'LEFT'
          })
        })
        return scene.html()
      })
      figjamCache[svgId].catch(function () { delete figjamCache[svgId] })
      return figjamCache[svgId]
    }

    document.querySelectorAll('[data-copy-figjam]').forEach(function (btn) {
      FJ.wireButton(btn, function () { return buildFigjamPayload(btn.getAttribute('data-copy-figjam')) }, 'Userflow diagram — paste into FigJam')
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
// only for the doc itself: a build written elsewhere would prune the doc's images
if (!process.argv[3]) project.pruneImages(flow, htmlOut)
const relOut = path.relative(repoRoot, outHtml)
const urlPath = project.urlFor(flow)
console.log('Wrote ' + relOut + ' (' + Math.round(fs.statSync(outHtml).size / 1024) + ' KB)')
console.log('View at ' + urlPath)
if (flow.warnings && flow.warnings.length) {
  console.log('Capture had ' + flow.warnings.length + ' warning(s):')
  flow.warnings.forEach(function (w) { console.log('  ! ' + w) })
}
