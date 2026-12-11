// Edit mode (app/lib/content-editor.js): outline every piece of wording linked
// to a markdown file, and open a panel to change it. Put in the page only in
// edit mode, on this computer.
(function () {
  var dataEl = document.getElementById('app-content-editor-data')
  var panel = document.getElementById('app-content-editor-panel')
  if (!dataEl || !panel) return
  var data = JSON.parse(dataEl.textContent)
  var words = data.words
  // The invisible marks round each value: START, the id in binary, SEP, the
  // words, END (app/lib/content-editor.js). Escaped here, as they are invisible
  var START = '\u2063'
  var SEP = '\u2062'
  var END = '\u2064'
  var ZERO = '\u200B'
  var ONE = '\u200C'
  var MARKS = /[\u2062-\u2064\u200B\u200C]+/g

  function textNodes () {
    var out = []
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        return panel.contains(n) || n.parentNode.closest('script, style, textarea') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
      }
    })
    while (walker.nextNode()) out.push(walker.currentNode)
    return out
  }

  // 1. Each marked piece as a range, innermost first (a value filled into
  // another, such as an organisation type in a heading, sits inside it)
  var pieces = []
  var open = []
  textNodes().forEach(function (node) {
    var t = node.data
    for (var i = 0; i < t.length; i++) {
      if (t[i] === START) {
        var bits = ''
        var j = i + 1
        while (t[j] === ZERO || t[j] === ONE) { bits += t[j] === ONE ? '1' : '0'; j++ }
        if (t[j] !== SEP) continue
        open.push({ id: parseInt(bits, 2), node: node, offset: j + 1 })
        i = j
      } else if (t[i] === END && open.length) {
        var start = open.pop()
        var range = document.createRange()
        range.setStart(start.node, start.offset)
        range.setEnd(node, i)
        pieces.push({ id: start.id, range: range })
      }
    }
  })

  // 2. Take the marks out (ranges move with the text)
  textNodes().forEach(function (node) {
    var found = []
    var m
    MARKS.lastIndex = 0
    while ((m = MARKS.exec(node.data))) found.push([m.index, m[0].length])
    for (var k = found.length - 1; k >= 0; k--) node.deleteData(found[k][0], found[k][1])
  })

  // 3. Outline each piece; one holding tags across elements outlines the
  // element that holds it all
  pieces.forEach(function (p, i) {
    if (!words[p.id] || p.range.collapsed) return
    // The text below the front matter holds paragraphs and headings
    var blocks = p.range.cloneContents().querySelector('h1, h2, h3, h4, p, ul, ol, div, table')
    var span = document.createElement(blocks ? 'div' : 'span')
    span.className = 'app-content-editor-mark'
    span.setAttribute('data-words-id', p.id)
    span.tabIndex = 0
    // Wrapping a value at the end of a longer piece cuts that piece short
    var outer = pieces.slice(i + 1).filter(function (q) {
      return q.range.compareBoundaryPoints(Range.END_TO_END, p.range) === 0 && q.range.compareBoundaryPoints(Range.START_TO_START, p.range) <= 0
    })
    try {
      p.range.surroundContents(span)
      outer.forEach(function (q) { q.range.setEndAfter(span) })
    } catch (e) {
      var el = p.range.commonAncestorContainer
      if (el.nodeType === 3) el = el.parentNode
      el.classList.add('app-content-editor-mark')
      if (!el.hasAttribute('data-words-id')) el.setAttribute('data-words-id', p.id)
    }
  })

  // 4. The panel
  var form = panel.querySelector('[data-words-form]')
  var textarea = panel.querySelector('textarea')
  var error = panel.querySelector('#app-content-editor-error')
  var group = panel.querySelector('[data-words-group]')
  var returnFocus = null

  function showError (show) {
    error.hidden = !show
    group.classList.toggle('govuk-form-group--error', show)
    textarea.classList.toggle('govuk-textarea--error', show)
    if (show) textarea.setAttribute('aria-describedby', error.id)
    else textarea.removeAttribute('aria-describedby')
  }

  function openPanel (current, el) {
    returnFocus = el
    var set = function (name, value) { form.querySelector('[name="content-editor-' + name + '"]').value = value }
    set('file', current.file)
    set('keys', JSON.stringify(current.keys))
    set('was', current.words)
    panel.querySelector('[data-words-file]').textContent = current.file
    panel.querySelector('[data-words-key]').textContent = current.keys.join('.') || 'body'
    var list = panel.querySelector('[data-words-pages]')
    list.innerHTML = ''
    panel.querySelector('[data-words-others]').hidden = !current.usedOn.length
    current.usedOn.forEach(function (page) {
      var li = document.createElement('li')
      li.textContent = page
      list.appendChild(li)
    })
    textarea.value = current.words
    showError(false)
    panel.hidden = false
    panel.querySelector('h2').focus()
  }

  function closePanel () {
    panel.hidden = true
    if (returnFocus) returnFocus.focus()
  }

  // A click on outlined words opens the panel, even inside a link or button.
  // Some links lay a ::after over their words (GOV.UK tabs), so the click
  // lands on the link: then look for words under the pointer.
  function wordsAt (e) {
    var el = e.target.closest && e.target.closest('[data-words-id]')
    if (el || !e.clientX) return el
    return document.elementsFromPoint(e.clientX, e.clientY).map(function (n) { return n.closest('[data-words-id]') }).filter(Boolean)[0] || null
  }
  document.addEventListener('click', function (e) {
    var el = wordsAt(e)
    if (!el || panel.contains(el) || panel.contains(e.target)) return
    e.preventDefault()
    e.stopPropagation()
    openPanel(words[el.getAttribute('data-words-id')], el)
  }, true)
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) return closePanel()
    if (e.key === 'Enter' && e.target.matches && e.target.matches('[data-words-id]')) {
      e.preventDefault()
      openPanel(words[e.target.getAttribute('data-words-id')], e.target)
    }
  }, true)
  panel.querySelector('[data-words-cancel]').addEventListener('click', closePanel)

  // Saving loads the page again: come back to the same place on it
  var SCROLL = 'content-editor-scroll'
  form.addEventListener('submit', function () { sessionStorage.setItem(SCROLL, window.scrollY) })
  var scroll = sessionStorage.getItem(SCROLL)
  sessionStorage.removeItem(SCROLL)
  if (scroll) window.scrollTo(0, Number(scroll))

  // The last save was refused: open the panel again with what was typed. The
  // words it was based on stay the same, so saving again cannot overwrite a
  // change made to the file since.
  var failed = data.failed
  if (failed) {
    console.warn('Words not saved:', failed.reason)
    var id = Object.keys(words).filter(function (k) {
      return words[k].file === failed.file && JSON.stringify(words[k].keys) === JSON.stringify(failed.keys)
    })[0]
    openPanel({ file: failed.file, keys: failed.keys, words: failed.was, usedOn: id ? words[id].usedOn : [] }, document.querySelector('[data-words-id="' + id + '"]'))
    textarea.value = failed.words
    showError(true)
  }
})()
