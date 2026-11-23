/**
 * The two helpers the defra-internal-frontend package's templates call.
 *
 * The package takes its wording from t(locale, key, params) and ships none.
 * Each value here is the wording the prototype already shows, character for
 * character (brief: briefs/2026-11-23-use-defra-internal-frontend-components.md,
 * section 4). The prototype is English only, so locale is ignored.
 */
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

// An unknown key gives an empty string, never the key itself on the page.
function t (locale, key, params) {
  const wording = WORDING[key] || ''
  return wording.replace(/\{(\w+)\}/g, (match, name) => (params && name in params ? params[name] : match))
}

// The prototype has no locale or proxy prefix to add.
const localeUrl = url => url

module.exports = { t, localeUrl, WORDING }
