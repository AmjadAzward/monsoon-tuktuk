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
  await page.keyboard.down('a')
  await page.waitForFunction(() => drive.x < -3.2)
  await page.keyboard.up('a')
  await page.keyboard.down('w')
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
  // Drive through the next zebra crossing. The pedestrian must wait at the curb.
  await page.evaluate(() => {
    while (drive.crossing > 0 && drive.mode === 'driving') drive.tick(1 / 90)
    drive.distance = drive.crossAt + 120
    drive.speed = 18
    drive.fleet.forEach((v) => (v.live = false))
  })
  await page.keyboard.down('w')
  // Wait for the next crossing to become active after advancing the route.
  await page.waitForFunction(() => drive.crossingAhead > 0 && drive.crossingAhead < 18, null, {
    timeout: 3000,
  })
  await snap('moving-crosswalk')
  await page.waitForFunction(() => Math.abs(drive.crossingAhead) < 2, null, { timeout: 2000 })
  assert.ok(
    await page.evaluate(() => drive.speed >= 18 && !drive.crossing && Math.abs(drive.crossingAhead) < 5),
  )
  await page.keyboard.press('c')
  await snap('moving-cockpit')
  await page.keyboard.up('w')
} finally {
  console.log(errors.slice(0, 4))
  await browser.close()
}
assert.deepEqual(errors, [])
