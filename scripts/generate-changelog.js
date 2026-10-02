#!/usr/bin/env node
/*
 * Work out which commits changed which milestone, and write the result to
 * app/data/changelog.json.
 *
 * Why generate rather than read git at runtime: .git is not in the Heroku
 * slug, so the deployed prototype cannot shell out to git log. The JSON is
 * committed instead. The commit that writes the JSON is not in it, so SHA
 * links lag by one commit — harmless, and the next run picks it up.
 *
 * How commits map to milestones: by the files they touch, matched as string
 * prefixes against the paths in app/data/milestones.json. Commit message
 * scopes are not used — only about half the history follows a convention and
 * the scope vocabulary drifted (fix(v3 coc main) in March, fix(coc) in July).
 * Paths are the reliable signal.
 *
 * A commit touching three feature folders lands on three milestones. That is
 * correct: a shared include mirrored across folders really did change all
 * three. Override it per change with "milestones" in a change record.
 *
 * Usage:
 *   npm run changelog
 *   npm run changelog -- --since="3 months ago"
 */

const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const ROOT = path.join(__dirname, '..')
const MILESTONES_FILE = path.join(ROOT, 'app', 'data', 'milestones.json')
const OUTPUT_FILE = path.join(ROOT, 'app', 'data', 'changelog.json')

// Six months keeps the file small and covers anything a BA would act on.
const DEFAULT_SINCE = '6 months ago'

// Enough history per card to answer "what changed lately" without the file
// growing unbounded — the cards show 3 and /changes shows the rest.
const MAX_ENTRIES_PER_MILESTONE = 30

// Record and field separators. NUL and SOH cannot appear in a commit message,
// so they survive multi-paragraph bodies that %b returns with newlines intact.
// git is asked for them as %x01/%x00 rather than the raw bytes, because Node
// rejects spawn arguments containing NUL.
const REC_FMT = '%x01'
const SEP_FMT = '%x00'
const REC = '\u0001'
const SEP = '\u0000'

// Dated snapshots are frozen design history, not changes. A snapshot commit
// touching main/snapshots/2026-05-28/ must not read as a change to main.
const IGNORED_PATH_FRAGMENTS = ['/snapshots/', '/archive/']

// Dropped from the displayed body — noise for a reader, or consumed as data.
const TRAILER_RE = /^(Co-Authored-By|Change|Needs|Milestone|Signed-off-by):\s*(.*)$/i

function readMilestones () {
  const raw = JSON.parse(fs.readFileSync(MILESTONES_FILE, 'utf8'))
  return { milestones: raw.milestones, githubRepo: raw.githubRepo }
}

function gitLog (since) {
  const format = REC_FMT + '%H' + SEP_FMT + '%aI' + SEP_FMT + '%s' + SEP_FMT + '%b' + SEP_FMT
  return execFileSync('git', [
    'log',
    '--no-merges',
    '--since=' + since,
    '--name-only',
    '--format=' + format
  ], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
}

function parseCommits (stdout) {
  return stdout
    .split(REC)
    .slice(1) // everything before the first record marker is empty
    .map(function (chunk) {
      const parts = chunk.split(SEP)
      if (parts.length < 5) return null

      const files = parts[4]
        .split('\n')
        .map(function (f) { return f.trim() })
        .filter(Boolean)

      if (files.length === 0) return null

      return {
        sha: parts[0].trim(),
        isoDate: parts[1].trim(),
        subject: parts[2].trim(),
        rawBody: parts[3],
        files: files
      }
    })
    .filter(Boolean)
}

// Slugs whose record was merged into another one, mapped old -> new.
//
// Records get merged: a change is superseded within the same piece of work, the
// older record is folded into the newer, and the reader should see one entry
// rather than two describing a state that lasted an hour. The record can be
// deleted; the commits carrying its `Change:` trailer cannot be retagged,
// because this repo commits straight to a shared main. Without this map those
// commits regroup under a slug with no record and the card falls back to their
// subject lines — which is the superseded design, back on the card.
//
// Add a line here whenever the record-a-change skill's "merge" or "remove"
// route is taken. Never delete a line: the commits it names are permanent.
const MERGED_SLUGS = {
  'regulator-context-right-aligned-on-mobile': 'regulator-in-header-account-in-navigation',
  // The current year history, reworked in one day: opening cancelled submissions
  // in a new tab was folded into the one-row-per-submission record.
  'cancelled-submission-opens-in-new-tab': 'current-submission-in-current-year-history',
  // THE PERIOD REPORT. Built and reworked over nine days across ten records —
  // the charts, the cancellations, both populations, the two downloads. None of
  // it has been built, so a reader keeping requirements in step has no use for
  // the states in between: one record now describes the report as it stands.
  //
  // Every slug the work was ever tagged with points straight here. The lookup
  // is one hop, not a chain, so a slug that was folded into another folded
  // record has to be repointed at the final one rather than left in the middle.
  'report-summary-d3-charts': 'csoc-period-report',
  'donut-centre-figure-at-narrow-desktop': 'csoc-period-report',
  'cancelled-producers-table-accessibility': 'csoc-period-report',
  'report-status-tags-and-accepted-prefix': 'csoc-period-report',
  'submission-history-on-report': 'csoc-period-report',
  'csoc-report-both-populations': 'csoc-period-report',
  'report-organisation-name-column': 'csoc-period-report',
  'accepted-subtotal-on-the-period-report': 'csoc-period-report',
  'report-downloads': 'csoc-period-report',
  'cancellations-sheet-drop-cancellation-column': 'csoc-period-report',
  'flat-report-cancellation-columns': 'csoc-period-report',
  'charts-sheet-in-report-workbook': 'csoc-period-report',
  'download-report-files-directly': 'csoc-period-report',
  'charts-on-both-reports': 'csoc-period-report',
  'view-report-spreadsheets-in-browser': 'csoc-period-report',
  'report-viewer-empty-cells': 'csoc-period-report'
}

// "Change: my-slug" groups several commits into one piece of work.
function readTrailer (rawBody, name) {
  const lines = rawBody.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(TRAILER_RE)
    if (match && match[1].toLowerCase() === name.toLowerCase()) {
      return match[2].trim()
    }
  }
  return null
}

function cleanBody (rawBody) {
  return rawBody
    .split('\n')
    .filter(function (line) { return !TRAILER_RE.test(line.trim()) })
    .join('\n')
    .trim()
}

function matchMilestones (files, milestones) {
  const relevant = files.filter(function (file) {
    return !IGNORED_PATH_FRAGMENTS.some(function (fragment) {
      return file.includes(fragment)
    })
  })

  return milestones
    .filter(function (milestone) {
      // git reports each path as it was at the time, so a folder renamed in
      // May only matches history through its old name.
      const prefixes = milestone.paths.concat(milestone.historicalPaths || [])
      // Two cards can share a folder — the registration design options
      // sit inside the registration folder but are their own milestone. The
      // broader card carves them back out with excludePaths, so a commit
      // touching one lands on the design card alone rather than on both.
      const excluded = milestone.excludePaths || []
      return relevant.some(function (file) {
        if (excluded.some(function (prefix) { return file.startsWith(prefix) })) {
          return false
        }
        return prefixes.some(function (prefix) {
          return file.startsWith(prefix)
        })
      })
    })
    .map(function (milestone) { return milestone.id })
}

function toEntry (commits, githubRepo, slug) {
  // Commits arrive newest-first. The newest subject is the best one-line
  // summary we have for a group; a change record overrides it with a real
  // title anyway.
  const newest = commits[0]
  const files = new Set()
  commits.forEach(function (c) {
    c.files.forEach(function (f) { files.add(f) })
  })

  return {
    // The GROUP's slug, passed in, not the newest commit's trailer. Those two
    // differ whenever MERGED_SLUGS has redirected the group: the commits carry
    // the old slug forever and only the group knows the record they now belong
    // to. Reading the trailer here put the old slug back on the entry, so the
    // merge grouped the commits and then handed them to a record that had been
    // deleted — and the card fell back to the commit subjects, which is the
    // exact failure the map exists to prevent.
    slug: slug || null,
    title: newest.subject,
    body: cleanBody(newest.rawBody),
    date: newest.isoDate.slice(0, 10),
    isoDate: newest.isoDate,
    fileCount: files.size,
    commits: commits.map(function (c) {
      return {
        sha: c.sha,
        shortSha: c.sha.slice(0, 7),
        subject: c.subject,
        isoDate: c.isoDate,
        url: githubRepo + '/commit/' + c.sha
      }
    })
  }
}

function build (since) {
  const { milestones, githubRepo } = readMilestones()
  const commits = parseCommits(gitLog(since))

  const byMilestone = {}
  milestones.forEach(function (m) { byMilestone[m.id] = [] })

  // Group by Change: trailer first, so a piece of work spanning five commits
  // reads as one entry. Commits with no trailer stand alone.
  const groups = []
  const groupsBySlug = {}

  commits.forEach(function (commit) {
    const ids = matchMilestones(commit.files, milestones)
    if (ids.length === 0) return

    const tagged = readTrailer(commit.rawBody, 'Change')
    const slug = (tagged && MERGED_SLUGS[tagged]) || tagged

    if (slug && groupsBySlug[slug]) {
      const group = groupsBySlug[slug]
      group.commits.push(commit)
      ids.forEach(function (id) { group.milestoneIds.add(id) })
      return
    }

    const group = { slug: slug, commits: [commit], milestoneIds: new Set(ids) }
    if (slug) groupsBySlug[slug] = group
    groups.push(group)
  })

  groups.forEach(function (group) {
    const entry = toEntry(group.commits, githubRepo, group.slug)
    group.milestoneIds.forEach(function (id) {
      byMilestone[id].push(entry)
    })
  })

  Object.keys(byMilestone).forEach(function (id) {
    byMilestone[id].sort(function (a, b) {
      return a.isoDate < b.isoDate ? 1 : -1
    })
    byMilestone[id] = byMilestone[id].slice(0, MAX_ENTRIES_PER_MILESTONE)
  })

  return {
    generatedAt: new Date().toISOString(),
    since: since,
    githubRepo: githubRepo,
    milestones: byMilestone
  }
}

function main () {
  const sinceArg = process.argv.find(function (a) { return a.startsWith('--since=') })
  const since = sinceArg ? sinceArg.slice('--since='.length) : DEFAULT_SINCE

  const changelog = build(since)
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(changelog, null, 2) + '\n')

  const counts = Object.keys(changelog.milestones).map(function (id) {
    return '  ' + String(changelog.milestones[id].length).padStart(3) + '  ' + id
  })

  console.log('Wrote ' + path.relative(ROOT, OUTPUT_FILE) + ' (since ' + since + ')')
  console.log(counts.join('\n'))
}

if (require.main === module) main()

module.exports = { build, matchMilestones, readTrailer, cleanBody }
