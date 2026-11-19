// node <skill>/test/build-scenarios-doc.test.js
const assert = require('assert')
const { validate, render } = require('../build-scenarios-doc')

const scenario = (id, journey, result, extra) => Object.assign({
  id, journey, result,
  situation: 'Situation ' + id,
  expected: 'Expected <b>' + id + '</b>',
  source: 'guidance',
  sourceKind: 'grounded',
  exampleUrl: '/example?id=' + id + '&x=1'
}, extra)

const cat = {
  generated: '2026-10-20',
  doc: { title: 'T', heading: 'H', caption: 'C', idPrefix: 'X-', cataloguePath: 'cat.json' },
  scenarios: [
    scenario('X-S-001', 'Find', 'pass'),
    scenario('X-S-002', 'Find', 'gap', { gap: { type: 'rule-unclear', severity: 'low', gap: 'Unclear', suggestedFix: 'Ask' } }),
    scenario('X-S-003', 'Decide', 'gap', { gap: { type: 'behaviour-missing', severity: 'high', gap: 'Missing', suggestedFix: 'Build' } }),
    scenario('X-S-004', 'Decide', 'removed'),
    scenario('X-S-005', 'Decide', 'pass', { fixed: { date: '2026-10-20', how: 'Fixed it' }, exampleUrl: null })
  ]
}

assert.deepStrictEqual(validate(cat), [])
const html = render(cat)

// Totals leave removed scenarios out: 4 scenarios, 2 work, 2 gaps, 1 high, 0 medium, 1 low.
const totals = html.match(/<caption[^>]*>Totals[\s\S]*?<tbody[\s\S]*?<\/tbody>/)[0]
assert.deepStrictEqual([...totals.matchAll(/<td class="govuk-table__cell">(\d+)<\/td>/g)].map(m => m[1]), ['4', '2', '2', '1', '0', '1'])
assert.ok(html.includes('Of the 2 gaps, one is missing behaviour and one needs a decision.'))
assert.ok(html.indexOf('href="#X-S-003"') < html.indexOf('href="#X-S-002"'), 'highest severity first')
assert.ok(html.includes('<p class="govuk-body">2 scenarios, 1 working, 1 removed.</p>'), 'journey counts')
assert.ok(html.includes('Fixed on 20 October 2026: Fixed it'))
assert.ok(html.includes('Expected &lt;b&gt;X-S-001&lt;/b&gt;'), 'scenario text is escaped')
assert.ok(html.includes('href="/example?id=X-S-001&amp;x=1">Open example<span class="govuk-visually-hidden"> for S001</span></a>'))
const single = render(Object.assign({}, cat, { scenarios: cat.scenarios.filter(s => s.id !== 'X-S-002') }))
assert.ok(single.includes('The one gap is missing behaviour.'))
assert.ok(html.includes('<span class="app-empty-state">None</span>'))
assert.ok(!html.includes('user-flows'), 'no flows section without doc.flows')
assert.ok(!html.includes('govuk-phase-banner__content') && !html.includes('govuk-back-link"'), 'no banner or back link without doc.chrome')
const withChrome = render(Object.assign({}, cat, { doc: Object.assign({}, cat.doc, { chrome: { phaseTag: 'Draft', backLink: { href: '/notes', text: 'All notes' } } }) }))
assert.ok(withChrome.includes('>Draft</strong>') && withChrome.includes('href="/notes" class="govuk-back-link"'))
// Rule-unclear gaps are questions; the behaviour gap without a question is not.
const questions = html.match(/<section id="questions">[\s\S]*?<\/section>/)[0]
assert.ok(questions.includes('X-S-002') && !questions.includes('X-S-003'))

// doc.layout "assessment": the high gap blocks (To resolve), the low one
// doesn't (Not blocking), every gap is listed once, and the rest is Good to know.
const a = render(Object.assign({}, cat, { doc: Object.assign({}, cat.doc, { layout: 'assessment' }) }))
const section = id => (a.match(new RegExp(`<section id="${id}">[\\s\\S]*?</section>`)) || [''])[0]
assert.ok(section('resolve').includes('id="X-S-003"') && !section('resolve').includes('id="X-S-002"'))
assert.ok(section('not-blocking').includes('id="X-S-002"') && section('not-blocking').includes('status--warn">Open question<'))
assert.ok(section('good-to-know').includes('id="X-S-001"') && !section('good-to-know').includes('id="X-S-002"'))
assert.strictEqual(a.split('id="X-S-002"').length, 2, 'a gap is listed once')
assert.ok(a.includes('status--bad">Not met</strong>&nbsp;1') && a.includes('status--good">Met</strong>&nbsp;2') && a.includes('status--neutral">Removed</strong>&nbsp;1'))
assert.ok(!a.includes('govuk-tag') && !a.includes('id="questions"') && !a.includes('Totals'))
assert.ok(!render(Object.assign({}, cat, { doc: Object.assign({}, cat.doc, { layout: 'assessment' }), scenarios: cat.scenarios.filter(s => s.result !== 'gap') })).includes('id="resolve"'), 'no empty sections')
assert.ok(validate(Object.assign({}, cat, { doc: Object.assign({}, cat.doc, { layout: 'other' }) })).some(p => p.includes('doc.layout')))
// A value that is a built-in object key, such as "constructor", is not a valid result, severity or gap type.
const odd = (over, gapOver) => Object.assign({}, cat, { scenarios: cat.scenarios.map(s => s.result === 'gap' ? Object.assign({}, s, over, { gap: Object.assign({}, s.gap, gapOver) }) : s) })
assert.ok(validate(odd({ result: 'constructor' }, {})).some(p => p.includes('result must be')))
assert.ok(validate(odd({}, { severity: 'constructor' })).some(p => p.includes('gap.severity')))
assert.ok(validate(odd({}, { type: 'constructor' })).some(p => p.includes('gap.type cannot be')))

// Validation catches what would render wrongly.
const bad = JSON.parse(JSON.stringify(cat))
bad.scenarios[1].gap = null
bad.scenarios[2].result = 'maybe'
bad.scenarios.push(scenario('X-S-001', 'Find', 'pass'))
bad.scenarios[0].exampleUrl = 'javascript:alert(1)'
bad.doc.slug = '../out'
const problems = validate(bad)
assert.ok(problems.some(p => p.includes('X-S-002') && p.includes('gap.type')))
assert.ok(problems.some(p => p.includes('X-S-003') && p.includes('result must be')))
assert.ok(problems.some(p => p.includes('duplicate id')))
assert.ok(problems.some(p => p.includes('X-S-001') && p.includes('exampleUrl')))
assert.ok(problems.some(p => p.includes('doc.slug')))
for (const url of ['/\\evil.com', 'http://localhost:@evil.com/', '/\t/evil.com', '//evil.com']) {
  const one = JSON.parse(JSON.stringify(cat))
  one.scenarios[0].exampleUrl = url
  assert.ok(validate(one).some(p => p.includes('exampleUrl')), 'rejects ' + url)
}
assert.deepStrictEqual(validate(cat), [], 'localhost and paths still pass')

console.log('build-scenarios-doc: all checks passed')
