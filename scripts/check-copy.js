#!/usr/bin/env node
/**
 * Block wording changes nobody agreed.
 *
 * Reads the staged diff of templates (.njk), words files (.content.md), and JS and JSON under app/,
 * pulls out user-facing wording, and cancels out wording
 * that was only moved. Wording is text between tags in a template, and in any
 * file the value of a key ending in label, text, title, heading, caption,
 * hint, legend, message, html, description, summary or placeholder
 * (text:, captionText:, pageTitle =, "label": …), with the strings joined to it by +, and
 * every value in a words file, split at its {gaps}. Data keys such as status,
 * name or orgName are left alone, so mock data is not treated as copy. Anything left — wording added or
 * removed — must appear in the Content section of an open brief
 * (briefs/*.md, status not done, or a brief staged in this commit).
 *
 * Usage:
 *   node scripts/check-copy.js          check the staged diff
 *   As a Claude Code PreToolUse hook on `git commit` it reads the hook JSON
 *   from stdin; a `Copy-from-user:` trailer in the commit message lets a
 *   small change through when the user gave the wording in chat.
 *
 * Exit 2 (blocks the hook) when unagreed wording is found.
 */
const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')

const ROOT = path.join(__dirname, '..')
// shortcut: in JS and JSON only keys ending in a copy word count (label, text, title…); wording under other keys (type:, name:) is not checked
const COPY_KEY = '\\b\\w*?(?:label|text|title|heading|caption|hint|legend|message|html|description|summary|placeholder)'
const PARAM_RE = new RegExp(COPY_KEY + '["\']?\\s*[:=]\\s*(["\'`])((?:\\\\.|(?!\\1).)*)\\1', 'gi')
// Diffed paths: wording in generated files and change records is not prototype copy.
const PATHS = "'*.njk' '*.content.md' 'app/*.js' 'app/*.json' ':(exclude)*.min.js' ':(exclude)app/data/changelog.json' ':(exclude)app/data/changes/*' ':(exclude)app/docs/*'"
const isCode = file => /\.(js|json)$/.test(file)
const isWords = file => /\.content\.md\b/.test(file)
const unescape = s => s.replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\n/g, ' ').replace(/\\(.)/g, '$1')

const norm = s => s.replace(/\s+/g, ' ').trim()

// Strings joined on with + after a copy key: text: "" + docType + " submitted " + notMet
const JOINED_RE = /^\s*\+\s*(?:[\w.]+\s*\+\s*)*(["'`])((?:\\.|(?!\1).)*)\1/

// A words file line's value, split at its {gaps}: "{Producer} requested to cancel" gives "requested to cancel".
function wordsFragments (line) {
  if (/^\s*(#|---)/.test(line)) return []
  const m = /^\s*(?:[\w-]+\s*:|-)\s*(.*)$/.exec(line)
  let value = m ? m[1] : line
  const quoted = /^(["'])(.*)\1\s*$/.exec(value)
  if (quoted) value = quoted[1] === '"' ? unescape(quoted[2]) : quoted[2].replace(/''/g, "'")
  return clean(value.split(/\{\w+\}/))
}

// Wording on one line; code (JS, JSON) only has wording under copy keys.
function fragments (line, code, words) {
  if (words) return wordsFragments(line)
  const out = []
  let m
  while ((m = PARAM_RE.exec(line))) {
    out.push(unescape(m[2]).replace(/\$\{[^}]*\}/g, ' '))
    let rest = line.slice(m.index + m[0].length)
    let j
    while ((j = JOINED_RE.exec(rest))) {
      out.push(unescape(j[2]))
      rest = rest.slice(j[0].length)
    }
  }
  if (code) return clean(out)
  const text = line
    .replace(/\{#[\s\S]*?(#\}|$)/g, ' ')
    .replace(/\{%[\s\S]*?(%\}|$)/g, ' ')
    .replace(/\{\{[\s\S]*?(\}\}|$)/g, ' ')
    .replace(/<[^>]*>?/g, ' ')
    .replace(/^[^<]*>/, ' ')
  if (!/^\s*\w+\s*:\s*\S/.test(line)) out.push(text) // a macro param line's wording comes from PARAM_RE
  return clean(out)
}

function clean (out) {
  return out
    .map(f => norm(f.replace(/\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}|<[^>]*>/g, ' ')))
    .filter(f => /[A-Za-z]{2}/.test(f))
    .filter(f => !/[;{}=]|\(\)|^[a-z-]+$|\b[a-z]\w*\.[a-z]+[A-Z]/.test(f)) // code, class and property names, not wording
    .filter(f => !/^\[[^\]]+\]$/.test(f)) // a [Placeholder]
    .filter(f => !/^(?:&\w+;|\s)+$/.test(f))
}

// The part of a line outside comments (and, in templates, <script> and <style>); st carries an open block to the next line.
const OPENERS = { njk: /\{#|<!--|<script\b|<style\b/i, code: /\/\*|(?:^|[\s;,{(])\/\// }
function visible (line, st, code) {
  let out = ''
  let i = 0
  while (i < line.length) {
    if (st.in) {
      const j = line.indexOf(st.in, i)
      if (j < 0) return out
      i = j + st.in.length
      st.in = null
      continue
    }
    const m = OPENERS[code ? 'code' : 'njk'].exec(line.slice(i))
    if (!m) return out + line.slice(i)
    out += line.slice(i, i + m.index)
    if (m[0].endsWith('//')) return out + m[0].slice(0, -2) // a line comment runs to the end of the line
    st.in = { '{#': '#}', '<!--': '-->', '/*': '*/' }[m[0]] || '</' + m[0].slice(1).toLowerCase() + '>'
    i += m.index + m[0].length
  }
  return out
}

// Net wording added and removed in a unified diff, moves cancelled out.
// Give it full-file context (git diff -U100000) so blocks opened outside a hunk are known.
function netChanges (diff) {
  const count = {}
  let before = {}
  let after = {}
  let code = false
  let words = false
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git')) { before = {}; after = {}; code = isCode(line); words = isWords(line); continue }
    if (/^(\+\+\+|---|@@|index |new file|deleted file|similarity|rename |\\)/.test(line)) continue
    const body = line.slice(1)
    if (words) {
      const sign = line[0] === '+' ? 1 : line[0] === '-' ? -1 : 0
      for (const f of sign ? fragments(body, false, true) : []) count[f] = (count[f] || 0) + sign
      continue
    }
    if (line[0] === ' ') { visible(body, before, code); visible(body, after, code); continue }
    const sign = line[0] === '+' ? 1 : line[0] === '-' ? -1 : 0
    if (!sign) continue
    for (const f of fragments(visible(body, sign > 0 ? after : before, code), code)) count[f] = (count[f] || 0) + sign
  }
  const added = []
  const removed = []
  for (const [f, n] of Object.entries(count)) {
    if (n > 0) added.push(f)
    if (n < 0) removed.push(f)
  }
  return { added, removed }
}

// The Content sections of open briefs, as one searchable string.
function agreedCopy (stagedFiles) {
  const dir = path.join(ROOT, 'briefs')
  if (!fs.existsSync(dir)) return ''
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.md') && !f.startsWith('_'))
    .map(f => ({ f, s: fs.readFileSync(path.join(dir, f), 'utf8') }))
    .filter(({ f, s }) => !/^status:\s*done\b/m.test(s) || stagedFiles.includes('briefs/' + f))
    .map(({ s }) => (s.split(/^## 4\. Content/m)[1] || '').split(/^## 5\./m)[0])
    .map(norm)
    .join('\n')
}

function unagreed (diff, agreed) {
  const { added, removed } = netChanges(diff)
  const missing = f => !agreed.includes(f)
  return { added: added.filter(missing), removed: removed.filter(missing) }
}

function readHookCommand () {
  if (process.stdin.isTTY) return ''
  try { return JSON.parse(fs.readFileSync(0, 'utf8')).tool_input.command || '' } catch (e) { return '' }
}

if (require.main === module) {
  const command = readHookCommand()
  // The hook's `if` filter lets through commands it cannot parse, so check this really is a commit.
  if (command && !/\bgit\s+commit\b/.test(command)) process.exit(0)
  if (/Copy-from-user:\s*\S/.test(command)) process.exit(0)
  const git = args => execSync('git ' + args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  const stagedFiles = git('diff --cached --name-only').split('\n')
  const diff = git('diff --cached -U100000 -- ' + PATHS)
  const { added, removed } = unagreed(diff, agreedCopy(stagedFiles))
  if (!added.length && !removed.length) process.exit(0)
  const list = (title, xs) => xs.length ? title + '\n' + xs.map(x => '  "' + x + '"').join('\n') + '\n' : ''
  process.stderr.write(
    'Copy check: this commit changes wording that is not in an open brief\'s Content section.\n\n' +
    list('Added:', added) + list('Removed:', removed) +
    '\nUndo any change the user did not ask for. If the user gave this wording, add it to the brief\'s Content table,\n' +
    'or for a small change with no brief add a "Copy-from-user: <where they gave it>" trailer to the commit message.\n'
  )
  process.exit(2)
}

module.exports = { fragments, netChanges, unagreed }
