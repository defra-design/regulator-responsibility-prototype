#!/usr/bin/env node
/*
 * build-index.js — turn <outDir>/manifest.json into README.md (table per flow)
 * and index.html (screens inline). Labels for flows come from the flow file.
 *
 *   node .claude/skills/live-service-screens/build-index.js flows/rwd-dev9-regulators.js
 */
const fs = require('fs')
const path = require('path')
const { OUT, HOST, ORIGIN, loadManifest } = require('./lib')

const spec = require(path.resolve(process.argv[2] || (__dirname + '/flows/rwd-dev9-regulators.js')))
const m = loadManifest()
if (!m.length) { console.error('No manifest at ' + OUT); process.exit(1) }
const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
const esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;') }
const rel = function (u) { return u.replace(ORIGIN, '') }

const md = ['# ' + (spec.title || HOST) + ' — screens by user flow', '', 'Captured ' + date + ' from ' + ORIGIN + '. Full page, 1280px wide.', '', spec.intro || '', '']
const html = ['<!doctype html><html><head><meta charset="utf-8"><title>' + esc(spec.title || HOST) + '</title><style>body{font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:1100px;margin:2rem auto;padding:0 1rem;color:#0b0c0c}h2{margin-top:3rem;border-bottom:2px solid #b1b4b6;padding-bottom:.25rem}figure{margin:1.5rem 0;padding:1rem;border:1px solid #b1b4b6}figcaption{margin-bottom:.5rem}img{max-width:100%;border:1px solid #ddd}code{font-size:.85em;color:#505a5f}.warn{background:#fff3cd;padding:.5rem;border-left:4px solid #f47738}</style></head><body><h1>' + esc(spec.title || HOST) + ' — screens by user flow</h1><p>Captured ' + date + ' from ' + esc(ORIGIN) + '. Full page, 1280px wide.</p><p>' + esc(spec.intro || '') + '</p>']
for (const key of Object.keys(spec.flows)) {
  const rows = m.filter(function (e) { return e.flow === key })
  if (!rows.length) continue
  const label = spec.flows[key].label
  md.push('## ' + key + ' — ' + label, '', '| # | Screen | H1 | URL | Note |', '|---|---|---|---|---|')
  html.push('<h2>' + esc(key + ' — ' + label) + '</h2>')
  for (const e of rows) {
    const warn = /BUG|DATA CHANGE/.test(e.note)
    md.push('| ' + e.file.slice(0, 2) + ' | [' + e.file + '](' + key + '/' + e.file + ') | ' + e.h1 + ' | `' + rel(e.url) + '` | ' + (warn ? '**' + e.note + '**' : e.note) + ' |')
    html.push('<figure><figcaption><strong>' + esc(e.file) + '</strong> — ' + esc(e.h1) + '<br><code>' + esc(rel(e.url)) + '</code>' + (e.note ? '<p' + (warn ? ' class="warn"' : '') + '>' + esc(e.note) + '</p>' : '') + '</figcaption><a href="' + key + '/' + e.file + '"><img loading="lazy" src="' + key + '/' + e.file + '" alt="' + esc(e.h1) + '"></a></figure>')
  }
  md.push('')
}
html.push('</body></html>')
fs.writeFileSync(path.join(OUT, 'README.md'), md.join('\n'))
fs.writeFileSync(path.join(OUT, 'index.html'), html.join('\n'))
console.log('Wrote README.md and index.html for ' + m.length + ' screens in ' + OUT)
