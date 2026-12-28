import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chromium' })
try {
  for (const width of [390, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 390 ? 844 : 720 },
      hasTouch: width === 390,
    })
    await page.goto((process.env.URL || 'http://localhost:5173/') + '?gl')
    await page.waitForSelector('body.ready')
    await page.click('#start')
    const clock = page.locator('#score-label')
    await page.waitForSelector('.shift')
    assert.match(await clock.innerText(), /^0\/3 · (3:00|2:5\d)$/)
    await page.screenshot({ path: '/tmp/shift' + width + '.jpg' })
    if (await page.evaluate(() => !!window.drive)) {
      await page.evaluate(() => {
        drive.manual = true
        drive.speed = 0
        for (let i = 0; i < 3; i++) {
          const f = drive.fares
          f.onboard = true
          f.remaining = 0
          drive.lane = f.side
          drive.x = f.side * 3.44
          drive.tick(0.01)
        }
      })
      await page.waitForSelector('#finish')
      assert.equal(await page.textContent('#finish h2'), 'Shift complete')
      assert.match(await page.textContent('#result'), /3\/3 fares.*Rs 300 bonus/)
      await page.screenshot({ path: '/tmp/finish' + width + '.jpg' })
      await page.click('#again')
      await page.waitForFunction(() => drive.mode === 'driving' && drive.fares.completed === 0)
      await page.waitForSelector('body[data-mode=driving]')
      await page.evaluate(() => (drive.elapsed = 179.99))
      await page.waitForSelector('#finish')
      assert.equal(await page.textContent('#finish h2'), 'Time’s up')
    }
    await page.close()
    console.log('Classic passed at', width)
  }
} finally {
  await browser.close()
}
