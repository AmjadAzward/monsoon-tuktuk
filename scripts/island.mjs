import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chromium' })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto((process.env.URL || 'http://localhost:5173/') + '?gl')
  await page.waitForSelector('body.ready')
  await page.tap('#location')
  await page.tap('#island-shift')
  await page.waitForSelector('body.exploring[data-mode=driving]')
  await page.tap('#job')
  assert.match(await page.textContent('#trip-route'), /Mirissa → Lotus Tower/)
  await page.tap('#accept')
  await page.waitForSelector('body[data-mode=driving]')
  if (await page.evaluate(() => !!window.drive)) {
    await page.evaluate(() => (window.drive.world.z = 125))
    await page.waitForSelector('#job.aboard')
    await page.evaluate(() => (window.drive.world.z = 25))
    await page.waitForFunction(() => window.drive.fares.completed === 1)
  }
  await page.tap('#toggle')
  await page.tap('#paused .quit')
  await page.waitForSelector('#finish .quit')
  if (await page.evaluate(() => !!window.drive))
    assert.ok(JSON.parse(await page.evaluate(() => localStorage.getItem('monsoon.driver'))).cash > 300)
  await page.tap('#finish .quit')
  assert.deepEqual(errors, [])
  console.log('Island taxi passed')
} finally {
  await browser.close()
}
