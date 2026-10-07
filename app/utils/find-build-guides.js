// Build guides: what to build for a feature, written for developers.
//
// Each is a self-contained HTML doc in the docs library, named
// <feature>-build-guide.html under app/docs/<topic>/requirements/. Found by
// that name, so a new guide is listed the day it is added. Served at
// /build-guides (app/routes.js), linked from the docs navigation next to Bugs
// (app/lib/navigation.js). The ready-for-build skill writes them.

const fs = require('fs')
const path = require('path')

const DOCS_DIR = path.join(__dirname, '..', 'docs')
const SUFFIX = '-build-guide.html'

function humanise (slug) {
  const s = slug.replace(/[-_]/g, ' ')
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function findBuildGuides () {
  const guides = []
  let topics = []
  try { topics = fs.readdirSync(DOCS_DIR, { withFileTypes: true }) } catch (e) { return [] }
  topics.filter(function (t) { return t.isDirectory() }).forEach(function (topic) {
    const dir = path.join(DOCS_DIR, topic.name, 'requirements')
    let files = []
    try { files = fs.readdirSync(dir) } catch (e) { return }
    files.filter(function (f) { return f.endsWith(SUFFIX) }).forEach(function (f) {
      const content = fs.readFileSync(path.join(dir, f), 'utf8')
      const title = content.match(/<title>([\s\S]*?)<\/title>/i)
      const description = content.match(/<meta\s+name=["']description["']\s+content=(["'])([\s\S]*?)\1/i)
      // The date the guide was written, from <meta name="artifact-date">. File times
      // change on every checkout, so they are only the fallback.
      const created = content.match(/<meta\s+name=["']artifact-date["']\s+content=["'](\d{4}-\d{2}-\d{2})["']/i)
      guides.push({
        title: title ? title[1].trim() : humanise(f.replace('.html', '')),
        description: description ? description[2] : '',
        topic: humanise(topic.name),
        created: created ? created[1] : fs.statSync(path.join(dir, f)).mtime.toISOString().slice(0, 10),
        href: '/docs/' + topic.name + '/requirements/' + f.replace('.html', '')
      })
    })
  })
  // Newest first.
  return guides.sort(function (a, b) { return b.created.localeCompare(a.created) })
}

module.exports = { findBuildGuides }
