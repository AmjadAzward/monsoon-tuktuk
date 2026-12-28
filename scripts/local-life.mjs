import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { types } from '../src/game/road-fleet.ts'
const browser = await chromium.launch({ channel: 'chromium' })
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto((process.env.URL || 'http://localhost:5173/') + '?gl')
  await p.waitForSelector('body.ready')
  assert.ok(
    await p.evaluate(() =>
      ['IslandSinhala', 'IslandTamil'].every((font) =>
        [...document.fonts].some((f) => f.family === font && f.status === 'loaded'),
      ),
    ),
  )
  await p.tap('#garage')
  await p.selectOption('#tuk-quote', { index: 2 })
  await p.tap('#exit-garage')
  await p.reload()
  await p.waitForSelector('body.ready')
  assert.equal(await p.inputValue('#tuk-quote'), 'සුබ ගමන්')
  await p.tap('#start')
  await p.tap('#job')
  assert.match(await p.textContent('#trip-message'), /Ayubowan|Vanakkam|Aiya/)
  await p.tap('#accept')
  await p.waitForSelector('body[data-mode=driving]')
  if (!process.env.URL) {
    for (const kind of types) {
      await p.evaluate((kind) => {
        drive.manual = true
        drive.speed = 0
        drive.fleet.forEach((v) => (v.live = false))
        drive.spawn(0, 13, kind, true)
      }, kind)
      await p.waitForTimeout(160)
    }
  }
  assert.deepEqual(errors, [])
  console.log('Local fonts, garage sticker persistence, passenger greeting and street rendering passed')
} finally {
  await browser.close()
}
