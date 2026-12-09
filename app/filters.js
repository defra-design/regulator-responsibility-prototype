// ============================================
// CUSTOM NUNJUCKS FILTERS
// ============================================
//
// This file is for adding custom Nunjucks filters that can be used
// in your templates (views). Filters transform values in templates.
//
// Example filter:
// addFilter('formatCurrency', function(value) {
//   return '£' + parseFloat(value).toFixed(2)
// })
//
// Usage in template:
// {{ amount | formatCurrency }}
//
// For guidance on creating filters see:
// https://prototype-kit.service.gov.uk/docs/filters
//
// ============================================

const govukPrototypeKit = require('govuk-prototype-kit')
const addFilter = govukPrototypeKit.views.addFilter
const { formatNumber, formatDisplayDate } = require('./utils/date-utils')
const { marked } = require('marked')

// Add your custom filters below this line

// Words files (app/lib/page-content.js): pageContent("<template path>")
// returns the words beside a template; fill puts data into its {gaps}.
const pageContent = require('./lib/page-content')
govukPrototypeKit.views.addFunction('pageContent', pageContent.pageContent)
govukPrototypeKit.views.addFunction('lookup', (name, group, value) => pageContent.lookup(name, group, value))
addFilter('fill', pageContent.fill)

addFilter('numComma', function (value) {
  if (value === null || value === undefined) return ''
  return formatNumber(value)
})

addFilter('displayDate', function (value) {
  if (value === null || value === undefined) return ''
  return formatDisplayDate(value)
})

// Renders markdown prose (change-record rationale, commit bodies) as GOV.UK
// -styled HTML, so routes can pass raw text and leave the HTML to templates.
// Source is our own repo, never user input, but script/handler stripping is
// kept as a backstop. Use with | safe.
addFilter('markdown', function (value) {
  if (!value) return ''
  return marked.parse(String(value))
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/\bon\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/<p>/g, '<p class="govuk-body">')
    .replace(/<ul>/g, '<ul class="govuk-list govuk-list--bullet">')
    .replace(/<ol>/g, '<ol class="govuk-list govuk-list--number">')
    .replace(/<a /g, '<a class="govuk-link" ')
    .replace(/<h3>/g, '<h3 class="govuk-heading-s">')
    .replace(/<table>/g, '<table class="govuk-table">')
    .replace(/<thead>/g, '<thead class="govuk-table__head">')
    .replace(/<tbody>/g, '<tbody class="govuk-table__body">')
    .replace(/<tr>/g, '<tr class="govuk-table__row">')
    .replace(/<th>/g, '<th scope="col" class="govuk-table__header">')
    .replace(/<td>/g, '<td class="govuk-table__cell">')
})

// First paragraph of a markdown block as plain text — the summary line for a
// change record in a table cell, where the full rationale (headings, bullets,
// several paragraphs) does not belong and would render as literal markdown.
// Read the whole thing on the record page instead.
addFilter('firstParagraph', function (value) {
  if (!value) return ''
  var first = String(value).split(/\n\s*\n/)[0] || ''
  return first
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\[(.*?)\]\((.*?)\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
})

// Returns YYYY-MM-DD for use as data-sort-value on table cells so the
// MoJ sortable table sorts dates chronologically rather than lexically.
addFilter('isoDate', function (value) {
  if (!value) return ''
  var d = new Date(value)
  if (isNaN(d.getTime())) return ''
  var y = d.getFullYear()
  var m = String(d.getMonth() + 1).padStart(2, '0')
  var day = String(d.getDate()).padStart(2, '0')
  return y + '-' + m + '-' + day
})

// Spreadsheet column letters for a zero-based index — A, B … Z, AA, AB …
// Used by the data-table component's spreadsheet skin, which puts a lettered
// gutter row above the real headers so the table reads as a sheet.
addFilter('spreadsheetColumn', function (index) {
  var n = parseInt(index, 10)
  if (isNaN(n) || n < 0) return ''
  var letters = ''
  n = n + 1
  while (n > 0) {
    var remainder = (n - 1) % 26
    letters = String.fromCharCode(65 + remainder) + letters
    n = Math.floor((n - 1) / 26)
  }
  return letters
})

// GOV.UK tag class for a colour name held in data ("blue", "green", "red" …).
// GOV.UK Frontend 6 has no `govuk-tag--blue` or `govuk-tag--light-blue`: a tag
// with no colour class is blue. So those colours (and an empty value) return
// no class, and every other colour returns its `govuk-tag--<colour>` modifier.
addFilter('tagColourClass', function (colour) {
  if (!colour || colour === 'blue' || colour === 'light-blue') return ''
  return 'govuk-tag--' + colour
})

// A re-submission's reference carries a -R1, -R2 suffix: a key for the
// prototype's data only, never shown to users (16 Nov 2026).
addFilter('displayRef', function (ref) {
  return ref ? String(ref).replace(/-R\d+$/, '') : ref
})
