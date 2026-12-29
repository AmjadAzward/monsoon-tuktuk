import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chromium' })
try {
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    const normal = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) =>
      normal((t) => fn(window.slow ? (window.fakeTime = (window.fakeTime ?? t) + 50) : t))
  })
  await p.goto('http://localhost:5173/?gl')
  await p.waitForSelector('body.ready')
  await p.tap('#free')
  const width = () => p.evaluate(() => document.querySelector('body>canvas').width)
  const before = await width()
  await p.evaluate(() => {
    window.slow = true
  })
  await p.waitForFunction((w) => document.querySelector('body>canvas').width < w, before, {
    timeout: 9000,
  })
  console.log('Simulated slow frames, drawing buffer width', before, 'to', await width())
  await p.tap('#toggle')
  await p.tap('#pause-options')
  await p.selectOption('#graphics', 'low')
  await p.tap('#done')
  await p.tap('#resume')
  const fixed = await width()
  await p.evaluate(async () => {
    for (let i = 0; i < 52; i++) await new Promise(requestAnimationFrame)
  })
  assert.equal(await width(), fixed)
  console.log('Fixed low resolution preserved at', fixed)
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
