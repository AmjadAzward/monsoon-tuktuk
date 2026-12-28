import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chromium' })
try {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 320, height: 568 },
  })
  p.setDefaultTimeout(8000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto((process.env.URL || 'http://localhost:5173/') + '?gl')
  await p.waitForSelector('body.ready', { timeout: 25000 })
  const sizes = [
    [320, 568],
    [390, 844],
    [568, 320],
    [667, 375],
    [844, 390],
    [768, 1024],
    [1024, 768],
    [360, 640],
  ]
  async function layout(home) {
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height })
      await p.waitForTimeout(120)
      const trouble = await p.evaluate(
        ({ home, width, height }) => {
          const selector = home
            ? 'main button,main h1,#best'
            : '#ride button,#job,#stats,#cash,#speedo,#gps,#advice,#light,#pursuit'
          const items = Array.from(document.querySelectorAll(selector))
            .map((el) => [el.id || el.textContent.trim().slice(0, 10), el.getBoundingClientRect()])
            .filter(([, r]) => r.width)
          const issues = []
          if (innerWidth !== width || innerHeight !== height) issues.push('viewport did not resize')
          for (const [i, [name, r]] of items.entries()) {
            if (r.left < 0 || r.right > width || r.top < 0 || r.bottom > height)
              issues.push(name + ' outside viewport')
            for (const [other, s] of items.slice(i + 1)) {
              if (
                Math.min(r.right, s.right) - Math.max(r.left, s.left) > 1 &&
                Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 1
              )
                issues.push(name + ' overlaps ' + other)
            }
          }
          return issues
        },
        { home, width, height },
      )
      assert.deepEqual(trouble, [], width + 'x' + height + ' ' + trouble.join(', '))
    }
  }
  await layout(true)
  for (const [open, close] of [
    ['options', 'done'],
    ['location', 'close-places'],
    ['garage', 'exit-garage'],
    ['career', 'close-career'],
  ]) {
    await p.tap('#' + open)
    await p.tap('#' + close)
  }
  await p.tap('#free')
  const session = await p.context().newCDPSession(p)
  async function touch(type, ...ids) {
    const touchPoints = await p.evaluate(
      (ids) =>
        ids.map((id, i) => {
          const r = document.getElementById(id).getBoundingClientRect()
          return { id: i, x: r.x + r.width / 2, y: r.y + r.height / 2 }
        }),
      ids,
    )
    await session.send('Input.dispatchTouchEvent', { type, touchPoints })
  }
  await touch('touchStart', 'gas')
  await p.waitForFunction(() => Number(document.getElementById('speed').textContent) > 10)
  await touch('touchStart', 'gas', 'lane-left')
  if (!process.env.URL) await p.waitForFunction(() => drive.lane === -1 && drive.gas)
  await touch('touchEnd')
  await touch('touchStart', 'brake')
  await touch('touchStart', 'brake', 'lane-right')
  if (!process.env.URL) await p.waitForFunction(() => drive.lane === 0 && drive.brake)
  await p.waitForFunction(() => document.getElementById('speed').textContent === '0')
  await touch('touchCancel')
  await p.waitForSelector('#ride .held', { state: 'hidden' })
  if (!process.env.URL) {
    await p.evaluate(() => {
      drive.distance = 56
      drive.speed = 0
      drive.elapsed = 10
      drive.fleet.forEach((v) => (v.live = false))
    })
    assert.equal(await p.locator('#exits').count(), 0)
    await layout(false)
    await p.evaluate(() => {
      drive.distance = 110
      drive.x = 0
      drive.speed = 0
    })
    await touch('touchStart', 'gas', 'lane-right')
    await p.waitForFunction(() => drive.distance > 115)
    await touch('touchEnd')
    assert.equal(await p.evaluate(() => drive.route.turn(0)), 1)
  }
  await p.tap('#toggle')
  await p.tap('#resume')
  assert.deepEqual(errors, [])
  console.log(
    'Touch controls, simultaneous steering and pedals, cancellation, rotation, menus and resume passed.',
  )
} finally {
  await browser.close()
}
