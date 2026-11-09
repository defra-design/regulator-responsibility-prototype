// Markdown for the Notes and thinking library (/docs). Its own Marked instance:
// the global `marked` also serves the prototype's `markdown` filter
// (app/filters.js), and these renderers must not reach prototype pages.
//
// What it adds over plain marked:
// - every table in the MoJ scrollable pane with GOV.UK table classes, so a wide
//   table scrolls inside its own box instead of pushing the page sideways
//   (WCAG 1.4.10); a table with an empty header row is a key and value table,
//   so it gets row headers and no empty head band
// - a paragraph that is only an image becomes a figure, framed like the HTML
//   docs' screenshots, linking to the full-size image
// - unique heading ids, and the h2s returned as `contents` for the rail
const { Marked } = require('marked')

function esc (s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

// Same slug rule as the global heading renderer in routes.js, so existing
// anchor links to Markdown docs keep working.
function slugify (raw) {
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
}

function plainText (raw) {
  return raw.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[`*_]/g, '').trim()
}

function render (markdown) {
  const seen = {}
  const contents = []
  const md = new Marked()

  md.use({
    renderer: {
      heading ({ tokens, depth }) {
        const raw = tokens.map(t => t.raw || t.text || '').join('')
        let id = slugify(raw)
        seen[id] = (seen[id] || 0) + 1
        if (seen[id] > 1) id += '-' + seen[id]
        if (depth === 2) contents.push({ id: id, text: plainText(raw) })
        return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`
      },

      table (token) {
        const inline = c => this.parser.parseInline(c.tokens)
        const numeric = i => token.align[i] === 'right' ? ' govuk-table__cell--numeric' : ''
        const keyValue = token.header.every(h => !h.text.trim())
        const head = keyValue
          ? ''
          : '<thead class="govuk-table__head"><tr class="govuk-table__row">' +
            token.header.map((h, i) => `<th scope="col" class="govuk-table__header${numeric(i)}">${inline(h)}</th>`).join('') +
            '</tr></thead>'
        const body = token.rows.map(row =>
          '<tr class="govuk-table__row">' +
          row.map((c, i) => keyValue && i === 0
            ? `<th scope="row" class="govuk-table__header">${inline(c)}</th>`
            : `<td class="govuk-table__cell${numeric(i)}">${inline(c)}</td>`).join('') +
          '</tr>').join('')
        return '<div class="moj-scrollable-pane" role="region" tabindex="0">' +
          `<table class="govuk-table">${head}<tbody class="govuk-table__body">${body}</tbody></table></div>\n`
      },

      paragraph ({ tokens }) {
        const real = tokens.filter(t => !(t.type === 'text' && !t.raw.trim()))
        if (real.length === 1 && real[0].type === 'image') {
          const { href, title, text } = real[0]
          return `<figure class="app-doc-figure"><a class="govuk-link" href="${esc(href)}"><img src="${esc(href)}" alt="${esc(text)}"></a>` +
            (title ? `<figcaption class="app-doc-figure__caption">${esc(title)}</figcaption>` : '') +
            '</figure>\n'
        }
        return `<p>${this.parser.parseInline(tokens)}</p>\n`
      }
    }
  })

  return { html: md.parse(markdown), contents: contents }
}

module.exports = { render, slugify }
