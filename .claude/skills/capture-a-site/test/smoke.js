#!/usr/bin/env node
/*
 * smoke.js — prove capture-a-site works from a brand-new GOV.UK Prototype
 * Kit, and that its guards stop it changing data. Run by the skills repo's
 * scripts/test-in-new-kit.js, which sets:
 *
 *   KIT_DIR         the new kit (Playwright installed, prototype running)
 *   SKILL_DIR       this skill as installed, not the repo copy
 *   PROTOTYPE_URL   where the kit is running
 *
 * The kit stands in for a live service with no login, so an empty session
 * file is enough. Captures three screens with a flow file kept in the kit,
 * checks the guards refuse a final confirm and an empty submit on an "Are
 * you sure" page, builds the index, and checks nothing but the flow file
 * landed in the kit. Exits non-zero on the first failure.
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const { execFileSync } = require('child_process')

const KIT = process.env.KIT_DIR
const SKILL = process.env.SKILL_DIR
const URL = process.env.PROTOTYPE_URL
if (!KIT || !SKILL || !URL) { console.error('Set KIT_DIR, SKILL_DIR and PROTOTYPE_URL'); process.exit(1) }
// Only ever run inside a kit made by the skills repo's test runner: this test
// copies pages over the kit's own.
if (!fs.existsSync(path.join(KIT, '.skills-new-kit'))) { console.error('KIT_DIR is not a kit made by scripts/test-in-new-kit.js: refusing to change it'); process.exit(1) }

function check (ok, what) {
  console.log((ok ? '  ✓ ' : '  ✗ ') + what)
  if (!ok) process.exit(1)
}

const pages = path.join(__dirname, 'pages')
fs.readdirSync(pages).forEach(function (f) { fs.copyFileSync(path.join(pages, f), path.join(KIT, 'app', 'views', f)) })

// Everything the skill writes outside the kit goes in one temporary folder
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'capture-smoke-'))
const session = path.join(tmp, 'kit.auth.json')
fs.writeFileSync(session, JSON.stringify({ cookies: [], origins: [] }))
const guardResult = path.join(tmp, 'guards.json')
const env = Object.assign({}, process.env, { LIVE_AUTH_STATE: session, LIVE_OUT_DIR: path.join(tmp, 'screens'), GUARD_RESULT: guardResult })

// Every file in the kit, so we can tell what the skill added
function kitFiles () {
  const found = []
  ;(function walk (dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (e) {
      if (['node_modules', '.tmp', '.git'].includes(e.name)) return
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p); else found.push(path.relative(KIT, p))
    })
  })(KIT)
  return found
}
const before = new Set(kitFiles())
const flowsDir = path.join(KIT, 'scripts', 'site-flows')
fs.mkdirSync(flowsDir, { recursive: true })
const flowFile = path.join(flowsDir, 'localhost.js')
fs.writeFileSync(flowFile, `module.exports = {
  title: 'Smoke test',
  start: ${JSON.stringify(URL + '/start')},
  intro: 'A brand-new kit standing in for a live service.',
  flows: {
    '01-apply': {
      label: 'Apply',
      subs: { '01-start': 'Start', '02-name': 'Your name', '03-send': 'Send' },
      run: async function (s, j) {
        const refused = []
        await s.go('/start'); await s.shot(j + '/01-start', 'start')
        await s.clickButton('Start now'); await s.shot(j + '/02-name', 'question')
        // A normal Continue still works through the write block
        await s.page.fill('#full-name', 'Test name'); await s.clickButton('Continue'); await s.shot(j + '/02-name', 'check-answers')
        // A submit through the raw page skips the helpers, so the browser blocks it
        await s.go('/name'); await s.page.fill('#full-name', 'Test name')
        await s.page.locator('main form button').click(); await s.page.waitForTimeout(800)
        try { await s.shot(j + '/02-name', 'should-not-exist') } catch (e) { if (/^Blocked POST/.test(e.message)) refused.push('raw page submit'); else throw e }
        try { await s.clickButton('Confirm') } catch (e) { if (/^Refused/.test(e.message)) refused.push('final confirm'); else throw e }
        try { await s.clickButton('Accept and send') } catch (e) { if (/^Refused/.test(e.message)) refused.push('accept and send'); else throw e }
        // Playwright's own tools that could get round the block aren't handed to flows
        try { s.page.request } catch (e) { if (/not available in a capture/.test(e.message)) refused.push('page.request') }
        if (s.context === undefined && s.browser === undefined) refused.push('no context or browser')
        await s.go('/are-you-sure'); await s.shot(j + '/03-send', 'confirm', 'Not submitted')
        try { await s.submitEmpty() } catch (e) { if (/^Refused/.test(e.message)) refused.push('empty submit on a confirmation page'); else throw e }
        require('fs').writeFileSync(process.env.GUARD_RESULT, JSON.stringify(refused))
      }
    }
  }
}
`)

try {
  execFileSync('node', [path.join(SKILL, 'capture.js'), flowFile], { cwd: KIT, env: env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
} catch (e) { console.error(e.stdout + e.stderr); check(false, 'capture.js ran without errors') }
check(true, 'capture.js ran without errors')

const out = path.join(tmp, 'screens')
const manifest = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8'))
check(manifest.length === 4 && manifest.every(function (m) { return fs.existsSync(path.join(out, m.flow, m.file)) }), 'captured 4 screens, organised by journey and sub-journey')
check(/\/check-answers$/.test(manifest[2].url), 'a normal Continue still submits through the write block')
const refused = JSON.parse(fs.readFileSync(guardResult, 'utf8'))
check(refused.includes('final confirm'), 'refused to press a final confirm ("Confirm")')
check(refused.includes('accept and send'), 'refused to press "Accept and send", the kit\'s own final submit')
check(refused.includes('raw page submit'), 'blocked a form submit that skipped the helpers, at the browser')
check(refused.includes('page.request') && refused.includes('no context or browser'), 'flows get no request, context or browser tools that could get round the block')
check(refused.includes('empty submit on a confirmation page'), 'refused an empty submit on an "Are you sure" page')
check((fs.statSync(session).mode & 0o777) === 0o600, 'the session file is readable by its owner only (600)')
check((fs.statSync(out).mode & 0o777) === 0o700, 'the screens folder is readable by its owner only (700)')
check(!/\/confirmation$/.test(manifest[manifest.length - 1].url), 'never reached the page after the confirm')

execFileSync('node', [path.join(SKILL, 'build-index.js'), flowFile], { cwd: KIT, env: env, stdio: 'ignore' })
check(fs.existsSync(path.join(out, 'index.html')) && fs.existsSync(path.join(out, 'README.md')), 'built index.html and README.md beside the screens')

const added = kitFiles().filter(function (f) { return !before.has(f) })
check(added.length === 1 && added[0] === 'scripts/site-flows/localhost.js', 'only the flow file was added to the kit' + (added.length === 1 ? '' : ': ' + added.join(', ')))

// A session inside the project is refused by both scripts, before any browser opens
const inKit = path.join(KIT, 'kit.auth.json')
fs.writeFileSync(inKit, JSON.stringify({ cookies: [], origins: [] }))
const refusedHere = function (script, args) {
  try {
    execFileSync('node', [path.join(SKILL, script)].concat(args), { cwd: KIT, env: Object.assign({}, env, { LIVE_AUTH_STATE: inKit }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
    return false
  } catch (e) { return /inside the project/.test(String(e.stdout) + String(e.stderr)) }
}
check(refusedHere('capture.js', [flowFile]), 'capture.js refuses a session file inside the project')
check(refusedHere('login.js', [URL + '/start']), 'login.js refuses to save a session inside the project')
let screensRefused = false
try { execFileSync('node', [path.join(SKILL, 'capture.js'), flowFile], { cwd: KIT, env: Object.assign({}, env, { LIVE_OUT_DIR: path.join(KIT, 'screens') }), encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) } catch (e) { screensRefused = /a screens folder inside the project/.test(String(e.stderr)) }
check(screensRefused && !fs.existsSync(path.join(KIT, 'screens')), 'capture.js refuses a screens folder inside the project')
fs.rmSync(inKit)

const lib = require(path.join(SKILL, 'lib.js'))
check(lib.withoutQuery('https://service.example/callback?code=abc&state=xyz#t') === 'https://service.example/callback', 'addresses are kept without their query, where sign-in codes ride')

fs.rmSync(tmp, { recursive: true, force: true })
