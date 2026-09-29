#!/usr/bin/env node
/*
 * build-index.js — turn <outDir>/manifest.json into README.md (table per flow)
 * and index.html (screens inline). Labels for flows come from the flow file.
 *
 *   node build-index.js <flow-file>
 */
const fs = require('fs')
const path = require('path')
const { settings, loadManifest } = require('./lib')

const flowFile = process.argv[2]
if (!flowFile) { console.error('Usage: node build-index.js <flow-file>'); process.exit(1) }
const spec = require(path.resolve(flowFile))
const { OUT, HOST, ORIGIN } = settings(spec.start)
const m = loadManifest(OUT)
if (!m.length) { console.error('No manifest at ' + OUT); process.exit(1) }
const date = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
// Headings and notes come from the live service, so escape everything that
// could open a tag or leave an attribute, and encode link paths.
const esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;') }
const encPath = function (p) { return p.split('/').map(encodeURIComponent).join('/') }
const rel = function (u) { return u.replace(ORIGIN, '') }
const title = spec.title || HOST

const md = ['# ' + title + ' — screens by user flow', '', 'Captured ' + date + ' from ' + ORIGIN + '. Full page, 1280px wide.', '', spec.intro || '', '']
const html = ['<!doctype html><html><head><meta charset="utf-8"><title>' + esc(title) + '</title><style>body{font-family:-apple-system,Helvetica,Arial,sans-serif;max-width:1100px;margin:2rem auto;padding:0 1rem;color:#0b0c0c}h2{margin-top:3rem;border-bottom:2px solid #b1b4b6;padding-bottom:.25rem}figure{margin:1.5rem 0;padding:1rem;border:1px solid #b1b4b6}figcaption{margin-bottom:.5rem}img{max-width:100%;border:1px solid #ddd}code{font-size:.85em;color:#505a5f}.warn{background:#fff3cd;padding:.5rem;border-left:4px solid #f47738}</style></head><body><h1>' + esc(title) + ' — screens by user flow</h1><p>Captured ' + date + ' from ' + esc(ORIGIN) + '. Full page, 1280px wide.</p><p>' + esc(spec.intro || '') + '</p>']
const human = function (folder) { return folder.replace(/^\d+-/, '').replace(/-/g, ' ').replace(/^./, function (c) { return c.toUpperCase() }) }
for (const key of Object.keys(spec.flows)) {
  const rows = m.filter(function (e) { return (e.journey || e.flow.split('/')[0]) === key })
  if (!rows.length) continue
  const label = spec.flows[key].label
  md.push('## ' + key + ' — ' + label, '')
  html.push('<h2>' + esc(key + ' — ' + label) + '</h2>')
  const subs = []; rows.forEach(function (e) { const sub = e.sub || e.flow.split('/')[1] || ''; if (!subs.includes(sub)) subs.push(sub) })
  for (const sub of subs) {
    const subRows = rows.filter(function (e) { return (e.sub || e.flow.split('/')[1] || '') === sub })
    if (sub) { const sl = (spec.flows[key].subs && spec.flows[key].subs[sub]) || human(sub); md.push('### ' + sub + ' — ' + sl, ''); html.push('<h3>' + esc(sub + ' — ' + sl) + '</h3>') }
    md.push('| # | Screen | H1 | URL | Note |', '|---|---|---|---|---|')
    for (const e of subRows) {
      const warn = /BUG|DATA CHANGE/.test(e.note); const href = e.flow + '/' + e.file; const link = encPath(href)
      md.push('| ' + e.file.slice(0, 2) + ' | [' + e.file + '](' + href + ') | ' + e.h1 + ' | `' + rel(e.url) + '` | ' + (warn ? '**' + e.note + '**' : e.note) + ' |')
      html.push('<figure><figcaption><strong>' + esc(href) + '</strong> — ' + esc(e.h1) + '<br><code>' + esc(rel(e.url)) + '</code>' + (e.note ? '<p' + (warn ? ' class="warn"' : '') + '>' + esc(e.note) + '</p>' : '') + '</figcaption><a href="' + esc(link) + '"><img loading="lazy" src="' + esc(link) + '" alt="' + esc(e.h1) + '"></a></figure>')
    }
    md.push('')
  }
}
html.push('</body></html>')
fs.writeFileSync(path.join(OUT, 'README.md'), md.join('\n'))
fs.writeFileSync(path.join(OUT, 'index.html'), html.join('\n'))
console.log('Wrote README.md and index.html for ' + m.length + ' screens in ' + OUT)
