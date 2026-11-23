// The package's wording must stay what the prototype shows today: every row of
// section 4 (Content) in briefs/2026-11-23-use-defra-internal-frontend-components.md.
const { t, localeUrl } = require('../../app/lib/defra-internal-frontend')

test.each([
  ['common.search', 'Search'],
  ['certificatesOfCompliance.common.submissionStatus.pending', 'Pending'],
  ['certificatesOfCompliance.common.submissionStatus.accepted', 'Accepted'],
  ['certificatesOfCompliance.common.submissionStatus.cancelled', 'Cancelled'],
  ['certificatesOfCompliance.common.submissionStatus.notSubmitted', 'Not submitted'],
  ['compliance.components.statusTag.noData', 'No data'],
  ['compliance.components.pagination.previous', 'Previous'],
  ['compliance.components.pagination.next', 'Next'],
  ['compliance.components.pagination.navAriaLabel', 'Results pages'],
  ['common.languageSwitcher.english', 'English'],
  ['common.languageSwitcher.welsh', 'Cymraeg'],
  ['common.languageSwitcher.label', '[Label]']
])('%s is "%s"', (key, wording) => {
  expect(t('en', key)).toBe(wording)
})

test('the page number goes into the pagination label', () => {
  expect(t('en', 'compliance.components.pagination.pageAriaLabel', { page: 3 })).toBe('Page 3')
})

test('an unknown key never shows as a key on the page', () => {
  expect(t('en', 'common.cookieBanner.heading')).toBe('')
})

test('localeUrl leaves the URL as it is', () => {
  expect(localeUrl('/v4/x?tab=1')).toBe('/v4/x?tab=1')
})
