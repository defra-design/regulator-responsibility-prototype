// package.json guards. package-lock.json is gitignored, so Heroku installs
// straight from these ranges: a wrong one here breaks the live app with no
// local sign, as on 16 Dec 2026 (kit ^13 → Express 4 → every v4 CSoC case
// not found) and 8 Dec 2026 (js-yaml only in devDependencies → crash on start).

const fs = require('fs')
const path = require('path')
const { builtinModules } = require('module')

const ROOT = path.join(__dirname, '..', '..')
const pkg = require(path.join(ROOT, 'package.json'))
const deps = pkg.dependencies || {}

// The lowest major version a range allows: "^14.0.5" → 14, "11.1.0" → 11.
const minMajor = (range) => Number((String(range).match(/\d+/) || [])[0])
const isExact = (range) => /^\d+\.\d+\.\d+$/.test(String(range))

describe('package.json', () => {
  test('prototype kit is 14: the v4 case id routes need its Express 5', () => {
    expect(minMajor(deps['govuk-prototype-kit'])).toBe(14)
  })

  test('MoJ Frontend stays on 11: 12 does not compile under the kit', () => {
    expect(isExact(deps['@ministryofjustice/frontend'])).toBe(true)
    expect(minMajor(deps['@ministryofjustice/frontend'])).toBe(11)
  })

  test('front-end libraries are pinned to exact versions', () => {
    ;['govuk-frontend', '@ministryofjustice/frontend', '@defra/waste-regulator-components-fe'].forEach((name) => {
      expect([name, isExact(deps[name])]).toEqual([name, true])
    })
  })

  test('Node is 22.x: newer Node runs out of memory on Heroku', () => {
    expect(pkg.engines && pkg.engines.node).toBe('22.x')
  })

  test('every package app/ requires is in dependencies (Heroku drops devDependencies)', () => {
    const missing = []
    ;(function walk (dir) {
      fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
        const full = path.join(dir, entry.name)
        if (entry.isDirectory()) {
          if (!['node_modules', 'graphify-out', 'assets'].includes(entry.name)) walk(full)
          return
        }
        if (!entry.name.endsWith('.js')) return
        const text = fs.readFileSync(full, 'utf8')
        for (const m of text.matchAll(/require\(\s*['"]([^'".][^'"]*)['"]\s*\)/g)) {
          const id = m[1].replace(/^node:/, '')
          const name = id.startsWith('@') ? id.split('/').slice(0, 2).join('/') : id.split('/')[0]
          if (!builtinModules.includes(name) && !deps[name]) missing.push(name + ' in ' + path.relative(ROOT, full))
        }
      })
    })(path.join(ROOT, 'app'))
    expect(missing).toEqual([])
  })
})
