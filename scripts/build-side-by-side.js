#!/usr/bin/env node
// Builds an "Option 2.1 and the current service side by side" doc from its
// JSON model, next to the model: _<slug>.json -> <slug>.html.
//
//   node scripts/build-side-by-side.js app/docs/cdp-across-journeys/audits/_<slug>.json
//
// Each pair shows the current service on the left and Option 2.1 on the right,
// or a placeholder where one side has no equivalent, then the flags saying
// whether Option 2.1 meets the need, is missing it, needs changing, needs
// design exploration or comes in a future release. Every
// pair has a "Copy to Mural" button for its two screens, and the whole page one
// for every pair: one area with a row per pair (title and both screenshots;
// the flags stay on the page). An optional `coverage` list adds tables after
// "What we found": each row a need, pain point or feature, its v3 main status
// and its Option 2.1 flag, gaps first.
// Never edit the HTML by hand: change the model and rebuild.

var fs = require('fs')
var path = require('path')

var modelPath = process.argv[2]
if (!modelPath) {
  console.error('Usage: node scripts/build-side-by-side.js <model.json>')
  process.exit(1)
}
var model = JSON.parse(fs.readFileSync(modelPath, 'utf8'))
var outPath = path.join(path.dirname(modelPath), model.slug + '.html')
var exportClient = fs.readFileSync(path.join(__dirname, '..', '.claude', 'skills', '_shared', 'doc-export-client.js'), 'utf8')

var FLAG = {
  meets: { label: 'Meets', tag: 'govuk-tag--green' },
  missing: { label: 'Missing', tag: 'govuk-tag--red' },
  change: { label: 'Needs changing', tag: 'govuk-tag--orange' },
  // A gap the team will explore as a design option rather than build as is.
  explore: { label: 'Design exploration', tag: 'govuk-tag--blue' },
  // A need the team has not yet agreed exists, so it is neither met nor missing.
  question: { label: 'Open question', tag: 'govuk-tag--purple' },
  // Comes with the team lead and caseworker roles, after the first release.
  future: { label: 'Future release', tag: 'govuk-tag--grey' }
}

function esc (s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Only paths on the prototype, so a model can't point the page elsewhere.
function safeUrl (u) {
  return typeof u === 'string' && /^\/(?!\/)/.test(u) ? u : '#'
}

function check () {
  var problems = []
  if (!model.slug || !/^[a-z0-9-]+$/.test(model.slug)) problems.push('slug must be kebab-case')
  if (!model.title || !model.heading) problems.push('title and heading are required')
  ;(model.sections || []).forEach(function (s) {
    ;(s.pairs || []).forEach(function (p) {
      if (!p.current && !p.proposed) problems.push(s.id + '/' + p.id + ': both sides empty')
      ;[p.current, p.proposed].forEach(function (side) {
        if (!side) return
        var file = path.join(__dirname, '..', 'app', 'assets', side.src.replace(/^\/public\//, ''))
        if (!fs.existsSync(file)) problems.push(s.id + '/' + p.id + ': missing image ' + side.src)
      })
      ;(p.flags || []).forEach(function (f) {
        if (!FLAG[f.type]) problems.push(s.id + '/' + p.id + ': unknown flag type ' + f.type)
      })
    })
  })
  ;(model.coverage || []).forEach(function (c) {
    ;(c.rows || []).forEach(function (r) {
      if (!FLAG[r.type]) problems.push(c.id + '/' + r.id + ': unknown flag type ' + r.type)
    })
  })
  return problems
}

var FLAG_ORDER = ['missing', 'change', 'question', 'explore', 'future', 'meets']
var V3 = { yes: 'Yes', partly: 'Partly', no: 'No' }

// One coverage table: what is checked, v3 main (when the rows say), the
// Option 2.1 flag and the finding with its source. Gaps first.
function coverageSection (c) {
  var rows = (c.rows || []).slice().sort(function (a, b) { return FLAG_ORDER.indexOf(a.type) - FLAG_ORDER.indexOf(b.type) })
  var hasV3 = rows.some(function (r) { return r.v3 })
  var counts = FLAG_ORDER.filter(function (k) { return rows.some(function (r) { return r.type === k }) }).map(function (k) {
    return rows.filter(function (r) { return r.type === k }).length + ' ' + FLAG[k].label.toLowerCase()
  }).join(', ')
  var na = c.notApplicable || []
  return '<section id="' + esc(c.id) + '">' +
    '<hr class="govuk-section-break govuk-section-break--xl govuk-section-break--visible">' +
    '<h2 class="govuk-heading-l">' + esc(c.title) + '</h2>' +
    (c.note ? '<p class="govuk-body">' + esc(c.note) + '</p>' : '') +
    '<p class="govuk-body">' + rows.length + ' checked: ' + esc(counts) + '.</p>' +
    '<div class="moj-scrollable-pane" role="region" tabindex="0"><table class="govuk-table sbs-flags sbs-cov">' +
    '<caption class="govuk-table__caption govuk-visually-hidden">' + esc(c.title) + '</caption>' +
    '<thead class="govuk-table__head"><tr class="govuk-table__row"><th scope="col" class="govuk-table__header">' + esc(c.itemHeader || 'Need') + '</th>' +
    (hasV3 ? '<th scope="col" class="govuk-table__header">v3 main</th>' : '') +
    '<th scope="col" class="govuk-table__header">Option 2.1</th><th scope="col" class="govuk-table__header">' + esc(c.findingHeader || 'Finding') + '</th></tr></thead>' +
    '<tbody class="govuk-table__body">' + rows.map(function (r) {
      return '<tr class="govuk-table__row"><td class="govuk-table__cell sbs-need">' + (r.id ? '<strong>' + esc(r.id) + '</strong> ' : '') + esc(r.text) + '</td>' +
        (hasV3 ? '<td class="govuk-table__cell">' + esc(V3[r.v3] || '') + '</td>' : '') +
        '<td class="govuk-table__cell"><strong class="govuk-tag ' + FLAG[r.type].tag + '">' + FLAG[r.type].label + '</strong></td>' +
        '<td class="govuk-table__cell">' + esc(r.finding) + '<span class="src">' + esc(r.source || '') + (r.sourceKind === 'inferred' ? ' (inferred)' : '') + '</span></td></tr>'
    }).join('') + '</tbody></table></div>' +
    (na.length ? '<details class="govuk-details"><summary class="govuk-details__summary"><span class="govuk-details__summary-text">Not applicable to this journey (' + na.length + ')</span></summary><div class="govuk-details__text"><ul class="govuk-list">' +
      na.map(function (n) { return '<li><strong>' + esc(n.id) + '</strong>: ' + esc(n.why) + '</li>' }).join('') + '</ul></div></details>' : '') +
    '</section>'
}
var coverageHtml = (model.coverage || []).map(coverageSection).join('\n')

// One compact table of flags: tag, what we found, where it came from.
function flagTable (flags, caption) {
  if (!flags || !flags.length) return ''
  return '<div class="moj-scrollable-pane" role="region" tabindex="0"><table class="govuk-table sbs-flags">' +
    '<caption class="govuk-table__caption govuk-visually-hidden">' + esc(caption) + '</caption>' +
    '<thead class="govuk-table__head"><tr class="govuk-table__row"><th scope="col" class="govuk-table__header">Flag</th><th scope="col" class="govuk-table__header">Finding</th><th scope="col" class="govuk-table__header">Source</th></tr></thead>' +
    '<tbody class="govuk-table__body">' + flags.map(function (f) {
      return '<tr class="govuk-table__row"><td class="govuk-table__cell"><strong class="govuk-tag ' + FLAG[f.type].tag + '">' + FLAG[f.type].label + '</strong></td>' +
        '<td class="govuk-table__cell">' + esc(f.text) + '</td>' +
        '<td class="govuk-table__cell sbs-src">' + esc(f.source || '') + (f.sourceKind === 'inferred' ? ' (inferred)' : '') + '</td></tr>'
    }).join('') + '</tbody></table></div>'
}

function side (label, s, emptyText) {
  if (!s) {
    return '<p class="compare__label">' + esc(label) + '</p><p class="compare__empty">' + esc(emptyText) + '</p>'
  }
  return '<p class="compare__label">' + esc(label) + (s.persona ? ', ' + esc(s.persona.toLowerCase()) : '') + '</p>' +
    '<a class="compare__zoom" href="' + esc(safeUrl(s.src)) + '"><img class="compare__shot" src="' + esc(safeUrl(s.src)) + '" alt="' + esc(s.alt) + '"></a>' +
    (s.url ? '<p class="govuk-body-s govuk-!-margin-top-2"><a class="govuk-link" href="' + esc(safeUrl(s.url)) + '">Open in the prototype</a></p>' : '') +
    (s.label ? '<p class="govuk-body-s govuk-!-margin-top-2 src">' + esc(s.label) + '</p>' : '')
}

var pairCount = 0
var noCurrent = 0
var sectionsHtml = (model.sections || []).map(function (s) {
  var pairs = (s.pairs || []).map(function (p) {
    pairCount++
    if (!p.current) noCurrent++
    return '<div class="sbs-pair" id="' + esc(s.id + '--' + p.id) + '">' +
      '<h3 class="govuk-heading-m">' + esc(p.title) + '</h3>' +
      '<p class="govuk-body"><button type="button" class="govuk-button govuk-button--secondary govuk-!-margin-bottom-0" data-mural-pair="' + esc(s.id + '--' + p.id) + '">Copy to Mural</button></p>' +
      '<div class="govuk-grid-row compare">' +
      '<div class="govuk-grid-column-one-half">' + side('Current service', p.current, 'No equivalent in the current service') + '</div>' +
      '<div class="govuk-grid-column-one-half">' + side('Option 2.1', p.proposed, 'No equivalent in Option 2.1') + '</div>' +
      '</div>' + flagTable(p.flags, p.title + ': flags') + '</div>'
  }).join('\n')
  return '<section id="' + esc(s.id) + '">' +
    '<hr class="govuk-section-break govuk-section-break--xl govuk-section-break--visible">' +
    '<h2 class="govuk-heading-l">' + esc(s.title) + '</h2>' +
    pairs + '</section>'
}).join('\n')

var summaryFlags = ['missing', 'change', 'question', 'explore', 'meets', 'future'].reduce(function (all, key) {
  return all.concat(((model.summary && model.summary[key]) || []).map(function (f) { return Object.assign({ type: key }, f) }))
}, [])

var navItems = [['how', 'Summary'], ['summary', 'What we found']]
  .concat((model.coverage || []).map(function (c) { return [c.id, c.title] }))
  .concat((model.sections || []).map(function (s) { return [s.id, s.title] }))
  .map(function (n) { return '<li class="moj-side-navigation__item"><a href="#' + esc(n[0]) + '">' + esc(n[1]) + '</a></li>' }).join('\n')

// What the Mural export reads: per pair, its title and both images.
var muralModel = (model.sections || []).map(function (s) {
  return {
    id: s.id,
    title: s.title,
    pairs: (s.pairs || []).map(function (p) {
      return {
        id: s.id + '--' + p.id,
        title: p.title,
        current: p.current ? safeUrl(p.current.src) : null,
        proposed: p.proposed ? safeUrl(p.proposed.src) : null,
        persona: p.proposed && p.proposed.persona ? p.proposed.persona : ''
      }
    })
  }
})

var problems = check()
if (problems.length) {
  console.error('Model problems:\n  ' + problems.join('\n  '))
  process.exit(1)
}

var html = `<!DOCTYPE html>
<html lang="en" class="govuk-template">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#0b0c0c">
  <!-- Generated by scripts/build-side-by-side.js from ${esc(path.basename(modelPath))}. Do not edit by hand. -->
  <title>${esc(model.title)}</title>
  <meta name="description" content="${esc(model.description || '')}">
  <meta name="artifact-type" content="comparison">
  <meta name="artifact-date" content="${esc(model.date || new Date().toISOString().slice(0, 10))}">
  <link rel="icon" sizes="48x48" href="/plugin-assets/govuk-frontend/dist/govuk/assets/images/favicon.ico">
  <link rel="stylesheet" href="/public/stylesheets/application.css" type="text/css">
  <style>
    .app-doc, .app-doc * { font-family: arial, sans-serif; }
    .src { font-size: 14px; color: #505a5f; display: block; margin-top: 4px; }
    .compare__label { font-size: 14px; font-weight: 700; color: #505a5f; text-transform: uppercase; letter-spacing: .03em; margin: 0 0 6px; }
    .compare__shot { display: block; width: 100%; height: auto; border: 1px solid #b1b4b6; }
    .compare .govuk-grid-column-one-half { margin-bottom: 20px; }
    .compare__zoom { display: block; text-decoration: none; }
    .compare__zoom:focus { outline: 3px solid #ffdd00; outline-offset: 0; }
    .compare__zoom:hover .compare__shot { border-color: #0b0c0c; }
    .compare__empty { display: flex; align-items: center; justify-content: center; min-height: 240px; margin: 0; padding: 20px; box-sizing: border-box; background: #f3f2f1; border: 1px solid #b1b4b6; color: #505a5f; font-size: 16px; text-align: center; }
    .sbs-pair { margin-top: 40px; }
    .sbs-flags { font-size: 16px; margin-top: 10px; }
    .sbs-flags .govuk-table__header { background: #f3f2f1; padding: 10px; }
    .sbs-flags .govuk-table__cell { padding: 10px; vertical-align: top; }
    .sbs-flags .govuk-table__cell:first-child { white-space: nowrap; width: 1%; }
    .sbs-cov .sbs-need { width: 35%; }
    .sbs-cov .govuk-table__cell:first-child { white-space: normal; }
    .sbs-flags .sbs-src { width: 30%; font-size: 14px; color: #505a5f; overflow-wrap: anywhere; }
    main section + section { margin-top: 60px; }
    main section > h2 { margin-bottom: 20px; }
    main .govuk-list > li { margin-bottom: 10px; }
    @media print {
      .defra-internal-header, .govuk-service-navigation, .govuk-phase-banner, .govuk-back-link, .defra-internal-footer, [data-mural-pair], [data-mural-all] { display: none; }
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
        <strong class="govuk-tag govuk-phase-banner__content__tag govuk-tag--blue">Notes and thinking</strong>
        <span class="govuk-phase-banner__text"></span>
      </p>
    </div>
    <a href="/docs" class="govuk-back-link">All notes</a>
    <main class="govuk-main-wrapper" id="main-content">
      <div class="govuk-grid-row">
        <div class="govuk-grid-column-one-quarter">
          <nav class="moj-side-navigation" aria-label="Contents">
            <p class="moj-side-navigation__title">Contents</p>
            <ol class="moj-side-navigation__list">
${navItems}
            </ol>
          </nav>
        </div>
        <div class="govuk-grid-column-three-quarters">
          <span class="govuk-caption-l">${esc(model.caption || 'Option 2.1 and the current service')}</span>
          <h1 class="govuk-heading-xl">${esc(model.heading)}</h1>
          <p class="govuk-body-l">${pairCount} screens side by side, ${noCurrent} of them with no equivalent in the current service.</p>
          <section id="how">
            <h2 class="govuk-heading-l">Summary</h2>
            ${model.intro && model.intro[1] ? '<p class="govuk-body">' + esc(model.intro[1]) + '</p>' : ''}
            <button type="button" class="govuk-button govuk-button--secondary" data-mural-all>Copy the whole page to Mural</button>
          </section>
          <section id="summary">
            <h2 class="govuk-heading-l">What we found</h2>
            ${flagTable(summaryFlags, 'What we found')}
          </section>
${coverageHtml}
${sectionsHtml}
        </div>
      </div>
    </main>
  </div>
  <script>
${exportClient}
  </script>
  <script>
  (function () {
    var MODEL = ${JSON.stringify(muralModel).replace(/</g, '\\u003c')}
    var M = window.DocExport.mural
    var COL_W = 640
    var GAP = 60
    // Screenshots go to Mural at full retina width (2560px from a 2x capture),
    // so they stay sharp when zoomed in. A very tall one is exported a little
    // narrower, never cropped, so one shot stays within a canvas and the paste.
    var MAX_SHOT_WIDTH = 2560
    var MAX_SHOT_PIXELS = 2560 * 12000

    // One row per pair: title, then the two screenshots (or placeholders)
    // side by side. The flags stay on the page, not in Mural.
    function buildRows (sections) {
      var now = Date.now()
      var widgets = []
      var n = 0
      var y = 0
      function nid () { n++; return 'sbs-' + now + '-' + n }
      var queue = Promise.resolve()
      sections.forEach(function (s) {
        queue = queue.then(function () {
          if (!s.title) return // a single pair has no section heading
          widgets.push(M.text({ id: nid(), order: n, now: now, x: 0, y: y, w: COL_W * 2 + GAP, h: 70, size: 48, lines: [{ text: s.title, bold: true }] }))
          y += 110
        })
        s.pairs.forEach(function (p) {
          queue = queue.then(function () {
            widgets.push(M.text({ id: nid(), order: n, now: now, x: 0, y: y, w: COL_W * 2 + GAP, h: 50, size: 32, lines: [{ text: p.title, bold: true }] }))
            widgets.push(M.text({ id: nid(), order: n, now: now, x: 0, y: y + 60, w: COL_W, h: 30, size: 20, lines: [{ text: 'Current service', bold: true }] }))
            widgets.push(M.text({ id: nid(), order: n, now: now, x: COL_W + GAP, y: y + 60, w: COL_W, h: 30, size: 20, lines: [{ text: 'Option 2.1' + (p.persona ? ', ' + p.persona.toLowerCase() : ''), bold: true }] }))
            var top = y + 100
            return shot(p.current, 0, top, 'No equivalent in the current service').then(function (h1) {
              return shot(p.proposed, COL_W + GAP, top, 'No equivalent in Option 2.1').then(function (h2) {
                y = top + Math.max(h1, h2) + 150
              })
            })
          })
        })
      })
      function shot (src, x, top, emptyText) {
        if (!src) {
          widgets.push(M.shape({ id: nid(), order: n, now: now, x: x, y: top, w: COL_W, h: 360, bg: '#f3f2f1', border: '#b1b4b6', thick: 2 }))
          widgets.push(M.text({ id: nid(), order: n, now: now, x: x + 40, y: top + 150, w: COL_W - 80, h: 60, size: 24, align: 'center', lines: [{ text: emptyText }] }))
          return Promise.resolve(360)
        }
        return M.decodeImage(src, 0).then(function (img) {
          // The whole screenshot, full height, as JPEG: PNG data for a whole
          // page of screenshots is too big to paste.
          var frameH = Math.round(COL_W * img.naturalHeight / img.naturalWidth)
          var w = Math.min(MAX_SHOT_WIDTH, img.naturalWidth)
          var h = Math.round(img.naturalHeight * w / img.naturalWidth)
          var scale = Math.min(1, Math.sqrt(MAX_SHOT_PIXELS / (w * h)))
          w = Math.round(w * scale); h = Math.round(h * scale)
          var c = document.createElement('canvas')
          c.width = w; c.height = h
          var ctx = c.getContext('2d')
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
          ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, 0, w, h)
          var image = { uri: c.toDataURL('image/jpeg', 0.9), w: w, h: h }
          c.width = 0; c.height = 0
          widgets.push(M.photo({ id: nid(), order: n, now: now, x: x, y: top, w: COL_W, h: frameH, image: image }))
          return frameH
        })
      }
      return queue.then(function () { return M.clipboardHtml(M.inArea(widgets, now)) })
    }

    document.querySelectorAll('[data-mural-pair]').forEach(function (btn) {
      var pair = null
      MODEL.forEach(function (s) { s.pairs.forEach(function (p) { if (p.id === btn.getAttribute('data-mural-pair')) pair = p }) })
      var cached = null
      M.wireButton(btn, function () { return cached || (cached = buildRows([{ pairs: [pair] }])) }, pair.title)
    })
    var all = document.querySelector('[data-mural-all]')
    var cachedAll = null
    M.wireButton(all, function () { return cachedAll || (cachedAll = buildRows(MODEL)) }, ${JSON.stringify(model.heading)})
  })()
  </script>
</body>
</html>
`

fs.writeFileSync(outPath, html)
console.log('Wrote ' + outPath + ': ' + pairCount + ' pairs, ' + noCurrent + ' with no current-service equivalent')
