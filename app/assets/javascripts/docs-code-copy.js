//
// Copy to clipboard, on every code block in the documentation library.
//
// These pages exist to be copied out of — the whole point of an implementation
// doc is that someone takes the code to another repo. Selecting a thirty-line
// block by dragging, in a box that scrolls, is the one part of that which is
// awkward, so this does it in a click.
//
// Loaded from includes/defra-chrome/docs-footer.njk, which is the single
// definition of the bottom of a docs page and is rendered both ways a docs page
// is built: through layouts/main.njk for the Markdown docs, and spliced in by
// lib/docs-chrome.js for the hand-authored .html artefacts. One script tag,
// every docs page, nothing to keep in step. See the note in that file.
//
// PROGRESSIVE ENHANCEMENT. No button is added at all unless the Clipboard API
// is there to back it — a button that does nothing is worse than no button,
// and without one the code is still selectable text. The API needs a secure
// context, which localhost is and https is; plain http over the network is not.
//
// TWO PLACEMENTS, ONE BUTTON. A hand-authored block carries a grey label bar
// (.x-code__bar) naming the language, and the button belongs in it, on the
// right, the way the example frames put "Open in new tab" there. A Markdown
// block has no bar, so the button sits over the top-right corner of the code
// instead.
//

;(function () {
  'use strict'

  // Nothing is added if there is nothing to add it for.
  if (!navigator.clipboard || !navigator.clipboard.writeText) return

  var COPY = 'Copy'
  var DONE = 'Copied'
  var FAILED = 'Press Ctrl+C to copy'
  var RESET_MS = 2000

  function build (label) {
    var button = document.createElement('button')
    button.type = 'button'
    button.className = 'govuk-button govuk-button--secondary x-copy'
    // data-module is deliberately NOT set: govuk-frontend's Button module only
    // adds the space-bar behaviour a link needs to act as a button, and this is
    // already a real <button>.
    button.textContent = COPY

    // The blocks on a page are not distinguishable by "Copy" alone, so the bar's
    // own label — "SCSS — _defra-internal.scss" — names this one.
    button.setAttribute('aria-label', label ? COPY + ' code: ' + label : COPY + ' code')

    // Announces the result. The button's own text changes too, but a change of
    // label on the control you just pressed is not reliably read out.
    var status = document.createElement('span')
    status.className = 'govuk-visually-hidden'
    status.setAttribute('role', 'status')

    return { button: button, status: status }
  }

  function wire (button, status, source) {
    var timer = null

    button.addEventListener('click', function () {
      navigator.clipboard.writeText(source.textContent).then(function () {
        settle(DONE)
      }, function () {
        // Denied by permissions policy, or the document is not focused. Say what
        // to do instead rather than failing silently.
        settle(FAILED)
      })
    })

    function settle (message) {
      button.textContent = message
      status.textContent = message
      // Held while the pointer is still on the button, so moving away and back
      // does not leave "Copied" on a button that no longer just copied.
      if (timer) window.clearTimeout(timer)
      timer = window.setTimeout(function () {
        button.textContent = COPY
        status.textContent = ''
      }, RESET_MS)
    }
  }

  function enhance (pre) {
    var code = pre.querySelector('code')
    if (!code) return

    // The label bar of a hand-authored block, if this is one. .x-code is the
    // wrapper; the bar is its first child.
    var block = pre.closest('.x-code')
    var bar = block ? block.querySelector('.x-code__bar') : null

    var parts = build(bar ? bar.textContent.trim() : '')
    wire(parts.button, parts.status, code)

    if (bar) {
      bar.appendChild(parts.button)
      bar.appendChild(parts.status)
      return
    }

    // No bar to sit in, so the button floats over the corner of the code. The
    // wrapper is what the absolute position is measured against; the <pre>
    // itself cannot be it, because it scrolls and the button would scroll with
    // the code.
    var wrapper = document.createElement('div')
    wrapper.className = 'x-copy-wrapper'
    pre.parentNode.insertBefore(wrapper, pre)
    wrapper.appendChild(pre)
    wrapper.appendChild(parts.button)
    wrapper.appendChild(parts.status)
  }

  function start () {
    // Two scopes, because a docs page is built two ways: `.app-doc` is the body
    // class the hand-authored .html artefacts carry, `.docs-content` is the
    // wrapper views/tools/docs/page.njk puts the rendered Markdown in. Scoped rather than
    // page-wide so this never reaches a code sample inside the prototype.
    document.querySelectorAll('.app-doc pre, .docs-content pre').forEach(enhance)
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start)
  } else {
    start()
  }
})()
