// Content export: downloads the wording on the page as it is shown now, one
// piece per line, as a markdown file. A content designer edits lines in place
// and hands the file to Claude, which compares it with a fresh export of the
// same page to get each old -> new pair. Brief: briefs/2026-11-17-content-doc-into-prototype.md
//
// shortcut: table body rows and summary list values are left out as data;
// wording inside them is missed. Upgrade if designers need it.
(function () {
  var BLOCKS = 'h1,h2,h3,h4,h5,h6,p,li,dt,label,legend,caption,th,summary,button,a.govuk-button,' +
    '.govuk-hint,.govuk-error-message,.govuk-tag,.govuk-caption-xl,.govuk-caption-l,.govuk-caption-m,' +
    '.govuk-summary-list__actions,.govuk-inset-text,.govuk-warning-text__text,.govuk-panel__body,option'
  var DATA = 'tbody,.govuk-summary-list__value'

  function clean (s) { return s.replace(/\s+/g, ' ').trim() }

  function toMarkdown (main) {
    var seen = []
    var lines = []
    main.querySelectorAll(BLOCKS).forEach(function (el) {
      if (el.closest(DATA)) return
      // A block inside one already written out is part of that line.
      if (seen.some(function (p) { return p.contains(el) })) return
      seen.push(el)
      var text = clean(el.textContent)
      if (!text) return
      var h = /^H([1-6])$/.exec(el.tagName)
      if (h) lines.push('', '#'.repeat(+h[1]) + ' ' + text, '')
      else if (el.tagName === 'LI') lines.push('- ' + text)
      else lines.push(text)
    })
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()
  }

  function exportPage () {
    var main = document.querySelector('main') || document.body
    var url = location.pathname + location.search
    var front = [
      '---',
      'url: ' + url,
      'version: ' + (location.pathname.split('/')[1] || ''),
      'exported: ' + new Date().toISOString(),
      'apply-to: page',
      '---',
      ''
    ].join('\n')
    var name = (location.pathname + (location.search ? '-' + location.search.slice(1) : ''))
      .replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home'
    var blob = new Blob([front + toMarkdown(main) + '\n'], { type: 'text/markdown' })
    var a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name + '.md'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(function () { URL.revokeObjectURL(a.href) }, 1000)
  }

  window.appContentExport = { toMarkdown: toMarkdown }

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href="#export-page-content"]')
    if (!link) return
    e.preventDefault()
    exportPage()
  })
})()
