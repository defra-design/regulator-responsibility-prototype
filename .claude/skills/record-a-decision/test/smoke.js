#!/usr/bin/env node
/*
 * smoke.js — prove record-a-decision's render.js works in a GOV.UK Prototype
 * Kit. Run by the skills repo's scripts/test-in-new-kit.js, which sets
 * KIT_DIR (the kit) and SKILL_DIR (this skill as installed). Without them it
 * uses the current folder and this skill's own folder.
 *
 * Renders the template and the example in a temporary folder outside the
 * kit, with marked loaded from the kit. Checks both paste cleanly, that "-"
 * prints the HTML, and that every paste problem is warned about. Changes
 * nothing in the kit. Exits non-zero on the first failure.
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const { spawnSync } = require('child_process')

const KIT = process.env.KIT_DIR || process.cwd()
const SKILL = process.env.SKILL_DIR || path.join(__dirname, '..')

function check (ok, what) {
  console.log((ok ? '  ✓ ' : '  ✗ ') + what)
  if (!ok) process.exit(1)
}

const out = fs.mkdtempSync(path.join(os.tmpdir(), 'decision-smoke-'))
process.on('exit', function () { fs.rmSync(out, { recursive: true, force: true }) })

function render (args) {
  const r = spawnSync('node', [path.join(SKILL, 'render.js')].concat(args), { cwd: KIT, encoding: 'utf8' })
  return { code: r.status, stdout: r.stdout || '', stderr: r.stderr || '' }
}

for (const file of ['template.md', 'example.md']) {
  const md = path.join(out, file)
  fs.copyFileSync(path.join(SKILL, file), md)
  const r = render([md])
  const html = path.join(out, file.replace(/\.md$/, '.html'))
  check(r.code === 0 && !/Warning/.test(r.stderr), file + ' renders with no warnings')
  const page = fs.readFileSync(html, 'utf8')
  check(/<h2[^>]*>Risk<\/h2>/.test(page) && /<table>/.test(page), file + ' has its sections and tables')
}

const printed = render([path.join(out, 'example.md'), '-'])
check(printed.code === 0 && /^<!DOCTYPE html>/.test(printed.stdout) && /<li>/.test(printed.stdout), '"-" prints the HTML, with a list inside a table cell')

const bad = path.join(out, 'bad.md')
fs.writeFileSync(bad, '---\nx: 1\n---\n<!-- note -->\n\n  | A |\n|---|\n| - |\n\n[link](/a-path)\n')
const warned = render([bad, '-']).stderr.split('\n').filter(function (l) { return /^Warning/.test(l) })
check(warned.length === 5, 'warns about front matter, comments, indented tables, "-" cells and short links')

const txt = path.join(out, 'notes.txt')
fs.writeFileSync(txt, '# Notes\n')
check(render([txt]).code !== 0 && fs.readFileSync(txt, 'utf8') === '# Notes\n', 'refuses to overwrite a file that does not end in .md')

console.log('record-a-decision smoke test passed')
