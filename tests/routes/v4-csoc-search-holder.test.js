// Search names who holds a decided certificate now, on the producer's current
// submission only, and leaves Actioned by as it was (user, 11 Dec 2026).
const { buildSearchVars } = require('../../app/routes/v4/certificates-of-compliance').createCsocAllocation()

const cancelled = { action: 'Cancelled', by: 'Sam', date: '2026-11-02' }
const accepted = { action: 'Accepted', by: 'Emily', date: '2026-12-02' }
const search = (reviewStatus, submissionHistory, holder) => buildSearchVars(
  { query: { 'mvp-coc-search': 'acme' } },
  [{ orgId: '1', orgName: 'Acme', submissionStatus: 'Submitted', reviewStatus, reviewedBy: submissionHistory[submissionHistory.length - 1].by, submissionHistory, allocatedToName: holder }],
  '/x'
).searchResults.map(r => [r.displayStatus, r.holderName, r.assignedToName])

test('an accepted certificate shows its holder, and an earlier cancellation does not', () => {
  expect(search('Accepted', [cancelled, accepted], 'Rachel')).toEqual([['Accepted', 'Rachel', 'Emily'], ['Cancelled', null, 'Sam']])
  expect(search('Accepted', [accepted], null)).toEqual([['Accepted', null, 'Emily']])
})

test('a cancelled certificate shows its holder on the latest cancellation only', () => {
  expect(search('Cancelled', [cancelled, { ...cancelled, by: 'Emily', date: '2026-12-03' }], 'Rachel'))
    .toEqual([['Cancelled', 'Rachel', 'Emily'], ['Cancelled', null, 'Sam']])
})
