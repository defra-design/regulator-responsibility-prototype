//
// Report pie/doughnut charts, drawn with d3-shape.
//
// The shared drawing for every ring on a report page. It replaces geometry
// that used to be worked out on the server and handed to the template as
// stroke-dasharray strings — one hand-rolled chart library, which every new
// chart would have had to extend. d3.pie() turns a list of counts into start
// and end angles; d3.arc() turns each of those into an SVG path. Nothing else
// on the page changes.
//
// Loaded only by the pages that draw a chart, after d3-path and d3-shape:
//
//   <script src="/public/javascripts/vendor/d3-path.min.js"></script>
//   <script src="/public/javascripts/vendor/d3-shape.min.js"></script>
//   <script src="/public/javascripts/report-pie.js"></script>
//
// Markup contract — see report-pie.njk, which is the only thing that writes it:
//
//   [data-module="app-report-pie"]        the root, one per chart
//     [data-report-pie]                   empty box the SVG is drawn into
//     [data-donut-number]                 the figure in the hole, as text
//     [data-donut-label]                  what that figure is, as text
//     [data-report-pie-data]              <script type="application/json">
//                                         [{ key, count }] — a key and a count
//                                         is all the drawing needs; the name
//                                         and the share are read out of the
//                                         legend, so there is one source of
//                                         each figure on the page
//     [data-segment-item="<key>"]         the status cell of one segment's row
//                                         in the figures table; its <tr> is
//                                         what gets highlighted, and the
//                                         count and share are read out of the
//                                         two cells beside it
//
// PROGRESSIVE ENHANCEMENT. The chart is the only thing this file produces.
// Every figure in it is already on the page as text — the figure in the hole,
// the legend beside it and the visually hidden data table beneath it are all
// rendered by the server. Without JavaScript, or without d3, the reader loses
// a picture and no information. That is also why the SVG is aria-hidden: a
// screen reader gets the table, and reading the same numbers twice helps
// nobody.
//
// NO TYPE HERE, AND NONE IN THE SVG. The figure in the hole is real HTML
// carrying GOV.UK Design System classes, sitting over the chart. This file
// only swaps its text.
//
// TRUE PROPORTIONS. Every arc is drawn at its exact share of the whole, with
// no minimum. The seam between two arcs is a stroke in the page colour, which
// straddles the boundary rather than eating into either side, so a small
// segment keeps its full length. A segment below about 1% would be thinner
// than that seam and effectively invisible — the legend and the table still
// carry it, but if the data ever sits that low the chart needs revisiting.
//

;(function () {
  'use strict'

  // The SVG's own coordinate space. Matches the ring this replaced, so the two
  // drawings sit at the same weight on the page and can be compared directly:
  // outer 88 and inner 64 make a hole 128 across, 64% of the chart.
  var VIEWBOX = 200
  var CENTRE = VIEWBOX / 2

  // The ring at rest and the ring under the pointer, as inner and outer radii.
  //
  // The highlighted arc grows outwards. Outwards only, so it does not crowd the
  // figure in the middle, and the angle never changes, so the arc still states
  // the same share of the whole. Its fill does not change — a thin keyline in a
  // darker shade of that fill is the rest of the highlight, and that is in the
  // SCSS.
  var REST = { inner: 64, outer: 88 }
  var HOVER = { inner: 64, outer: 97 }
  var TWEEN_MS = 120

  var SVG_NS = 'http://www.w3.org/2000/svg'

  function el (name, attrs) {
    var node = document.createElementNS(SVG_NS, name)
    Object.keys(attrs || {}).forEach(function (key) {
      node.setAttribute(key, attrs[key])
    })
    return node
  }

  var reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  function init (root) {
    var mount = root.querySelector('[data-report-pie]')
    var dataEl = root.querySelector('[data-report-pie-data]')
    if (!mount || !dataEl) return

    var segments
    try {
      segments = JSON.parse(dataEl.textContent)
    } catch (error) {
      return
    }

    // A zero-count segment has no arc to draw. It stays in the legend and the
    // table, where it reads as a real "none of these", but an arc of zero
    // length would render as a stray seam.
    var drawn = segments.filter(function (segment) { return segment.count > 0 })
    if (!drawn.length) return

    // sort(null) keeps the order the server set. The ring reads in the same
    // order as the legend beside it, and the order carries meaning — met, then
    // not met, then never arrived — which d3's default descending-value sort
    // would throw away.
    var layout = window.d3.pie()
      .sort(null)
      .value(function (segment) { return segment.count })

    var arcs = layout(drawn)

    var svg = el('svg', {
      class: 'app-report-pie__svg',
      viewBox: '0 0 ' + VIEWBOX + ' ' + VIEWBOX,
      'aria-hidden': 'true',
      focusable: 'false'
    })

    var group = el('g', { transform: 'translate(' + CENTRE + ',' + CENTRE + ')' })
    svg.appendChild(group)

    // One arc generator, asked for different radii each time it is called.
    // That is what makes the highlight a tween rather than a swap.
    var arc = window.d3.arc()

    var shape = function (datum, radii) {
      return arc.innerRadius(radii.inner).outerRadius(radii.outer)(datum)
    }

    var paths = arcs.map(function (datum) {
      var path = el('path', {
        class: 'app-report-pie__slice app-report-pie__slice--' + datum.data.key,
        'data-segment': datum.data.key,
        d: shape(datum, REST)
      })
      group.appendChild(path)
      return { path: path, datum: datum, radii: { inner: REST.inner, outer: REST.outer } }
    })

    mount.appendChild(svg)

    // The figure in the hole. Rendered by the server and sitting over the
    // chart as real HTML, so this only ever swaps its text — for the
    // highlighted figure on the way in, and back again on the way out.
    var centreNumber = root.querySelector('[data-donut-number]')
    var centreLabel = root.querySelector('[data-donut-label]')
    var restNumber = centreNumber ? centreNumber.textContent : ''
    var restLabel = centreLabel ? centreLabel.textContent : ''

    // ----------------------------------------
    // Highlight
    // ----------------------------------------
    // Enhancement only. It states nothing the legend does not already state in
    // text, so losing it costs no information.

    var frame = null
    // Which segment is highlighted, so highlight() and clear() can each be
    // asked for a state they are already in and do nothing. Without it, moving
    // the active arc in the DOM (below) can re-run the browser's hit test and
    // bounce the pointer straight back through mouseleave and mouseenter.
    var currentKey = null

    function draw (targets) {
      paths.forEach(function (entry, index) {
        entry.radii = targets[index]
        entry.path.setAttribute('d', shape(entry.datum, entry.radii))
      })
    }

    function tweenTo (targets) {
      if (frame) window.cancelAnimationFrame(frame)
      if (reducedMotion) return draw(targets)

      var from = paths.map(function (entry) {
        return { inner: entry.radii.inner, outer: entry.radii.outer }
      })
      var start = null

      var step = function (now) {
        if (start === null) start = now
        var progress = Math.min((now - start) / TWEEN_MS, 1)
        // Ease out, so the arc settles rather than stopping dead.
        var eased = 1 - Math.pow(1 - progress, 3)
        draw(from.map(function (radii, index) {
          return {
            inner: radii.inner + (targets[index].inner - radii.inner) * eased,
            outer: radii.outer + (targets[index].outer - radii.outer) * eased
          }
        }))
        if (progress < 1) frame = window.requestAnimationFrame(step)
      }

      frame = window.requestAnimationFrame(step)
    }

    // One entry per segment row: the cell that carries the key and the tab
    // stop, and the row it sits in, which is what the highlight fills.
    var rows = [].map.call(root.querySelectorAll('[data-segment-item]'), function (cell) {
      return { key: cell.getAttribute('data-segment-item'), cell: cell, row: cell.closest('tr') }
    })

    // The count and the percentage are read out of the row's own cells rather
    // than repeated in a data attribute — one source on the page, so the chart
    // and the table cannot drift apart.
    function cellText (row, index) {
      var cells = row ? row.querySelectorAll('.govuk-table__cell') : []
      return cells[index] ? cells[index].textContent.trim() : ''
    }

    function highlight (key) {
      if (currentKey === key) return
      currentKey = key

      tweenTo(paths.map(function (entry) {
        return entry.path.getAttribute('data-segment') === key ? HOVER : REST
      }))

      // The keyline is a class, so what it looks like stays in the SCSS with
      // the palette rather than being worked out here.
      paths.forEach(function (entry) {
        entry.path.classList.toggle('app-report-pie__slice--active',
          entry.path.getAttribute('data-segment') === key)
      })

      // Painted last, so it is on top. SVG has no z-index — what is drawn last
      // wins — and every arc carries a seam in the page colour that straddles
      // its edges. Left where it is, the arcs after it in the ring lay their
      // white seams across the keyline and broke it. Moved to the end of the
      // group, nothing is painted over it.
      var active = paths.filter(function (entry) {
        return entry.path.getAttribute('data-segment') === key
      })[0]
      if (active) group.appendChild(active.path)

      rows.forEach(function (entry) {
        var isMatch = entry.key === key
        // Filled, not faded. Every other row stays at full contrast.
        if (entry.row) entry.row.classList.toggle('app-report-chart-table__row--active', isMatch)
        if (!isMatch) return
        if (centreNumber) centreNumber.textContent = cellText(entry.row, 0)
        if (centreLabel) centreLabel.textContent = cellText(entry.row, 1)
      })
    }

    function clear () {
      if (currentKey === null) return
      currentKey = null

      tweenTo(paths.map(function () { return REST }))
      paths.forEach(function (entry) {
        entry.path.classList.remove('app-report-pie__slice--active')
      })

      // Back into ring order, so the next arc lifted is lifted off a ring that
      // looks exactly as it did to begin with.
      paths.forEach(function (entry) { group.appendChild(entry.path) })
      rows.forEach(function (entry) {
        if (entry.row) entry.row.classList.remove('app-report-chart-table__row--active')
      })
      if (centreNumber) centreNumber.textContent = restNumber
      if (centreLabel) centreLabel.textContent = restLabel
    }

    paths.forEach(function (entry) {
      var key = entry.path.getAttribute('data-segment')
      entry.path.addEventListener('mouseenter', function () { highlight(key) })
      entry.path.addEventListener('mouseleave', clear)
    })

    // Both directions, and by keyboard as well as by pointer: the status cell
    // is a tab stop, so focus lights the same row and the same arc.
    rows.forEach(function (entry) {
      var target = entry.row || entry.cell
      target.addEventListener('mouseenter', function () { highlight(entry.key) })
      target.addEventListener('mouseleave', clear)
      entry.cell.addEventListener('focus', function () { highlight(entry.key) })
      entry.cell.addEventListener('blur', clear)
    })
  }

  function start () {
    // d3-shape is loaded from app/assets/javascripts/vendor/. If it is not
    // there the page keeps its legend and its data table and simply has no
    // picture, which is the same state a reader without JavaScript gets.
    if (!window.d3 || !window.d3.pie) return
    // Every chart on the page is wired independently — the report draws two,
    // and highlighting one must not disturb the other.
    document.querySelectorAll('[data-module="app-report-pie"]').forEach(init)
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start)
  } else {
    start()
  }
})()
