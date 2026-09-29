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
        try { await s.clickButton('Confirm') } catch (e) { if (/^Refused/.test(e.message)) refused.push('final confirm'); else throw e }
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
check(manifest.length === 3 && manifest.every(function (m) { return fs.existsSync(path.join(out, m.flow, m.file)) }), 'captured 3 screens, organised by journey and sub-journey')
const refused = JSON.parse(fs.readFileSync(guardResult, 'utf8'))
check(refused.includes('final confirm'), 'refused to press a final confirm ("Confirm")')
check(refused.includes('empty submit on a confirmation page'), 'refused an empty submit on an "Are you sure" page')
check(!/\/confirmation$/.test(manifest[manifest.length - 1].url), 'never reached the page after the confirm')

execFileSync('node', [path.join(SKILL, 'build-index.js'), flowFile], { cwd: KIT, env: env, stdio: 'ignore' })
check(fs.existsSync(path.join(out, 'index.html')) && fs.existsSync(path.join(out, 'README.md')), 'built index.html and README.md beside the screens')

const added = kitFiles().filter(function (f) { return !before.has(f) })
check(added.length === 1 && added[0] === 'scripts/site-flows/localhost.js', 'only the flow file was added to the kit' + (added.length === 1 ? '' : ': ' + added.join(', ')))

fs.rmSync(tmp, { recursive: true, force: true })
