// The all users CSoC pages pick a case by its production case id
// (briefs/2026-11-26-case-management-model.md, D5).
const raw = require('../../app/lib/data/current-shape').raw.certificates
const { caseIdFor, orgIdFor } = require('../../app/lib/v4/csoc-case-ids')

const withCase = Object.keys(raw.certificates).filter(id => raw.certificates[id].case)

test('every case id is on one certificate only', () => {
  const ids = withCase.map(id => raw.certificates[id].case.id)
  expect(new Set(ids).size).toBe(ids.length)
})

test('a case id and its orgId map both ways', () => {
  withCase.forEach(orgId => {
    expect(orgIdFor(caseIdFor(orgId))).toBe(orgId)
  })
})

test('an old orgId gives the case id of the orgId it moved to', () => {
  const [oldId, newId] = Object.entries(raw.aliases).find(([, to]) => raw.certificates[to] && raw.certificates[to].case)
  expect(caseIdFor(oldId)).toBe(caseIdFor(newId))
})

test('nothing submitted, or an unknown id, has no case', () => {
  const noCase = Object.keys(raw.certificates).find(id => !raw.certificates[id].case)
  expect(caseIdFor(noCase)).toBeNull()
  expect(orgIdFor('NOT-A-CASE')).toBeNull()
  expect(orgIdFor(undefined)).toBeNull()
})
