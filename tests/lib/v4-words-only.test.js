// Every word v4 shows lives in a words file (`<template>.content.md`), so a
// content designer always knows where to go. This fails when a v4 template has
// words written straight into it, or v4 JS has a string of two or more words.
// Brief: briefs/2026-12-08-all-v4-words-in-words-files.md (option B).
const fs = require('fs')
const path = require('path')
const nunjucks = require('nunjucks')

const ROOT = path.join(__dirname, '..', '..')
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])
const rel = f => path.relative(ROOT, f)

// Old and redundant, left out (user, 8 Dec 2026).
const OUT_OF_SCOPE = /^app\/(views\/v4\/(explorations|current-service)\/|routes\/v4\/(explorations\/|current-service\.js$))/
// Prototype-only words stay where they are (user, 8 Dec 2026, question 2).
const PROTOTYPE_ONLY = {
  'app/views/v4/includes/changelog-modal.njk': 'the changelog modal: prototype-only words'
}
// Words the test accepts anywhere, each with its reason.
const ALLOWED = {
  '"s"': 'the plural ending that fills {n_s} (scenario S2)'
}
// Words the test accepts in one file only, each with its reason. A JS string
// is written without its line number, so a line added above it does not
// matter.
const LOGO = 'the GOV.UK logo label, part of the logo (user, 8 Dec 2026)'
const MOCK_PERSON = "a mock person's name, data (user, 9 Dec 2026)"
const DEV_ERROR = 'a developer error, which stays in the code (user, 9 Dec 2026)'
const STATUS_VALUE = 'a status value held in the data and matched, not words (user, 9 Dec 2026)'
const RECORD_EXAMPLE = 'an example query reason that belongs to the record (user, 9 Dec 2026; brief question 4)'
const NATION_VALUE = 'a nation value worked out from the data and matched, not a label (user, 9 Dec 2026)'
const PERIOD_VALUE = 'a submission period value, matched against the data and built into one, not a label (user, 9 Dec 2026)'
const DOC_TYPE_VALUE = 'a document type value a submission carries, matched, not a label (user, 9 Dec 2026)'
const PRODUCER_TYPE_VALUE = 'a producer type value held in the data (typeLabel) and matched, not a label (user, 9 Dec 2026: data values stay)'
const ORG_TYPE_VALUE = 'an organisation type value held in the data (organisationType) and matched, not a label (user, 17 Dec 2026)'
const PERSON_TYPE_VALUE = 'a person type value held in the data (person.type) and matched, not a label (user, 9 Dec 2026: data values stay)'
const CSOC_EXPORT = "the CSoC Excel export's column headings, fixed values and file name, which stay in the route: the export is a file, not a page (user, 9 Dec 2026)"
const HTTP_HEADER = 'the start of the HTTP header that names a downloaded file: code, not words'
// Prototype-only words in the v4 layout, beside the chrome it moved (user,
// 8 Dec 2026, question 2).
const CHANGELOG = "the changelog modal's button: prototype-only words (user, 8 Dec 2026, question 2)"
const PAGE_CONTEXT = "the page-context card's button: prototype-only words (user, 8 Dec 2026, question 2)"
const WORDS_TOOLS = 'the link to the words view and the edit switch: prototype-only tools for the words files themselves, on this computer only (question 2)'
const ALLOWED_IN = {
  'app/views/layouts/v4.njk': {
    'View page changes': CHANGELOG,
    [JSON.stringify(' <button type="button" class="govuk-phase-banner__text-link" id="page-context-modal-trigger" aria-controls="page-context-modal">View requirements</button>')]: PAGE_CONTEXT,
    'Content markdown': WORDS_TOOLS,
    '"Edit content markdown"': WORDS_TOOLS,
    '"Close editor"': WORDS_TOOLS
  },
  'app/views/v4/certificates-of-compliance/cancel-certificate-email-preview.njk': { 'aria-label="GOV.UK"': LOGO, 'GOV.UK': LOGO },
  'app/views/v4/certificates-of-compliance/macros/cancel-email-preview/template.njk': { 'aria-label="GOV.UK"': LOGO, 'GOV.UK': LOGO },
  'app/lib/v4/allocation-layer.js': { '"Rachel Adams"': MOCK_PERSON, '"Sarah Sheridan"': MOCK_PERSON },
  'app/lib/v4/allocation-workflows.js': {
    '"v4/includes/allocation/workflow-settings.content.md: no tab words for "': DEV_ERROR,
    '"v4/includes/allocation/tabs-list.content.md: no words for "': DEV_ERROR,
    '"Not submitted"': STATUS_VALUE
  },
  'app/lib/v4/packaging-submissions.js': {
    '"Plastic household packaging is 40% lower than last period with no change in sales. Check the plastic tonnage and re-submit."': RECORD_EXAMPLE,
    '"Glass is reported under the wrong packaging type. Move it to primary packaging and re-submit."': RECORD_EXAMPLE,
    '"Glass is now in primary packaging but the total has doubled. Check for a duplicate row and re-submit."': RECORD_EXAMPLE,
    '"The member list has 12 more members than the scheme registered. Confirm the members and re-submit."': RECORD_EXAMPLE
  },
  'app/lib/v4/regulator-nation.js': { '"Northern Ireland"': NATION_VALUE },
  'app/lib/v4/submission-history.js': { '"January to June"': PERIOD_VALUE, '"July to December"': PERIOD_VALUE, '"January to June "': PERIOD_VALUE },
  'app/routes/v4/index.js': { '"Sarah Sheridan"': MOCK_PERSON },
  'app/routes/v4/certificates-of-compliance.js': {
    '"Bethan Williams"': MOCK_PERSON,
    '"James Bennett"': MOCK_PERSON,
    '"Priya Shah"': MOCK_PERSON,
    '"Daniel Okafor"': MOCK_PERSON,
    '"Rachel Adams"': MOCK_PERSON,
    '"Sarah Sheridan"': MOCK_PERSON,
    '"Mark Reynolds"': MOCK_PERSON,
    '"Not submitted"': STATUS_VALUE,
    '"Certificate of compliance"': DOC_TYPE_VALUE,
    '"Packaging data"': DOC_TYPE_VALUE,
    '"Approved person"': DOC_TYPE_VALUE,
    '"H2 2025"': PERIOD_VALUE,
    // The plain-text 404 of the docs embed route /examples/submission-history.
    '"Example certificate not found"': DEV_ERROR,
    '"Organisation name"': CSOC_EXPORT,
    '"Organisation ID"': CSOC_EXPORT,
    '"Regulation 43"': CSOC_EXPORT,
    '"Not compliant"': CSOC_EXPORT,
    '"Recycling obligations"': CSOC_EXPORT,
    '"Not met"': CSOC_EXPORT,
    '"Percentage met"': CSOC_EXPORT,
    '"Total obligation (tonnes)"': CSOC_EXPORT,
    '"Date submitted"': CSOC_EXPORT,
    '"Date accepted"': CSOC_EXPORT,
    '"Assigned to"': CSOC_EXPORT,
    '"Accepted by"': CSOC_EXPORT,
    '"Date cancelled"': CSOC_EXPORT,
    '"Cancelled by"': CSOC_EXPORT,
    '"Status when cancelled"': CSOC_EXPORT,
    '"attachment; filename=\\""': CSOC_EXPORT
  },
  'app/routes/v4/cdp-migration.js': {
    '"UK limited company"': ORG_TYPE_VALUE,
    '"Limited liability partnership"': ORG_TYPE_VALUE,
    '"Limited partnership"': ORG_TYPE_VALUE,
    '"Overseas organisation registered with Companies House"': ORG_TYPE_VALUE,
    '"Compliance scheme"': PRODUCER_TYPE_VALUE,
    '"Large producer"': PRODUCER_TYPE_VALUE,
    '"Small producer"': PRODUCER_TYPE_VALUE,
    '"Not submitted"': STATUS_VALUE,
    '"Auto accepted"': STATUS_VALUE,
    '"January to June"': PERIOD_VALUE,
    '"July to December"': PERIOD_VALUE,
    '"Approved person"': PERSON_TYPE_VALUE,
    '"Delegated person"': PERSON_TYPE_VALUE,
    '"Admin user"': PERSON_TYPE_VALUE,
    '"Basic user"': PERSON_TYPE_VALUE,
    '"attachment; filename=\\"registration-"': HTTP_HEADER,
    '"attachment; filename=\\"packaging-data-"': HTTP_HEADER
  }
}

// Still to move. Each area's commit takes its entries off; done when empty.
// A folder entry covers every file under it.
const NOT_YET_MOVED = []

// ---- What counts as words -------------------------------------------------

const MARK = '\u0001'
// Keys whose value is never words: classes, links, names, ids, form values, settings.
const NOT_WORDS_KEYS = new Set(['classes', 'href', 'name', 'id', 'idPrefix', 'value', 'type', 'attributes', 'for', 'src', 'action', 'method', 'autocomplete', 'inputmode', 'pattern', 'role', 'format', 'size', 'key', 'module', 'icon', 'colour', 'color', 'sort', 'width', 'tag', 'element', 'behaviour', 'preventDoubleClick', 'spellcheck', 'rows', 'variant', 'url', 'path', 'include', 'macro', 'slot', 'state', 'status', 'view', 'tab', 'lane', 'mode', 'field', 'filter', 'workflow', 'returnUrl', 'backLink', 'actionUrl', 'formAction', 'cells', 'defaultDirection', 'idParam', 'checked'])
const notWordsKey = k => NOT_WORDS_KEYS.has(k) || /(Classes|Href|Url|Id|Name|Key|Value|Attributes)$/.test(k)
const WORDS_KEY = /text|html|label|hint|caption|legend|title|heading|message|summary|placeholder|prefix|suffix/i
// A path or format handed to a function or filter: pageContent("v4/…"), date("D MMMM YYYY").
const NOT_WORDS_ARGS = new Set(['pageContent', 'date', 'replace', 'split', 'startsWith', 'endsWith', 'indexOf', 'includes', 'ffOn'])
// Ids the templates pass about: tab, filter and sort names, flag values.
const ID_TOKENS = new Set(['mine', 'unassigned', 'unallocated', 'team', 'completed', 'own', 'met', 'none', 'all', 'true', 'false', 'ascending', 'descending', 'button', 'zzz'])
// Attributes a person reads or hears (value only on an input button).
const SPOKEN_ATTRS = /\b(aria-label|alt|title|placeholder|value)\s*=\s*("([^"]*)"|'([^']*)')/gi

const hasLetters = s => /[A-Za-z]/.test(s.replace(/<[^>]*>?|^[^<]*>/g, ' ').replace(/&[a-z]+;|&#\d+;/gi, ''))
// No spaces and a path, link, class, field name or id: never words on its own.
// A plain lower-case word ("submission") is words: it ends up in a sentence.
const isToken = s => { const t = s.trim(); return !/\s/.test(t) && !/^[A-Z]/.test(t) && (/[^a-z]/.test(t) || ID_TOKENS.has(t)) }
// A CSS selector that starts with an id or class, such as "#people tbody tr".
const isSelector = s => /^[#.][\w-]+(\s+[#.]?[\w-]+([#.][\w-]+)*)*$/.test(s.trim())

// Text between tags, and spoken attribute values.
function visibleText (src) {
  const out = []
  const s = src
    .replace(/\{#[\s\S]*?#\}/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}/g, MARK)
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, tag => {
      const button = /^<input\b[^>]*\btype\s*=\s*["'](submit|button|reset)["']/i.test(tag)
      for (const m of tag.matchAll(SPOKEN_ATTRS)) {
        if (m[1].toLowerCase() === 'value' && !button) continue
        const v = (m[3] !== undefined ? m[3] : m[4]).split(MARK).join(' ')
        if (hasLetters(v)) out.push(m[1] + '="' + v.trim() + '"')
      }
      return ' '
    })
  for (const line of s.split('\n')) {
    const t = line.split(MARK).join(' ').replace(/\s+/g, ' ').trim()
    if (hasLetters(t)) out.push(t)
  }
  return out
}

// String values in {{ }} and {% %}: macro params, {% set %}, output, joins.
// Not: values compared with ==, keys looked up (words["a-b"]), include paths.
// A {% set x %}…{% endset %} block keeps its body outside the node's fields.
const fieldsOf = node => node.typename === 'Set' && node.body ? node.fields.concat('body') : (node.fields || [])
const SKIP_PARENTS = new Set(['Compare', 'CompareOperand', 'LookupVal', 'In', 'Include', 'Import', 'FromImport', 'Extends', 'Is'])
function literals (ast) {
  const out = []
  ;(function visit (node, parent, field, key) {
    if (!node || typeof node !== 'object') return
    if (node.typename === 'Literal') {
      const v = node.value
      if (typeof v !== 'string' || !hasLetters(v)) return
      if (parent && SKIP_PARENTS.has(parent.typename)) return
      if (parent && parent.typename === 'Pair' && field === 'key') return
      if (key && notWordsKey(key)) return
      if (parent && /^(FunCall|Filter)$/.test(parent.typename) && field === 'args' && NOT_WORDS_ARGS.has(parent.name && parent.name.value)) return
      if ((isToken(v) || isSelector(v)) && !(key && WORDS_KEY.test(key))) return
      out.push((key ? key + ': ' : '') + JSON.stringify(v))
      return
    }
    if (node.typename === 'Pair') {
      visit(node.key, node, 'key')
      visit(node.value, node, 'value', typeof node.key.value === 'string' ? node.key.value : key)
      return
    }
    // a NodeList's children belong to its parent's field
    const list = node.typename === 'NodeList'
    for (const f of fieldsOf(node)) {
      const c = node[f]
      if (Array.isArray(c)) c.forEach(x => visit(x, list ? parent : node, list ? field : f, key))
      else if (c && typeof c === 'object') visit(c, node, f, key)
    }
  })(ast, null, null, null)
  return out
}

const templateWords = src => visibleText(src).concat(literals(nunjucks.parser.parse(src)))

// JS: every string of two or more words outside comments. A string compared
// with == or used as a case is a data value (a status), not words on a page.
const twoWords = s => /[A-Za-z]/.test(s) && /\S[^\S\n]+\S/.test(s.trim())
function jsWords (src) {
  const out = []
  let i = 0
  let prev = '' // the code just before the string
  while (i < src.length) {
    const c = src[i]
    if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue }
    if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2); i = i < 0 ? src.length : i + 2; continue }
    if (c === '/' && /([=(,:;!&|?{}[]|return)$/.test(prev.trimEnd() || '(')) { // a regex literal
      let inClass = false
      for (i++; i < src.length && (src[i] !== '/' || inClass); i++) {
        if (src[i] === '\\') i++
        else if (src[i] === '[') inClass = true
        else if (src[i] === ']') inClass = false
      }
      for (i++; /[a-z]/.test(src[i] || ''); i++);
      prev = 'x'
      continue
    }
    if (c === '"' || c === "'" || c === '`') {
      const start = i
      let s = ''
      for (i++; i < src.length && src[i] !== c; i++) {
        if (src[i] === '\\') { s += src[++i]; continue }
        if (c === '`' && src[i] === '$' && src[i + 1] === '{') {
          let depth = 1
          for (i += 2; i < src.length && depth; i++) depth += src[i] === '{' ? 1 : src[i] === '}' ? -1 : 0
          i--
          s += ' ' + MARK + ' '
          continue
        }
        s += src[i]
      }
      i++
      const before = prev.trimEnd()
      const after = src.slice(i, i + 6).trimStart()
      const compared = /(===|!==|==|!=|\bcase)$/.test(before) || /^(===|!==|==|!=)/.test(after)
      const isKey = /^:/.test(after) && /[{,]$/.test(before)
      if (!compared && !isKey && !/require\($/.test(before) && twoWords(s.split(MARK).join(' ').replace(/<[^>]*>/g, ' '))) {
        out.push('line ' + src.slice(0, start).split('\n').length + ': ' + JSON.stringify(s))
      }
      prev = 'x'
      continue
    }
    prev = (prev + c).slice(-12)
    i++
  }
  return out
}

// A JS hit without its "line N: ", to match ALLOWED_IN.
const unlined = h => h.replace(/^line \d+: /, '')
const wordsIn = file => {
  const src = fs.readFileSync(file, 'utf8')
  const hits = file.endsWith('.njk') ? templateWords(src) : jsWords(src)
  const inFile = ALLOWED_IN[rel(file)] || {}
  return hits.filter(h => !ALLOWED[h] && !inFile[unlined(h)])
}

// ---- The checks -----------------------------------------------------------

const inScope = [
  ...walk(path.join(ROOT, 'app/views/v4')).filter(f => f.endsWith('.njk')),
  path.join(ROOT, 'app/views/layouts/v4.njk'),
  ...walk(path.join(ROOT, 'app/routes/v4')).filter(f => f.endsWith('.js')),
  ...walk(path.join(ROOT, 'app/lib/v4')).filter(f => f.endsWith('.js'))
].filter(f => !OUT_OF_SCOPE.test(rel(f)) && !PROTOTYPE_ONLY[rel(f)])

const notYetMoved = f => NOT_YET_MOVED.some(entry => rel(f) === entry || (entry.endsWith('/') && rel(f).startsWith(entry)))

describe('v4 words live in words files', () => {
  test.each(inScope.filter(f => !notYetMoved(f)).map(rel))('%s has no words of its own', file => {
    expect(wordsIn(path.join(ROOT, file))).toEqual([])
  })

  // An entry left on the list after its words moved would hide new words.
  // (Jest fails test.each on an empty list, so only while it has entries.)
  if (NOT_YET_MOVED.length) test.each(NOT_YET_MOVED)('%s still has words to move (take it off NOT_YET_MOVED when not)', entry => {
    const files = inScope.filter(f => rel(f) === entry || (entry.endsWith('/') && rel(f).startsWith(entry)))
    expect(files.length).toBeGreaterThan(0)
    expect(files.some(f => wordsIn(f).length > 0)).toBe(true)
  })
})

describe('what counts as words', () => {
  test.each([
    ['<p>Save your changes</p>', ['Save your changes']],
    ['<a aria-label="Close the panel" href="/x"></a>', ['aria-label="Close the panel"']],
    ['<input type="submit" value="Continue">', ['value="Continue"']],
    ['{% set backLinkText = "Back to home" %}', ['"Back to home"']],
    ['{{ govukButton({ text: "Save" }) }}', ['text: "Save"']],
    ['{{ x | default("No data") }}', ['"No data"']],
    ['{% set noun = "submission" %}', ['"submission"']],
    ['{{ "Error: " if err }}{{ title }}', ['"Error: "']],
    ['{% set hint %}{{ govukHint({ text: "Hidden words" }) }}{% endset %}', ['text: "Hidden words"']]
  ])('flags %s', (src, hits) => expect(templateWords(src)).toEqual(hits))

  test.each([
    '{% set words = pageContent("v4/registration/index") %}{{ words.heading }}',
    '{{ govukButton({ text: words.save, classes: "govuk-button--secondary", href: "/v4/a?b=c" }) }}',
    '{% if status == "Not submitted" %}{% endif %}{{ words.status["Not submitted"] }}',
    '{% include "v4/includes/footer.njk" %}{% set tab = "mine" %}{{ x | date("D MMMM YYYY") }}',
    '<input type="hidden" name="org-id" value="Acme">{# A comment #}<!-- a comment -->',
    '{{ wrcTable({ cells: "date", defaultDirection: "desc" }) }}',
    '{% set items = "#assign-to-people .govuk-radios__item" %}{% set rows = "#distribute-people tbody tr" %}'
  ])('does not flag %s', src => expect(templateWords(src)).toEqual([]))

  test('JS: flags strings of two or more words, not data values or code', () => {
    const src = [
      "var a = 'Enter how many ' + noun + 's to assign'",
      'var b = `Regulation 43`',
      "if (s === 'Not submitted') {}",
      "switch (s) { case 'Not met': break }",
      "var c = { 'Not met': 1 }",
      "var d = require('../a b')",
      '// a comment with words',
      "var e = /a b/.test(x) ? 'one' : 'two'"
    ].join('\n')
    expect(jsWords(src)).toEqual(['line 1: "Enter how many "', 'line 1: "s to assign"', 'line 2: "Regulation 43"'])
  })

  test('JS: a per-file exception matches a string on any line', () => {
    expect(jsWords("\n\nvar a = 'Regulation 43'").map(unlined)).toEqual(['"Regulation 43"'])
  })
})

// ---- {gaps} match what the code fills (question 8) --------------------------

const pageContent = require('../../app/lib/page-content')
// Gaps a later replace fills: {n_s} and {n} in tab summaries (scenario S2).
const FILLED_LATER = new Set(['n_s', 'n'])

// Each `words.a.b | fill(…)` in a template whose words and fill values the
// template names: a {gap} in the words that the fill does not give would show
// on the page as "{gap}". With one value and a fill written out in full
// ({ orgName: … }), a value the words no longer have a gap for fails too.
function gapProblems (src) {
  const wordsVars = {}
  for (const m of src.matchAll(/set\s+(\w+)\s*=\s*pageContent\("([^"]+)"\)/g)) wordsVars[m[1]] = pageContent.load(m[2])
  const ast = nunjucks.parser.parse(src)
  const sets = {}
  const fills = []
  ;(function visit (node, parent) {
    if (!node || typeof node !== 'object') return
    if (node.typename === 'Set' && node.targets.length === 1 && node.value) sets[node.targets[0].value] = node.value
    const isFill = n => n && n.typename === 'Filter' && n.name.value === 'fill'
    if (isFill(node) && !(isFill(parent) && parent.args.children[0] === node)) fills.push(node)
    for (const f of fieldsOf(node)) {
      const c = node[f]
      if (Array.isArray(c)) c.forEach(x => visit(x, node.typename === 'NodeList' ? parent : node))
      else if (c && typeof c === 'object') visit(c, node)
    }
  })(ast, null)

  // The words a node stands for, or null when the template does not say.
  const resolve = node => {
    if (!node) return null
    if (node.typename === 'Group') return resolve(node.children[0])
    if (node.typename === 'InlineIf') { const a = resolve(node.body); const b = resolve(node.else_); return a && b && a.concat(b) }
    if (node.typename === 'Symbol') return sets[node.value] ? resolve(sets[node.value]) : null
    if (node.typename !== 'LookupVal') return null
    const keys = []
    let n = node
    for (; n.typename === 'LookupVal'; n = n.target) {
      if (n.val.typename !== 'Literal') return null
      keys.unshift(n.val.value)
    }
    if (n.typename !== 'Symbol' || !wordsVars[n.value]) return null
    const v = keys.reduce((w, k) => (w && typeof w === 'object' ? w[k] : undefined), wordsVars[n.value])
    return v === undefined ? null : [v]
  }
  const keysOf = arg => {
    if (arg.typename === 'Dict') return arg.children.map(p => p.key.value)
    const groups = resolve(arg)
    if (!groups || !groups.every(g => typeof g === 'object')) return null
    return Object.keys(groups[0]).filter(k => groups.every(g => k in g))
  }

  const problems = []
  for (const outer of fills) {
    const args = []
    let target = outer
    while (target.typename === 'Filter' && target.name.value === 'fill') {
      args.push(target.args.children[1])
      target = target.args.children[0]
    }
    const keySets = args.map(keysOf)
    const values = resolve(target)
    if (keySets.some(k => !k) || !values || !values.every(v => typeof v === 'string')) continue
    const keys = new Set(keySets.flat())
    for (const v of values) {
      const gaps = [...v.matchAll(/\{(\w+)\}/g)].map(m => m[1]).filter(g => !FILLED_LATER.has(g))
      for (const g of gaps) if (!keys.has(g)) problems.push(JSON.stringify(v) + ': nothing fills {' + g + '}')
      // a [Placeholder] has no gaps until its words are written
      if (values.length === 1 && args.every(a => a.typename === 'Dict') && !/^\[.*\]$/.test(v)) {
        for (const k of keys) if (!gaps.includes(k)) problems.push(JSON.stringify(v) + ': has no {' + k + '} for the value the page fills')
      }
    }
  }
  return problems
}

describe('every {gap} in v4 words is filled', () => {
  const templates = inScope.filter(f => f.endsWith('.njk') && /\|\s*fill\(/.test(fs.readFileSync(f, 'utf8')))
  test.each(templates.map(rel))('%s', file => {
    expect(gapProblems(fs.readFileSync(path.join(ROOT, file), 'utf8'))).toEqual([])
  })

  test('the check finds a gap nothing fills, and a fill with no gap', () => {
    // pageTitle: "Confirm and send cancellation email - {orgName} - GOV.UK"
    const src = '{% set words = pageContent("v4/certificates-of-compliance/cancel-certificate-check") %}'
    expect(gapProblems(src + '{{ words.pageTitle | fill({ orgName: "A" }) }}')).toEqual([])
    expect(gapProblems(src + '{{ words.pageTitle | fill({ name: "A" }) }}').length).toBe(2)
  })
})

// ---- The package's words on v4 pages (scenario S10) -------------------------

test('every word the defra-internal-frontend package asks for has its v4 words', () => {
  const { t, WORDING } = require('../../app/lib/defra-internal-frontend')
  const missing = []
  pageContent.middleware({ path: '/v4/x' }, {}, () => {
    for (const key of Object.keys(WORDING)) if (!t('en', key)) missing.push(key)
  })
  expect(missing).toEqual([])
})

// ---- The chrome's words on v4 pages ----------------------------------------

// layouts/v4.njk and lib/navigation.js read v4/includes/chrome/chrome.content.md on a
// v4 page; v3 keeps the words written in navigation.js.
test('every chrome word v4 asks for has its v4 words', () => {
  const { buildAccountNavigation } = require('../../app/lib/navigation')
  const chrome = pageContent.load('v4/includes/chrome/chrome')
  const layout = fs.readFileSync(path.join(ROOT, 'app/views/layouts/v4.njk'), 'utf8')
  const asked = [...layout.matchAll(/_chromeWords\.([\w.]+)/g)].map(m => m[1])
  expect(asked.length).toBeGreaterThan(0)
  // The Defra footer in layouts/main.njk reads _chromeWords.footer as _footerWords on v4 pages
  const main = fs.readFileSync(path.join(ROOT, 'app/views/layouts/main.njk'), 'utf8')
  const footerAsked = [...main.matchAll(/_footerWords\.([\w.]+)/g)].map(m => 'footer.' + m[1])
  expect(footerAsked.length).toBeGreaterThan(0)
  const missing = asked.concat(footerAsked).filter(k => !k.split('.').reduce((w, x) => w && w[x], chrome))
  let v4Menu
  pageContent.middleware({ path: '/v4/x' }, {}, () => { v4Menu = buildAccountNavigation({ userName: 'A' }) })
  for (const item of v4Menu) for (const k of ['text', 'visuallyHiddenText']) if (k in item && !item[k]) missing.push('account menu ' + k)
  expect(missing).toEqual([])
  expect(v4Menu).toEqual([
    { text: 'A', visuallyHiddenText: chrome.accountNavigation.signedInAs },
    { text: chrome.accountNavigation.signOut, href: '#' }
  ])
  // Outside v4, v3's words, as written in navigation.js
  expect(buildAccountNavigation({ userName: 'A' })).toEqual([
    { text: 'A', visuallyHiddenText: 'Signed in as ' },
    { text: 'Sign out', href: '#' }
  ])
})
