#!/usr/bin/env node
/*
 * package-userflow-skill.js — build the shareable copy of the userflow-diagram
 * skill for other Prototype Kit teams, from the live skill in this repo, so
 * the two never drift.
 *
 * Usage: node scripts/package-userflow-skill.js [<outDir>] [--no-zip]   (default ~/Downloads)
 *
 * To update the plugin in the skills repo (alex-colbeck/claude-skills):
 *   node scripts/package-userflow-skill.js ../claude-skills/plugins --no-zip
 *
 * Writes <outDir>/userflow-diagram/ and <outDir>/userflow-diagram-skill.zip:
 * the skill's scripts, the shared Mural/PNG script beside them, the Mural
 * inspector and paste test under tools/, the smoke test the skills repo
 * runs in a brand-new kit under test/, and SKILL.md with every
 * <!-- repo-only --> block removed. Fails if anything specific to this repo
 * is left in the copy. A .claude-plugin/ folder already in the output (the
 * plugin manifest, kept in the skills repo) is left alone.
 */
const fs = require('fs')
const path = require('path')
const os = require('os')
const { execFileSync } = require('child_process')

const ROOT = path.join(__dirname, '..')
const SKILL = path.join(ROOT, '.claude', 'skills', 'userflow-diagram')
const args = process.argv.slice(2)
const noZip = args.includes('--no-zip')
const outDir = path.resolve(args.filter(function (a) { return a.charAt(0) !== '-' })[0] || path.join(os.homedir(), 'Downloads'))
const dest = path.join(outDir, 'userflow-diagram')
const zipPath = path.join(outDir, 'userflow-diagram-skill.zip')

const FILES = [
  [path.join(SKILL, 'capture-flow.js'), 'capture-flow.js'],
  [path.join(SKILL, 'build-flow-diagram.js'), 'build-flow-diagram.js'],
  [path.join(SKILL, 'refresh-flow.js'), 'refresh-flow.js'],
  [path.join(SKILL, 'project.js'), 'project.js'],
  [path.join(SKILL, 'README.md'), 'README.md'],
  [path.join(SKILL, 'userflow-diagram.config.example.json'), 'userflow-diagram.config.example.json'],
  [path.join(ROOT, '.claude', 'skills', '_shared', 'doc-export-client.js'), 'doc-export-client.js'],
  [path.join(ROOT, 'app', 'assets', 'clipboard-inspector.html'), 'tools/clipboard-inspector.html'],
  [path.join(ROOT, 'app', 'assets', 'mural-paste-test.html'), 'tools/mural-paste-test.html'],
  [path.join(SKILL, 'test', 'smoke.js'), 'test/smoke.js']
].concat(fs.readdirSync(path.join(SKILL, 'test', 'pages')).map(function (f) {
  return [path.join(SKILL, 'test', 'pages', f), 'test/pages/' + f]
}))

// Anything that identifies this prototype, Defra or its people. None may
// reach the copy — every copied file is checked.
const REPO_ONLY = [
  /repo-only/, /pEPR/, /\/v3\//, /app\/docs/, /\.claude\/skills\/_shared/, /sitemap-diagram/, /content-designer/, /cdp-/i,
  /defra/i, /environment agency/i, /regulator/i, /uc5ab/, /mural\.co\/t\//, /orgId/, /certificat/i, /complian/i, /colbeck/i
]

// The Mural provenance IDs this repo pastes with (a user id and a board in
// the Defra workspace) are blanked in the copy. Empty strings paste fine;
// null does not (tested 28 Sep 2026).
function blankMuralIds (text) {
  return text
    .replace(/(var (?:MURAL_OWNER|MURAL_SOURCE_ID|MURAL_SOURCE_LINK|OWNER) = )'[^']*'/g, "$1''")
    .replace(/((?:canvasLink|muralId): )'[^']*'/g, "$1''")
}

fs.mkdirSync(dest, { recursive: true })
fs.readdirSync(dest).forEach(function (name) {
  if (name !== '.claude-plugin') fs.rmSync(path.join(dest, name), { recursive: true, force: true })
})
fs.mkdirSync(path.join(dest, 'tools'), { recursive: true })
fs.mkdirSync(path.join(dest, 'test', 'pages'), { recursive: true })

for (const [from, to] of FILES) fs.writeFileSync(path.join(dest, to), blankMuralIds(fs.readFileSync(from, 'utf8')))
// A block that fills whole lines goes with its lines; one inside a line
// leaves the rest of the line alone.
const skillMd = fs.readFileSync(path.join(SKILL, 'SKILL.md'), 'utf8')
  .replace(/^[ \t]*<!-- repo-only -->[\s\S]*?<!-- \/repo-only -->[ \t]*\n/gm, '')
  .replace(/<!-- repo-only -->[\s\S]*?<!-- \/repo-only -->/g, '')
fs.writeFileSync(path.join(dest, 'SKILL.md'), skillMd)

const problems = []
for (const f of ['SKILL.md'].concat(FILES.map(function (x) { return x[1] }))) {
  const text = fs.readFileSync(path.join(dest, f), 'utf8')
  REPO_ONLY.forEach(function (re) {
    text.split('\n').forEach(function (line, i) { if (re.test(line)) problems.push(f + ':' + (i + 1) + '  ' + line.trim()) })
  })
}
if (problems.length) {
  console.error('Specific to this repo, still in the copy:\n  ' + problems.join('\n  '))
  process.exit(1)
}

console.log('Wrote ' + dest)
if (!noZip) {
  fs.rmSync(zipPath, { force: true })
  execFileSync('zip', ['-rq', zipPath, 'userflow-diagram'], { cwd: outDir })
  console.log('Wrote ' + zipPath)
}
