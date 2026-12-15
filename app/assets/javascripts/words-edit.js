// Edit mode (app/lib/words-edit.js): outline every piece of wording that comes
// from a words file, and open a panel to change it. Loaded only in edit mode,
// on this computer.
(function () {
  var dataEl = document.getElementById('app-words-edit-data')
  var panel = document.getElementById('app-words-edit-panel')
  if (!dataEl || !panel) return
  var words = JSON.parse(dataEl.textContent)
  // The invisible marks round each value: START, the id in binary, SEP, the
  // words, END (app/lib/page-content.js)
  var START = '⁣'
  var SEP = '⁢'
  var END = '⁤'
  var ZERO = '​'
  var ONE = '‌'
  var MARKS = /[⁢⁣⁤​‌]+/g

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
  pieces.forEach(function (p) {
    if (!words[p.id] || p.range.collapsed) return
    var span = document.createElement('span')
    span.className = 'app-words-edit'
    span.setAttribute('data-words-id', p.id)
    span.tabIndex = 0
    try {
      p.range.surroundContents(span)
    } catch (e) {
      var el = p.range.commonAncestorContainer
      if (el.nodeType === 3) el = el.parentNode
      el.classList.add('app-words-edit')
      if (!el.hasAttribute('data-words-id')) el.setAttribute('data-words-id', p.id)
    }
  })

  // 4. The panel
  var form = panel.querySelector('[data-words-form]')
  var textarea = panel.querySelector('textarea')
  var error = panel.querySelector('#app-words-edit-error')
  var group = panel.querySelector('[data-words-group]')
  var current = null
  var returnFocus = null

  function showError (show) {
    error.hidden = !show
    group.classList.toggle('govuk-form-group--error', show)
    textarea.classList.toggle('govuk-textarea--error', show)
    if (show) textarea.setAttribute('aria-describedby', error.id)
    else textarea.removeAttribute('aria-describedby')
  }

  function openPanel (el) {
    current = words[el.getAttribute('data-words-id')]
    returnFocus = el
    panel.querySelector('[data-words-file]').textContent = 'app/views/' + current.file
    panel.querySelector('[data-words-key]').textContent = current.keys.join('.')
    var list = panel.querySelector('[data-words-pages]')
    list.innerHTML = ''
    // Other pages only: this page is the one being edited
    var others = current.usedOn.filter(function (page) { return page !== window.location.pathname })
    panel.querySelector('[data-words-others]').hidden = !others.length
    others.forEach(function (page) {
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
    // A label passes its click on to its radio or checkbox: never words
    if (e.target.matches && e.target.matches('input')) return null
    var el = e.target.closest && e.target.closest('[data-words-id]')
    if (el || !e.clientX) return el
    return document.elementsFromPoint(e.clientX, e.clientY).map(function (n) { return n.closest('[data-words-id]') }).filter(Boolean)[0] || null
  }
  document.addEventListener('click', function (e) {
    var el = wordsAt(e)
    if (!el || panel.contains(el) || panel.contains(e.target)) return
    // A second click on the same words in a button, link or label uses it as
    // normal, so a form can still be sent to reach its error messages
    if (!panel.hidden && el === returnFocus && el.closest('a, button, label, summary')) {
      panel.hidden = true
      return
    }
    e.preventDefault()
    e.stopPropagation()
    openPanel(el)
  }, true)
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !panel.hidden) return closePanel()
    if (e.key === 'Enter' && e.target.matches && e.target.matches('span[data-words-id]')) {
      e.preventDefault()
      openPanel(e.target)
    }
  }, true)
  panel.querySelector('[data-words-cancel]').addEventListener('click', closePanel)

  form.addEventListener('submit', function (e) {
    e.preventDefault()
    fetch('/words-edit/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ 'words-edit-name': current.name, 'words-edit-keys': JSON.stringify(current.keys), 'words-edit-words': textarea.value })
    }).then(function (res) {
      if (res.ok) return window.location.reload()
      return res.json().then(function (body) { console.warn('Words not saved:', body.error) }).catch(function () {}).then(function () { showError(true) })
    }).catch(function () { showError(true) })
  })
})()
