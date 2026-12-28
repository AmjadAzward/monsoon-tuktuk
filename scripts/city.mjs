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
  await page.tap('#city')
  await page.waitForSelector('body.exploring[data-mode=driving]')
  await page.tap('#job')
  assert.match(await page.textContent('#trip-route'), /Mirissa → Arugam Bay/)
  await page.tap('#accept')
  if (await page.evaluate(() => !!window.drive)) {
    await page.evaluate(() => {
      drive.world.z = 125
      drive.world.traffic.cars = []
    })
    await page.waitForSelector('#job.aboard')
    await page.waitForSelector('#exits button:last-child.suggested')
    await page.tap('#exits button:last-child')
    await page.waitForSelector('#exits button:last-child[aria-pressed="true"]', { timeout: 3000 })
    await page.evaluate(() => {
      const w = drive.world
      while (w.assisted && w.time < 20) {
        w.velocity = 9
        drive.tick(0.01)
      }
    })
    assert.ok(await page.evaluate(() => drive.world.x > 17 && drive.crashes === 0))
    await page.setViewportSize({ width: 720, height: 420 })
    await page.evaluate(() => Object.assign(drive.world, { x: 97, z: 26, yaw: 0, velocity: 0 }))
    await page.tap('#exits button:nth-child(2)')
    assert.equal(await page.evaluate(() => drive.world.assisted?.turn), 0)
  }
  assert.deepEqual(errors, [])
  console.log('City taxi passed')
} finally {
  await browser.close()
}
