// Notes and thinking index: the section tabs sit in one row that scrolls
// sideways, with previous and next buttons, instead of wrapping onto more rows.
// Runs after govuk-tabs has set the tabs up; on mobile the tabs are a plain
// list of links and the buttons are hidden by CSS.
(function () {
  var list = document.querySelector('.app-docs-tabs .govuk-tabs__list')
  if (!list) return

  var row = document.createElement('div')
  row.className = 'app-docs-tabs__row'
  list.parentNode.insertBefore(row, list)

  function button (label, step) {
    var b = document.createElement('button')
    b.type = 'button'
    b.className = 'app-docs-tabs__scroll'
    b.setAttribute('aria-label', label)
    b.innerHTML = step < 0 ? '&lsaquo;' : '&rsaquo;'
    b.addEventListener('click', function () {
      if (b.getAttribute('aria-disabled') === 'true') return
      list.scrollBy({ left: step * list.clientWidth * 0.75, behavior: 'smooth' })
    })
    return b
  }
  var prev = button('Show previous sections', -1)
  var next = button('Show next sections', 1)
  row.appendChild(prev)
  row.appendChild(list)
  row.appendChild(next)

  function update () {
    // aria-disabled, not disabled: a disabled button drops keyboard focus to the page
    prev.setAttribute('aria-disabled', String(list.scrollLeft <= 0))
    next.setAttribute('aria-disabled', String(list.scrollLeft + list.clientWidth >= list.scrollWidth - 1))
  }

  // Bring the open tab into view, e.g. when arriving on /docs#caseworking.
  function reveal () {
    var tab = list.querySelector('.govuk-tabs__list-item--selected')
    if (!tab) return
    if (tab.offsetLeft < list.scrollLeft || tab.offsetLeft + tab.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollLeft = tab.offsetLeft - 48
    }
    update()
  }

  list.addEventListener('scroll', update)
  list.addEventListener('click', reveal)
  window.addEventListener('resize', update)
  window.addEventListener('hashchange', reveal)
  // govuk-tabs (a module script) picks the tab from the URL after this runs
  window.addEventListener('load', reveal)
  update()
})()
