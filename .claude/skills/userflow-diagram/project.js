/*
 * project.js — where the project is, and how this skill is set up in it.
 *
 * The project is the nearest folder above the current directory with a
 * package.json, so the skill works wherever its folder lives (the project's
 * .claude/skills/ or ~/.claude/skills/). Settings come from an optional
 * userflow-diagram.config.json in the project root; the defaults suit any
 * GOV.UK Prototype Kit, which serves app/assets/ at /public/.
 */
const path = require('path')
const fs = require('fs')

function findRoot () {
  let dir = process.cwd()
  for (;;) {
    if (fs.existsSync(path.join(dir, 'package.json'))) return dir
    const up = path.dirname(dir)
    if (up === dir) return process.cwd()
    dir = up
  }
}

const DEFAULTS = {
  baseUrl: 'http://localhost:3000',
  hostedPrototype: null, // the address of a prototype hosted online, to allow capturing it
  out: 'app/assets/flows/{slug}.html', // where a built diagram is written
  url: '/public/flows/{slug}.html', // where the prototype serves it
  // Screenshots are written as files here and linked from the page, never
  // inlined, so a rebuild only adds the screens that changed to git
  images: 'app/assets/images/docs/{slug}',
  imagesUrl: '/public/images/docs/{slug}',
  serviceName: 'Userflow diagrams', // header of the diagram page
  homeHref: '/',
  homeLabel: 'Prototype',
  // Stamped on Mural pastes. Empty strings paste fine (tested 28 Sep 2026);
  // null breaks the paste. null here keeps the values set in doc-export-client.js.
  mural: { owner: '', muralId: '', canvasLink: '' },
  // sitemap-diagram pages: the phase tag, the back link (defaults to
  // homeHref/homeLabel), a bodyClass, and chrome — HTML to use in place of
  // the header, for a project whose own router adds one
  sitemap: { tag: 'Sitemap' },
  // userflow-diagram pages: a bodyClass, and chrome as for sitemap pages
  userflow: {}
}

const root = findRoot()
const CONFIG_FILE = path.join(root, 'userflow-diagram.config.json')
const config = Object.assign({}, DEFAULTS,
  fs.existsSync(CONFIG_FILE) ? JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) : {})

// slug and topic name files and folders, so only safe characters
function safeName (value, fallback, what) {
  const v = value || fallback
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(v)) throw new Error(what + ' "' + v + '" may use letters, numbers and - only')
  return v
}
function fill (template, flow) {
  return template
    .replace(/\{slug\}/g, safeName(flow.slug, 'userflow', 'slug'))
    .replace(/\{topic\}/g, safeName(flow.topic, 'shared', 'topic'))
}
// A link the pages may use: http(s), a path or an anchor. Anything else
// (javascript:, data:) becomes "#".
function safeHref (u) {
  const s = String(u == null ? '' : u).trim()
  if (s.includes('\\')) return '#' // browsers read "/\\other.site" as "//other.site"
  return /^(https?:\/\/|\/(?!\/)|#|\.{1,2}\/)/i.test(s) || /^[\w-]+(\.html)?([?#].*)?$/.test(s) ? s : '#'
}

// Write a screenshot into the doc's image folder, named by its content so an
// unchanged screen keeps its file, and return the URL the page links it by.
const IMAGE_NAME = /^[0-9a-f]{16}\.png$/
// The doc's own image folder: it must name the doc, so one build never prunes
// another doc's screenshots, and it must sit inside the project.
function imageDir (flow) {
  if (!/\{slug\}/.test(config.images)) throw new Error('The "images" setting must include {slug}, so each diagram has its own folder')
  if (!/^\/(?!\/)/.test(config.imagesUrl)) throw new Error('The "imagesUrl" setting must be a path on the prototype, starting with a single /')
  const dir = path.resolve(root, fill(config.images, flow))
  let existing = dir
  while (!fs.existsSync(existing)) existing = path.dirname(existing)
  const rel = path.relative(fs.realpathSync(root), path.join(fs.realpathSync(existing), path.relative(existing, dir)))
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) throw new Error('The "images" setting must be a folder inside the project')
  return dir
}
// Whether a link is one of this doc's own screenshot files
function isOwnImage (flow, src) {
  const prefix = fill(config.imagesUrl, flow) + '/'
  return src.startsWith(prefix) && IMAGE_NAME.test(src.slice(prefix.length)) && fs.existsSync(path.join(imageDir(flow), src.slice(prefix.length)))
}
function saveImage (flow, buf) {
  const dir = imageDir(flow)
  const name = require('crypto').createHash('sha1').update(buf).digest('hex').slice(0, 16) + '.png'
  fs.mkdirSync(dir, { recursive: true })
  if (!fs.existsSync(path.join(dir, name))) fs.writeFileSync(path.join(dir, name), buf)
  return fill(config.imagesUrl, flow) + '/' + name
}
// Remove the content-named screenshots the doc no longer links (other files
// in the folder are left alone).
function pruneImages (flow, html) {
  const dir = imageDir(flow)
  if (!fs.existsSync(dir)) return
  fs.readdirSync(dir).forEach(function (f) {
    if (IMAGE_NAME.test(f) && !html.includes('/' + f)) fs.unlinkSync(path.join(dir, f))
  })
}

module.exports = {
  saveImage: saveImage,
  pruneImages: pruneImages,
  isOwnImage: isOwnImage,
  root: root,
  config: config,
  safeHref: safeHref,
  outPath: function (flow) { return path.join(root, fill(config.out, flow)) },
  urlFor: function (flow) { return fill(config.url, flow) },
  // The folder flows are built into, above any {topic} — searched for .flow.json
  flowsDir: function () { return path.join(root, config.out.split('{')[0]) },
  // Load a package (playwright) from the project, not from wherever this
  // skill is installed — a plugin lives outside the project's node_modules.
  // The header both diagram pages start with: an empty GOV.UK header bar and
  // the service navigation carrying the service name. Service navigation
  // works in GOV.UK Frontend 5.4+ and 6, which dropped the header service name.
  pageHeader: function (esc) {
    return [
      '  <header class="govuk-header" data-module="govuk-header">',
      '    <div class="govuk-header__container govuk-width-container"></div>',
      '  </header>',
      '  <section class="govuk-service-navigation" aria-label="Service information" data-module="govuk-service-navigation">',
      '    <div class="govuk-width-container">',
      '      <div class="govuk-service-navigation__container">',
      '        <span class="govuk-service-navigation__service-name">',
      '          <a href="' + esc(safeHref(config.homeHref)) + '" class="govuk-service-navigation__link">' + esc(config.serviceName) + '</a>',
      '        </span>',
      '      </div>',
      '    </div>',
      '  </section>',
      ''
    ].join('\n')
  },
  requireFromProject: function (name) {
    return require('module').createRequire(path.join(root, 'package.json'))(name)
  }
}
