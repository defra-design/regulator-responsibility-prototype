#!/usr/bin/env node
/*
 * smoke.js — prove accessibility-review's axe check works from a brand-new
 * GOV.UK Prototype Kit. Run by the skills repo's scripts/test-in-new-kit.js,
 * which sets:
 *
 *   KIT_DIR         the new kit (Playwright installed, prototype running)
 *   SKILL_DIR       this skill as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * Installs @axe-core/playwright in the kit, as first-time setup would, adds
 * a clean page and a broken one, and checks the script passes the first,
 * fails the second with the right WCAG criteria, writes its JSON results,
 * refuses addresses not on this computer, and keeps queries out of what it
 * prints and saves. Exits non-zero on the first failure.
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const { execFileSync, spawnSync } = require('child_process')

const KIT = process.env.KIT_DIR
const SKILL = process.env.SKILL_DIR
const URL = process.env.PROTOTYPE_URL
if (!KIT || !SKILL || !URL) { console.error('Set KIT_DIR, SKILL_DIR and PROTOTYPE_URL'); process.exit(1) }
// Only ever run inside a kit made by the skills repo's test runner: this test
// installs a package and adds pages to the kit.
if (!fs.existsSync(path.join(KIT, '.skills-new-kit'))) { console.error('KIT_DIR is not a kit made by scripts/test-in-new-kit.js: refusing to change it'); process.exit(1) }

function check (ok, what) {
  console.log((ok ? '  ✓ ' : '  ✗ ') + what)
  if (!ok) process.exit(1)
}

try { require('module').createRequire(path.join(KIT, 'package.json')).resolve('@axe-core/playwright') } catch (e) {
  execFileSync('npm', ['install', '--save-dev', '@axe-core/playwright@4'], { cwd: KIT, stdio: 'ignore' })
}

const pages = path.join(__dirname, 'pages')
fs.readdirSync(pages).forEach(function (f) { fs.copyFileSync(path.join(pages, f), path.join(KIT, 'app', 'views', f)) })

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'a11y-smoke-'))
process.on('exit', function () { fs.rmSync(tmp, { recursive: true, force: true }) })
const env = Object.assign({}, process.env, { PROTOTYPE_URL: URL })
function run (args, extraEnv) {
  const r = spawnSync('node', [path.join(SKILL, 'a11y-check.js')].concat(args), { cwd: KIT, env: Object.assign({}, env, extraEnv), encoding: 'utf8' })
  return { code: r.status, out: r.stdout + r.stderr }
}

const clean = run(['/a11y-clean', '--include=#main-content'])
check(clean.code === 0 && /No automated violations/.test(clean.out), 'a clean page passes' + (clean.code === 0 ? '' : ':\n' + clean.out))

const json = path.join(tmp, 'results.json')
const broken = run(['/a11y-broken', '--include=#main-content', '--json=' + json])
check(broken.code === 1, 'a broken page fails, exit code 1')
check(/image-alt/.test(broken.out) && /WCAG 1\.1\.1/.test(broken.out), 'reports the missing alt text against WCAG 1.1.1')
check(/label/.test(broken.out) && /4\.1\.2/.test(broken.out), 'reports the unlabelled input against WCAG 4.1.2')
const results = JSON.parse(fs.readFileSync(json, 'utf8'))
check(results.length === 1 && results[0].url === '/a11y-broken' && results[0].results.violations.length >= 2, 'wrote the full results to --json')

const reflow = run(['/a11y-clean', '/a11y-broken', '--width=320', '--no-fail'])
check(reflow.code === 0 && /2 page\(s\)/.test(reflow.out), 'checks a journey of pages at 320px, and --no-fail exits 0' + (reflow.code === 0 && /2 page\(s\)/.test(reflow.out) ? '' : ':\n' + reflow.out))

const missing = run(['/a11y-page-that-does-not-exist', '--no-fail'])
check(/Could not load \(status 404\)/.test(missing.out), 'says when a page does not load, rather than passing it')

const remote = run(['/a11y-clean'], { PROTOTYPE_URL: 'https://service.example' })
check(remote.code === 1 && /Refusing to check https:\/\/service\.example/.test(remote.out), 'refuses an address that is not on this computer')
const hosted = run(['/a11y-clean'], { PROTOTYPE_URL: 'https://service.example', HOSTED_PROTOTYPE: 'https://another.example' })
check(hosted.code === 1 && /Refusing/.test(hosted.out), 'HOSTED_PROTOTYPE only allows the address it names')

const query = run(['/a11y-clean?ref=ABC123#top', '--include=#main-content', '--json=' + json])
check(!/ABC123/.test(query.out) && !/ABC123/.test(fs.readFileSync(json, 'utf8')), 'page addresses are printed and saved without their query')
check((fs.statSync(json).mode & 0o777) === 0o600, 'the results file is readable by its owner only (600)')

// A page that redirects off-site is skipped, never loaded
fs.appendFileSync(path.join(KIT, 'app', 'routes.js'), "\nrouter.get('/a11y-redirect', function (req, res) { res.redirect('https://service.example/') })\n")
let away = { out: '' }
for (let i = 0; i < 60 && !/Redirected away/.test(away.out); i++) {
  away = run(['/a11y-redirect', '--no-fail'])
  if (!/Redirected away/.test(away.out)) execFileSync('sleep', ['1'])
}
const skipped = /Redirected away from the prototype/.test(away.out) && !/service\.example\/\S/.test(away.out)
check(skipped, 'skips a page that redirects away from the prototype' + (skipped ? '' : ':\n' + away.out))
