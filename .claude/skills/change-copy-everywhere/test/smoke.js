#!/usr/bin/env node
/*
 * smoke.js — prove change-copy-everywhere's find-copy.js works in a brand-new
 * GOV.UK Prototype Kit. Run by the skills repo's scripts/test-in-new-kit.js,
 * which sets:
 *
 *   KIT_DIR         the new kit (prototype running)
 *   SKILL_DIR       this skill as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * Adds two journeys that share a phrase, an include reached by a plain path
 * and by a path built from a variable, a capital-only variant, an excluded
 * folder, an overlapping wording and a data file. Checks the rings, the pages
 * behind the include, the exclusion, the overlap handling, and that the
 * script changed no file. Exits non-zero on the first failure.
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const crypto = require('crypto')
const { spawnSync } = require('child_process')

const KIT = process.env.KIT_DIR
const SKILL = process.env.SKILL_DIR
const URL = process.env.PROTOTYPE_URL
if (!KIT || !SKILL || !URL) { console.error('Set KIT_DIR, SKILL_DIR and PROTOTYPE_URL'); process.exit(1) }
// Only ever run inside a kit made by the skills repo's test runner: this test
// adds pages to the kit.
if (!fs.existsSync(path.join(KIT, '.skills-new-kit'))) { console.error('KIT_DIR is not a kit made by scripts/test-in-new-kit.js: refusing to change it'); process.exit(1) }

function check (ok, what) {
  console.log((ok ? '  ✓ ' : '  ✗ ') + what)
  if (!ok) process.exit(1)
}

const OLD = 'Your licence details'
const NEW = 'Your licence details and address'
const page = function (body) { return '{% extends "layouts/main.html" %}\n{% block content %}\n' + body + '\n{% endblock %}\n' }
const files = {
  'app/views/cce-apply/your-details.html': page('<h1 class="govuk-heading-l">' + OLD + '</h1>'),
  'app/views/cce-apply/check-answers.html': page('<h1 class="govuk-heading-l">' + OLD + '</h1>\n{% include "cce-apply/includes/summary.html" %}'),
  'app/views/cce-apply/includes/summary.html': '<h2 class="govuk-heading-m">' + OLD + '</h2>\n',
  'app/views/cce-apply/already-new.html': page('<h1 class="govuk-heading-l">' + NEW + '</h1>'),
  'app/views/cce-renew/start.html': page('{% set journey = "cce-apply" %}\n{% include journey + "/includes/summary.html" %}'),
  'app/views/cce-renew/lower-case.html': page('<p class="govuk-body">Check ' + OLD.toLowerCase() + ' are right.</p>'),
  'app/views/cce-old/page.html': page('<h1 class="govuk-heading-l">' + OLD + '</h1>'),
  'app/data/cce-labels.json': JSON.stringify({ heading: OLD }) + '\n',
  'app/views/cce-apply/notes.html': page('{# A design note that runs\n   over several lines, and mentions ' + OLD + '\n   on its second line #}\n<p class="govuk-body">[Body]</p>'),
  'app/views/cce-renew/after-comment.html': page('{# A note\n#} <p class="govuk-body">' + OLD + '</p>\n<!-- note --> <p class="govuk-body">' + OLD + '</p>'),
  'app/cce-labels.js': "const pattern = 'src/*.js'\nconst label = '" + OLD + "'\n// " + OLD + "\n",
  'app/cce-tricky.js': "const trimmed = s.replace(/^\\/*/, '')\nconst after = '" + OLD + "'\nconst body = `First line\n  see https://example.com " + OLD + " in a template\nlast line`\n",
  'app/views/cce-renew/new-lower.html': page('<p class="govuk-body">Check ' + NEW.toLowerCase() + ' are right.</p>')
}
Object.keys(files).forEach(function (f) {
  fs.mkdirSync(path.dirname(path.join(KIT, f)), { recursive: true })
  fs.writeFileSync(path.join(KIT, f), files[f])
})

// A fingerprint of every file under app/, to prove the script changes nothing
function fingerprint () {
  const hash = crypto.createHash('sha256')
  ;(function walk (dir) {
    fs.readdirSync(dir, { withFileTypes: true }).sort(function (a, b) { return a.name < b.name ? -1 : 1 }).forEach(function (e) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p); else hash.update(p + fs.readFileSync(p))
    })
  })(path.join(KIT, 'app'))
  return hash.digest('hex')
}
const before = fingerprint()

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cce-smoke-'))
process.on('exit', function () { fs.rmSync(tmp, { recursive: true, force: true }) })
function run (args) {
  const r = spawnSync('node', [path.join(SKILL, 'find-copy.js')].concat(args), { cwd: KIT, env: Object.assign({}, process.env, { PROTOTYPE_URL: URL }), encoding: 'utf8' })
  return { code: r.status, out: r.stdout + r.stderr }
}

const json = path.join(tmp, 'result.json')
const found = run([OLD, '--from', 'app/views/cce-apply/your-details.html', '--new', NEW, '--exclude', 'app/views/cce-old', '--json', json])
check(found.code === 0, 'find-copy.js runs from the kit' + (found.code === 0 ? '' : ':\n' + found.out))
const r = JSON.parse(fs.readFileSync(json, 'utf8'))
const inRing = function (i) { return r.matches.filter(function (m) { return m.ring === i }).map(function (m) { return m.file }).sort() }

check(r.rings[0] === 'app/views/cce-apply' && r.rings[1] === 'app/views', 'rings run from the starting folder out to app/views')
check(JSON.stringify(inRing(0)) === JSON.stringify(['app/views/cce-apply/check-answers.html', 'app/views/cce-apply/includes/summary.html', 'app/views/cce-apply/notes.html', 'app/views/cce-apply/your-details.html']),
  'ring 1 holds the 4 copies in the starting journey, one in a comment: ' + inRing(0).join(', '))
check(!r.matches.some(function (m) { return /already-new/.test(m.file) }), 'a line with only the new wording is not counted as the old')
check(r.newMatches.length === 1 && /already-new/.test(r.newMatches[0].file), 'finds where the new wording is already used')
check(!r.matches.some(function (m) { return /cce-old/.test(m.file) }), 'leaves out the excluded folder')
check(r.otherCapitals.some(function (m) { return /lower-case/.test(m.file) }), 'lists a copy that differs only in capitals')
check(r.matches.some(function (m) { return m.file === 'app/data/cce-labels.json' && m.kind === 'Data' }), 'lists the data file outside the views, as Data')
check(r.matches.some(function (m) { return m.file === 'app/views/cce-apply/notes.html' && m.comment }), 'marks a match inside a comment block as a comment, past its first line')
check(!r.matches.some(function (m) { return m.file === 'app/views/cce-apply/your-details.html' && m.comment }), 'does not mark ordinary copy as a comment')
const after = r.matches.filter(function (m) { return m.file === 'app/views/cce-renew/after-comment.html' })
check(after.length === 2 && after.every(function (m) { return !m.comment }), 'copy after a comment on the same line is not a comment')
const code = r.matches.filter(function (m) { return m.file === 'app/cce-labels.js' })
check(code.length === 2 && !code[0].comment && code[1].comment, 'in code, /* inside a string starts no comment, and // does')
const tricky = r.matches.filter(function (m) { return m.file === 'app/cce-tricky.js' })
check(tricky.length === 2 && tricky.every(function (m) { return !m.comment }), 'in code, /* inside a regular expression starts no comment, and a template string runs over lines')
check(!r.otherCapitals.some(function (m) { return /new-lower/.test(m.file) }), 'the new wording in other capitals is not counted as the old')

const summary = r.matches.find(function (m) { return /includes\/summary/.test(m.file) })
check(summary.pages.includes(URL + '/cce-apply/check-answers'), 'an include lists the page that includes it by a plain path')
check(summary.pages.includes(URL + '/cce-renew/start'), 'an include lists the page that includes it by a path built from a variable')
check(!summary.pages.some(function (u) { return /includes/.test(u) }), 'an include is never given a page address of its own')

const pages = run(['--pages', 'app/views/cce-apply/includes/summary.html'])
check(pages.code === 0 && pages.out.includes(URL + '/cce-renew/start'), '--pages lists the pages that show a file')

check(run(['--from', 'app/views']).code === 1, 'refuses to run without the wording to find')
check(run(['x'.repeat(1001)]).code === 1, 'refuses wording over 1,000 characters')
const inProject = run([OLD, '--json', 'package.json'])
check(inProject.code === 1 && /outside the project/.test(inProject.out), 'refuses to write --json inside the project')
const again = run([OLD, '--json', json])
check(again.code === 1 && /already exists/.test(again.out), 'refuses to write --json over an existing file')
check(fingerprint() === before, 'changed no file in the kit')
