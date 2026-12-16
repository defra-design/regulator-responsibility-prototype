// The home page feature flag grid (briefs/2026-12-15-feature-flag-grid.md)
const ff = require('../../app/lib/v4/feature-flags')

test('a fresh session has every cell off', () => {
  expect(ff.isOn({}, 'assign-others', 'csoc')).toBe(false)
})

test('a cell for a feature not built on a workflow is never on (S32)', () => {
  const data = { 'ff-transfer-csoc': 'on' }
  expect(ff.isOn(data, 'transfer', 'csoc')).toBe(false)
})

test('an old switch sets every workflow its rows reach (S21, S22)', () => {
  const data = {}
  ff.applyQuery(data, { 'a21-previous-submissions': 'on', resubmissions: 'tree' })
  ;['csoc', 'registration', 'packaging-data', 'approved-persons'].forEach(wf => expect(ff.isOn(data, 'history', wf)).toBe(true))
  expect(ff.isOn(data, 'historical-submissions', 'packaging-data')).toBe(true)
  expect(ff.isOn(data, 'tree-view', 'registration')).toBe(true)
  ff.applyQuery(data, { resubmissions: 'column' })
  expect(ff.isOn(data, 'tree-view', 'registration')).toBe(false)
})

test('?view=future turns on assign to others and team workload everywhere; first-release changes nothing (S31a)', () => {
  const data = {}
  ff.applyQuery(data, { view: 'future' })
  expect(ff.isOn(data, 'assign-others', 'approved-persons')).toBe(true)
  expect(ff.isOn(data, 'team-workload', 'csoc')).toBe(true)
  ff.applyQuery(data, { view: 'first-release' })
  expect(ff.isOn(data, 'assign-others', 'approved-persons')).toBe(true)
})

test('a grid key in the same URL wins over an old switch; unknown values are off (S26, S28)', () => {
  const data = {}
  ff.applyQuery(data, { 'a21-transfer': 'on', 'ff-transfer-approved-persons': 'off', 'ff-history-csoc': 'yes' })
  expect(ff.isOn(data, 'transfer', 'approved-persons')).toBe(false)
  expect(ff.isOn(data, 'history', 'csoc')).toBe(false)
})

test('saving writes every cell, and forgets the area only when both area filters are off (S33)', () => {
  const data = { 'a21-area': 'Thames', 'ff-assign-others-csoc': 'on' }
  ff.save(data, { 'ff-area-filter-packaging-data': ['_unchecked', 'on'], 'a21-page-width': ['_unchecked', 'wide'] })
  expect(data['ff-assign-others-csoc']).toBe('off')
  expect(data['a21-area']).toBe('Thames')
  expect(data['a21-page-width']).toBe('wide')
  ff.save(data, {})
  expect(data['a21-area']).toBeUndefined()
  expect(data['a21-page-width']).toBe('standard')
})

test('the grid marks unbuilt cells as null', () => {
  const g = ff.grid({ 'ff-transfer-approved-persons': 'on' })
  const transfer = g.rows.find(r => r.label === 'Transfer to a regulator')
  expect(transfer.cells.map(c => c && c.checked)).toEqual([null, null, null, true])
})
