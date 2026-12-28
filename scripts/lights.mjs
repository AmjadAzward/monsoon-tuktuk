import { lineAt } from '../src/game/lights.ts'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chromium' })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 740 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) errors.push(m.text().slice(0, 200))
  })
  const snap = async (name) => {
    await p.waitForTimeout(280)
    await p.screenshot({ path: '/tmp/game-' + name + '.jpg', quality: 92 })
  }
  await p.goto('http://localhost:5173/')
  await p.waitForSelector('body.ready')
  await p.click('#free')
  await p.evaluate(() => {
    drive.fleet.forEach((v) => (v.live = false))
    drive.distance = 86
    drive.elapsed = 7
  })
  await p.waitForSelector('#light[data-color=amber]')
  await snap('amber')
  await p.waitForSelector('#light[data-color=red]')
  await snap('red')
  assert.equal(await p.isVisible('#pursuit'), false)
  await p.keyboard.down('w')
  await p.waitForSelector('#pursuit:visible', { timeout: 4500 })
  await p.keyboard.up('w')
  await p.waitForTimeout(550)
  await p.waitForSelector('#rear-view:visible')
  await snap('chase')
  await p.keyboard.press('Escape')
  const remaining = await p.evaluate(() => drive.chase)
  await p.waitForTimeout(220)
  assert.equal(await p.evaluate(() => drive.chase), remaining)
  await p.click('#resume')
  await p.keyboard.press('a')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(550)
  await snap('phone-chase')
  await p.keyboard.press('c')
  await snap('car-chase')
  assert.equal(await p.isVisible('#rear-view'), true)
  await p.keyboard.press('c')
  await p.evaluate((stop) => {
    drive.distance = stop - 100
    drive.elapsed = 10
    drive.speed = 0
    drive.fleet.forEach((v) => (v.live = false))
  }, lineAt(1))
  await p.waitForSelector('#light[data-color=green]')
  await snap('green')
  await p.waitForSelector('#capture[aria-valuenow]:visible')
  await snap('closing')
  await p.waitForSelector('#finish:visible', { timeout: 5000 })
  assert.equal(await p.textContent('#finish h2'), 'Arrested')
  await snap('arrested')
  await p.click('#again')
  assert.equal(await p.evaluate(() => drive.capture), 0)
  await p.waitForSelector('#rear-view', { state: 'hidden' })
  await p.keyboard.down('s')
  await p.evaluate(() => {
    drive.chase = 12
    drive.speed = 14
  })
  await p.waitForFunction(() => drive.capture > 0.4)
  await snap('surrender')
  await p.waitForSelector('#finish:visible', { timeout: 5000 })
  assert.equal(await p.textContent('#finish h2'), 'Surrendered')
  await p.keyboard.up('s')
  await p.click('#again')
  await p.evaluate(() => {
    drive.chase = 12
    drive.elapsed = 11
    drive.manual = false
    for (let i = 0; i < 990; i++) {
      drive.fleet.forEach((v) => (v.live = false))
      drive.tick(1 / 90)
    }
  })
  await p.waitForSelector('#pursuit:visible')
  await p.waitForSelector('#pursuit', { state: 'hidden', timeout: 4000 })
  assert.equal(await p.evaluate(() => drive.mode), 'driving')
  assert.equal(await p.evaluate(() => drive.chase), 0)
  assert.equal(await p.isVisible('#rear-view'), false)
  assert.deepEqual(errors, [])
  console.log(
    'Traffic lights, red-light pursuit, pause, cockpit, arrest, surrender and timed escape passed.',
  )
} finally {
  await browser.close()
}
