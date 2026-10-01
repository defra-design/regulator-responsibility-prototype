#!/usr/bin/env node
/*
 * smoke.js — prove record-a-change works in a brand-new GOV.UK Prototype
 * Kit. Run by the skills repo's scripts/test-in-new-kit.js, which sets:
 *
 *   KIT_DIR         the new kit (Playwright installed, prototype running)
 *   SKILL_DIR       this skill as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * Commits a page, changes and commits it again, then takes the before shot
 * from git and the after shot from now. Checks the files were put back, that
 * uncommitted work and a remote address are refused, then writes a record,
 * builds the pages and loads /changes and the record in a browser. Exits
 * non-zero on the first failure.
 */
const fs = require('fs')
const path = require('path')
const { spawnSync, spawn, execFileSync } = require('child_process')

const KIT = process.env.KIT_DIR
const SKILL = process.env.SKILL_DIR
const URL = process.env.PROTOTYPE_URL
if (!KIT || !SKILL || !URL) { console.error('Set KIT_DIR, SKILL_DIR and PROTOTYPE_URL'); process.exit(1) }
// Only ever run inside a kit made by the skills repo's test runner: this test
// makes git commits and adds pages to the kit.
if (!fs.existsSync(path.join(KIT, '.skills-new-kit'))) { console.error('KIT_DIR is not a kit made by scripts/test-in-new-kit.js: refusing to change it'); process.exit(1) }

function check (ok, what) {
  console.log((ok ? '  ✓ ' : '  ✗ ') + what)
  if (!ok) process.exit(1)
}
function git (args) {
  return execFileSync('git', ['-c', 'user.name=Smoke test', '-c', 'user.email=smoke@example.com'].concat(args), { cwd: KIT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}
function run (script, args, env) {
  const r = spawnSync('node', [path.join(SKILL, script)].concat(args), { cwd: KIT, env: Object.assign({}, process.env, { PROTOTYPE_URL: URL }, env), encoding: 'utf8' })
  return { code: r.status, out: r.stdout + r.stderr }
}
function sleep (ms) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms) }

// A git history with a page that changes
if (!fs.existsSync(path.join(KIT, '.git'))) git(['init', '-q'])
const pageFile = path.join(KIT, 'app', 'views', 'rac-apply', 'contact.html')
const pageBody = function (body) {
  return '{% extends "layouts/main.html" %}\n{% block content %}\n<h1 class="govuk-heading-l">[Heading]</h1>\n' +
    '<h2 class="govuk-heading-m">Your details</h2>\n<p class="govuk-body">' + body + '</p>\n<hr class="govuk-section-break">\n{% endblock %}\n'
}
const goneFile = path.join(KIT, 'app', 'views', 'rac-apply', 'gone.html')
const otherPage = path.join(KIT, 'app', 'views', 'rac-apply', 'unchanged.html')
fs.mkdirSync(path.dirname(pageFile), { recursive: true })
fs.writeFileSync(pageFile, pageBody('[Old body]'))
fs.writeFileSync(goneFile, pageBody('[A page deleted later]'))
fs.writeFileSync(otherPage, pageBody('[A page that never changes]'))
git(['add', 'app']); git(['commit', '-q', '-m', 'Smoke test: before'])
const startCommit = git(['rev-parse', 'HEAD']).trim()
fs.writeFileSync(pageFile, pageBody('[New body that is longer than the old one]'))
fs.rmSync(goneFile)
git(['add', '-A', 'app']); git(['commit', '-q', '-m', 'Smoke test: after'])
function clean () { return !git(['status', '--porcelain', '--', 'app/views']).trim() && !git(['diff', '--cached', '--name-only']).trim() }
const afterContent = fs.readFileSync(pageFile, 'utf8')
sleep(2000) // let the kit pick up the new page

const shots = path.join(KIT, 'app', 'assets', 'images', 'changes', 'rac-test')
const before = run('capture.js', ['rac-test', 'before', '/rac-apply/contact', 'Contact page', '--section=Your details', '--from=' + startCommit])
check(before.code === 0 && fs.existsSync(path.join(shots, 'before--contact-page.png')), 'takes the before shot from git' + (before.code === 0 ? '' : ':\n' + before.out))
check(fs.readFileSync(pageFile, 'utf8') === afterContent && !fs.existsSync(goneFile), 'puts every file back afterwards, and removes the one deleted since')
check(clean(), 'leaves nothing changed or staged in git')
sleep(2000)
const after = run('capture.js', ['rac-test', 'after', '/rac-apply/contact', 'Contact page', '--section=Your details'])
check(after.code === 0 && fs.existsSync(path.join(shots, 'after--contact-page.png')), 'takes the after shot' + (after.code === 0 ? '' : ':\n' + after.out))
check(!fs.readFileSync(path.join(shots, 'before--contact-page.png')).equals(fs.readFileSync(path.join(shots, 'after--contact-page.png'))), 'the before and after shots differ')

// Refuses a typo that would take the wrong shot
const spaced = run('capture.js', ['rac-test', 'before', '/rac-apply/contact', 'Contact page', '--from', startCommit])
check(spaced.code === 1 && /equals sign/.test(spaced.out), 'refuses a flag without an equals sign')
const replace = run('capture.js', ['rac-test', 'before', '/rac-apply/contact', 'Contact page'])
check(replace.code === 1 && /already exists/.test(replace.out), 'refuses to replace a before shot with the page as it is now')

// Never loses uncommitted work
fs.writeFileSync(pageFile, pageBody('[Work not committed yet]'))
const dirty = run('capture.js', ['rac-test', 'before', '/rac-apply/contact', 'Contact page', '--from=' + startCommit])
check(dirty.code === 1 && /not committed/.test(dirty.out) && /Work not committed yet/.test(fs.readFileSync(pageFile, 'utf8')), 'refuses --from when changed files have uncommitted work, and leaves the work alone')
git(['checkout', '--', 'app/views/rac-apply/contact.html'])

// Stopped part way, it still puts every file back. The page never changes,
// so the script is still waiting for it when it is stopped.
;(function () {
  const child = spawn('node', [path.join(SKILL, 'capture.js'), 'rac-stop', 'before', '/rac-apply/unchanged', 'Unchanged', '--from=' + startCommit],
    { cwd: KIT, env: Object.assign({}, process.env, { PROTOTYPE_URL: URL }), stdio: 'ignore' })
  sleep(6000)
  child.kill('SIGHUP')
  sleep(2000)
}())
check(fs.readFileSync(pageFile, 'utf8') === afterContent && !fs.existsSync(goneFile) && clean(), 'stopped part way, it still puts every file back, with nothing staged')

const remote = run('capture.js', ['rac-test', 'after', '/rac-apply/contact', 'Contact page'], { PROTOTYPE_URL: 'https://service.example' })
check(remote.code === 1 && /not on this computer/.test(remote.out), 'refuses an address that is not on this computer')

// A record, published as kit pages
fs.mkdirSync(path.join(KIT, 'app', 'data', 'changes'), { recursive: true })
fs.writeFileSync(path.join(KIT, 'app', 'data', 'changes', 'rac-test.json'), JSON.stringify({
  slug: 'rac-test',
  title: 'Show more about the applicant on the contact page',
  type: 'change',
  categories: ['content'],
  date: '2026-01-31',
  why: 'The contact page said too little about what to enter.\n\n**What changed**\n\n- The body text is longer\n  - and it is still [placeholder] copy',
  pages: [{ label: 'Contact page', url: '/rac-apply/contact' }, { label: 'Not a prototype page', url: 'https://service.example/' }],
  beforeAfter: [{ label: 'Contact page', before: 'changes/rac-test/before--contact-page.png', after: 'changes/rac-test/after--contact-page.png' }]
}, null, 2))
const built = run('build-pages.js', [])
check(built.code === 0 && fs.existsSync(path.join(KIT, 'app', 'views', 'changes', 'rac-test.html')) && fs.existsSync(path.join(KIT, 'app', 'views', 'changes', 'index.html')), 'builds a page for the record and the list of changes' + (built.code === 0 ? '' : ':\n' + built.out))
check(!/service\.example/.test(fs.readFileSync(path.join(KIT, 'app', 'views', 'changes', 'rac-test.html'), 'utf8')), 'leaves out a page address that is not part of the prototype')

// Never overwrites a page written by hand
fs.writeFileSync(path.join(KIT, 'app', 'data', 'changes', 'hand.json'), JSON.stringify({ title: 'Hand', date: '2026-01-01', why: 'x' }))
fs.writeFileSync(path.join(KIT, 'app', 'views', 'changes', 'hand.html'), '<p>Written by hand</p>\n')
const guarded = run('build-pages.js', [])
check(guarded.code === 1 && fs.readFileSync(path.join(KIT, 'app', 'views', 'changes', 'hand.html'), 'utf8') === '<p>Written by hand</p>\n', 'never overwrites a page it did not make')
fs.rmSync(path.join(KIT, 'app', 'data', 'changes', 'hand.json'))
fs.rmSync(path.join(KIT, 'app', 'views', 'changes', 'hand.html'))
run('build-pages.js', [])

// The kit serves both pages, with the screenshots
;(async function () {
  const { chromium } = require('module').createRequire(path.join(KIT, 'package.json'))('playwright')
  const browser = await chromium.launch({ headless: true })
  const page = await browser.newPage()
  try {
    let status = 0
    for (let i = 0; i < 20 && status !== 200; i++) {
      const res = await page.goto(URL + '/changes/rac-test').catch(function () { return null })
      status = res ? res.status() : 0
      if (status !== 200) await page.waitForTimeout(1000)
    }
    check(status === 200 && (await page.locator('h1').innerText()) === 'Show more about the applicant on the contact page', 'the kit serves the record at /changes/rac-test')
    check(await page.locator('ul ul li').count() === 1, 'the why\'s bullets render, nested ones too')
    const loaded = await page.$$eval('img', function (imgs) { return imgs.filter(function (i) { return i.complete && i.naturalWidth > 0 }).length })
    check(loaded === 2, 'both screenshots load')
    const res = await page.goto(URL + '/changes')
    check(res.status() === 200 && /The contact page said too little/.test(await page.content()), 'the kit serves /changes, with the record\'s opening sentence as its summary')
  } finally {
    await browser.close()
  }
})().catch(function (err) { console.error(err); process.exit(1) })
