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
  await p.waitForSelector('#exits:visible')
  await p.keyboard.press('e')
  assert.equal(await p.evaluate(() => drive.plannedTurn), 1)
  await p.keyboard.press('r')
  assert.equal(await p.evaluate(() => drive.plannedTurn), 0)
  const title = await p.textContent('#exits button:first-child span')
  await p.tap('#exits button:first-child')
  await snap('branch')
  await p.keyboard.down('w')
  await p.waitForFunction(() => drive.distance > 150)
  await p.keyboard.up('w')
  assert.equal(await p.textContent('#area'), title)
  await p.setViewportSize({ width: 390, height: 844 })
  await snap('gps-mobile')
  assert.deepEqual(errors, [])
  console.log('GPS, keyboard and touch route choices, and driving to the selected area passed.')
} finally {
  await browser.close()
}
