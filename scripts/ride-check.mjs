import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chromium' })
const page = await browser.newPage({ viewport: { width: 1366, height: 800 } })
const errors = []
page.on('console', (m) => {
  if (m.type() === 'warning' || m.type() === 'error') errors.push(m.text())
})
page.on('pageerror', (e) => errors.push(e.message))
const snap = (name) => page.screenshot({ path: '/tmp/' + name + '.jpg', quality: 90 })
try {
  await page.goto('http://localhost:5173/')
  await page.waitForSelector('body.ready', { timeout: 20000 })
  await page.waitForTimeout(500)
  await snap('home')
  await page.click('#start')
  await page.waitForTimeout(650)
  await page.keyboard.down('a')
  await page.waitForFunction(() => drive.x < -3.2)
  await page.keyboard.up('a')
  await page.waitForTimeout(560)
  assert.equal(await page.evaluate(() => drive.lane), -1)
  await page.keyboard.down('ArrowRight')
  await page.waitForFunction(() => drive.x > -0.18)
  await page.keyboard.up('ArrowRight')
  await page.waitForTimeout(700)
  await snap('drive')
  console.log(
    'fps',
    await page.evaluate(async () => {
      const t = performance.now()
      for (let i = 0; i < 120; i++) await new Promise(requestAnimationFrame)
      return 120000 / (performance.now() - t)
    }),
  )
  await page.waitForFunction(() => drive.crashes === 1, null, { timeout: 12000 })
  await snap('collision')
  await page.keyboard.down('s')
  await page.waitForTimeout(900)
  assert.equal(await page.evaluate(() => drive.speed), 0)
  await page.keyboard.up('s')
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => drive.mode), 'paused')
  console.log('controls and collision passed')
} finally {
  console.log('errors', errors.slice(0, 4))
  await browser.close()
}
assert.equal(errors.length, 0)
