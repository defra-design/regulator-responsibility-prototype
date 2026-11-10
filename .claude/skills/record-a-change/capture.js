#!/usr/bin/env node
/*
 * capture.js — screenshot a page of a GOV.UK Prototype Kit prototype for a
 * change record, cropped to the part that changed.
 *
 * Usage (from the prototype's folder, with the prototype running):
 *   node <skill>/capture.js <slug> after  <page> "<label>" [--section=<heading>|--selector=<css>]
 *   node <skill>/capture.js <slug> before <page> "<label>" --from=<commit> [--section=…|--selector=…]
 *
 * Examples:
 *   node <skill>/capture.js apply-new-contact-step after /apply/contact "Contact page" --section="Your details"
 *   node <skill>/capture.js apply-new-contact-step before /apply/contact "Contact page" --section="Your details" --from=3f2a1bc
 *
 * <page> is a path starting with "/". Pass the same crop to before and after,
 * so the pair lines up.
 *
 * --from takes the before shot from git, once the work is done: it puts the
 * files under app/ that changed since that commit back to how they were,
 * waits for the prototype to serve the old version, takes the shot, and puts
 * every file back. It never touches git's index, so nothing is ever staged.
 * It refuses if any of those files has uncommitted changes, and only puts back
 * a file that is still exactly as it left it. Without --from, "before"
 * captures the page as it is now: use that only before you start editing.
 *
 * Screenshots go to app/assets/images/changes/<slug>/<before|after>--<label>.png,
 * which the kit serves at /public/images/changes/<slug>/.
 *
 * PROTOTYPE_URL sets where the prototype runs (default http://localhost:3000).
 * It must be on this computer, unless HOSTED_PROTOTYPE names the same address.
 * SCREENSHOT_WIDTH sets the browser width (default 1280).
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const { execFileSync } = require('child_process')

function fail (message) { console.error(message); process.exit(1) }
function usage () {
  fail('Usage: node capture.js <slug> <before|after> <page> "<label>" [--section=<heading>|--selector=<css>] [--from=<commit>]\n' +
    '<page> starts with "/". --from (before only) takes the before shot from git.')
}

// The project: the nearest folder up with a package.json
function projectRoot () {
  let dir = process.cwd()
  for (;;) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir
    const up = path.dirname(dir)
    if (up === dir) fail('Run this from the prototype\'s folder (no package.json found).')
    dir = up
  }
}
const ROOT = projectRoot()
function requireFromProject (name) {
  try { return require('module').createRequire(path.join(ROOT, 'package.json'))(name) } catch (e) {
    fail('Could not load ' + name + ' from the prototype. Install it:\n  npm install --save-dev playwright@1 && npx playwright install chromium')
  }
}

const args = process.argv.slice(2)
const flags = args.filter(function (a) { return a.startsWith('--') })
const positional = args.filter(function (a) { return !a.startsWith('--') })
function flagValue (name) {
  const hit = flags.find(function (f) { return f.startsWith('--' + name + '=') })
  return hit ? hit.slice(name.length + 3) : null
}
// Strict, so a mistyped flag can't quietly take the wrong shot
flags.forEach(function (f) {
  if (!/^--(section|selector|from)=./.test(f)) fail('Not a flag this script takes, or it has no value: ' + f + '\nUse --section=…, --selector=… or --from=…, with an equals sign.')
})
if (positional.length > 4) fail('Too many words: put the label in quotes, and use an equals sign in flags (--from=<commit>).')
const [slug, mode, pagePath, label] = positional
if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) usage()
if (mode !== 'before' && mode !== 'after') usage()
if (!pagePath || !pagePath.startsWith('/') || pagePath.startsWith('//')) usage()
const section = flagValue('section')
const selector = flagValue('selector')
const from = flagValue('from')
if (from && mode !== 'before') fail('--from is only for the before shot.')

// Only the user's own prototype: this script opens pages, and with --from it
// changes files on disk while it does
const SERVER = (function () {
  const value = process.env.PROTOTYPE_URL || 'http://localhost:3000'
  try { return new URL(value) } catch (e) { return fail('PROTOTYPE_URL is not a valid address') }
}())
const HOSTED = process.env.HOSTED_PROTOTYPE ? (function () {
  try { return new URL(process.env.HOSTED_PROTOTYPE).origin } catch (e) { return fail('HOSTED_PROTOTYPE is not a valid address') }
}()) : null
if (!['localhost', '127.0.0.1', '[::1]'].includes(SERVER.hostname) && SERVER.origin !== HOSTED) {
  fail('Refusing to capture ' + SERVER.origin + ': it is not on this computer.\nIf it is a prototype hosted online, also set HOSTED_PROTOTYPE=' + SERVER.origin)
}
if (from && SERVER.origin === HOSTED) fail('--from changes files on this computer, so it only works with a prototype running here.')

const labelSlug = String(label || pagePath.split('?')[0].split('/').filter(Boolean).pop() || 'page')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'page'
const outDir = path.join(ROOT, 'app', 'assets', 'images', 'changes', slug)
const outFile = path.join(outDir, mode + '--' + labelSlug + '.png')
const url = SERVER.origin + pagePath
if (mode === 'before' && !from && fs.existsSync(outFile)) {
  fail(path.relative(ROOT, outFile) + ' already exists. To take the before from git, add --from=<commit>. To replace it with the page as it is now, delete it first.')
}

// ---- Git: putting the changed files back to how they were ----
// Old contents are written straight to the files on disk, and the current
// contents written back afterwards. Git's index is never touched, so nothing
// is ever staged: a commit made meanwhile, by anyone, can't pick up the old
// versions.
function git (gitArgs, opts) {
  return execFileSync('git', gitArgs, Object.assign({ cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 }, opts))
}
const crypto = require('crypto')
const hash = function (buf) { return crypto.createHash('sha256').update(buf).digest('hex') }
let restore = null // set while old files are on disk

function timeTravel (commit) {
  let TOP, sha
  try { TOP = git(['rev-parse', '--show-toplevel']).trim() } catch (e) { fail('--from needs the prototype to be in a git repository.') }
  try { sha = git(['rev-parse', '--verify', '--quiet', '--end-of-options', commit + '^{commit}']).trim() } catch (e) { fail('--from: no commit called ' + commit) }
  try { git(['merge-base', '--is-ancestor', sha, 'HEAD']) } catch (e) { fail('--from: ' + commit + ' is not an earlier commit on this branch.') }
  // Paths from the top of the repository, so a prototype in a subfolder works
  const prefix = path.relative(fs.realpathSync(TOP), fs.realpathSync(ROOT)).split(path.sep).join('/')
  const app = (prefix ? prefix + '/' : '') + 'app'
  const topGit = function (a, o) { return git(a, Object.assign({ cwd: TOP }, o)) }
  // Files under app/ that changed since the commit. Change records and their
  // screenshots belong to the record, not the design, so they are left alone.
  // Literal paths: a folder name with [ ] or * in it is not a pattern
  const raw = topGit(['diff', '-z', '--name-status', '--no-renames', sha, 'HEAD', '--', ':(literal)' + app,
    ':(exclude,literal)' + app + '/data/changes', ':(exclude,literal)' + app + '/assets/images/changes', ':(exclude,literal)' + app + '/views/changes'])
  const parts = raw.split('\0').filter(Boolean)
  const changed = []
  for (let i = 0; i < parts.length; i += 2) changed.push({ status: parts[i], file: parts[i + 1] })
  const typeChanged = changed.filter(function (c) { return c.status.charAt(0) === 'T' })
  if (typeChanged.length) fail('--from: these files changed type since ' + commit + ' (for example, became a link), so the before cannot be shown safely:\n  ' + typeChanged.map(function (c) { return c.file }).join('\n  '))
  if (!changed.length) fail('--from: nothing under app/ changed since ' + commit + ', so there is no before to show.')
  const files = changed.map(function (c) { return c.file })
  const abs = function (f) { return path.join(TOP, f) }

  // Never lose work: refuse if any of these files has changes that are not
  // committed, staged or not, or if a file deleted since the commit is back
  const dirty = topGit(['status', '-z', '--porcelain', '--untracked-files=all', '--ignored=matching', '--'].concat(files.map(function (f) { return ':(literal)' + f }))).split('\0').filter(Boolean)
  if (dirty.length) fail('--from: these files have changes that are not committed. Ask the user to commit or stash them first:\n  ' + dirty.join('\n  '))
  const back = changed.filter(function (c) { return c.status === 'D' && fs.existsSync(abs(c.file)) })
  if (back.length) fail('--from: these files were deleted since ' + commit + ' but something is there now, so they were left alone:\n  ' + back.map(function (c) { return c.file }).join('\n  '))

  // The plan: what goes on disk now, and what goes back afterwards
  const plan = changed.filter(function (c) { return c.status !== 'A' }).map(function (c) {
    const old = topGit(['show', sha + ':' + c.file], { encoding: 'buffer' })
    return { file: c.file, old: old, current: c.status === 'D' ? null : fs.readFileSync(abs(c.file)) }
  })

  // A recovery note, written before anything changes, in case this is
  // stopped in a way that gives it no chance to put things back
  // Its own private folder, so no other user or run can share or swap it.
  // Paths are single-quoted, so pasting the command runs nothing else.
  const q = function (p) { return "'" + String(p).replace(/'/g, "'\\''") + "'" }
  const noteDir = fs.mkdtempSync(path.join(os.tmpdir(), 'record-a-change-'))
  const note = path.join(noteDir, 'recovery.txt')
  const restoreCmd = 'cd ' + q(TOP) + ' && git restore --source=HEAD --worktree -- ' + plan.filter(function (p) { return p.current }).map(function (p) { return q(p.file) }).join(' ')
  const removeCmd = plan.filter(function (p) { return !p.current }).map(function (p) { return 'rm ' + q(abs(p.file)) }).join(' && ')
  fs.writeFileSync(note, 'If record-a-change was stopped while taking a before shot, put the files back with:\n' +
    (plan.some(function (p) { return p.current }) ? restoreCmd + '\n' : '') + (removeCmd ? removeCmd + '\n' : '') +
    'Only do this if you have not edited these files since: it puts them back to the last commit.\n', { mode: 0o600, flag: 'wx' })
  console.log('Putting ' + plan.length + (plan.length === 1 ? ' file' : ' files') + ' back to how they were at ' + commit + ' for the before shot.')
  console.log('If this is stopped part way, ' + note + ' says how to put them back.')

  const written = []
  restore = function () {
    restore = null
    const notRestored = []
    // Only the files actually written: a stop part way through writing them
    // leaves the rest untouched
    written.forEach(function (p) {
      const f = abs(p.file)
      // Only put back a file still exactly as this script left it, so an edit
      // made meanwhile is never overwritten
      const now = fs.existsSync(f) ? fs.readFileSync(f) : null
      if (!now || hash(now) !== hash(p.old)) { notRestored.push(p.file); return }
      if (p.current) fs.writeFileSync(f, p.current); else fs.rmSync(f)
    })
    // The note is done with either way: following it now would undo an
    // edit made while the shot was taken
    fs.rmSync(noteDir, { recursive: true, force: true })
    if (notRestored.length) {
      console.error('Left alone, because they changed while the shot was taken, so that change is kept. Check them:\n  ' + notRestored.join('\n  '))
      process.exitCode = 1
    } else {
      console.log('Put every file back.')
    }
  }
  ;['SIGINT', 'SIGTERM', 'SIGHUP'].forEach(function (sig) { process.on(sig, function () { if (restore) restore(); process.exit(1) }) })
  process.on('exit', function () { if (restore) restore() })
  plan.forEach(function (p) {
    fs.mkdirSync(path.dirname(abs(p.file)), { recursive: true })
    fs.writeFileSync(abs(p.file), p.old)
    written.push(p)
  })
}

// ---- Capture ----
;(async function () {
  const { chromium } = requireFromProject('playwright')
  const browser = await chromium.launch({ headless: true })
  const width = Number(process.env.SCREENSHOT_WIDTH) || 1280
  // With --from, the old files are on disk while this waits: give up after
  // 90 seconds, put them back and stop
  let deadline = Infinity
  const timeLeft = function () { return deadline - Date.now() }
  async function load () {
    // A fresh browser each time, so no session left over from earlier skews the page
    const context = await browser.newContext({ viewport: { width: width, height: 900 }, deviceScaleFactor: 1 })
    const page = await context.newPage()
    // The kit restarts after files change: wait up to 30 seconds for it to answer
    let response = null
    for (let i = 0; ; i++) {
      try { response = await page.goto(url, { waitUntil: 'load', timeout: 15000 }); break } catch (e) {
        if (!/ERR_CONNECTION_REFUSED|ERR_EMPTY_RESPONSE|ERR_CONNECTION_RESET/.test(e.message) || i >= 30 || timeLeft() < 1000) {
          await context.close()
          throw new Error(/ERR_CONNECTION_REFUSED/.test(e.message) ? 'The prototype is not answering at ' + SERVER.origin + '. Is it running?' : e.message)
        }
        await new Promise(function (resolve) { setTimeout(resolve, 1000) })
      }
    }
    await page.waitForTimeout(500)
    return { page: page, context: context, status: response ? response.status() : 0, html: await page.content() }
  }
  try {
    let shot
    if (from) {
      const now = await load()
      await now.context.close()
      timeTravel(from)
      deadline = Date.now() + 90000
      // The kit reloads templates at once but restarts for route and lib
      // changes a few seconds later: wait until it serves an old version of
      // the page that has stopped changing
      let prev = null
      let settleAt = 0
      for (let i = 0; i < 60 && timeLeft() > 0; i++) {
        await new Promise(function (resolve) { setTimeout(resolve, 750) })
        try {
          shot = await load()
          if (shot.status === 200 && shot.html !== now.html) {
            if (!settleAt) settleAt = Date.now() + 5000
            // a page that changes on every load (a token or a time) never
            // settles, so take it 5 seconds after the settle time anyway
            if (Date.now() > settleAt && (prev === shot.html || Date.now() > settleAt + 5000)) break
            prev = shot.html
          }
          await shot.context.close()
          shot = null
        } catch (e) { shot = null }
      }
      if (!shot && timeLeft() <= 0) throw new Error('The prototype did not serve the old version of ' + pagePath + ' within 90 seconds, so the files were put back. Check the prototype is running, then try again.')
      if (!shot) {
        shot = await load().catch(function () { return null })
        if (!shot || shot.status !== 200) throw new Error('The prototype did not serve ' + pagePath + ' with the old files (status ' + (shot ? shot.status : 'none') + '). If the page is new, it has no before.')
        console.log('The page looks the same as it does now: this part may not have changed.')
      }
    } else {
      shot = await load()
      if (shot.status !== 200) throw new Error(pagePath + ' returned status ' + shot.status)
    }

    fs.mkdirSync(outDir, { recursive: true })
    const page = shot.page
    if (selector) {
      const target = page.locator(selector).first()
      if (await target.count() === 0) throw new Error('Nothing matches --selector="' + selector + '"')
      await target.screenshot({ path: outFile })
    } else if (section) {
      // A GOV.UK section is a heading and what follows, down to the next rule
      // or heading, with no element around it: measure it in the page
      const clip = await page.evaluate(function (heading) {
        const start = Array.from(document.querySelectorAll('h1, h2, h3')).find(function (h) {
          return h.textContent.trim().toLowerCase() === heading.trim().toLowerCase()
        })
        if (!start) return null
        const box = start.getBoundingClientRect()
        let top = box.top + window.scrollY; let bottom = box.bottom + window.scrollY
        let left = box.left + window.scrollX; let right = box.right + window.scrollX
        for (let node = start.nextElementSibling; node && !/^(HR|H1|H2)$/.test(node.tagName); node = node.nextElementSibling) {
          const r = node.getBoundingClientRect()
          if (r.height > 0) {
            bottom = Math.max(bottom, r.bottom + window.scrollY)
            left = Math.min(left, r.left + window.scrollX)
            right = Math.max(right, r.right + window.scrollX)
          }
        }
        return { x: Math.max(0, left - 12), y: Math.max(0, top - 12), width: right - left + 24, height: bottom - top + 24 }
      }, section)
      if (!clip) throw new Error('No heading matching --section="' + section + '"')
      await page.screenshot({ path: outFile, clip: clip, fullPage: true })
    } else {
      await page.screenshot({ path: outFile, fullPage: true })
    }
    console.log('Wrote ' + path.relative(ROOT, outFile))
    console.log('For the record: "' + mode + '": "changes/' + slug + '/' + path.basename(outFile) + '"')
  } catch (err) {
    console.error('Capture failed: ' + err.message)
    process.exitCode = 1
  } finally {
    await browser.close()
    if (restore) restore()
  }
})()
