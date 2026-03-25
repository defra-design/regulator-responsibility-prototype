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

// Add your custom filters below this line

addFilter('numComma', function (value) {
  if (value === null || value === undefined) return ''
  return formatNumber(value)
})

addFilter('displayDate', function (value) {
  if (value === null || value === undefined) return ''
  return formatDisplayDate(value)
})

