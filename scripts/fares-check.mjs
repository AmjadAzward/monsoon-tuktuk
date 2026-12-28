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
  await page.keyboard.down('ArrowLeft')
  await page.waitForFunction(() => drive.x < -3.2)
  await page.keyboard.up('ArrowLeft')
  await page.waitForFunction(() => drive.fares.remaining < 12)
  await snap('stop')
  await page.waitForFunction(() => drive.fares.remaining < 7)
  await page.keyboard.down('ArrowDown')
  await page.waitForFunction(() => drive.fares.onboard, null, { timeout: 4000 })
  await snap('picked')
  await page.keyboard.up('ArrowDown')
  await page.keyboard.down('d')
  // Fort is straight ahead. Enter the drop-off lane only after the fork.
  await page.waitForFunction(() => drive.x > -0.5)
  await page.keyboard.up('d')
  await page.waitForFunction(() => drive.junctionAhead < 45)
  assert.equal(await page.textContent('#guide'), '↑')
  await page.keyboard.press('Space')
  await page.waitForFunction(() => drive.junctionAhead < 0)
  assert.equal(await page.evaluate(() => drive.route.turn(0)), 0)
  await page.keyboard.down('d')
  await page.waitForFunction(() => drive.x > 3.2)
  await page.keyboard.up('d')
  // Ask slower traffic to move out of the drop-off lane.
  const approach = async (remaining, timeout) => {
    const until = Date.now() + timeout
    while (Date.now() < until) {
      const state = await page.evaluate(() => ({
        trip: drive.fares.completed,
        remaining: drive.fares.remaining,
        aboard: drive.fares.onboard,
        blocked:
          !drive.horn &&
          drive.fleet.some(
            (v) => v.live && v.lane === drive.lane && v.target === v.lane && v.ahead > 0 && v.ahead < 42,
          ),
      }))
      if (state.trip === 1) return
      assert.ok(state.aboard, 'First fare ended before reaching the destination')
      if (state.remaining < remaining) return
      if (state.blocked) await page.keyboard.press('Space')
      await page.waitForTimeout(100)
    }
    assert.fail('Drop-off approach timed out')
  }
  await approach(28, 26000)
  await snap('drop')
  await approach(0, 12000)
  assert.equal(await page.evaluate(() => drive.fares.completed), 1)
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
