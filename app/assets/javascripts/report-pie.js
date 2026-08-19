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
//     [data-report-pie-data]              <script type="application/json">
//                                         [{ key, count }] — a key and a count
//                                         is all the drawing needs; the name
//                                         and the share are read out of the
//                                         legend, so there is one source of
//                                         each figure on the page
//     [data-segment-item="<key>"]         one legend row per segment
//       .v3-report-donut-legend__count    that segment's count, as text
//       .v3-report-donut-legend__percent  that segment's share, as text
//
// PROGRESSIVE ENHANCEMENT. The chart is the only thing this file produces.
// Every figure in it is already on the page as text — in the legend beside it
// and in the visually hidden data table beneath it — both rendered by the
// server. Without JavaScript, or without d3, the reader loses a picture and no
// information. That is also why the SVG is aria-hidden: a screen reader gets
// the table, and reading the same numbers twice helps nobody.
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
  var OUTER_RADIUS = 88
  var INNER_RADIUS = 64
  // How far the highlighted arc grows. Outwards only — growing inwards would
  // crowd the figure in the middle.
  var HOVER_RADIUS = 94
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
      class: 'v3-report-pie__svg',
      viewBox: '0 0 ' + VIEWBOX + ' ' + VIEWBOX,
      'aria-hidden': 'true',
      focusable: 'false'
    })

    var group = el('g', { transform: 'translate(' + CENTRE + ',' + CENTRE + ')' })
    svg.appendChild(group)

    // One arc generator, asked for a different outer radius each time it is
    // called. That is what makes the highlight a tween rather than a swap.
    var arc = window.d3.arc().innerRadius(INNER_RADIUS)

    var paths = arcs.map(function (datum) {
      var path = el('path', {
        class: 'v3-report-pie__slice v3-report-pie__slice--' + datum.data.key,
        'data-segment': datum.data.key,
        d: arc.outerRadius(OUTER_RADIUS)(datum)
      })
      group.appendChild(path)
      return { path: path, datum: datum, radius: OUTER_RADIUS }
    })

    // The figure in the middle, named. Each ring has its own whole, so an
    // unnamed number here would be ambiguous between them. Both lines are
    // swapped for the highlighted figure and put back on the way out.
    var restNumber = mount.getAttribute('data-centre-number') || ''
    var restLabel = mount.getAttribute('data-centre-label') || ''

    var centreNumber = el('text', {
      class: 'v3-report-pie__centre-number',
      x: CENTRE, y: CENTRE - 4, 'text-anchor': 'middle'
    })
    centreNumber.textContent = restNumber

    var centreLabel = el('text', {
      class: 'v3-report-pie__centre-label',
      x: CENTRE, y: CENTRE + 20, 'text-anchor': 'middle'
    })
    centreLabel.textContent = restLabel

    svg.appendChild(centreNumber)
    svg.appendChild(centreLabel)
    mount.appendChild(svg)

    // ----------------------------------------
    // Highlight
    // ----------------------------------------
    // Enhancement only. It states nothing the legend does not already state in
    // text, so losing it costs no information.

    var frame = null

    function draw (targets) {
      paths.forEach(function (entry, index) {
        entry.radius = targets[index]
        entry.path.setAttribute('d', arc.outerRadius(entry.radius)(entry.datum))
      })
    }

    function tweenTo (targets) {
      if (frame) window.cancelAnimationFrame(frame)
      if (reducedMotion) return draw(targets)

      var from = paths.map(function (entry) { return entry.radius })
      var start = null

      var step = function (now) {
        if (start === null) start = now
        var progress = Math.min((now - start) / TWEEN_MS, 1)
        // Ease out, so the arc settles rather than stopping dead.
        var eased = 1 - Math.pow(1 - progress, 3)
        draw(from.map(function (value, index) {
          return value + (targets[index] - value) * eased
        }))
        if (progress < 1) frame = window.requestAnimationFrame(step)
      }

      frame = window.requestAnimationFrame(step)
    }

    var legendEls = root.querySelectorAll('[data-segment-item]')

    // The count and the percentage are read out of the legend rather than
    // repeated in a data attribute — one source on the page, so the chart and
    // the legend cannot drift apart.
    function textIn (item, className) {
      var node = item.querySelector('.' + className)
      return node ? node.textContent.trim() : ''
    }

    function highlight (key) {
      tweenTo(paths.map(function (entry) {
        return entry.path.getAttribute('data-segment') === key ? HOVER_RADIUS : OUTER_RADIUS
      }))

      legendEls.forEach(function (item) {
        var isMatch = item.getAttribute('data-segment-item') === key
        item.classList.toggle('v3-report-donut-legend__item--muted', !isMatch)
        if (!isMatch) return
        centreNumber.textContent = textIn(item, 'v3-report-donut-legend__count')
        centreLabel.textContent = textIn(item, 'v3-report-donut-legend__percent')
      })
    }

    function clear () {
      tweenTo(paths.map(function () { return OUTER_RADIUS }))
      legendEls.forEach(function (item) {
        item.classList.remove('v3-report-donut-legend__item--muted')
      })
      centreNumber.textContent = restNumber
      centreLabel.textContent = restLabel
    }

    paths.forEach(function (entry) {
      var key = entry.path.getAttribute('data-segment')
      entry.path.addEventListener('mouseenter', function () { highlight(key) })
      entry.path.addEventListener('mouseleave', clear)
    })

    legendEls.forEach(function (item) {
      var key = item.getAttribute('data-segment-item')
      item.addEventListener('mouseenter', function () { highlight(key) })
      item.addEventListener('mouseleave', clear)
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
