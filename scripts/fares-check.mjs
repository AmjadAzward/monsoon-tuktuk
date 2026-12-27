import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chromium' })
const page = await browser.newPage({ viewport: { width: 1366, height: 800 } })
const errors = []
page.on('console', (m) => {
  if (['warning', 'error'].includes(m.type())) errors.push(m.text())
})
page.on('pageerror', (e) => errors.push(e.message))
const snap = (name) => page.screenshot({ path: '/tmp/' + name + '.jpg', quality: 92 })
try {
  await page.goto('http://localhost:5173/')
  await page.waitForSelector('body.ready')
  await page.click('#start')
  await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(() => drive.fares.remaining < 12)
  await snap('stop')
  await page.waitForFunction(() => drive.fares.remaining < 7)
  await page.keyboard.down('ArrowDown')
  await page.waitForFunction(() => drive.fares.onboard, null, { timeout: 4000 })
  await snap('picked')
  await page.keyboard.up('ArrowDown')
  await page.keyboard.press('d')
  await page.keyboard.press('d')
  await page.waitForFunction(() => drive.fares.remaining < 28, null, { timeout: 22000 })
  await snap('drop')
  await page.waitForFunction(() => drive.fares.completed === 1, null, { timeout: 6000 })
  console.log('fare', await page.evaluate(() => [drive.fares.money, drive.fares.tips, drive.score]))
  // Inject successive hazards for repeatable end-of-run checks.
  await page.evaluate(() => {
    for (let j = 0; j < 3; j++) {
      drive.grace = 0
      drive.fleet.forEach((v) => (v.live = false))
      drive.spawn(drive.lane, 1, 'Car')
      drive.tick(0.01)
    }
  })
  await page.waitForSelector('body[data-mode="over"]')
  await page.waitForTimeout(400)
  await snap('end')
  await page.click('#again')
  assert.equal(await page.evaluate(() => drive.crashes), 0)
  console.log('ride restarted')
} finally {
  await browser.close()
  console.log('errors', errors.slice(0, 3))
}
assert.equal(errors.length, 0)
