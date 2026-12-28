import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chromium' })
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto('http://localhost:5173/?gl')
  await p.waitForSelector('body.ready')
  await p.tap('#start')
  await p.evaluate(() => {
    drive.manual = true
    drive.fleet.forEach((v) => (v.live = false))
  })
  const cdp = await p.context().newCDPSession(p)
  async function touch(id, fraction) {
    const box = await p.locator(id).boundingBox()
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: box.x + fraction * box.width, y: box.y + box.height * 0.5 }],
    })
  }
  async function release() {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  }
  async function checkLine() {
    await p.waitForFunction(() => Math.abs(drive.lateral) < 0.005)
    const x = await p.evaluate(() => drive.x)
    assert.ok(x > 0.8 && x < 2.6, 'expected a position between lanes, got ' + x)
    await p.waitForTimeout(250)
    assert.ok(Math.abs((await p.evaluate(() => drive.x)) - x) < 0.01)
    await p.evaluate(() => drive.aimAt(0))
    await p.waitForFunction(() => Math.abs(drive.x) < 0.01)
  }
  async function settings(mode) {
    await p.tap('#toggle')
    await p.tap('#pause-options')
    await p.selectOption('#steering', mode)
    await p.tap('#done')
    await p.tap('#resume')
  }
  await p.keyboard.down('d')
  await p.waitForFunction(() => drive.x > 1.3)
  await p.keyboard.up('d')
  await checkLine()
  await touch('#lane-right', 0.5)
  await p.waitForFunction(() => drive.x > 1.3)
  await release()
  await checkLine()
  await settings('wheel')
  await touch('#wheel', 0.68)
  await p.waitForFunction(() => drive.x > 1.3)
  await release()
  await checkLine()
  await settings('tilt')
  const tilt = (gamma) =>
    p.evaluate(
      (gamma) =>
        window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { beta: 0, gamma })),
      gamma,
    )
  await tilt(0)
  await tilt(10)
  await p.waitForFunction(() => drive.x > 1.3)
  await tilt(0)
  await checkLine()
  await p.reload()
  await p.waitForSelector('body.ready')
  assert.equal(await p.inputValue('#steering'), 'tilt')
  await p.tap('#free')
  await tilt(0)
  await tilt(14)
  assert.equal(await p.inputValue('#steering'), 'tilt')
  await p.waitForFunction(() => drive.x > 0.6)
  await tilt(0)
  // A browser that requires explicit permission must wait for a user gesture.
  await p.addInitScript(() => {
    window.requests = 0
    DeviceOrientationEvent.requestPermission = async () => {
      window.requests++
      return 'denied'
    }
  })
  await p.reload()
  await p.waitForSelector('body.ready')
  assert.equal(await p.inputValue('#steering'), 'tilt')
  assert.equal(await p.evaluate(() => window.requests), 0)
  await p.tap('#free')
  await p.waitForFunction(() => document.querySelector('#steering').value === 'buttons')
  assert.equal(await p.evaluate(() => window.requests), 1)
  assert.match(await p.textContent('#sensor-info'), /unavailable/)
  assert.deepEqual(errors, [])
  console.log(
    'Passenger ride holds intermediate positions with keyboard, touch, wheel and simulated tilt',
  )
} finally {
  await browser.close()
}
