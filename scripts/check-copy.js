#!/usr/bin/env node
/**
 * Block wording changes nobody agreed.
 *
 * Reads the staged diff of every .njk template, pulls out user-facing
 * wording (text between tags, and text/html/label-style macro params), and
 * cancels out wording that was only moved. Anything left — wording added or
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
// shortcut: .njk only — wording in route files (error messages) and JSON data is not checked yet
const COPY_KEYS = 'text|html|titleText|label|hint|caption|legend|summaryText|descriptionText|heading|errorMessage|placeholder'
const PARAM_RE = new RegExp('\\b(?:' + COPY_KEYS + ')\\s*:\\s*(["\'])((?:(?!\\1).)*)\\1', 'g')

const norm = s => s.replace(/\s+/g, ' ').trim()

// Wording on one line of a template.
function fragments (line) {
  const out = []
  let m
  while ((m = PARAM_RE.exec(line))) out.push(m[2])
  const text = line
    .replace(/\{#[\s\S]*?(#\}|$)/g, ' ')
    .replace(/\{%[\s\S]*?(%\}|$)/g, ' ')
    .replace(/\{\{[\s\S]*?(\}\}|$)/g, ' ')
    .replace(/<[^>]*>?/g, ' ')
    .replace(/^[^<]*>/, ' ')
  if (!/^\s*\w+\s*:\s*\S/.test(line)) out.push(text) // a macro param line's wording comes from PARAM_RE
  return out
    .map(f => norm(f.replace(/\{\{[\s\S]*?\}\}|\{%[\s\S]*?%\}|<[^>]*>/g, ' ')))
    .filter(f => /[A-Za-z]{2}/.test(f))
    .filter(f => !/[;{}=]|\(\)|^[a-z-]+$|\b[a-z]\w*\.[a-z]+[A-Z]/.test(f)) // code, class and property names, not wording
    .filter(f => !/^\[[^\]]+\]$/.test(f)) // a [Placeholder]
    .filter(f => !/^(?:&\w+;|\s)+$/.test(f))
}

// The part of a line outside comments, <script> and <style>; st carries an open block to the next line.
function visible (line, st) {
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
    const m = /\{#|<!--|<script\b|<style\b/i.exec(line.slice(i))
    if (!m) return out + line.slice(i)
    out += line.slice(i, i + m.index)
    st.in = { '{#': '#}', '<!--': '-->' }[m[0]] || '</' + m[0].slice(1).toLowerCase() + '>'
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
  for (const line of diff.split('\n')) {
    if (line.startsWith('diff --git')) { before = {}; after = {}; continue }
    if (/^(\+\+\+|---|@@|index |new file|deleted file|\\)/.test(line)) continue
    const body = line.slice(1)
    if (line[0] === ' ') { visible(body, before); visible(body, after); continue }
    const sign = line[0] === '+' ? 1 : line[0] === '-' ? -1 : 0
    if (!sign) continue
    for (const f of fragments(visible(body, sign > 0 ? after : before))) count[f] = (count[f] || 0) + sign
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
  if (/Copy-from-user:\s*\S/.test(command)) process.exit(0)
  const git = args => execSync('git ' + args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  const stagedFiles = git('diff --cached --name-only').split('\n')
  const diff = git("diff --cached -U100000 -- '*.njk'")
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
