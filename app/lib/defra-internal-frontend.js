/**
 * The two helpers the defra-internal-frontend package's templates call.
 *
 * The package takes its wording from t(locale, key, params) and ships none.
 * Each value here is the wording the prototype already shows, character for
 * character (brief: briefs/2026-11-23-use-defra-internal-frontend-components.md,
 * section 4). The prototype is English only, so locale is ignored.
 */
const pageContent = require('./page-content')

const WORDING = {
  'common.search': 'Search',
  'certificatesOfCompliance.common.submissionStatus.pending': 'Pending',
  'certificatesOfCompliance.common.submissionStatus.accepted': 'Accepted',
  'certificatesOfCompliance.common.submissionStatus.cancelled': 'Cancelled',
  'certificatesOfCompliance.common.submissionStatus.notSubmitted': 'Not submitted',
  'compliance.components.statusTag.noData': 'No data',
  'compliance.components.pagination.previous': 'Previous',
  'compliance.components.pagination.next': 'Next',
  'compliance.components.pagination.pageAriaLabel': 'Page {page}',
  'compliance.components.pagination.navAriaLabel': 'Results pages',
  'common.languageSwitcher.english': 'English',
  'common.languageSwitcher.welsh': 'Cymraeg',
  'common.languageSwitcher.label': '[Label]'
}

// v4 pages read these words from words files, so a content designer changes
// them there: the status tags from the CSoC status tags file (by the status
// each key stands for), the rest from the file named after this package. v3
// keeps the words above.
const V4_STATUS = { pending: 'Pending', accepted: 'Accepted', cancelled: 'Cancelled', notSubmitted: 'Not submitted' }
const STATUS_KEY = 'certificatesOfCompliance.common.submissionStatus.'
function v4Words (key) {
  if (key.startsWith(STATUS_KEY)) {
    return pageContent.pageContent('v4/certificates-of-compliance/includes/status-tags').submissionStatus[V4_STATUS[key.slice(STATUS_KEY.length)]]
  }
  return key.split('.').reduce((words, k) => words && words[k], pageContent.pageContent('v4/includes/chrome/defra-internal-frontend'))
}

// An unknown key gives an empty string, never the key itself on the page.
function t (locale, key, params) {
  const wording = (pageContent.isV4() ? v4Words(key) : WORDING[key]) || ''
  return wording.replace(/\{(\w+)\}/g, (match, name) => (params && name in params ? params[name] : match))
}

// The prototype has no locale or proxy prefix to add.
const localeUrl = url => url

module.exports = { t, localeUrl, WORDING }
