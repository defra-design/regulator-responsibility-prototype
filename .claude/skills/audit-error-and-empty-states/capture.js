// Capture every state in a states file as a viewport screenshot, one fresh
// browser session each, with the state outlined in pink and centred.
// Usage: node capture.js <states.js> <out-dir> [id,id,...]
// Writes <out-dir>/<id>.png, <id>--sr.png (screen reader text shown) and <out-dir>/_results.json ({ ok, url, text }).
const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')

const [statesFile, OUT, only] = process.argv.slice(2)
if (!statesFile || !OUT) { console.error('Usage: node capture.js <states.js> <out-dir> [id,id,...]'); process.exit(1) }
const ONLY = only ? only.split(',') : null
const ROOT = process.env.PROTOTYPE_URL || 'http://localhost:3000'
fs.mkdirSync(OUT, { recursive: true })

// Helpers every states file can use. A state's run(page, context) reaches the
// state and returns { hl: [locators to outline], text: locator whose words are quoted }.
const go = (p, u) => p.goto(ROOT + u, { waitUntil: 'domcontentloaded' })
const textIn = (p, t) => p.locator('main').getByText(t, { exact: false }).first()
const h = {
  ROOT,
  go,
  textIn,
  cont: p => p.locator('main').getByRole('button', { name: /^Continue$/ }).first(),
  errorLocs: p => [p.locator('.govuk-error-summary').first(), p.locator('main .govuk-form-group--error').first()],
  errorText: p => p.locator('.govuk-error-summary__list').first(),
  emptyIn: (p, t) => ({ hl: [textIn(p, t)], text: textIn(p, t) })
}
// Reveals text a screen reader reads but the eye does not see (GOV.UK's
// visually hidden classes) and aria-labels, inserted as .app-sr-reveal.
const SR_CSS = 'html body .govuk-visually-hidden, html body .govuk-visually-hidden-focusable, html body .app-sr-reveal { position: static !important; display: inline !important; width: auto !important; height: auto !important; margin: 0 2px !important; padding: 0 4px !important; overflow: visible !important; clip: auto !important; clip-path: none !important; white-space: normal !important; border: 0 !important; background: #d53880 !important; color: #fff !important; font-weight: 700 !important }'
const S = []
require(path.resolve(statesFile))(h, (id, run) => S.push({ id, run }))

;(async () => {
  const b = await chromium.launch()
  const results = {}
  const todo = S.filter(s => !ONLY || ONLY.includes(s.id))
  // A state that fails gets one more go at the end, in a fresh session:
  // a click that posts a form can race the next page load.
  for (const s of [...todo, ...todo.map(s => ({ ...s, retry: true }))]) {
    if (s.retry && results[s.id].ok) continue
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } })
    ctx.setDefaultTimeout(4000)
    const p = await ctx.newPage()
    // The kit restarts on file changes: wait for it to answer.
    for (let attempt = 0; attempt < 3; attempt++) {
      try { if ((await fetch(ROOT, { redirect: 'manual' })).status < 400) break } catch (_) {} // a redirect to sign-in still means up
      await new Promise(res => setTimeout(res, 5000))
    }
    try {
      const r = await s.run(p, ctx)
      await p.waitForLoadState('domcontentloaded')
      const hl = []
      for (const l of r.hl) { if (await l.count() && await l.isVisible()) hl.push(l) }
      if (!hl.length) throw new Error('state not on the page')
      const text = (await r.text.innerText()).trim()
      for (const l of hl) await l.evaluate(e => { e.style.outline = '5px solid #d53880'; e.style.outlineOffset = '6px' })
      await p.evaluate(() => document.activeElement && document.activeElement.blur())
      const shoot = async (file) => {
        await hl[0].evaluate(e => e.scrollIntoView({ block: 'center' }))
        // An outline below the window (an inline error far below its summary)
        // gets its own window-sized shot, stacked under the first. Each shot
        // starts below the one before, so nothing shows twice; a grey band marks
        // where page was left out.
        const vh = 900
        const docH = await p.evaluate(() => document.documentElement.scrollHeight)
        const shots = [{ y: await p.evaluate(() => scrollY), h: vh }]
        for (const l of hl.slice(1)) {
          const last = shots[shots.length - 1]
          // Inside an outlined form group, the error message is the part that must show.
          const r = await l.evaluate(e => { const b = (e.querySelector('.govuk-error-message') || e).getBoundingClientRect(); return { top: b.top + scrollY, bottom: b.bottom + scrollY } })
          if (r.bottom + 12 <= last.y + last.h) continue
          const y = Math.max(last.y + last.h, Math.round((r.top + r.bottom) / 2 - vh / 2))
          shots.push({ y, h: Math.min(vh, docH - y), gap: y > last.y + last.h })
        }
        if (shots.length === 1) await p.screenshot({ path: path.join(OUT, file) })
        else {
          const imgs = []
          for (const sh of shots) imgs.push({ ...sh, b: await p.screenshot({ fullPage: true, clip: { x: 0, y: sh.y, width: 1280, height: sh.h } }) })
          const sp = await ctx.newPage()
          await sp.setContent('<body style="margin:0;background:#b1b4b6">' + imgs.map(i => '<img style="display:block;margin-top:' + (i.gap ? 40 : 0) + 'px" src="data:image/png;base64,' + i.b.toString('base64') + '">').join('') + '</body>')
          await sp.locator('body').screenshot({ path: path.join(OUT, file) })
          console.log('     ', file, 'stacked', shots.length, 'shots')
        }
      }
      await shoot(s.id + '.png')
      // Second shot: what a screen reader also hears. Visually hidden text and
      // aria-labels show in place, white on pink. The page shows it with a toggle.
      await p.addStyleTag({ content: SR_CSS })
      await p.evaluate(() => document.querySelectorAll('body [aria-label]').forEach(e => { const t = document.createElement('span'); t.className = 'app-sr-reveal'; t.textContent = e.getAttribute('aria-label'); e.after(t) }))
      await shoot(s.id + '--sr.png')
      results[s.id] = { ok: true, url: p.url().replace(ROOT, ''), text }
      console.log('ok  ', s.id, '|', text.replace(/\s+/g, ' ').slice(0, 100))
    } catch (e) {
      results[s.id] = { ok: false, url: p.url().replace(ROOT, ''), error: e.message.split('\n')[0] }
      console.log(s.retry ? 'FAIL' : 'retry', s.id, '|', p.url().replace(ROOT, ''), '|', e.message.split('\n')[0])
    }
    await ctx.close()
  }
  // Merge with earlier runs; a failure never overwrites an earlier success.
  const file = path.join(OUT, '_results.json')
  const prev = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {}
  for (const k in results) if (results[k].ok || !(prev[k] && prev[k].ok)) prev[k] = results[k]
  fs.writeFileSync(file, JSON.stringify(prev, null, 1))
  await b.close()
  if (Object.values(results).some(r => !r.ok)) process.exitCode = 1
})()
