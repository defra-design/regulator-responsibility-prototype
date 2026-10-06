// Bugs raised from reviewing production against the prototype.
//
// One JSON file per bug in app/data/bugs/. Each is a one-pager: what is wrong,
// production and the prototype side by side, and the fix. The prototype is the
// reference for the fix. Served at /bugs and /bugs/<slug> (app/routes.js).
// Field list: app/data/bugs/README.md.

const fs = require('fs')
const path = require('path')

const BUGS_DIR = path.join(__dirname, '..', 'data', 'bugs')

function findBugs () {
  let files = []
  try { files = fs.readdirSync(BUGS_DIR) } catch (e) { return [] }
  return files
    .filter(function (f) { return f.endsWith('.json') })
    .map(function (f) {
      try { return JSON.parse(fs.readFileSync(path.join(BUGS_DIR, f), 'utf8')) } catch (e) { return null }
    })
    .filter(function (bug) { return bug && bug.slug })
    // Newest first.
    .sort(function (a, b) { return (b.raised || '').localeCompare(a.raised || '') })
}

function findBugBySlug (slug) {
  return findBugs().find(function (bug) { return bug.slug === slug }) || null
}

module.exports = { findBugs, findBugBySlug }
