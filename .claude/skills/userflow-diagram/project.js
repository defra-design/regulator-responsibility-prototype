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
  out: 'app/assets/flows/{slug}.html', // where a built diagram is written
  url: '/public/flows/{slug}.html', // where the prototype serves it
  serviceName: 'Userflow diagrams', // header of the diagram page
  homeHref: '/',
  homeLabel: 'Prototype',
  // Stamped on Mural pastes. Empty strings paste fine (tested 28 Sep 2026);
  // null breaks the paste. null here keeps the IDs built into doc-export-client.js.
  mural: { owner: '', muralId: '', canvasLink: '' },
  // sitemap-diagram pages: the phase tag, the back link (defaults to
  // homeHref/homeLabel), a bodyClass, and chrome — HTML to use in place of
  // the header, for a project whose own router adds one
  sitemap: { tag: 'Sitemap' }
}

const root = findRoot()
const CONFIG_FILE = path.join(root, 'userflow-diagram.config.json')
const config = Object.assign({}, DEFAULTS,
  fs.existsSync(CONFIG_FILE) ? JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) : {})

function fill (template, flow) {
  return template
    .replace(/\{slug\}/g, flow.slug || 'userflow')
    .replace(/\{topic\}/g, flow.topic || 'shared')
}

module.exports = {
  root: root,
  config: config,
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
      '          <a href="' + esc(config.homeHref) + '" class="govuk-service-navigation__link">' + esc(config.serviceName) + '</a>',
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
