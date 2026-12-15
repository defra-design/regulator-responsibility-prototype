// Add a "Copy to Mural" button to an audit page, or refresh it.
// Usage: node add-mural-button.js <audit page .html>
// Puts the button under the H1 and inlines the shared export client plus a
// reader that turns the page's tables into Mural objects: per table its
// caption, then one card per row (the row's words above its screenshot).
// Re-running replaces what an earlier run added, between the mural markers.
const fs = require('fs')
const path = require('path')

const file = process.argv[2]
if (!file) { console.error('Usage: node add-mural-button.js <audit page .html>'); process.exit(1) }
let html = fs.readFileSync(file, 'utf8')
const client = fs.readFileSync(path.join(__dirname, '..', '_shared', 'doc-export-client.js'), 'utf8')

const BUTTON = '<!-- mural-button -->\n          <button type="button" class="govuk-button govuk-button--secondary" data-mural-all>Copy to Mural</button>\n'

const SR_TOGGLE = '          <!-- sr-toggle -->\n          <div class="govuk-form-group" data-sr-toggle hidden>\n            <div class="govuk-checkboxes govuk-checkboxes--small">\n              <div class="govuk-checkboxes__item">\n                <input class="govuk-checkboxes__input" id="show-sr-text" type="checkbox">\n                <label class="govuk-label govuk-checkboxes__label" for="show-sr-text">Show screen reader text</label>\n              </div>\n            </div>\n          </div>\n'

// Runs in the browser. Kept as a function so it is written out as code.
function reader () {
  var M = window.DocExport.mural
  var CARD_W = 640
  var GAP = 80
  var PER_ROW = 4
  var NO_SHOT_H = 200
  // Screenshots are 1280px wide; very tall ones are sent a little smaller, never cropped.
  var MAX_SHOT_PIXELS = 1280 * 12000

  function build () {
    var now = Date.now()
    var widgets = []
    var n = 0
    function nid () { n++; return 'audit-' + now + '-' + n }
    var rowW = PER_ROW * CARD_W + (PER_ROW - 1) * GAP
    var y = 0
    var h1 = document.querySelector('main h1')
    widgets.push(M.text({ id: nid(), order: n, now: now, x: 0, y: y, w: rowW, h: 90, size: 64, lines: [{ text: h1.textContent.trim(), bold: true }] }))
    y += 160
    var queue = Promise.resolve()
    document.querySelectorAll('main table').forEach(function (table) {
      var caption = table.querySelector('caption')
      var rows = Array.prototype.slice.call(table.querySelectorAll('tbody tr'))
      queue = queue.then(function () {
        widgets.push(M.text({ id: nid(), order: n, now: now, x: 0, y: y, w: rowW, h: 60, size: 40, lines: [{ text: caption ? caption.textContent.trim() : '', bold: true }] }))
        y += 100
      })
      for (var i = 0; i < rows.length; i += PER_ROW) {
        (function (chunk) {
          queue = queue.then(function () {
            var tallest = 0
            return chunk.reduce(function (p, tr, col) {
              return p.then(function () {
                var x = col * (CARD_W + GAP)
                var cells = Array.prototype.slice.call(tr.children)
                // A screenshot cell's own words (a feature flag note) come too; an image has no text.
                var words = cells.map(function (td) { return td.textContent.replace(/\s+/g, ' ').trim() }).filter(Boolean)
                var lines = words.map(function (t, k) { return { text: t, bold: k === 0 } })
                var textH = 40 + 30 * lines.length
                widgets.push(M.text({ id: nid(), order: n, now: now, x: x, y: y, w: CARD_W, h: textH, size: 20, lines: lines }))
                var img = tr.querySelector('img')
                if (!img) { tallest = Math.max(tallest, textH); return }
                return M.decodeImage(img.getAttribute('src'), 0).then(function (im) {
                  var frameH = Math.round(CARD_W * im.naturalHeight / im.naturalWidth)
                  var scale = Math.min(1, Math.sqrt(MAX_SHOT_PIXELS / (im.naturalWidth * im.naturalHeight)))
                  var w = Math.round(im.naturalWidth * scale); var h = Math.round(im.naturalHeight * scale)
                  var c = document.createElement('canvas')
                  c.width = w; c.height = h
                  var ctx = c.getContext('2d')
                  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h)
                  ctx.drawImage(im, 0, 0, w, h)
                  // JPEG: PNG data for a whole page of screenshots is too big to paste.
                  var image = { uri: c.toDataURL('image/jpeg', 0.85), w: w, h: h }
                  c.width = 0; c.height = 0
                  widgets.push(M.photo({ id: nid(), order: n, now: now, x: x, y: y + textH + 10, w: CARD_W, h: frameH, image: image }))
                  tallest = Math.max(tallest, textH + 10 + frameH)
                })
              })
            }, Promise.resolve()).then(function () { y += (tallest || NO_SHOT_H) + GAP })
          })
        })(rows.slice(i, i + PER_ROW))
      }
      queue = queue.then(function () { y += 80 })
    })
    return queue.then(function () { return M.clipboardHtml(M.inArea(widgets, now)) })
  }

  var btn = document.querySelector('[data-mural-all]')
  var cached = null
  M.wireButton(btn, function () { return cached || (cached = build()) }, document.querySelector('main h1').textContent.trim())

  // "Show screen reader text" swaps each screenshot for its <id>--sr.png twin.
  var srBox = document.getElementById('show-sr-text')
  if (srBox) {
    srBox.closest('[data-sr-toggle]').hidden = false
    srBox.addEventListener('change', function () {
      cached = null
      document.querySelectorAll('main td a > img').forEach(function (img) {
        var src = img.getAttribute('src').replace(/--sr\.png$/, '.png')
        var plain = src
        if (srBox.checked) src = src.replace(/\.png$/, '--sr.png')
        // A state with no --sr shot yet keeps its plain screenshot.
        img.onerror = function () { img.onerror = null; img.setAttribute('src', plain); img.parentNode.setAttribute('href', plain) }
        img.setAttribute('src', src)
        img.parentNode.setAttribute('href', src)
      })
    })
  }
}

const SCRIPT = '<!-- mural:start -->\n  <script>\n' + client + '\n  </script>\n  <script>\n  (' + reader.toString() + ')()\n  </script>\n  <!-- mural:end -->\n'

html = html.replace(/<!-- mural:start -->[\s\S]*?<!-- mural:end -->\n/, '')
if (!html.includes('<!-- mural-button -->')) {
  html = html.replace(/(<h1 class="govuk-heading-xl">[^<]*<\/h1>\n)/, '$1          ' + BUTTON)
  if (!html.includes('<!-- mural-button -->')) { console.error('No H1 found to put the button under'); process.exit(1) }
}
// The screen reader toggle, only once capture.js has made the --sr shots.
const hasSr = [...html.matchAll(/<img src="\/public\/images\/([^"]+)\.png"/g)].some(m => fs.existsSync(path.join(__dirname, '..', '..', '..', 'app', 'assets', 'images', m[1] + '--sr.png')))
if (hasSr && !html.includes('<!-- sr-toggle -->')) html = html.replace(BUTTON, BUTTON + SR_TOGGLE)
html = html.replace('</body>', SCRIPT + '</body>')
fs.writeFileSync(file, html)
console.log('Copy to Mural added to ' + file)
