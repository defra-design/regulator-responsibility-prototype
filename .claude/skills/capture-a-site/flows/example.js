/*
 * capture-a-site flow file TEMPLATE. Copy it into your project (for example
 * scripts/site-flows/<host>.js), fill in `start`, and describe each journey.
 * Run with:  node <skill>/capture.js <path-to-this-file>  (<skill> is the capture-a-site folder)
 *
 * Layout of the output: NN-journey / NN-sub-journey / NN-step.png
 *   journey      one per top-level thing the site offers
 *   sub-journey  one per thing the user can do inside it: browse, view, then
 *                one per action (accept, reject, remove, add, ...)
 *   step         the screen's role: list, list-filtered-<x>, detail-<status>,
 *                reason, reason-error, choose-<thing>, confirm
 *
 * Threshold: follow every action to its confirmation page, filling required
 * fields with placeholder text, and NEVER press the final confirm. Never
 * submit a form to find out what it does; never submit empty on a
 * confirmation page or on a page whose next step is unverified. See SKILL.md
 * "The data rule".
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
        await s.submitEmpty(); await s.shot(j + '/03-[action]', 'reason-error', 'Empty submit validation') // ONLY if the next page is known to be the confirmation page, never one that acts
        await s.page.locator('textarea').fill('capture-a-site test — do not action'); await s.clickButton('Continue'); await s.shot(j + '/03-[action]', 'confirm', 'Reached with placeholder reason; not submitted')
      }
    }
  }
}
