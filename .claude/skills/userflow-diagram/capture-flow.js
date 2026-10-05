#!/usr/bin/env node
/*
 * capture-flow.js — capture the screens of a userflow manifest and record
 * where each "next" button sits on the page, so build-flow-diagram.js can
 * draw arrows from the real button to the next screen.
 *
 * Capture model: each scenario is ONE LINEAR PATH through the prototype.
 * The script opens a fresh browser context per scenario (clean session),
 * navigates to the first step's url, then for each step:
 *   1. runs optional setup actions (goto / click / fill / check)
 *   2. scrolls to top, measures the document, records the bounding box of
 *      every next[].click element
 *   3. takes a full-page screenshot
 *   4. drives to the next step by clicking next[0].click (falls back to
 *      goto next-step url if the click is missing or does not navigate)
 * Driving by click means POST -> redirect states (success banners, errors)
 * are captured exactly as a user would reach them.
 *
 * Usage:
 *   node capture-flow.js <flow.json> <outDir>
 *
 * Requires the dev server running (npm run dev) and playwright resolvable
 * (run from repo root, or NODE_PATH=<repo>/node_modules).
 *
 * Views: a manifest may hold "views" (each with its own "scenarios") in place
 * of top-level "scenarios", so one doc can switch between, say, the current
 * service and a redesign. Scenarios are numbered across all views.
 *
 * Fixed screens: a step with "screenshot" (a repo path to a PNG, captured at
 * "screenshotScale", default 2) is copied, not captured — for services the
 * script cannot drive, such as the live service. Its next[].rect is given in
 * the manifest in CSS px. A step with "missing" (and no screenshot) is a
 * screen nobody has captured; the diagram draws a placeholder with that text.
 *
 * Output: <outDir>/<s>-<i>-<stepId>.png per step, plus
 * <outDir>/flow-capture.json — the manifest enriched with image filenames,
 * page dimensions (CSS px) and button rects, consumed by the builder.
 */
const path = require('path')
const fs = require('fs')
const crypto = require('crypto')
const project = require('./project')
const { chromium } = project.requireFromProject('playwright')
const BASE = process.env.PROTOTYPE_URL || project.config.baseUrl

// A capture clicks through and submits forms, which is fine on a prototype
// and would change real records on a live service. So it only runs against an
// address on this computer, unless the settings say it is a hosted prototype.
const ORIGIN = new URL(BASE).origin
const hosted = typeof project.config.hostedPrototype === 'string' && project.config.hostedPrototype
  ? new URL(project.config.hostedPrototype).origin : null
if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(BASE).hostname) && ORIGIN !== hosted) {
  console.error('Refusing to capture ' + ORIGIN + ': it is not on this computer.\n' +
    'A capture clicks buttons and submits forms, which would change data on a live service, so it only runs against a prototype.\n' +
    'If this is a prototype hosted online, set "hostedPrototype": "' + ORIGIN + '" in userflow-diagram.config.json.\n' +
    'To screenshot a live service, use the capture-a-site skill, which never changes data.')
  process.exit(1)
}
const VIEWPORT = { width: 1280, height: 900 }
const SCALE = Number(process.env.CAPTURE_SCALE || 2)

const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December'

// A stable fingerprint of a page's visible content, used by refresh-flow.js to
// tell whether the underlying UI changed since the flow was last built. Dynamic
// values that shift on every capture (dates and times — e.g. a cancellation
// stamped with "now") are masked so they do not read as a change.
function contentSig (text) {
  const norm = String(text || '')
    .replace(new RegExp('\\d{1,2}\\s+(' + MONTHS + ')\\s+\\d{4}', 'gi'), '#DATE')
    .replace(/\b\d{1,2}:\d{2}(:\d{2})?\b/g, '#TIME')
    .replace(/\s+/g, ' ')
    .trim()
  return crypto.createHash('sha1').update(norm).digest('hex').slice(0, 16)
}

const flowPath = process.argv[2]
const outDir = process.argv[3]
if (!flowPath || !outDir) {
  console.error('Usage: node capture-flow.js <flow.json> <outDir>')
  process.exit(1)
}
const flow = JSON.parse(fs.readFileSync(flowPath, 'utf8'))
fs.mkdirSync(outDir, { recursive: true })
const repoRoot = project.root

// Every address the capture opens stays on the prototype. Built with URL, so
// a path like "@other.example/x" can't turn into another host.
function onPrototype (p) {
  const to = new URL(p, BASE)
  if (to.origin !== ORIGIN) throw new Error('refused to leave the prototype for ' + to.origin)
  return to.href
}
// Fixed screenshots must come from inside the project: screens of a live
// service captured elsewhere can show real people's details, and whatever is
// read here is built into a page the project commits.
function projectFile (p) {
  const root = fs.realpathSync(repoRoot)
  const file = fs.realpathSync(path.resolve(repoRoot, p))
  const rel = path.relative(root, file)
  if (rel.startsWith('..') || path.isAbsolute(rel)) throw new Error('screenshot ' + p + ' is outside the project')
  return file
}
// Step ids name files, so only safe characters
function safeId (id) { return String(id).replace(/[^A-Za-z0-9_-]/g, '-') }
const scenarios = flow.views
  ? flow.views.reduce(function (acc, v) { return acc.concat(v.scenarios) }, [])
  : flow.scenarios

// Width and height of a PNG from its IHDR chunk.
function pngSize (file) {
  const buf = fs.readFileSync(file)
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), buf: buf }
}

const warnings = []
function warn (msg) {
  warnings.push(msg)
  console.warn('  ! ' + msg)
}

// Prefer a visible match — pages often render the same control inside
// hidden tab panels or paginated-away table rows.
async function visibleLocator (page, selector) {
  let loc = page.locator(selector).filter({ visible: true }).first()
  if (await loc.count() === 0) loc = page.locator(selector).first()
  return loc
}

async function runSetup (page, actions) {
  for (const a of actions || []) {
    if (a.goto) {
      await page.goto(onPrototype(a.goto), { waitUntil: 'load', timeout: 20000 })
    } else if (a.click) {
      const loc = await visibleLocator(page, a.click)
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 10000 }).catch(function () {}),
        loc.click({ timeout: 10000 })
      ])
    } else if (a.fill) {
      await (await visibleLocator(page, a.fill[0])).fill(a.fill[1], { timeout: 10000 })
    } else if (a.check) {
      await (await visibleLocator(page, a.check)).check({ timeout: 10000 })
    }
  }
}

;(async () => {
  const browser = await chromium.launch({ headless: true })
  let fixedPage = await browser.newPage() // resamples fixed screenshots
  // Decoding a very tall PNG can fail under memory pressure; retry on a fresh page
  const onFixedPage = async function (fn, arg) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await fixedPage.evaluate(fn, arg)
      } catch (e) {
        if (attempt >= 2) throw e
        await fixedPage.close()
        fixedPage = await browser.newPage()
      }
    }
  }

  for (let si = 0; si < scenarios.length; si++) {
    const scenario = scenarios[si]
    console.log('Scenario ' + (si + 1) + ': ' + scenario.name)
    const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: SCALE })
    // A click or redirect that would take the capture off the prototype is
    // stopped, so setup steps never run on another site.
    await context.route('**/*', function (route) {
      const req = route.request()
      // A link that opens a new tab navigates before its frame exists, and
      // req.frame() throws: treat that as a main-frame navigation.
      let isMainFrame = true
      try { isMainFrame = req.frame() === req.frame().page().mainFrame() } catch (e) {}
      if (req.isNavigationRequest() && isMainFrame && new URL(req.url()).origin !== ORIGIN) {
        warn('blocked a page leaving the prototype for ' + new URL(req.url()).origin)
        return route.abort('blockedbyclient')
      }
      return route.continue()
    })
    const page = await context.newPage()
    let arrivedByClick = false

    for (let i = 0; i < scenario.steps.length; i++) {
      const step = scenario.steps[i]
      if (step.screenshot || step.missing) {
        arrivedByClick = false
        if (!step.screenshot) { console.log('  - ' + step.id + ' (not captured)'); continue }
        try {
          const src = projectFile(step.screenshot)
          const size = pngSize(src)
          const scale = Number(step.screenshotScale) || 2
          step.pageW = size.w / scale
          step.pageH = size.h / scale
          step.contentSig = crypto.createHash('sha1').update(size.buf).digest('hex').slice(0, 16)
          // A screen shorter than the window it was captured in is blank below
          // its footer. End the tile at the last row that isn't blank white.
          const uri = 'data:image/png;base64,' + size.buf.toString('base64')
          const endRow = await onFixedPage(async function (a) {
            const img = new Image()
            img.src = a.uri
            await img.decode()
            const c = document.createElement('canvas')
            c.width = img.width
            c.height = img.height
            const ctx = c.getContext('2d', { willReadFrequently: true })
            ctx.drawImage(img, 0, 0)
            for (let y = img.height - 1; y >= 0; y--) {
              const row = ctx.getImageData(0, y, img.width, 1).data
              for (let x = 0; x < row.length; x += 4) {
                if (row[x] < 250 || row[x + 1] < 250 || row[x + 2] < 250) return y + 1
              }
            }
            return img.height
          }, { uri: uri })
          if (endRow < size.h) step.pageH = endRow / scale
          step.image = (si + 1) + '-' + (i + 1) + '-' + safeId(step.id) + '.png'
          // Keep only what the diagram shows (maxHeight, stretched to reach the
          // lowest arrow source) at the capture scale, so tall full-page
          // screenshots don't bloat the doc
          let keepH = step.pageH
          if (step.maxHeight && step.maxHeight < keepH) {
            keepH = step.maxHeight
            for (const nx of step.next || []) {
              if (nx.rect) keepH = Math.max(keepH, Math.min(step.pageH, nx.rect.y + nx.rect.h + 40))
            }
          }
          step.shotH = keepH
          const png = await onFixedPage(async function (a) {
            const img = new Image()
            img.src = a.uri
            await img.decode()
            const c = document.createElement('canvas')
            c.width = Math.round(a.w * a.scale)
            c.height = Math.round(a.h * a.scale)
            const ctx = c.getContext('2d')
            ctx.imageSmoothingQuality = 'high'
            ctx.drawImage(img, 0, 0, img.width, a.h * a.srcScale, 0, 0, c.width, c.height)
            return c.toDataURL('image/png')
          }, { uri: uri, w: step.pageW, h: keepH, scale: SCALE, srcScale: scale })
          fs.writeFileSync(path.join(outDir, step.image), Buffer.from(png.split(',')[1], 'base64'))
          console.log('  = ' + step.image + ' (fixed, ' + step.pageW + 'x' + step.pageH + ', kept ' + keepH + ')')
        } catch (e) {
          warn('step "' + step.id + '" FAILED: ' + e.message.split('\n')[0])
          step.error = e.message.split('\n')[0]
        }
        continue
      }
      try {
        if (!arrivedByClick) {
          if (!step.url) throw new Error('step "' + step.id + '" has no url and was not reached by a click')
          const res = await page.goto(onPrototype(step.url), { waitUntil: 'load', timeout: 20000 })
          if (!res || res.status() !== 200) throw new Error('HTTP ' + (res ? res.status() : 'none') + ' for ' + step.url)
        } else if (step.url) {
          const actualPath = new URL(page.url()).pathname
          const expectedPath = step.url.split('?')[0]
          if (actualPath !== expectedPath) {
            warn('step "' + step.id + '": clicked through to ' + actualPath + ' but manifest says ' + expectedPath)
          }
        }

        await runSetup(page, step.setup)
        await page.evaluate(function () { window.scrollTo(0, 0) })
        await page.waitForTimeout(400)

        const dims = await page.evaluate(function () {
          return {
            w: document.documentElement.scrollWidth,
            h: document.documentElement.scrollHeight
          }
        })
        step.pageW = dims.w
        step.pageH = dims.h
        step.capturedUrl = new URL(page.url()).pathname + new URL(page.url()).search

        // Record the bounding box of every arrow source before we navigate away.
        // Prefer a visible match — pages often render the same link inside
        // hidden tab panels or paginated-away table rows.
        for (const nx of step.next || []) {
          if (!nx.click) continue
          try {
            const loc = await visibleLocator(page, nx.click)
            const box = await loc.boundingBox({ timeout: 5000 })
            if (box) {
              nx.rect = { x: box.x, y: box.y, w: box.width, h: box.height }
              nx._locVisible = true
            } else {
              warn('step "' + step.id + '": selector "' + nx.click + '" has no bounding box (hidden?)')
            }
          } catch (e) {
            warn('step "' + step.id + '": selector "' + nx.click + '" not found — arrow will start from the tile edge')
          }
        }

        step.image = (si + 1) + '-' + (i + 1) + '-' + safeId(step.id) + '.png'
        await page.screenshot({ path: path.join(outDir, step.image), fullPage: true })
        console.log('  ✓ ' + step.image + ' (' + dims.w + 'x' + dims.h + ')')

        // Drive to the next step.
        arrivedByClick = false
        if (i < scenario.steps.length - 1) {
          const drive = (step.next || [])[0]
          if (drive && drive.click && drive.rect) {
            try {
              const loc = await visibleLocator(page, drive.click)
              await Promise.all([
                page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 15000 }),
                loc.click({ timeout: 10000 })
              ])
              arrivedByClick = true
            } catch (e) {
              warn('step "' + step.id + '": click on "' + drive.click + '" did not navigate (' + e.message.split('\n')[0] + ') — falling back to goto')
            }
          }
        }
      } catch (e) {
        warn('step "' + step.id + '" FAILED: ' + e.message.split('\n')[0])
        step.error = e.message.split('\n')[0]
        arrivedByClick = false
      }
    }
    await context.close()
  }

  await browser.close()

  flow.captureScale = SCALE
  flow.warnings = warnings
  const outJson = path.join(outDir, 'flow-capture.json')
  fs.writeFileSync(outJson, JSON.stringify(flow, null, 2))
  console.log('Wrote ' + outJson)
  if (warnings.length) {
    console.log(warnings.length + ' warning(s) — review before building the diagram.')
    process.exitCode = 2
  }
})()
