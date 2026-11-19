// ============================================
// FEATURE ASSESSMENTS TEST SUITE
// ============================================
// Brief 2026-11-18-feature-assessments: scenarios S1–S11, and the registry
// check (valid JSON, every listed file exists). A required child that is
// missing never fails this test (S10): the page shows it as Not assessed.

const fs = require('fs')
const path = require('path')
const { assess, REGISTRY } = require('../../app/utils/find-assessments')

const ROOT = path.join(__dirname, '..', '..')

const scenarios = (...severities) => JSON.stringify({
  scenarios: [{ result: 'pass' }].concat(severities.map((s, i) => ({ id: 'S-' + i, result: 'gap', gap: { severity: s } })))
})
const html = () => '<title>Doc</title>'

// files: { path: text }; changed: true | false | null (no git) for every sha
const COMMIT = { sha: 'def1234', date: '2026-11-02', subject: 'feat: a change' }
function run (children, files, changed = false) {
  const registry = { features: [{ slug: 'f', title: 'F', paths: ['app/views/f'], children, evidence: [] }] }
  return assess(registry, {
    read: f => (f in files ? files[f] : null),
    log: () => (changed === null ? null : changed ? [COMMIT] : [])
  })[0]
}

const at = { date: '2026-11-01', sha: 'abc' }
const reg = { lens: 'thing', type: 'register', doc: 'r.html', data: 'r.json', assessed: at }
const scen = { lens: 'way', type: 'scenarios', doc: 's.html', data: 's.json', assessed: at }
const a11y = { lens: 'way', type: 'accessibility', doc: 'a.html', assessed: at }
const clearFiles = {
  'r.html': html(), 'r.json': JSON.stringify({ findings: [] }),
  's.html': html(), 's.json': scenarios('medium'),
  'a.html': html()
}

test('S1: no right-thing child is Not assessed and not ready', () => {
  const f = run([scen, a11y], clearFiles)
  expect(f.thing.status).toBe('not-assessed')
  expect(f.ready).toBe(false)
})

test('S2: scenarios without accessibility leaves built the right way Not assessed', () => {
  const f = run([reg, scen], clearFiles)
  expect(f.way.status).toBe('not-assessed')
  expect(f.ready).toBe(false)
})

test('S3: medium and low gaps do not block', () => {
  const f = run([reg, scen, a11y], Object.assign({}, clearFiles, { 's.json': scenarios('medium', 'low', 'low') }))
  expect(f.way.status).toBe('clear')
})

test('S4: a high-severity gap is counted and blocks', () => {
  const f = run([reg, scen, a11y], Object.assign({}, clearFiles, { 's.json': scenarios('high', 'high', 'low') }))
  expect(f.way).toMatchObject({ status: 'open', open: 2 })
  expect(f.ready).toBe(false)
})

test('S5: register findings to resolve are counted; resolved and later ones are not', () => {
  const findings = [
    { group: 'gap' }, { group: 'change' }, { group: 'question' }, { group: 'dropped' },
    { group: 'gap', resolution: 'Fixed' }, { group: 'later' }, { group: 'meets' }
  ]
  const f = run([reg, scen, a11y], Object.assign({}, clearFiles, { 'r.json': JSON.stringify({ findings }) }))
  expect(f.thing).toMatchObject({ status: 'open', open: 4 })
})

test('S5: a side by side with no findings counts missing, change and question flags', () => {
  const sbs = { sections: [{ pairs: [{ flags: [{ type: 'meets' }, { type: 'missing' }, { type: 'change' }, { type: 'explore' }, { type: 'future' }] }, { flags: [{ type: 'question' }] }] }] }
  const f = run([reg], Object.assign({}, clearFiles, { 'r.json': JSON.stringify(sbs) }))
  expect(f.thing.open).toBe(3)
})

test('S6: a change since the assessed commit means re-check and blocks', () => {
  const f = run([reg, scen, a11y], clearFiles, true)
  expect(f.thing.status).toBe('recheck')
  expect(f.way.status).toBe('recheck')
  expect(f.way.children.every(c => c.status === 'recheck')).toBe(true)
  expect(f.ready).toBe(false)
})

test('S9: with no git the statuses still show and nothing throws', () => {
  const f = run([reg, scen, a11y], clearFiles, null)
  expect(f.way.status).toBe('clear')
  expect(f.way.children[0].changed).toBe(null)
})

test('S10: a child file that is missing shows as missing and the lens Not assessed', () => {
  const files = Object.assign({}, clearFiles)
  delete files['a.html']
  const f = run([reg, scen, a11y], files)
  expect(f.way.children.find(c => c.type === 'accessibility').status).toBe('missing')
  expect(f.way.status).toBe('not-assessed')
})

test('S11: everything clear and unchanged is Ready for build', () => {
  expect(run([reg, scen, a11y], clearFiles).ready).toBe(true)
})

test('hand-written children count the items the registry lists for them', () => {
  const f = run([reg, scen, Object.assign({}, a11y, { items: [{ id: 'A1', title: 'x' }, { id: 'A2', title: 'y' }] })], clearFiles)
  expect(f.way).toMatchObject({ status: 'open', open: 2 })
})

test('each open item carries its source page, link and the child page\'s own pill', () => {
  const findings = [{ id: 'CS-01', group: 'gap', title: 'T', detail: 'D', decide: 'Q?' }, { id: 'CS-02', group: 'later', title: 'L' }, { id: 'CS-03', group: 'meets', title: 'M' }]
  const files = Object.assign({}, clearFiles, {
    'r.json': JSON.stringify({ findings }),
    's.json': JSON.stringify({ scenarios: [{ id: 'S-1', result: 'pass' }, { id: 'S-2', result: 'gap', situation: 'Sit', gap: { severity: 'high', gap: 'G', question: 'Q2?' } }] })
  })
  const f = run([reg, scen, a11y], files)
  const [r] = f.thing.children
  expect(r.items[0]).toMatchObject({ id: 'CS-01', title: 'T', detail: 'D', decide: 'Q?', href: 'r#cs-01', blocking: true, pill: { label: 'Missing', colour: 'red' } })
  expect(r.items[1]).toMatchObject({ id: 'CS-02', blocking: false, pill: { label: 'Later', colour: 'grey' } })
  expect(r.passes).toEqual({ label: 'Meets', colour: 'green', count: 1 })
  const [s] = f.way.children
  expect(s.items[0]).toMatchObject({ id: 'S-2', href: 's#S-2', blocking: true, pill: { label: 'High', colour: 'red' } })
  expect(s.passes).toEqual({ label: 'Works', colour: 'green', count: 1 })
})

test('design exploration and future release flags are listed but never block', () => {
  const sbs = { sections: [{ id: 'a', pairs: [{ id: 'p', flags: [{ type: 'explore' }, { type: 'future' }, { type: 'meets' }] }] }] }
  const f = run([reg], Object.assign({}, clearFiles, { 'r.json': JSON.stringify(sbs) }))
  expect(f.thing.open).toBe(0)
  expect(f.thing.children[0].items.map(i => i.pill.label)).toEqual(['Design exploration', 'Future release'])
})

test('medium and low gaps are listed as not blocking', () => {
  const f = run([reg, scen, a11y], Object.assign({}, clearFiles, { 's.json': scenarios('medium', 'low') }))
  expect(f.way.children[0].items.map(i => [i.pill.label, i.blocking])).toEqual([['Medium', false], ['Low', false]])
})

test('a feature with no children is told to run all three assessments', () => {
  const f = run([], {})
  expect(f.thing.missing.concat(f.way.missing)).toEqual(['register', 'scenarios', 'accessibility'])
})

test('rows: everything in one list, what needs looking at first, then not blocking, then good to know', () => {
  const files = Object.assign({}, clearFiles, {
    'r.json': JSON.stringify({ findings: [{ id: 'CS-01', group: 'gap', title: 'T' }, { id: 'CS-02', group: 'meets', title: 'M' }] }),
    's.json': JSON.stringify({ scenarios: [{ id: 'S-1', result: 'gap', situation: 'L', gap: { severity: 'low' } }, { id: 'S-2', result: 'pass' }] })
  })
  const f = run([reg, scen], files, true)
  expect(f.rows.map(r => [r.priority, r.kind])).toEqual([
    ['resolve', 'item'], ['resolve', 'recheck'], ['resolve', 'assess'], ['resolve', 'recheck'],
    ['not-blocking', 'item'],
    ['good', 'passes'], ['good', 'passes']
  ].sort((a, b) => ['resolve', 'not-blocking', 'good'].indexOf(a[0]) - ['resolve', 'not-blocking', 'good'].indexOf(b[0])))
  expect(f.rows[0].item.id).toBe('CS-01')
  expect(f.rows.filter(r => r.kind === 'assess').map(r => r.key)).toEqual(['accessibility'])
})

describe('the registry', () => {
  const registry = JSON.parse(fs.readFileSync(REGISTRY, 'utf8'))
  const exists = f => fs.existsSync(path.join(ROOT, f))

  test('has unique slugs and valid children', () => {
    const slugs = registry.features.map(f => f.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    registry.features.forEach(f => {
      expect(f.paths.length).toBeGreaterThan(0)
      f.children.forEach(c => {
        expect(['thing', 'way']).toContain(c.lens)
        expect(['register', 'requirements', 'scenarios', 'accessibility', 'states']).toContain(c.type)
        expect(c.assessed.date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
        expect(c.assessed.sha).toMatch(/^[0-9a-f]{7,40}$/)
      })
    })
  })

  test('every listed doc, data file and evidence file exists', () => {
    const files = registry.features.flatMap(f => f.children.flatMap(c => [c.doc, c.data].filter(Boolean)).concat(f.evidence || []))
    expect(files.filter(f => !exists(f))).toEqual([])
  })
})
