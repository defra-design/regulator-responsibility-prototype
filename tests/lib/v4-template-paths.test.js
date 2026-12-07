// Every v4 template path written in v4 code points at a file that exists.
// A wrong include path only fails when that page or state is opened, so a
// move or rename that misses one would otherwise pass every other test.
const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..', '..')
const VIEWS = path.join(ROOT, 'app', 'views')
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)])

const files = ['app/views/v4', 'app/routes/v4', 'app/lib/v4']
  .flatMap(d => walk(path.join(ROOT, d)))
  .filter(f => /\.(njk|js)$/.test(f))

// "v4/….njk", version ~ "/….njk" or version + '/….njk', and words names
// read with pageContent("…") or pageContent.load('…')
const refsOf = src => [
  ...[...src.matchAll(/["'](v4\/[\w/.-]+\.njk)["']/g)].map(m => m[1]),
  ...[...src.matchAll(/version\s*[~+]\s*["'](\/[\w/.-]+\.njk)["']/g)].map(m => 'v4' + m[1]),
  ...[...src.matchAll(/pageContent(?:\.load)?\(["'](v4\/[\w/.-]+)["']\)/g)].map(m => m[1] + '.content.md')
]

test('every v4 template and words path in v4 code exists', () => {
  const missing = []
  for (const f of files) {
    for (const ref of refsOf(fs.readFileSync(f, 'utf8'))) {
      if (!fs.existsSync(path.join(VIEWS, ref))) missing.push(path.relative(ROOT, f) + ' → ' + ref)
    }
  }
  expect(missing).toEqual([])
})

test('the check finds each kind of path', () => {
  expect(refsOf('{% include "v4/a/b.njk" %} {% include version ~ "/c.njk" %} d.version + \'/e.njk\' pageContent("v4/f") pageContent.load(\'v4/g\')'))
    .toEqual(['v4/a/b.njk', 'v4/c.njk', 'v4/e.njk', 'v4/f.content.md', 'v4/g.content.md'])
})
