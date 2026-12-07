#!/usr/bin/env node
// Renders a decision record's Markdown to the HTML preview people copy into
// Confluence, and warns about anything that does not paste cleanly.
// Usage: node render.js <decision-record.md> [out.html | -]
//   out defaults to the .md path with .html; "-" prints the HTML instead.
const fs = require('fs')
const path = require('path')
// marked is loaded from the project the skill runs in: a plugin lives outside it.
function loadMarked () {
  try { return require('module').createRequire(path.join(process.cwd(), 'package.json'))('marked').marked } catch (e) {
    console.error('Cannot find the marked package. Run this from the prototype folder, after: npm install --save-dev marked@15')
    process.exit(1)
  }
}

const STYLE = 'body{font-family:Arial,sans-serif;max-width:900px;margin:40px auto;padding:0 20px;line-height:1.5;color:#0b0c0c}h2{margin-top:48px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #b1b4b6;padding:10px;text-align:left;vertical-align:top}thead{background:#f3f2f1}blockquote{margin:20px 0;padding:0 20px;border-left:5px solid #b1b4b6}'

// Things that break or clutter a Confluence paste.
function problems (md) {
  const found = []
  if (/^---\n/.test(md)) found.push('front matter at the top')
  if (/<!--/.test(md)) found.push('an HTML comment')
  if (/^[ \t]+\|/m.test(md)) found.push('an indented table')
  if (/\|\s*-\s*\|/.test(md.replace(/^\|(\s*:?-{3,}:?\s*\|)+$/gm, ''))) found.push('a table cell holding only "-" (leave it empty)')
  if (/\]\((?!https?:\/\/)[^)]+\)/.test(md)) found.push('a link that is not a full web address')
  return found
}

function render (md) {
  const title = (md.match(/^# (.+)$/m) || [, 'Decision record'])[1]
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="script-src 'none'"><title>${esc(title)}</title><style>${STYLE}</style></head><body>${loadMarked().parse(md)}</body></html>\n`
}

module.exports = { render, problems }

if (require.main === module) {
  const [input, output] = process.argv.slice(2)
  if (!input) { console.error('Usage: node render.js <decision-record.md> [out.html | -]'); process.exit(1) }
  const md = fs.readFileSync(input, 'utf8')
  for (const p of problems(md)) console.error('Warning: ' + p)
  const html = render(md)
  if (output === '-') process.stdout.write(html)
  else {
    const out = output || input.replace(/\.md$/, '.html')
    if (path.resolve(out) === path.resolve(input)) { console.error('Output would overwrite the input: name the .html file'); process.exit(1) }
    fs.writeFileSync(out, html)
    console.error('Wrote ' + path.resolve(out))
  }
}
