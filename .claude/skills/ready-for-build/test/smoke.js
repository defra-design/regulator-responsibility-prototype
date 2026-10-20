#!/usr/bin/env node
/*
 * smoke.js — prove ready-for-build can run in a brand-new GOV.UK Prototype
 * Kit. Run by the skills repo's scripts/test-in-new-kit.js, which sets:
 *
 *   KIT_DIR         the new kit (Playwright installed, prototype running)
 *   SKILL_DIR       this skill as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * ready-for-build is mostly instructions for Claude. Its one script, the
 * scenarios doc builder, has its own test, run here. Also checked: the kit's
 * pages load, and the
 * accessibility-review skill it uses for Gate 4 is installed beside it and
 * runs against the kit. Exits non-zero on the first failure.
 */
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const KIT = process.env.KIT_DIR
const SKILL = process.env.SKILL_DIR
const URL = process.env.PROTOTYPE_URL
if (!KIT || !SKILL || !URL) { console.error('Set KIT_DIR, SKILL_DIR and PROTOTYPE_URL'); process.exit(1) }
if (!fs.existsSync(path.join(KIT, '.skills-new-kit'))) { console.error('KIT_DIR is not a kit made by scripts/test-in-new-kit.js: refusing to change it'); process.exit(1) }

function check (ok, what) {
  console.log((ok ? '  ✓ ' : '  ✗ ') + what)
  if (!ok) process.exit(1)
}

const skill = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8')
check(/## First-time setup/.test(skill) && /accessibility-review/.test(skill), 'SKILL.md has first-time setup and points Gate 4 at accessibility-review')

const a11y = path.join(SKILL, '..', 'accessibility-review', 'a11y-check.js')
check(fs.existsSync(a11y), 'accessibility-review is installed beside it')

try { require('module').createRequire(path.join(KIT, 'package.json')).resolve('@axe-core/playwright') } catch (e) {
  execFileSync('npm', ['install', '--save-dev', '@axe-core/playwright@4'], { cwd: KIT, stdio: 'ignore' })
}
let out = ''
try {
  out = execFileSync('node', [a11y, '/', '--no-fail'], { cwd: KIT, env: Object.assign({}, process.env, { PROTOTYPE_URL: URL }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
} catch (e) { out = String(e.stdout) + String(e.stderr) }
const ran = !/Could not load/.test(out) && /across 1 page\(s\)/.test(out)
check(ran, 'the kit\'s home page loads, and Gate 4\'s accessibility check runs against it' + (ran ? '' : ':\n' + out))

let built = ''
try {
  built = execFileSync('node', [path.join(SKILL, 'test', 'build-scenarios-doc.test.js')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
} catch (e) { built = String(e.stdout) + String(e.stderr) }
check(/all checks passed/.test(built), 'the scenarios doc builder renders and validates a catalogue' + (/all checks passed/.test(built) ? '' : ':\n' + built))
