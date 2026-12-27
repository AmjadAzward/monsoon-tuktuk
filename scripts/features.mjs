import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chromium' })
const page = await browser.newPage({ viewport: { width: 1366, height: 810 } })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (e) => {
  if (['warning', 'error'].includes(e.type())) errors.push(e.text().slice(0, 500))
})
const snap = async (name) => {
  await page.waitForTimeout(500)
  await page.screenshot({ path: '/tmp/game-' + name + '.jpg', quality: 90 })
}
try {
  await page.goto('http://localhost:5173/')
  await page.waitForSelector('body.ready')
  await snap('home')
  await page.click('#garage')
  await page.locator('#parts button').nth(1).click()
  await snap('garage')
  await page.click('#buy')
  assert.equal(await page.textContent('#balance'), 'Rs 60')
  await page.reload()
  await page.waitForSelector('body.ready')
  await page.click('#garage')
  assert.equal(await page.textContent('#part-info'), 'Lagoon · Paint')
  await page.locator('#tabs button').nth(3).click()
  await page.locator('#parts button').nth(2).click()
  assert.ok(await page.isDisabled('#buy'))
  await page.click('#exit-garage')
  await page.click('#free')
  await page.waitForTimeout(150)
  assert.equal(await page.evaluate(() => drive.speed), 0)
  await page.keyboard.down('w')
  await page.keyboard.press('a')
  await page.waitForTimeout(1000)
  await snap('free')
  await page.keyboard.press('c')
  await snap('cockpit')
  console.log(
    'fps',
    await page.evaluate(async () => {
      const t = performance.now()
      for (let i = 0; i < 100; i++) await new Promise(requestAnimationFrame)
      return 100000 / (performance.now() - t)
    }),
  )
  assert.ok(await page.evaluate(() => drive.free && drive.speed > 9 && drive.x < -3))
  await page.keyboard.up('w')
  await page.keyboard.down('s')
  await page.waitForTimeout(1600)
  assert.equal(await page.evaluate(() => drive.speed), 0)
  await page.keyboard.up('s')
  await page.evaluate(() => {
    drive.distance = 75
    drive.fleet.forEach((v) => (v.live = false))
  })
  await snap('bridge')
  await page.evaluate(() => {
    drive.distance = 180
    drive.fleet.forEach((v) => (v.live = false))
  })
  await page.waitForFunction(() => drive.crossing > 0)
  await snap('crossing')
  await page.evaluate(() => (drive.elapsed = 51))
  await snap('clear')
  await page.evaluate(() => {
    drive.elapsed = 72
    drive.crashes = 2
  })
  await snap('day')
  await page.keyboard.press('c')
  await snap('day-chase')
  // Approach the next crossing at speed and inspect the stripes at the actual stopping point.
  await page.evaluate(() => {
    while (drive.crossing > 0) drive.tick(1 / 90)
    drive.distance = drive.crossAt + 120
    drive.speed = 18
    drive.fleet.forEach((v) => (v.live = false))
  })
  await page.keyboard.down('w')
  await page.waitForFunction(() => drive.yielding && drive.speed === 0, null, { timeout: 5500 })
  assert.ok(await page.evaluate(() => Math.abs(drive.crossingAhead - 4) < 0.05))
  await snap('stopped-chase')
  await page.keyboard.press('c')
  await snap('stopped-cockpit')
  await page.keyboard.up('w')
} finally {
  console.log(errors.slice(0, 4))
  await browser.close()
}
assert.deepEqual(errors, [])
