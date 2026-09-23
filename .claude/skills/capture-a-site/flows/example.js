/*
 * capture-a-site flow file TEMPLATE. Copy it into your project (for example
 * scripts/site-flows/<host>.js), fill in `start`, and describe each journey.
 * Run with:  node .claude/skills/capture-a-site/capture.js <path-to-this-file>
 *
 * Layout of the output: NN-journey / NN-sub-journey / NN-step.png
 *   journey      one per top-level thing the site offers
 *   sub-journey  one per thing the user can do inside it: browse, view, then
 *                one per action (accept, reject, remove, add, ...)
 *   step         the screen's role: list, list-filtered-<x>, detail-<status>,
 *                reason, reason-error, choose-<thing>, confirm
 *
 * Threshold: follow every action to its confirmation page, filling required
 * fields with placeholder text. Press the final confirm ONLY through
 * s.commit(): it does nothing unless the run was started with --change-data,
 * which the user chooses at setup. Never click a final confirm directly.
 *
 * Put what you learn about the site in this header: sign-in quirks, filters
 * that stick in the session, forms that do not validate, known bugs.
 */

module.exports = {
  title: '[Service name]',
  start: 'https://[host]/[signed-in-landing-page]',
  intro: '[Who the capture is signed in as and any rules followed.]',

  flows: {
    '01-home': {
      label: '[Home]',
      subs: { '01-browse': '[Home page]' },
      run: async function (s, j) {
        await s.go('/'); await s.dismissCookies(); await s.shot(j + '/01-browse', 'home')
      }
    },

    '02-[journey]': {
      label: '[Journey as the site names it]',
      subs: { '01-browse': '[Browse and filter]', '02-view': '[View an item]', '03-[action]': '[Action as the site names it]' },
      run: async function (s, j) {
        await s.go('/[list-path]'); await s.shot(j + '/01-browse', 'list')
        await s.clickRow('main table a'); await s.shot(j + '/02-view', 'detail')
        await s.clickLink('[Action link text]'); await s.shot(j + '/03-[action]', 'reason', 'Not submitted')
        await s.submitEmpty(); await s.shot(j + '/03-[action]', 'reason-error', 'Empty submit validation') // only if the form is known to validate
        await s.page.locator('textarea').fill('capture-a-site test — do not action'); await s.clickButton('Continue'); await s.shot(j + '/03-[action]', 'confirm', 'Reached with placeholder reason; not submitted')
        await s.page.getByRole('radio', { name: 'Yes' }).check()
        await s.commit(j + '/03-[action]', 'success', function () { return s.page.getByRole('button', { name: 'Continue' }).click() }, '[What changed, and on which record]')
      }
    }
  }
}
