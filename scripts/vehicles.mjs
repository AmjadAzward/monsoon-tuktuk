import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { rides, vehicles } from '../src/game/vehicles.ts'
const browser = await chromium.launch({ channel: 'chromium' })
const url = process.env.URL || 'http://localhost:5173/'
const local = !process.env.URL
const p = await browser.newPage({ viewport: { width: 1366, height: 810 } })
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (e) => {
  if (['warning', 'error'].includes(e.type())) errors.push(e.text().slice(0, 240))
})
async function snap(name) {
  await p.waitForTimeout(100)
  await p.screenshot({ path: '/tmp/game-' + name + '.jpg', quality: 92 })
}
async function finish() {
  await p.click('#toggle')
  await p.click('#paused .quit')
  await p.waitForSelector('#finish:visible')
}
try {
  await p.goto(url)
  await p.waitForSelector('body.ready')
  for (const kind of rides) {
    const count = kind === 'Tuk-tuk' ? 1 : vehicles[kind].seats
    const selector = '[data-ride="' + kind + '"]'
    await p.click(selector)
    assert.equal(await p.getAttribute(selector, 'aria-pressed'), 'true')
    await p.click('#start')
    await p.keyboard.down('a')
    await p.waitForSelector('#direction:visible')
    await p.waitForFunction(
      (n) => document.getElementById('direction').textContent.startsWith('Pick up ×' + n + ' · 39 m'),
      count,
      { timeout: 4000 },
    )
    await p.waitForFunction(() => document.getElementById('guide').textContent === '↑')
    await p.keyboard.up('a')
    await snap(kind + '-turn')
    await p.keyboard.press('c')
    await p.waitForTimeout(380)
    await snap(kind + '-cab')
    await p.keyboard.press('c')
    await p.waitForSelector('#advice.brake', { timeout: 8000 })
    await p.keyboard.down('s')
    await p.waitForSelector('#job.aboard', { timeout: 3000 })
    await snap(kind + '-pickup')
    await p.keyboard.up('s')
    if (local) {
      // Keep this trip independent of random traffic after a real keyboard pickup.
      await p.keyboard.down('d')
      await p.waitForFunction(() => drive.x > 3.2)
      await p.keyboard.up('d')
      await p.evaluate(() => {
        for (let frame = 0; frame < 2700 && drive.fares.onboard; frame++) {
          drive.fleet.forEach((v) => (v.live = false))
          // Line up with the suggested fork before moving to the drop-off lane.
          drive.aimAt((drive.fareExit ?? drive.fares.side) * 3.44)
          drive.tick(1 / 90)
        }
      })
      assert.equal(await p.evaluate(() => drive.fares.completed), 1)
      assert.equal(await p.evaluate(() => drive.fares.passengers), count)
      assert.ok(await p.evaluate(() => drive.fares.money >= 150))
    }
    await finish()
    await p.click('#again')
    await p.waitForFunction(
      (n) => document.getElementById('direction').textContent.startsWith('Pick up ×' + n + ' · 39 m'),
      count,
      { timeout: 4000 },
    )
    await finish()
    await p.click('#finish .quit')
    await p.waitForSelector('body[data-mode=home]')
    assert.equal(await p.getAttribute(selector, 'aria-pressed'), 'true')
    console.log(kind, count, 'passengers, signal, cockpit, pickup and replay passed')
  }
  await p.reload()
  await p.waitForSelector('body.ready')
  assert.equal(await p.getAttribute('[data-ride=Van]', 'aria-pressed'), 'true')
  await p.click('#garage')
  await snap('van-garage')
  await p.click('#exit-garage')
  await p.click('#free')
  await p.keyboard.down('w')
  await p.waitForFunction(() => Number(document.querySelector('#speed').textContent) > 10)
  await p.keyboard.up('w')
  await snap('van-free')
  await finish()
  assert.ok(await p.isHidden('#post'))
  assert.deepEqual(errors, [])
} finally {
  console.log(errors.slice(0, 3))
  await browser.close()
}
