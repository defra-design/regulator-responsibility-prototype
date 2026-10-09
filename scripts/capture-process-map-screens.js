/**
 * Build one live-service screen per step of the regulator process map's flow
 * dialogs. Reads the manifest the generator writes
 * (app/assets/images/docs/regulator-process-map/screens.json) and saves a
 * 1280x900 JPEG for each entry, cropped from the full-page captures of the
 * pEPR Regulators' Service in LIVE_SCREENS_DIR (default ~/Desktop/rwd-dev9-screens,
 * made with the capture-a-site skill). Run:
 *
 *   python3 scripts/generate-regulator-process-map.py   # writes the manifest
 *   node scripts/capture-process-map-screens.js
 *   python3 scripts/generate-regulator-process-map.py   # picks the images up
 */
const path = require('path')
const fs = require('fs')
const { chromium } = require('playwright')

// Full-page PNGs captured from the live service with the capture-a-site skill
const LIVE_DIR = process.env.LIVE_SCREENS_DIR || path.join(process.env.HOME, 'Desktop', 'rwd-dev9-screens')
const DIR = path.join(__dirname, '..', 'app', 'assets', 'images', 'docs', 'regulator-process-map')
const manifest = JSON.parse(fs.readFileSync(path.join(DIR, 'screens.json'), 'utf8'))

;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  for (const item of manifest) {
    const out = path.join(DIR, item.file)
    try {
      // Crop the top 1280x900 of the full-page capture so every thumbnail is the same shape
      const src = path.join(LIVE_DIR, item.source)
      if (!fs.existsSync(src)) { console.log('missing', item.source); continue }
      await page.goto('file://' + src)
      // Chromium shrinks a bare image to fit the viewport; show it at natural size, top-left
      await page.evaluate(() => {
        const img = document.querySelector('img')
        img.removeAttribute('width'); img.removeAttribute('height')
        img.style.margin = '0'; img.style.width = img.naturalWidth + 'px'
        document.body.style.margin = '0'; document.body.style.background = '#fff'
      })
      await page.screenshot({ path: out, type: 'jpeg', quality: 80, clip: { x: 0, y: 0, width: 1280, height: 900 } })
      console.log('wrote', item.file)
    } catch (e) {
      console.log('fail', item.source, e.message.split('\n')[0])
    }
  }
  await browser.close()
})()
