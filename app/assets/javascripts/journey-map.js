// Behaviour shared by every journey map in app/docs/caseworking/flows/.
// Loaded by the hand-written direct-registration map and by every map that
// scripts/generate-journey-maps.js emits, so there is one copy to fix.
//
// Two features:
//   1. Pin the header block to the top of the page while the map is in view.
//   2. Copy the map into Mural as native, editable widgets.
//
// Both are progressive enhancement: without JS the map still reads fine, the
// headers just scroll away and there is no Mural button.
;(function () {
  'use strict'

  var grid = document.querySelector('.jm-grid')
  if (!grid) return

  // ------------------------------------------------------------------
  // 1. Pin the phase + stage header block to the page
  // ------------------------------------------------------------------
  // CSS sticky can't do this: .jm-scroll scrolls horizontally, so per spec its
  // overflow-y computes from visible to auto, making it the nearest scrollport
  // on both axes — top: 0 would resolve against it, not the viewport. And with
  // no height cap it has no vertical scroll range, so a sticky header would
  // never move. Capping the height would bring back the nested scrollbar we
  // deliberately removed, so translate the header instead.
  ;(function pinHeader () {
    var heads = grid.querySelectorAll('.jm-corner, .jm-phase-head, .jm-stage-head')
    if (!heads.length) return

    var headH = 0
    function measure () {
      var phase = grid.querySelector('.jm-phase-head')
      var stage = grid.querySelector('.jm-stage-head')
      headH = (phase ? phase.offsetHeight : 0) + (stage ? stage.offsetHeight : 0)
    }

    var ticking = false
    function update () {
      ticking = false
      var r = grid.getBoundingClientRect()
      // Clamp so the block never slides past the foot of the grid
      var y = r.top < 0 ? Math.max(0, Math.min(-r.top, r.height - headH)) : 0
      for (var i = 0; i < heads.length; i++) {
        heads[i].style.transform = y ? 'translateY(' + y + 'px)' : ''
      }
    }
    function onScroll () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(update) }
    }

    measure()
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', function () { measure(); update() })
  })()

  // ------------------------------------------------------------------
  // 2. Copy to Mural
  // ------------------------------------------------------------------
  // Writes Mural's own clipboard format, reverse-engineered 9 Jul 2026 for the
  // userflow diagrams by copying a selection out of Mural and inspecting the
  // clipboard with app/assets/clipboard-inspector.html: Mural pastes by reading
  // text/html containing <murally hiddenContent="mly://<base64 widget JSON>">.
  // Only murally.widget.TextWidget is used here — it is the type already proven
  // to paste as editable text. See .claude/skills/userflow-diagram/SKILL.md.
  //
  // Rather than re-deriving the layout, every widget is positioned from the
  // rendered geometry of the cell it came from, so what pastes matches what is
  // on screen — including phase bands and cross-cutting spans — and can never
  // drift from the map.
  var btn = document.querySelector('[data-copy-mural]')
  if (!btn || !navigator.clipboard || !window.ClipboardItem) {
    if (btn) btn.hidden = true
    return
  }

  var MURAL_SCALE = 2 // CSS px -> Mural board px
  // Provenance constants a real Mural copy carries; proven to paste. Not
  // secrets — muralId and canvasLink appear in every board URL.
  var MURAL_OWNER = 'uc5ab6691c4958a0886fb5970'
  var MURAL_SOURCE_ID = 'coredefra2548.1782737732912'
  var MURAL_SOURCE_LINK = 'https://app.mural.co/t/coredefra2548/m/coredefra2548/1782737732912/23b26e2d7b17617f5d6b3601d2e054cd1263e0a1'

  // Lane background -> the sticky colour, so a pasted card still reads as
  // frontstage/backstage/pain/opportunity/gap once it is loose on a board.
  var LANE_FILL = {
    'jm-lane--frontstage': '235,244,250',
    'jm-lane--backstage': '243,242,241',
    'jm-lane--pain': '251,236,235',
    'jm-lane--opportunity': '233,244,238',
    'jm-lane--gap': '253,243,232'
  }

  function esc (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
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

  // opts: { fill, size }
  function textWidget (now, id, order, rect, origin, lines, opts) {
    var p = baseProps(now)
    p.fontFamily = 'proxima-nova'
    p.textAlign = 'left'
    p.fontSize = opts.size || 24
    p.backgroundColor = 'rgba(' + (opts.fill || '255,255,255') + ',1)'
    // textType is load-bearing and unforgiving. Verified by pasting
    // /public/journey-map-mural-test.html into a live board (15 Jul 2026):
    //   'stickyNote' — renders the <html v="1"> markup, honours an opaque
    //                  backgroundColor, and honours arbitrary width. Use this.
    //   'realNote'   — pastes, but prints the raw <html…> markup as literal
    //                  text: its `text` is a plain string, not markup.
    //   'text'       — invented; the widget never arrives at all.
    // Don't change it without re-running that test page against a real board.
    p.textType = 'stickyNote'
    p.bold = false; p.italic = false; p.strike = false; p.underline = false
    p.lastContentEdited = now
    p.lastContentEditedBy = MURAL_OWNER
    p.link = null
    p.borderColor = null
    p.borderThickness = 0
    p.cornerRadius = 0; p.fixedWidth = true; p.padding = null; p.shadow = false

    var html = '<html v="1">'
    lines.forEach(function (ln, i) {
      if (!ln || !ln.text) return
      var t = esc(ln.text)
      if (ln.bold) t = '<b><span>' + t + '</span></b>'
      else t = '<span>' + t + '</span>'
      html += '<div>' + t + '</div>'
    })
    html += '</html>'
    p.text = html

    return {
      height: Math.round(rect.height * MURAL_SCALE),
      id: id, invisible: false, owner: MURAL_OWNER, rotation: 0,
      stackingOrder: order, type: 'murally.widget.TextWidget',
      width: Math.round(rect.width * MURAL_SCALE),
      x: Math.round((rect.left - origin.left) * MURAL_SCALE),
      y: Math.round((rect.top - origin.top) * MURAL_SCALE),
      properties: p
    }
  }

  // The text of an element, minus its source link and provenance tags —
  // those are pulled out separately so they can sit on their own line.
  function ownText (el) {
    var clone = el.cloneNode(true)
    clone.querySelectorAll('.jm-src, .jm-tags').forEach(function (n) { n.remove() })
    return clone.textContent.replace(/\s+/g, ' ').trim()
  }

  function subText (el, sel) {
    var n = el.querySelector(sel)
    return n ? n.textContent.replace(/\s+/g, ' ').trim() : ''
  }

  function laneOf (el) {
    var cell = el.closest('.jm-cell')
    if (!cell) return null
    for (var k in LANE_FILL) {
      if (cell.classList.contains(k)) return k
    }
    return null
  }

  function buildPayload () {
    var now = Date.now()
    // Both rects shift together with the container's horizontal scroll, so the
    // delta between them is stable regardless of where the map is scrolled to.
    var origin = grid.getBoundingClientRect()
    var widgets = []
    var order = 100

    // Phase bands
    grid.querySelectorAll('.jm-phase-head').forEach(function (el, i) {
      widgets.push(textWidget(now, 'ph' + i + '-' + now, order++, el.getBoundingClientRect(), origin,
        [{ text: ownText(el), bold: true }], { fill: '29,112,184', size: 30 }))
    })

    // Stage heads — title, timing, summary
    grid.querySelectorAll('.jm-stage-head').forEach(function (el, i) {
      var h = el.querySelector('h3')
      widgets.push(textWidget(now, 'sh' + i + '-' + now, order++, el.getBoundingClientRect(), origin, [
        { text: h ? h.textContent.replace(/\s+/g, ' ').trim() : '', bold: true },
        { text: subText(el, '.jm-stage-timing') },
        { text: subText(el, '.jm-stage-summary') }
      ], { fill: '255,255,255', size: 26 }))
    })

    // Lane labels
    grid.querySelectorAll('.jm-lane-label').forEach(function (el, i) {
      var t = ownText(el)
      if (!t) return
      widgets.push(textWidget(now, 'll' + i + '-' + now, order++, el.getBoundingClientRect(), origin,
        [{ text: t, bold: true }], { fill: '255,255,255', size: 26 }))
    })

    // Every card in every lane, at its own rendered position
    grid.querySelectorAll('.jm-items > li').forEach(function (el, i) {
      var lane = laneOf(el)
      widgets.push(textWidget(now, 'c' + i + '-' + now, order++, el.getBoundingClientRect(), origin, [
        { text: ownText(el) },
        { text: subText(el, '.jm-src') },
        { text: subText(el, '.jm-tags') }
      ], { fill: lane ? LANE_FILL[lane] : '255,255,255', size: 22 }))
    })

    // Empty states carry meaning — "No action at this stage" is a finding
    grid.querySelectorAll('.jm-empty').forEach(function (el, i) {
      var lane = laneOf(el)
      widgets.push(textWidget(now, 'e' + i + '-' + now, order++, el.getBoundingClientRect(), origin,
        [{ text: ownText(el) }], { fill: lane ? LANE_FILL[lane] : '255,255,255', size: 22 }))
    })

    var payload = {
      canvasLink: MURAL_SOURCE_LINK, isAleActivated: false, isTemplate: false, labels: [],
      muralId: MURAL_SOURCE_ID, tags: [], widgets: widgets, zone: 'eu'
    }
    var b64 = btoa(unescape(encodeURIComponent(JSON.stringify(payload)))).replace(/=+$/, '')
    return "<meta charset='utf-8'><murally hiddenContent=\"mly://" + b64 + '"></murally>'
  }

  var original = btn.textContent
  btn.addEventListener('click', function () {
    btn.textContent = 'Preparing…'
    try {
      var html = buildPayload()
      navigator.clipboard.write([new window.ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }),
        'text/plain': new Blob([document.title + ' — paste into Mural'], { type: 'text/plain' })
      })]).then(function () {
        btn.textContent = 'Copied — paste into Mural'
        setTimeout(function () { btn.textContent = original }, 4000)
      }).catch(function (err) {
        btn.textContent = 'Copy failed — click again'
        console.error('Copy to Mural failed:', err)
        setTimeout(function () { btn.textContent = original }, 4000)
      })
    } catch (err) {
      btn.textContent = 'Copy failed — click again'
      console.error('Copy to Mural failed:', err)
      setTimeout(function () { btn.textContent = original }, 4000)
    }
  })
})()
