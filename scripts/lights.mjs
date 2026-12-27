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
    drive.distance = 111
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
  await p.keyboard.press('c')
  await p.evaluate(() => {
    drive.distance = 258
    drive.elapsed = 10
    drive.speed = 0
    drive.fleet.forEach((v) => (v.live = false))
  })
  await p.waitForSelector('#light[data-color=green]')
  await snap('green')
  await p.waitForSelector('#pursuit', { state: 'hidden', timeout: 15000 })
  assert.equal(await p.evaluate(() => drive.chase), 0)
  assert.deepEqual(errors, [])
  console.log('Traffic lights, red-light pursuit, pause, cockpit and timed escape passed.')
} finally {
  await browser.close()
}
