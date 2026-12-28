import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chromium' })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto((process.env.URL || 'http://localhost:5173/') + '?gl')
  await page.waitForSelector('body.ready')
  await page.tap('#location')
  await page.tap('#districts button:nth-child(2)')
  await page.tap('#fleet button[data-ride="Van"]')
  await page.tap('#city')
  const checkCity = async () => {
    await page.waitForSelector('body:not(.exploring)[data-mode=driving]')
    await page.waitForFunction(() => document.querySelector('#area').textContent !== '')
    assert.equal(await page.textContent('#area'), 'Fort')
    assert.equal(await page.textContent('#lives'), 'City taxi')
    assert.equal(await page.textContent('#time'), '')
    assert.ok(await page.isVisible('#gas'))
  }
  await checkCity()
  await page.tap('#job')
  assert.match(await page.textContent('#trip-type'), /6 seats/)
  assert.doesNotMatch(await page.textContent('#trip-type'), /Island/)
  await page.tap('#accept')
  await page.waitForSelector('body[data-mode=driving]')
  if (await page.evaluate(() => !!window.drive)) {
    await page.evaluate(() => {
      drive.distance = 75
      drive.fares.onboard = true
      drive.fares.remaining = drive.fares.destinationAt - drive.distance
      drive.aimAt(3.44)
    })
    await page.waitForFunction(() => drive.exitDirection === 1 && drive.fareExit === 0)
    await page.waitForFunction(
      () => document.querySelector('#direction').textContent === 'Stay centre · 38 m',
    )
    assert.equal(await page.textContent('#guide'), '↑')
  }
  await page.tap('#toggle')
  await page.tap('#paused .quit')
  await page.tap('#again')
  await checkCity()
  await page.tap('#toggle')
  await page.tap('#paused .quit')
  await page.tap('#finish .quit')
  await page.tap('#location')
  await page.tap('#island-shift')
  await page.waitForSelector('body.exploring[data-mode=driving]')
  await page.tap('#job')
  assert.match(await page.textContent('#trip-route'), /Mirissa → Lotus Tower/)
  await page.tap('#accept')
  await page.waitForSelector('body[data-mode=driving]')
  if (await page.evaluate(() => !!window.drive)) {
    await page.evaluate(() => {
      drive.world.z = 125
      drive.world.traffic.cars = []
    })
    await page.waitForSelector('#job.aboard')
    assert.equal(await page.locator('#exits').count(), 0)
    await page.tap('#lane-right')
    await page.waitForFunction(() => drive.world.assisted?.turn === 1)
    await page.evaluate(() => {
      const w = drive.world
      while (w.assisted && w.time < 20) {
        w.velocity = 9
        drive.tick(0.01)
      }
    })
    assert.ok(await page.evaluate(() => drive.world.x > 17 && drive.crashes === 0))
    await page.setViewportSize({ width: 720, height: 420 })
    await page.evaluate(() => Object.assign(drive.world, { x: 97, z: 14, yaw: 0, velocity: 0 }))
    await page.waitForFunction(() => drive.world.assisted?.turn === 0)
    assert.equal(await page.evaluate(() => drive.world.assisted?.turn), 0)
    for (const [width, height] of [
      [568, 320],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => {
        drive.chase = 12
        drive.capture = 0
        Object.assign(drive.world, { x: -3, z: 125, yaw: 0, velocity: 0 })
      })
      await page.waitForSelector('#rear-view:visible')
      const covered = await page.evaluate(() => {
        const m = document.querySelector('#rear-view').getBoundingClientRect()
        return [
          'notice',
          'gps',
          'job',
          'light',
          'service',
          'pursuit',
          'handbrake',
          'toggle',
          'view',
        ].filter((id) => {
          const r = document.getElementById(id).getBoundingClientRect()
          return (
            r.width &&
            r.height &&
            r.right > m.left &&
            r.left < m.right &&
            r.top < m.bottom &&
            r.bottom > m.top
          )
        })
      })
      assert.deepEqual(covered, [])
    }
  }
  assert.deepEqual(errors, [])
  console.log('City taxi passed')
} finally {
  await browser.close()
}
