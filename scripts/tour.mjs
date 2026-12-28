import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chromium' })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 740 }, hasTouch: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (['warning', 'error'].includes(m.type())) errors.push(m.text().slice(0, 200))
  })
  const snap = async (name) => {
    await p.waitForTimeout(300)
    await p.screenshot({ path: '/tmp/game-' + name + '.jpg', quality: 90 })
  }
  await p.goto('http://localhost:5173/')
  await p.waitForSelector('body.ready')
  await p.click('#free')
  await p.evaluate(() => {
    drive.distance = 84
    drive.fleet.forEach((v) => (v.live = false))
  })
  assert.equal(await p.locator('#exits').count(), 0)
  const destination = await p.evaluate(() => drive.route.exits(0)[0])
  await p.keyboard.down('a')
  await p.waitForFunction(() => drive.x < -2)
  await p.keyboard.up('a')
  await snap('branch')
  await p.keyboard.down('w')
  await p.waitForFunction(() => drive.distance > 150)
  await p.keyboard.up('w')
  assert.equal(await p.evaluate(() => drive.route.at(1)), destination)
  assert.equal(await p.evaluate(() => drive.route.turn(0)), -1)
  await p.setViewportSize({ width: 390, height: 844 })
  await snap('gps-mobile')
  await p.evaluate(() => {
    drive.distance = 148.8 + 22
    drive.crashes = 2
    drive.speed = 0
    drive.x = 3.44
    drive.lane = 1
    drive.chase = 0
    drive.fleet.forEach((v) => (v.live = false))
  })
  await p.keyboard.down('s')
  await snap('service')
  await p.tap('#service', { timeout: 3000 })
  assert.equal(await p.evaluate(() => drive.crashes), 0)
  await p.keyboard.up('s')
  assert.deepEqual(errors, [])
  console.log('GPS and steering directly onto a signed branch passed.')
} finally {
  await browser.close()
}
