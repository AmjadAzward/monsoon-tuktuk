import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chromium' })
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
})
const errors = []
page.on('console', (m) => {
  if (m.type() === 'warning' || m.type() === 'error') errors.push(m.text())
})
page.on('pageerror', (e) => errors.push(e.message))
const cdp = await page.context().newCDPSession(page)
function pointer(type, x = 0, y = 510) {
  return cdp.send('Input.dispatchTouchEvent', {
    type,
    touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
  })
}
const snap = (id) => page.screenshot({ path: '/tmp/mobile-' + id + '.jpg', scale: 'css', quality: 92 })
try {
  await page.goto((process.env.URL || 'http://localhost:5173/') + '?gl')
  await page.waitForSelector('body.ready')
  await page.waitForTimeout(800)
  await snap('home')
  await page.tap('#start')
  await pointer('touchStart', 240)
  await pointer('touchMove', 124)
  await pointer('touchEnd')
  await page.waitForFunction(() => document.querySelector('#guide').textContent === '↑')
  await page.tap('#horn')
  await snap('ride')
  console.log(
    'touch fps',
    await page.evaluate(async () => {
      const t = performance.now()
      for (let i = 0; i < 84; i++) await new Promise(requestAnimationFrame)
      return 84000 / (performance.now() - t)
    }),
  )
  await page.waitForSelector('#advice.brake')
  await pointer('touchStart', 210)
  await page.waitForSelector('#job.aboard', { timeout: 3000 })
  await snap('passenger')
  await pointer('touchEnd')
  await page.tap('#toggle')
  await page.waitForSelector('#resume:visible')
  await page.setViewportSize({ width: 844, height: 390 })
  await snap('pause')
  await page.tap('#resume')
  await page.waitForTimeout(650)
  await snap('landscape')
  await page.tap('#toggle')
  await page.tap('#paused .quit')
  await page.waitForSelector('#finish:visible')
  await snap('end')
  await page.tap('#again')
  assert.equal(await page.getAttribute('body', 'data-mode'), 'driving')
  console.log('Swipe, brake, fare, pause, rotation and replay passed.')
} finally {
  console.log(errors.slice(0, 3))
  await browser.close()
}
assert.equal(errors.length, 0)
