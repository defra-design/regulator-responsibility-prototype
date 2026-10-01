#!/usr/bin/env node
/*
 * find-copy.js — find every copy of a piece of wording in a GOV.UK Prototype
 * Kit prototype, grouped by how far it sits from the file being changed, with
 * the pages that show each copy. Read-only: it changes no file, and --json
 * only writes a new file outside the project.
 *
 * Usage (from the prototype's folder):
 *   node <skill>/find-copy.js "<text>" --from <file-or-folder> [flags]
 *   node <skill>/find-copy.js --pages <file> [<file>...]
 *
 * Examples:
 *   node <skill>/find-copy.js "Your details" --from app/views/apply/your-details.html
 *   node <skill>/find-copy.js "Your details" --from app/views/apply --new "About you"
 *   node <skill>/find-copy.js --pages app/views/includes/contact.html
 *
 * Flags:
 *   --from <path>     the file or folder the change starts from. Matches are
 *                     grouped into rings: that folder, then each folder above
 *                     it, then everywhere else. Default: app/views.
 *   --new "<text>"    the new wording: also find where it is already used,
 *                     and when each wording was last added or removed
 *   --exclude <path>  leave a folder out of "everywhere" (repeatable), for
 *                     example a finished version that must not change
 *   --json <file>     write the full result to a new file outside the
 *                     project, for example in the system's temp folder
 *   --pages <files>   only list the pages that show these files
 *
 * It searches app/ (views, routes, data and other code), but not
 * app/assets. A view's page address is its path under app/views without the
 * extension, which is how the kit serves it. Files in includes, macros,
 * layouts, partials or components folders, and files starting with "_", are
 * not pages: their pages are the ones that include, import or extend them.
 * PROTOTYPE_URL sets the address (default http://localhost:3000).
 */
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const BASE = (process.env.PROTOTYPE_URL || 'http://localhost:3000').replace(/\/$/, '')
const SEARCH_EXT = /\.(njk|html|js|json|md|csv)$/
const VIEW_EXT = /\.(njk|html)$/
const NOT_PAGE_DIR = /(^|\/)(includes|macros|layouts|partials|components)(\/|$)/

const args = process.argv.slice(2)
function flagValues (name) {
  const out = []
  args.forEach(function (a, i) { if (a === '--' + name && args[i + 1] !== undefined) out.push(args[i + 1]) })
  return out
}
function usage () {
  console.error('Usage: node find-copy.js "<text>" --from <file-or-folder> [--new "<text>"] [--exclude <path>] [--json <file>]')
  console.error('       node find-copy.js --pages <file> [<file>...]')
  process.exit(1)
}

// The project: the nearest folder up with a package.json and an app/ folder
function projectRoot () {
  let dir = process.cwd()
  for (;;) {
    if (fs.existsSync(path.join(dir, 'package.json')) && fs.existsSync(path.join(dir, 'app'))) return dir
    const up = path.dirname(dir)
    if (up === dir) { console.error('Run this from a GOV.UK Prototype Kit prototype (no app/ folder found).'); process.exit(1) }
    dir = up
  }
}
const ROOT = projectRoot()
const APP = path.join(ROOT, 'app')
const VIEWS = path.join(APP, 'views')
const rel = function (p) { return path.relative(ROOT, p).split(path.sep).join('/') }

function walk (dir, out) {
  if (!fs.existsSync(dir)) return out
  fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
    // Symbolic links are skipped: they can point outside the project
    if (e.name === 'node_modules' || e.name.startsWith('.') || e.isSymbolicLink()) return
    const p = path.join(dir, e.name)
    if (e.isDirectory()) { if (p !== path.join(APP, 'assets')) walk(p, out) } else if (SEARCH_EXT.test(e.name)) out.push(p)
  })
  return out
}

// ---- Which pages show a view file ----
// Every view's references to other views, keyed by path under app/views
const viewFiles = walk(VIEWS, []).filter(function (f) { return VIEW_EXT.test(f) })
const viewKey = function (f) { return path.relative(VIEWS, f).split(path.sep).join('/') }
const usedBy = {} // view key → view keys that include/import/extend it
const allKeys = viewFiles.map(viewKey)
function addUse (target, by) { (usedBy[target] = usedBy[target] || new Set()).add(by) }
viewFiles.forEach(function (f) {
  const text = fs.readFileSync(f, 'utf8')
  const by = viewKey(f)
  // A plain path: {% include "folder/file.html" %}
  const plain = /\{%-?\s*(?:include|import|from|extends)\s+["']([^"']+)["']/g
  let m
  while ((m = plain.exec(text))) {
    let target = m[1]
    if (target.startsWith('.')) target = path.posix.normalize(path.posix.join(path.posix.dirname(by), target))
    addUse(target, by)
  }
  // A path built from a variable: {% include version + "/includes/file.njk" %}
  // (or with ~, Nunjucks' join).
  // The fixed end is matched against every view; where several match, the
  // one in the referring file's own top folder wins.
  const built = /\{%-?\s*(?:include|import|from|extends)\s+[A-Za-z_][\w.]*\s*[+~]\s*["']([^"']+)["']/g
  while ((m = built.exec(text))) {
    const tail = m[1].replace(/^\//, '')
    const candidates = allKeys.filter(function (k) { return k === tail || k.endsWith('/' + tail) })
    const top = by.split('/')[0]
    const own = candidates.filter(function (k) { return k.split('/')[0] === top })
    ;(own.length ? own : candidates).forEach(function (k) { addUse(k, by) })
  }
})
function isPage (key) {
  const base = path.posix.basename(key)
  return !NOT_PAGE_DIR.test(path.posix.dirname(key)) && !base.startsWith('_') && !/^layout/.test(base)
}
function pageUrl (key) {
  const noExt = key.replace(VIEW_EXT, '')
  return BASE + '/' + (path.posix.basename(noExt) === 'index' ? path.posix.dirname(noExt).replace(/^\.$/, '') : noExt)
}
// Pages that show a view, following includes up to 6 levels
function pagesFor (key) {
  const pages = new Set()
  const seen = new Set()
  ;(function up (k, depth) {
    if (seen.has(k) || depth > 6) return
    seen.add(k)
    if (isPage(k) && fs.existsSync(path.join(VIEWS, k))) pages.add(pageUrl(k))
    ;(usedBy[k] || []).forEach(function (p) { up(p, depth + 1) })
  })(key, 0)
  return Array.from(pages).sort()
}

// ---- --pages mode ----
if (args[0] === '--pages') {
  const files = args.slice(1)
  if (!files.length) usage()
  files.forEach(function (f) {
    const abs = path.resolve(ROOT, f)
    if (!abs.startsWith(VIEWS + path.sep)) { console.log(rel(abs) + '\n  not a view, so no page address'); return }
    const pages = pagesFor(viewKey(abs))
    console.log(rel(abs) + '\n' + (pages.length ? pages.map(function (u) { return '  ' + u }).join('\n') : '  no page shows it'))
  })
  process.exit(0)
}

// ---- Find mode ----
const text = args[0]
if (!text || text.startsWith('--')) usage()
if (text.length > 1000) { console.error('The wording to find is over 1,000 characters. Use a shorter part of it.'); process.exit(1) }
const fromArg = flagValues('from')[0] || 'app/views'
const from = path.resolve(ROOT, fromArg)
if (!from.startsWith(ROOT + path.sep) || !fs.existsSync(from)) { console.error('--from must be a file or folder in the project: ' + fromArg); process.exit(1) }
const newText = flagValues('new')[0]
if (newText && newText.length > 1000) { console.error('The new wording is over 1,000 characters. Use a shorter part of it.'); process.exit(1) }
const excludes = flagValues('exclude').map(function (e) { return path.resolve(ROOT, e) }).filter(function (e) {
  const inside = e.startsWith(ROOT + path.sep)
  if (!inside) console.error('Ignoring --exclude outside the project: ' + rel(e))
  return inside
})
const jsonOut = flagValues('json')[0]

// The rings: the starting folder, then each folder above it up to app/views
// (or app/, when the change starts outside the views)
const start = fs.statSync(from).isDirectory() ? from : path.dirname(from)
const top = start.startsWith(VIEWS) ? VIEWS : APP
const rings = []
for (let d = start; d.startsWith(top); d = path.dirname(d)) rings.push(d)
const ringOf = function (file) {
  for (let i = 0; i < rings.length; i++) if (file.startsWith(rings[i] + path.sep)) return i
  return rings.length
}
// Matches outside the rings, by what kind of file holds them
function kindOf (file) {
  const r = rel(file)
  if (/\.js$/.test(r)) return 'Code (routes, filters and helpers: may hold download and CSV copy people see)'
  if (/\.(json|csv)$/.test(r)) return 'Data'
  if (/\.md$/.test(r) || /^app\/docs\//.test(r)) return 'Documents'
  return 'Other files'
}

// `other` is the other wording: when one contains the other ("Your details"
// and "Your details and address"), the longer one is blanked out of each line
// first, so neither is counted as the other
// Comment openers and closers, by file type
const COMMENTS = {
  view: [['{#', '#}'], ['<!--', '-->']],
  code: [['/*', '*/']]
}
// For each line, the stretches of it that are inside a comment, as
// [start, end] pairs. A comment can run over several lines. In code, strings
// and regular expressions are followed, so '/*' inside one starts nothing; a
// template string (backticks) can run over several lines too.
// Known gap: a regular expression straight after a brace-less if (…),
// while (…) or for (…) is read as division, which is rare.
const REGEX_BEFORE = /[(=,:[!&|?{};+\-*%<>~^]$|(^|[^\w$])(return|typeof|case|in|of|delete|void|throw|new)$/
function commentSpans (lines, file) {
  const isCode = /\.js$/.test(file)
  const pairs = VIEW_EXT.test(file) ? COMMENTS.view : isCode ? COMMENTS.code : []
  let open = null // the closer we are waiting for
  let template = false // inside a template string that carries on to the next line
  return lines.map(function (line) {
    const spans = []
    let start = 0
    let quote = template ? '`' : null
    let i = 0
    while (i < line.length) {
      if (open) {
        if (line.startsWith(open, i)) { spans.push([start, i + open.length]); i += open.length; open = null } else i++
        continue
      }
      const c = line[i]
      if (quote) {
        if (c === '\\') { i += 2; continue }
        if (c === quote) quote = null
        i++
        continue
      }
      if (isCode && (c === '"' || c === "'" || c === '`')) { quote = c; i++; continue }
      if (isCode && line.startsWith('//', i)) { spans.push([i, line.length]); break }
      // A regular expression, such as /^\/*/: skip to its closing slash
      if (isCode && c === '/' && !line.startsWith('/*', i) && REGEX_BEFORE.test(line.slice(0, i).trimEnd() || '(')) {
        let j = i + 1
        let inClass = false
        while (j < line.length) {
          if (line[j] === '\\') { j += 2; continue }
          if (line[j] === '[') inClass = true
          else if (line[j] === ']') inClass = false
          else if (line[j] === '/' && !inClass) break
          j++
        }
        i = j + 1
        continue
      }
      const opener = pairs.find(function (p) { return line.startsWith(p[0], i) })
      if (opener) { open = opener[1]; start = i; i += opener[0].length; continue }
      i++
    }
    if (open) spans.push([start, line.length])
    // Only a template string carries on to the next line; other quotes end here
    template = quote === '`'
    return spans
  })
}
// A match is a comment only when every place it appears on the line is
// inside a comment
function escapeRe (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }
function inComment (line, needle, ignoreCase, spans) {
  if (!spans.length) return false
  // Positions from the line itself, so capitals that change length when
  // lowered can't shift them
  const re = new RegExp(escapeRe(needle), ignoreCase ? 'giu' : 'gu')
  let m
  let any = false
  while ((m = re.exec(line))) {
    any = true
    const at = m.index
    const end = at + m[0].length
    if (!spans.some(function (s) { return at >= s[0] && end <= s[1] })) return false
    if (m[0].length === 0) re.lastIndex++
  }
  return any
}

function find (needle, ignoreCase, other) {
  const hits = []
  const lowered = needle.toLowerCase()
  // Blank out the other wording first when it contains this one, ignoring
  // capitals when the search does
  const hide = other && other.length > needle.length && other.toLowerCase().includes(lowered) ? other : null
  const hideRe = hide ? new RegExp(hide.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), ignoreCase ? 'giu' : 'gu') : null
  walk(APP, []).forEach(function (f) {
    if (excludes.some(function (e) { return f === e || f.startsWith(e + path.sep) })) return
    const lines = fs.readFileSync(f, 'utf8').split('\n')
    const spans = commentSpans(lines, f)
    lines.forEach(function (raw, i) {
      // Blanked with the same number of spaces, so positions still line up
      const line = hideRe ? raw.replace(hideRe, function (m) { return ' '.repeat(m.length) }) : raw
      const found = ignoreCase ? line.toLowerCase().includes(lowered) : line.includes(needle)
      if (found) hits.push({ file: f, line: i + 1, text: raw.trim().slice(0, 160), comment: inComment(line, needle, ignoreCase, spans[i]) })
    })
  })
  return hits
}

const exact = find(text, false, newText)
const exactKeys = new Set(exact.map(function (h) { return h.file + ':' + h.line }))
// Same words, different capitals: often the same copy, written as a heading in one place and mid-sentence in another
const nearby = find(text, true, newText).filter(function (h) { return !exactKeys.has(h.file + ':' + h.line) })

function describe (h) {
  const out = { file: rel(h.file), line: h.line, text: h.text, ring: ringOf(h.file) }
  // A template comment ({# … #}) or code comment is usually not copy
  if (h.comment) out.comment = true
  if (out.ring === rings.length) out.kind = kindOf(h.file)
  if (h.file.startsWith(VIEWS + path.sep) && VIEW_EXT.test(h.file)) out.pages = pagesFor(viewKey(h.file))
  return out
}

// When a wording was last added or removed: the newest deliberate change wins
function history (needle) {
  try {
    const pathspec = ['app'].concat(excludes.map(function (e) { return ':(exclude)' + rel(e) }))
    return execFileSync('git', ['log', '-S' + needle, '--format=%h %as %s', '-n', '5', '--'].concat(pathspec), { cwd: ROOT, encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'ignore'] })
      .trim().split('\n').filter(Boolean)
  } catch (e) { return ['(no git history)'] }
}

const result = {
  text: text,
  from: rel(from),
  rings: rings.map(rel),
  excluded: excludes.map(rel),
  matches: exact.map(describe),
  otherCapitals: nearby.map(describe),
  history: history(text)
}
if (newText) {
  result.newText = newText
  result.newMatches = find(newText, false, text).map(describe)
  result.newHistory = history(newText)
}

// ---- Report ----
function printMatch (m) {
  console.log('  ' + m.file + ':' + m.line + (m.comment ? '  (comment)' : '') + '  ' + m.text)
  if (!m.pages || m.comment) return
  if (!m.pages.length) { console.log('    no page found: unused, or included by a path built in a way this script cannot follow'); return }
  console.log('    ' + m.pages.slice(0, 5).join('\n    ') + (m.pages.length > 5 ? '\n    … and ' + (m.pages.length - 5) + ' more page(s)' : ''))
}
console.log('"' + text + '" — ' + result.matches.length + ' match(es) from ' + result.from + (excludes.length ? ', leaving out ' + result.excluded.join(', ') : '') + '\n')
result.rings.forEach(function (name, i) {
  const inRing = result.matches.filter(function (m) { return m.ring === i })
  console.log('Ring ' + (i + 1) + ': ' + name + ' — ' + inRing.length + ' match(es)' + (i > 0 ? ' (' + result.matches.filter(function (m) { return m.ring <= i }).length + ' in total up to here)' : ''))
  inRing.forEach(printMatch)
})
const outside = result.matches.filter(function (m) { return m.ring === rings.length })
if (outside.length) {
  console.log('\nOutside ' + rel(top) + ' — ' + outside.length + ' match(es):')
  Array.from(new Set(outside.map(function (m) { return m.kind }))).forEach(function (kind) {
    const these = outside.filter(function (m) { return m.kind === kind })
    console.log(kind + ' — ' + these.length)
    these.forEach(printMatch)
  })
}
if (result.otherCapitals.length) {
  // Copy first: views and code that are not comments. Comments and documents
  // are listed briefly, as they are rarely the same copy.
  const copy = result.otherCapitals.filter(function (m) { return !m.comment && m.kind !== 'Documents' })
  const rest = result.otherCapitals.filter(function (m) { return m.comment || m.kind === 'Documents' })
  console.log('\nSame words, different capitals — check each by hand (' + copy.length + '):')
  copy.forEach(function (m) { console.log('  ' + m.file + ':' + m.line + '  ' + m.text) })
  if (rest.length) {
    console.log('In comments and documents (' + rest.length + '), usually not text people see:')
    rest.slice(0, 10).forEach(function (m) { console.log('  ' + m.file + ':' + m.line + (m.comment ? '  (comment)' : '') + '  ' + m.text) })
    if (rest.length > 10) console.log('  … and ' + (rest.length - 10) + ' more (use --json to see them all).')
  }
}
console.log('\nLast added or removed ("' + text + '"):\n  ' + result.history.join('\n  '))
if (newText) {
  console.log('\n"' + newText + '" is already used ' + result.newMatches.length + (result.newMatches.length === 1 ? ' time:' : ' times:'))
  result.newMatches.forEach(function (m) { console.log('  ' + m.file + ':' + m.line + '  ' + m.text) })
  console.log('Last added or removed ("' + newText + '"):\n  ' + result.newHistory.join('\n  '))
}
if (jsonOut) {
  // Never inside the project, and never over an existing file
  const out = path.resolve(ROOT, jsonOut)
  // Compare real paths, so a link or a differently cased path can't get in.
  // macOS and Windows usually ignore case in paths.
  const real = function (p) { try { return fs.realpathSync(p) } catch (e) { return p } }
  const fold = function (p) { return /^(darwin|win32)$/.test(process.platform) ? p.toLowerCase() : p }
  const outReal = fold(path.join(real(path.dirname(out)), path.basename(out)))
  const rootReal = fold(real(ROOT))
  if (outReal === rootReal || outReal.startsWith(rootReal + path.sep)) { console.error('\n--json must be outside the project, so no project file is overwritten: ' + jsonOut); process.exit(1) }
  try { fs.writeFileSync(out, JSON.stringify(result, null, 2), { flag: 'wx' }) } catch (e) {
    console.error('\n--json could not write ' + jsonOut + (e.code === 'EEXIST' ? ': the file already exists' : ': ' + e.code))
    process.exit(1)
  }
  console.log('\nWrote ' + jsonOut)
}
