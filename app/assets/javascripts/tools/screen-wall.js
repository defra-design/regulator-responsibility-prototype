// Copied from the NRF prototype (app/assets/javascripts/tools/screen-wall.js)
// for the screen wall (/screen-wall/<area>, app/lib/screen-wall.js). Changed:
// no export (a script does it: scripts/screen-wall-export.js) and no frozen
// handoff copies; Mark ready for dev posts to the wall; each card's loading
// note clears when its page loads, and a card that landed on another page
// says so (S4). The compare page's controls are at the end.
//
// Zoom and copy-link controls for the screen wall
;(function () {
  const slider = document.getElementById('wall-scale')
  const label = document.getElementById('wall-scale-value')
  const wall = document.getElementById('screen-wall')
  if (!slider || !wall) {
    return
  }

  const STORAGE_KEY = 'journey-tools-wall-scale'

  function apply(value) {
    const scale = parseFloat(value)
    wall.querySelectorAll('.wall-card').forEach(function (card) {
      card.style.setProperty('--wall-scale', scale)
    })
    if (label) {
      label.textContent = Math.round(scale * 100) + '%'
    }
  }

  let initial = slider.value
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved) {
      initial = saved
      slider.value = saved
    }
  } catch (error) {
    // localStorage unavailable; use the default
  }
  apply(initial)

  slider.addEventListener('input', function () {
    apply(slider.value)
    try {
      window.localStorage.setItem(STORAGE_KEY, slider.value)
    } catch (error) {
      // ignore
    }
  })

  // Copy the published URL of a screen to the clipboard, with a moment of
  // feedback on the button. Falls back to execCommand for plain-http hosts,
  // where navigator.clipboard is unavailable.
  function writeClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text)
    }
    return new Promise(function (resolve, reject) {
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.left = '-9999px'
      document.body.appendChild(area)
      area.select()
      let copied = false
      try {
        copied = document.execCommand('copy')
      } catch (error) {
        copied = false
      }
      document.body.removeChild(area)
      if (copied) {
        resolve()
      } else {
        reject(new Error('Copy failed'))
      }
    })
  }

  const FEEDBACK_MS = 1500
  const STATES = [
    'wall-card__copy--busy',
    'wall-card__copy--copied',
    'wall-card__copy--failed'
  ]

  // A moment of feedback on a card button: the state colours it and the
  // text appears in the tooltip beside it, then both clear. Pass no
  // duration to hold the state until the next call (for "Exporting…")
  function feedback(button, state, text, idleTitle, duration) {
    window.clearTimeout(button.feedbackTimer)
    button.classList.remove.apply(button.classList, STATES)
    button.classList.add('wall-card__copy--' + state)
    button.setAttribute('data-feedback', text)
    button.setAttribute('title', text)
    if (duration) {
      button.feedbackTimer = window.setTimeout(function () {
        button.classList.remove('wall-card__copy--' + state)
        button.setAttribute('data-feedback', '')
        button.setAttribute('title', idleTitle)
      }, duration)
    }
  }

  function copyLink(button) {
    const url = button.getAttribute('data-copy-url')
    if (!url) {
      return
    }
    writeClipboard(url).then(
      function () {
        feedback(button, 'copied', 'Copied', 'Copy link', FEEDBACK_MS)
      },
      function () {
        feedback(button, 'failed', 'Copy failed', 'Copy link', FEEDBACK_MS)
      }
    )
  }

  // A card's menu offers what to show in its preview: the live page, its
  // error state or the copy as handed over. The preview swaps in place and
  // Open, Copy link and Export follow the chosen view
  function showView(input) {
    const card = input.closest('.wall-card')
    if (!card) {
      return
    }
    const url = input.getAttribute('data-url')
    const frame = card.querySelector('.wall-card__frame iframe')
    const shield = card.querySelector('.wall-card__shield')
    const open = card.querySelector('.wall-card__open')
    const copy = card.querySelector('.wall-card__copy[data-copy-url]')
    const showing = card.querySelector('.wall-card__showing')
    if (frame && url) {
      frame.src = url
    }
    if (shield && url) {
      shield.href = url
    }
    if (open && url) {
      open.href = url
    }
    if (copy) {
      copy.setAttribute('data-copy-url', input.getAttribute('data-copy') || '')
    }
    if (showing) {
      const label = input.getAttribute('data-label') || ''
      showing.textContent = label
      showing.hidden = !label
    }
    card.setAttribute('data-view', input.value)
  }

  // Picking an error in the select under "Error state" moves that radio's
  // links to the chosen error and shows it
  function pickError(select) {
    const option = select.options[select.selectedIndex]
    const radio = select
      .closest('.wall-card__views')
      .querySelector('input[type=radio][value=error]')
    if (!option || !radio) {
      return
    }
    ;['url', 'copy', 'label'].forEach(function (name) {
      radio.setAttribute(
        'data-' + name,
        option.getAttribute('data-' + name) || ''
      )
    })
    radio.checked = true
    showView(radio)
  }

  document.addEventListener('change', function (event) {
    const input = event.target
    if (!input.matches) {
      return
    }
    if (input.matches('.wall-card__views input[type=radio]')) {
      showView(input)
    } else if (input.matches('.wall-card__error-pick')) {
      pickError(input)
    }
  })

  // One menu open at a time, and a click anywhere else closes it
  document.addEventListener('click', function (event) {
    const inside = event.target.closest('.wall-card__menu')
    document
      .querySelectorAll('.wall-card__menu[open]')
      .forEach(function (menu) {
        if (menu !== inside) {
          menu.removeAttribute('open')
        }
      })
  })

  // Marking a page ready for dev (local only) writes screen-wall-ready-marks.json and
  // reloads the wall, which has to come back where it was: scrolled to the
  // same place, each wall at the same sideways scroll, the card's menu open
  const RESTORE_KEY = 'journey-tools-wall-restore'

  function remember(card) {
    try {
      window.sessionStorage.setItem(
        RESTORE_KEY,
        JSON.stringify({
          path: window.location.pathname,
          x: window.scrollX,
          y: window.scrollY,
          walls: Array.from(document.querySelectorAll('.screen-wall')).map(
            function (element) {
              return element.scrollLeft
            }
          ),
          card: card.id
        })
      )
    } catch (error) {
      // sessionStorage unavailable; the wall reloads at the top
    }
  }

  function restore() {
    let saved = null
    try {
      saved = JSON.parse(window.sessionStorage.getItem(RESTORE_KEY))
      window.sessionStorage.removeItem(RESTORE_KEY)
    } catch (error) {
      return
    }
    if (!saved || saved.path !== window.location.pathname) {
      return
    }
    document.querySelectorAll('.screen-wall').forEach(function (element, i) {
      element.scrollLeft = saved.walls[i] || 0
    })
    window.scrollTo(saved.x, saved.y)
    const card = saved.card && document.getElementById(saved.card)
    const menu = card && card.querySelector('.wall-card__menu')
    if (menu) {
      menu.open = true
      const focus = menu.querySelector('.wall-card__mark-title')
      if (focus) {
        focus.setAttribute('tabindex', '-1')
        focus.focus({ preventScroll: true })
      }
    }
  }

  function markHandoff(button) {
    const section = button.closest('.wall-card__mark')
    const status = section.querySelector('.wall-card__mark-status')
    const action = button.getAttribute('data-mark-action')
    if (button.disabled) {
      return
    }
    section.querySelectorAll('[data-mark-action]').forEach(function (other) {
      other.disabled = true
    })
    const idleText = button.textContent
    status.textContent = ''
    button.textContent = 'Saving…'
    window
      .fetch(section.getAttribute('data-mark-url') + '&action=' + action, {
        method: 'POST'
      })
      .then(function (response) {
        if (!response.ok) {
          return response.text().then(function (text) {
            throw new Error(text || response.statusText)
          })
        }
        remember(button.closest('.wall-card'))
        window.location.reload()
      })
      .catch(function (error) {
        status.textContent = 'Could not save: ' + error.message
        window.console.error('Marking ready for dev failed', error)
        button.textContent = idleText
        section
          .querySelectorAll('[data-mark-action]')
          .forEach(function (other) {
            other.disabled = false
          })
      })
  }

  // A card's page has loaded: clear its loading note, and if it landed on
  // another page (a redirect), cover it with the card's note and that path
  function loaded(frame) {
    const card = frame.closest('.wall-card')
    const loading = card.querySelector('.wall-card__loading')
    const landed = card.querySelector('.wall-card__landed')
    if (loading) {
      loading.hidden = true
    }
    let path = null
    try {
      path = frame.contentWindow.location.pathname
    } catch (error) {
      return
    }
    if (landed && path && path !== 'blank') {
      const elsewhere = path !== card.getAttribute('data-path')
      landed.hidden = !elsewhere
      landed.querySelector('code').textContent = elsewhere ? path : ''
    }
  }
  wall.querySelectorAll('.wall-card__frame iframe').forEach(function (frame) {
    frame.addEventListener('load', function () {
      loaded(frame)
    })
  })

  // A card's page can focus itself as it loads (a success banner), which
  // scrolls the wall to that card. Without the reader's own input just
  // before, put the wall back where they left it
  let inputAt = 0
  ;['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (type) {
    window.addEventListener(type, function () {
      inputAt = Date.now()
    }, { passive: true })
  })
  let held = { x: window.scrollX, y: window.scrollY, left: wall.scrollLeft }
  function guard() {
    const active = document.activeElement
    if (Date.now() - inputAt > 1000 && active && active.tagName === 'IFRAME' && active.closest('.wall-card')) {
      active.blur()
      window.scrollTo(held.x, held.y)
      wall.scrollLeft = held.left
    } else {
      held = { x: window.scrollX, y: window.scrollY, left: wall.scrollLeft }
    }
  }
  window.addEventListener('scroll', guard, { passive: true })
  wall.addEventListener('scroll', guard, { passive: true })

  restore()

  // Group sections have walls of their own below the main one, so listen
  // on the document rather than the main wall
  document.addEventListener('click', function (event) {
    const markButton = event.target.closest('[data-mark-action]')
    if (markButton) {
      event.preventDefault()
      markHandoff(markButton)
      return
    }
    const button = event.target.closest('.wall-card__copy')
    if (!button) {
      return
    }
    event.preventDefault()
    copyLink(button)
  })
})()

// The compare page (/screen-wall/<area>/compare): copied from the script at
// the end of the NRF prototype's app/views/tools/compare.html. Changed: no
// sample picker; the error state swaps each column to its own error URL.
;(function () {
  var grid = document.getElementById('compare-grid')
  if (!grid) {
    return
  }
  var frames = grid.querySelectorAll('.compare-column__frame')
  var errorBox = document.getElementById('compare-error')

  // Each column scales its frame down to the column's width (never up)
  function fit() {
    var width = parseInt(grid.getAttribute('data-width'), 10) || 1000
    frames.forEach(function (frame) {
      var column = frame.parentNode
      var scale = Math.min(1, column.clientWidth / width)
      frame.style.setProperty('--compare-scale', scale)
    })
  }

  function reload() {
    var error = errorBox && errorBox.checked
    grid.querySelectorAll('iframe').forEach(function (frame) {
      frame.src = frame.getAttribute(error ? 'data-error-src' : 'data-src')
    })
    // The Open in new tab links follow the error state too
    document.querySelectorAll('[data-compare-open]').forEach(function (link) {
      link.href = error ? link.getAttribute('data-error-src') : link.getAttribute('data-compare-open')
    })
  }

  document.querySelectorAll('input[name="compare-width"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
      grid.setAttribute('data-width', radio.value)
      fit()
    })
  })
  if (errorBox) {
    errorBox.addEventListener('change', reload)
  }
  window.addEventListener('resize', fit)
  fit()
})()
