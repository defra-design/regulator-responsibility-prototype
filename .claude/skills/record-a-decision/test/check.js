// Self-check for render.js: node .claude/skills/record-a-decision/test/check.js
const assert = require('assert')
const fs = require('fs')
const path = require('path')
const { render, problems } = require('../render.js')

const dir = path.join(__dirname, '..')
for (const file of ['template.md', 'example.md']) {
  const md = fs.readFileSync(path.join(dir, file), 'utf8')
  assert.deepStrictEqual(problems(md), [], file + ' should paste cleanly')
  assert.match(render(md), /<h2[^>]*>Risk<\/h2>/, file + ' should render')
}
assert.strictEqual(problems('---\nx: 1\n---\n<!-- c -->\n  | a |\n| - |\n[l](/path)').length, 5)
console.log('record-a-decision: ok')
