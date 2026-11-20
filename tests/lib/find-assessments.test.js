// ============================================
// FEATURE ASSESSMENTS TEST SUITE
// ============================================
// Brief 2026-11-18-feature-assessments: scenarios S1–S11, and the registry
// check (valid JSON, every listed file exists). A required child that is
// missing never fails this test (S10): the page shows it as Not assessed.

const fs = require('fs')
const path = require('path')
const { assess, PILLS, REGISTRY } = require('../../app/utils/find-assessments')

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

test('S6: a later finding keeps its kind: Design exploration or Future release, never blocking', () => {
  const findings = [{ id: 'X-01', group: 'later', later: 'explore' }, { id: 'X-02', group: 'later', later: 'future' }, { id: 'X-03', group: 'later' }]
  const f = run([reg], Object.assign({}, clearFiles, { 'r.json': JSON.stringify({ findings }) }))
  expect(f.thing.children[0].items.map(i => [i.pill.label, i.blocking])).toEqual([['Design exploration', false], ['Future release', false], ['Future release', false]])
})

test('each child counts its items by pill, for the summary of why a section is clear', () => {
  const findings = [{ group: 'meets' }, { group: 'meets' }, { group: 'decided' }, { group: 'gap', resolution: { decision: 'Fixed' } }, { group: 'later', later: 'explore' }]
  const f = run([reg, scen, a11y], Object.assign({}, clearFiles, { 'r.json': JSON.stringify({ findings }) }))
  expect(f.thing.children[0].counts.map(c => [c.label, c.count])).toEqual([['Met', 2], ['Design exploration', 1], ['Changed on purpose', 1], ['Resolved', 1]])
})

test('evidence says which assessments cite it: by name, or by an ID from the range the register\'s sources give it', () => {
  const registry = { features: [{ slug: 'f', title: 'F', paths: ['p'], evidence: ['app/docs/x/requirements/req-log.html', 'app/docs/x/audits/unused.html'], children: [
    { lens: 'thing', type: 'register', doc: 'r.html', data: 'r.json', assessed: at }
  ] }] }
  const r = { sources: [{ url: '/docs/x/requirements/req-log', ids: 'CA-01 to CA-14' }], findings: [{ id: 'X-1', group: 'meets', raisedBy: ['CA-03'] }, { id: 'X-2', group: 'meets', source: 'req-log section 2' }, { id: 'X-3', group: 'meets', raisedBy: ['CWM-01'] }] }
  const files = { 'r.html': html(), 'r.json': JSON.stringify(r), 'app/docs/x/requirements/req-log.html': '<title>Requirements log</title>', 'app/docs/x/audits/unused.html': '<title>Unused</title>' }
  const f = assess(registry, { read: x => (x in files ? files[x] : null), log: () => [] })[0]
  expect(f.evidence.map(e => e.usedBy.map(u => [u.count, u.unit]))).toEqual([[[2, 'finding']], []])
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

test('each open item carries its source page, link, severity and its pill from the docs style guide', () => {
  const findings = [{ id: 'CS-01', group: 'gap', title: 'T', detail: 'D', decide: 'Q?' }, { id: 'CS-02', group: 'later', title: 'L' }, { id: 'CS-03', group: 'meets', title: 'M' }]
  const files = Object.assign({}, clearFiles, {
    'r.json': JSON.stringify({ findings }),
    's.json': JSON.stringify({ scenarios: [{ id: 'S-1', result: 'pass' }, { id: 'S-2', result: 'gap', situation: 'Sit', gap: { severity: 'high', gap: 'G', question: 'Q2?' } }] })
  })
  const f = run([reg, scen, a11y], files)
  const [r] = f.thing.children
  expect(r.items[0]).toMatchObject({ id: 'CS-01', title: 'T', detail: 'D', decide: 'Q?', href: 'r#cs-01', blocking: true, pill: { label: 'Not met', status: 'bad' } })
  expect(r.items[1]).toMatchObject({ id: 'CS-02', blocking: false, pill: { label: 'Future release', status: 'neutral' } })
  expect(r.passes).toEqual({ label: 'Met', status: 'good', count: 1 })
  const [s] = f.way.children
  expect(s.items[0]).toMatchObject({ id: 'S-2', href: 's#S-2', blocking: true, severity: 'High', pill: { label: 'Not met', status: 'bad' } })
  expect(s.passes).toEqual({ label: 'Met', status: 'good', count: 1 })
})

test('design exploration and future release flags are listed but never block', () => {
  const sbs = { sections: [{ id: 'a', pairs: [{ id: 'p', flags: [{ type: 'explore' }, { type: 'future' }, { type: 'meets' }] }] }] }
  const f = run([reg], Object.assign({}, clearFiles, { 'r.json': JSON.stringify(sbs) }))
  expect(f.thing.open).toBe(0)
  expect(f.thing.children[0].items.map(i => i.pill.label)).toEqual(['Design exploration', 'Future release'])
})

test('medium and low gaps are listed as not blocking', () => {
  const f = run([reg, scen, a11y], Object.assign({}, clearFiles, { 's.json': scenarios('medium', 'low') }))
  expect(f.way.children[0].items.map(i => [i.severity, i.pill.label, i.blocking])).toEqual([['Medium', 'Not met', false], ['Low', 'Not met', false]])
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

test('the pill set matches the docs style guide, label for label and colour for colour', () => {
  const guide = fs.readFileSync(path.join(ROOT, 'app/docs/shared/guidance/docs-style-guide.md'), 'utf8')
  const labels = guide.slice(guide.indexOf('## Labels'), guide.indexOf('## Sections'))
  const inGuide = {}
  labels.replace(/<strong class="status status--(\w+)">([^<]+)<\/strong>/g, (m, cls, label) => { inGuide[label] = cls })
  expect(inGuide).toEqual(PILLS)
})

test('a scenario gap takes its pill from its type: rule-unclear is an open question, no-example-data has no example data', () => {
  const sc = JSON.stringify({ scenarios: [
    { id: 'S-1', result: 'gap', gap: { severity: 'medium', type: 'rule-unclear' } },
    { id: 'S-2', result: 'gap', gap: { severity: 'low', type: 'no-example-data' } }
  ] })
  const f = run([reg, scen, a11y], Object.assign({}, clearFiles, { 's.json': sc }))
  expect(f.way.children[0].items.map(i => i.pill)).toEqual([{ label: 'Open question', status: 'warn' }, { label: 'No example data', status: 'neutral' }])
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

  // S8: the parent and a generated child list the same items and the same
  // count of what is met. Side by sides without findings are left out until
  // they become registers (brief 2026-11-19-assessment-child-pages, decision 3).
  test('the parent and each generated child agree on every item and the met count', () => {
    const read = f => (exists(f) ? fs.readFileSync(path.join(ROOT, f), 'utf8') : null)
    const features = assess(registry, { read, log: () => [] })
    registry.features.forEach((f, fi) => {
      f.children.forEach((c, ci) => {
        if (!c.data || !['scenarios', 'register'].includes(c.type) || (c.type === 'register' && !JSON.parse(read(c.data)).findings)) return
        const page = read(c.doc)
        const section = id => (page.match(new RegExp('<section id="' + id + '">[\\s\\S]*?</section>')) || [''])[0]
        const rowIds = ['resolve', 'not-blocking'].flatMap(id => [...section(id).matchAll(/<tr class="govuk-table__row" id="([^"]+)"/g)].map(m => m[1]))
        const child = features[fi][c.lens].children.find(x => x.href === '/' + c.doc.replace(/^app\//, '').replace(/\.html$/, ''))
        // One page may hold two children (its findings and its scenarios): the rows
        // are then both children's items together. If this fails after a scenarios
        // run, the plugin's builder overwrote the page: rebuild it with
        // scripts/build-side-by-side.js <the register model>.
        const sharing = f.children.filter(x => x.doc === c.doc && ['scenarios', 'register'].includes(x.type))
        const items = sharing.flatMap(x => features[fi][x.lens].children.find(y => y.href === child.href).items)
        expect([c.doc, items.map(i => i.anchor).sort()]).toEqual([c.doc, rowIds.sort()])
        // The count sits after the pill (scenarios doc) or in a tile before it (register doc).
        // On a shared page each part has its own row of tiles (data-part).
        const part = (page.match(new RegExp('data-part="' + c.type + '">[\\s\\S]*?</ul>')) || [page])[0]
        const met = part.match(/status--good">Met<\/strong>&nbsp;(\d+)/) || part.match(/app-result__count">(\d+)<\/span><strong class="status status--good">Met</)
        expect([c.doc, met ? Number(met[1]) : 0]).toEqual([c.doc, child.passes.count])
      })
    })
  })

  test('every listed doc, data file and evidence file exists', () => {
    const files = registry.features.flatMap(f => f.children.flatMap(c => [c.doc, c.data].filter(Boolean)).concat(f.evidence || []))
    expect(files.filter(f => !exists(f))).toEqual([])
  })
})
