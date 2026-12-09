// Every words file loads, and every key a template or route asks for is in it.
// A key a content designer renames or deletes would otherwise leave a gap on
// the page with no error.
const fs = require('fs')
const path = require('path')
const pageContent = require('../../app/lib/page-content')

const ROOT = path.join(__dirname, '..', '..')
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])
const files = walk(path.join(ROOT, 'app')).filter(f => /\.(njk|js)$/.test(f) && !f.includes('node_modules') && !f.endsWith('page-content.js'))

// `{% set words = pageContent("name") %}` in a template, `var xWords = pageContent.load('name')` (or pageContent.pageContent, which edit mode marks)
// in JS: one variable per words file in a file (`_words` in includes, so they never clash with the page's).
const LOAD = /\{%-?\s*set\s+(\w+)\s*=\s*pageContent\("([^"]+)"\)|var\s+(\w+)\s*=\s*pageContent\.(?:load|pageContent)\('([^']+)'\)/g
// words.a.b or words.a["b-c"]; stops at the first part chosen by data (words.a[key]).
const keyRefs = (src, name) => [...src.matchAll(new RegExp('\\b' + name + '((?:\\.[A-Za-z_]\\w*|\\["[^"]+"\\])+)', 'g'))]
  .map(m => [...m[1].matchAll(/\.([A-Za-z_]\w*)|\["([^"]+)"\]/g)].map(p => p[1] || p[2]))

describe('words files', () => {
  const uses = []
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8')
    for (const m of src.matchAll(LOAD)) {
      const name = m[2] || m[4]
      uses.push({ file: path.relative(ROOT, file), name, refs: keyRefs(src, m[1] || m[3]) })
    }
  }

  test('some templates use words files', () => expect(uses.length).toBeGreaterThan(0))

  test.each(uses.map(u => [u.file, u.name, u]))('%s: every key it asks for is in %s', (file, name, u) => {
    const words = pageContent.load(name)
    const missing = u.refs.filter(keys => {
      let v = words
      for (const k of keys) {
        if (typeof v !== 'object' || !(k in v)) return true
        v = v[k]
      }
      return false
    }).map(keys => keys.join('.'))
    expect(missing).toEqual([])
  })
})

describe('fill', () => {
  test('fills the gaps it is given and leaves the rest', () => {
    expect(pageContent.fill('{count} {noun}{n_s}', { count: 2, noun: 'submission' })).toBe('2 submission{n_s}')
    expect(pageContent.fill('Cancel {document} - {orgName}', { document: 'certificate', orgName: undefined })).toBe('Cancel certificate - ')
  })
})

// A macro that takes the page's words (`{% set words = params.words %}`) is
// checked against the words file of every page that imports it.
describe('macros that take the page\'s words', () => {
  const macros = files.filter(f => f.endsWith('template.njk') && /\{%-?\s*set\s+words\s*=\s*params\.words\s*%\}/.test(fs.readFileSync(f, 'utf8')))
  const cases = macros.flatMap(t => {
    const macroPath = path.relative(path.join(ROOT, 'app', 'views'), path.join(path.dirname(t), 'macro.njk'))
    return files.filter(f => fs.readFileSync(f, 'utf8').includes('"' + macroPath + '"')).map(page => {
      const load = /pageContent\("([^"]+)"\)/.exec(fs.readFileSync(page, 'utf8'))
      return [path.relative(ROOT, t), path.relative(ROOT, page), load && load[1]]
    })
  })

  test('every such macro is imported by a page with a words file', () => {
    expect(cases.length).toBeGreaterThanOrEqual(macros.length)
    expect(cases.filter(c => !c[2])).toEqual([])
  })

  test.each(cases)('%s: every key it asks for is in the words of %s', (template, page, name) => {
    const words = pageContent.load(name)
    const missing = keyRefs(fs.readFileSync(path.join(ROOT, template), 'utf8'), 'words').filter(keys => {
      let v = words
      for (const k of keys) {
        if (typeof v !== 'object' || !(k in v)) return true
        v = v[k]
      }
      return false
    }).map(keys => keys.join('.'))
    expect(missing).toEqual([])
  })
})

describe('/content tables', () => {
  const { groups } = require('../../app/lib/content-view')
  test('each group with its own section is its own table', () => {
    const t = groups({ section: 'Top', back: 'Back', banners: { section: 'Banners', title: 'Done' }, plain: { a: 'A' } })
    expect(t.map(g => g.section)).toEqual(['Top', 'Banners'])
    expect(t[0].rows.map(r => r[0].text)).toEqual(['back', 'plain.a'])
    expect(t[1].rows).toEqual([[{ text: 'banners.title' }, { text: 'Done' }]])
  })
})

// Tab, column and sub navigation words that allocation-workflows.js reads by
// a key chosen in code, which the key check above cannot see.
describe('v4 allocation words read in JS', () => {
  const wf = require('../../app/lib/v4/allocation-workflows')
  const words = x => typeof x === 'string' && x.length > 0
  test.each(['submission', 'application'])('every tab has its words (%s)', noun => {
    for (const t of wf.adminTabs(noun).concat(wf.ownWorkTabs(noun))) {
      expect([t.id, [t.label, t.summaryText, t.captionText, t.emptyText].every(words)]).toEqual([t.id, true])
    }
  })
  test('every CSoC column and the producer type navigation have their words', () => {
    const c = wf.certificates
    const columns = ['direct-producer', 'compliance-scheme'].flatMap(p =>
      [{}, { obligations: true }].flatMap(o => c.columnsFor(p, o).concat(c.searchColumnsFor(p, o))))
    expect(columns.filter(col => !words(col.label)).map(col => col.key)).toEqual([])
    expect(words(c.subNav.ariaLabel) && c.subNav.items.every(i => words(i.label))).toBe(true)
  })
})

describe('lookup: the words for a data value', () => {
  const tags = 'v4/certificates-of-compliance/includes/status-tags'
  test('gives the words a value has', () => {
    expect(pageContent.lookup(tags, 'submissionStatus', 'Pending', pageContent.load)).toBe(pageContent.load(tags).submissionStatus.Pending)
  })
  test('fails loudly, naming the file and the value, for a value the file does not list', () => {
    expect(() => pageContent.lookup(tags, 'submissionStatus', 'Withdrawn', pageContent.load)).toThrow(/status-tags\.content\.md: submissionStatus has no words for "Withdrawn"/)
    expect(() => pageContent.lookup(tags, 'noSuchGroup', 'Pending', pageContent.load)).toThrow(/noSuchGroup has no words for "Pending"/)
  })
})

// The tags look their words up by the status value, which the key test above cannot see.
// Values: deriveDisplayStatus in app/routes/v4/certificates-of-compliance.js,
// buildCurrentYearSubmissions in app/lib/coc-utils.js, buildPreviousCertificates in app/lib/data/certificates.js.
describe('v4 CSoC submission status tags', () => {
  test.each(['Pending', 'Accepted', 'Cancelled', 'Not submitted', 'Submitted'])('%s has its words', status => {
    const label = pageContent.load('v4/certificates-of-compliance/includes/status-tags').submissionStatus[status]
    expect(typeof label === 'string' && label.length > 0).toBe(true)
  })
})
