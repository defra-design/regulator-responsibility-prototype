#!/usr/bin/env node
/*
 * package-skills.js — copy this repo's shareable skills into the skills repo
 * (alex-colbeck/claude-skills), so the two never drift.
 *
 *   node scripts/package-skills.js [<skills-repo>]   (default ../claude-skills)
 *
 * Each skill is written to <skills-repo>/plugins/<plugin>/skills/<skill>/,
 * and each agent to <skills-repo>/plugins/<plugin>/agents/<agent>.md,
 * replacing what was there. The plugin's own files (.claude-plugin/,
 * README.md) belong to the skills repo and are left alone.
 *
 * On the way it removes every <!-- repo-only --> block from Markdown files, blanks
 * the Mural IDs this repo pastes with, and stops if anything that identifies
 * this prototype, its organisation or its people is left in any copied file.
 * Then, in the skills repo: raise the plugin's version, run the checks in its
 * CONTRIBUTING.md, commit and push.
 */
const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const SKILLS = path.join(ROOT, '.claude', 'skills')
const repo = path.resolve(process.argv[2] || path.join(ROOT, '..', 'claude-skills'))
if (!fs.existsSync(path.join(repo, '.claude-plugin', 'marketplace.json'))) {
  console.error('No skills repo at ' + repo + ' (no .claude-plugin/marketplace.json)')
  process.exit(1)
}

// What goes where. `files` and `dirs` are relative to the skill's folder here;
// `extra` maps a path in this repo to a path in the copied skill.
const PACKAGES = [
  {
    plugin: 'prototype-diagrams',
    skills: [
      {
        name: 'userflow-diagram',
        files: ['capture-flow.js', 'build-flow-diagram.js', 'refresh-flow.js', 'record-flow.js', 'project.js', 'README.md', 'userflow-diagram.config.example.json'],
        dirs: ['test'],
        extra: [
          ['.claude/skills/_shared/doc-export-client.js', 'doc-export-client.js'],
          ['app/assets/clipboard-inspector.html', 'tools/clipboard-inspector.html'],
          ['app/assets/mural-paste-test.html', 'tools/mural-paste-test.html']
        ]
      },
      { name: 'sitemap-diagram', files: ['build-sitemap.js'], dirs: ['test'] }
    ]
  },
  {
    plugin: 'capture-a-site',
    skills: [
      { name: 'capture-a-site', files: ['lib.js', 'login.js', 'capture.js', 'build-index.js'], dirs: ['flows', 'test'] }
    ]
  },
  {
    plugin: 'record-a-change',
    skills: [
      { name: 'record-a-change', files: ['capture.js', 'build-pages.js'], dirs: ['test'] }
    ]
  },
  {
    plugin: 'change-copy-everywhere',
    skills: [
      { name: 'change-copy-everywhere', files: ['find-copy.js'], dirs: ['test'] }
    ]
  },
  {
    plugin: 'model-data-states',
    skills: [
      { name: 'model-data-states', files: ['data-states.js', 'sources.md'], dirs: ['examples', 'test'] }
    ]
  },
  {
    plugin: 'include-or-macro',
    skills: [
      { name: 'include-or-macro', files: [], dirs: ['test'] }
    ]
  },
  {
    plugin: 'confluence-snapshot',
    // examples/ stays here: it drives this prototype's own journeys
    skills: [
      { name: 'confluence-snapshot', files: ['lib-local.js', 'capture-pages.js', 'capture-scenario.js', 'build-confluence-doc.js', 'build-confluence-docx.js'], dirs: ['test'] }
    ]
  },
  {
    plugin: 'start-a-prototype',
    skills: [
      // The review agents are copied into the new prototype from templates/agents/,
      // packaged from .claude/agents/ so there's one copy to keep up to date
      {
        name: 'start-a-prototype',
        files: [],
        dirs: ['templates', 'test'],
        extra: ['design-reviewer', 'content-designer', 'front-end-engineer', 'route-checker'].map(function (a) {
          return ['.claude/agents/' + a + '.md', 'templates/agents/' + a + '.md']
        })
      }
    ]
  },
  {
    plugin: 'prototype-checks',
    skills: [
      { name: 'accessibility-review', files: ['a11y-check.js'], dirs: ['references', 'test'] },
      { name: 'ready-for-build', files: ['build-scenarios-doc.js'], dirs: ['test'] },
      { name: 'service-assessment-check', files: [], dirs: ['references', 'test'] },
      { name: 'refine-a-feature', files: ['template.md', 'audit-template.md'], dirs: ['references', 'test'] }
    ],
    // From .claude/agents/, to plugins/<plugin>/agents/
    agents: ['route-checker', 'design-reviewer', 'front-end-engineer', 'qa-reviewer', 'content-designer']
  }
]

// Anything that identifies this prototype, its organisation, the supplier
// building it, or its people.
// None may reach the copy — every copied file is checked.
const REPO_ONLY = [
  /repo-only/, /pEPR/, /\/v3\//, /app\/docs/, /\.claude\/skills\/_shared/, /cdp-/i,
  /defra/i, /environment agency/i, /regulator/i, /dev9/i, /uc5ab/, /mural\.co\/t\//, /orgId/, /certificat/i,
  /complian/i, /csoc/i, /\bCoC\b/, /colbeck/i, /site-login/, /notes and thinking/i, /v3-/, /discover-routes/,
  /equal ?experts/i, /docs library/i, /waste-packaging/i, /team-lead/i, /journeyBase/, /recycling obligation/i, /regulation 43/i,
  // This repo's own agents and skills, which a shared copy doesn't have
  /persona-journey-tracer|cross-folder-consistency-checker|mock-data-builder|data-auditor|confluence-requirements-writer|capture-csv-preview|milestones\.json|changelog/
]

// The Mural provenance IDs this repo pastes with (a user id and a board in
// its organisation's workspace) are blanked in the copy. Empty strings paste
// fine; null does not (tested 28 Sep 2026).
function blankMuralIds (text) {
  return text
    .replace(/(var (?:MURAL_OWNER|MURAL_SOURCE_ID|MURAL_SOURCE_LINK|OWNER) = )'[^']*'/g, "$1''")
    .replace(/((?:canvasLink|muralId): )'[^']*'/g, "$1''")
}

// A block that fills whole lines goes with its lines; one inside a line
// leaves the rest of the line alone.
function stripRepoOnly (text) {
  return text
    .replace(/^[ \t]*<!-- repo-only -->[\s\S]*?<!-- \/repo-only -->[ \t]*\n/gm, '')
    .replace(/<!-- repo-only -->[\s\S]*?<!-- \/repo-only -->/g, '')
}

function listDir (dir) {
  const out = []
  ;(function walk (d) {
    fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) walk(p); else out.push(path.relative(dir, p))
    })
  })(dir)
  return out
}

const problems = []
PACKAGES.forEach(function (pkg) {
  pkg.skills.forEach(function (skill) {
    const from = path.join(SKILLS, skill.name)
    const dest = path.join(repo, 'plugins', pkg.plugin, 'skills', skill.name)
    fs.rmSync(dest, { recursive: true, force: true })

    const copies = [['SKILL.md', path.join(from, 'SKILL.md')]]
    skill.files.forEach(function (f) { copies.push([f, path.join(from, f)]) })
    ;(skill.dirs || []).forEach(function (d) {
      listDir(path.join(from, d)).forEach(function (f) { copies.push([path.join(d, f), path.join(from, d, f)]) })
    })
    ;(skill.extra || []).forEach(function (x) { copies.push([x[1], path.join(ROOT, x[0])]) })

    copies.forEach(function (c) {
      let text = blankMuralIds(fs.readFileSync(c[1], 'utf8'))
      if (/\.md$/.test(c[0])) text = stripRepoOnly(text)
      const to = path.join(dest, c[0])
      fs.mkdirSync(path.dirname(to), { recursive: true })
      fs.writeFileSync(to, text)
      text.split('\n').forEach(function (line, i) {
        REPO_ONLY.forEach(function (re) { if (re.test(line)) problems.push(path.relative(repo, to) + ':' + (i + 1) + '  ' + line.trim()) })
      })
    })
    console.log('Wrote ' + path.relative(repo, dest) + ' (' + copies.length + ' files)')
  })
})

// Agents: one Markdown file each, stripped and checked like a SKILL.md
PACKAGES.forEach(function (pkg) {
  if (!pkg.agents) return
  const dest = path.join(repo, 'plugins', pkg.plugin, 'agents')
  fs.rmSync(dest, { recursive: true, force: true })
  fs.mkdirSync(dest, { recursive: true })
  pkg.agents.forEach(function (name) {
    const text = stripRepoOnly(fs.readFileSync(path.join(ROOT, '.claude', 'agents', name + '.md'), 'utf8'))
    const to = path.join(dest, name + '.md')
    fs.writeFileSync(to, text)
    text.split('\n').forEach(function (line, i) {
      REPO_ONLY.forEach(function (re) { if (re.test(line)) problems.push(path.relative(repo, to) + ':' + (i + 1) + '  ' + line.trim()) })
    })
  })
  console.log('Wrote ' + path.relative(repo, dest) + ' (' + pkg.agents.length + ' agents)')
})

if (problems.length) {
  console.error('\nSpecific to this repo, now in the skills repo — fix the source here and run again:\n  ' + problems.join('\n  '))
  process.exit(1)
}
