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

// `{% set words = pageContent("name") %}` in a template, `var xWords = pageContent.load('name')`
// in JS: one variable per words file in a file (`_words` in includes, so they never clash with the page's).
const LOAD = /\{%-?\s*set\s+(\w+)\s*=\s*pageContent\("([^"]+)"\)|var\s+(\w+)\s*=\s*pageContent\.load\('([^']+)'\)/g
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
