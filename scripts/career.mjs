import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chromium' })
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
})
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (e) => {
  if (['warning', 'error'].includes(e.type())) errors.push(e.text().slice(0, 250))
})
async function snap(name) {
  await page.waitForTimeout(350)
  await page.screenshot({ path: '/tmp/game-' + name + '.jpg', quality: 92 })
}
const url = 'http://localhost:5173/?gl'
try {
  await page.goto(url)
  await page.waitForSelector('body.ready')
  await page.tap('#start')
  assert.equal(await page.evaluate(() => drive.free), false)
  await page.tap('#view')
  await snap('inside')
  await page.waitForFunction(() => drive.distance > 12)
  await page.tap('#toggle')
  await page.tap('#paused .quit')
  await page.waitForSelector('#post:visible')
  await snap('result')
  await page.tap('#post')
  await page.fill('#nickname', 'MAJU')
  await page.tap('#submit-run')
  await page.waitForSelector('#ranks .mine', { timeout: 8000 })
  await snap('ranks')
  const copy = await browser.newPage()
  await copy.goto(url)
  await copy.waitForSelector('body.ready')
  await copy.click('#scores')
  await copy.waitForSelector('#ranks li')
  assert.match(await copy.textContent('#ranks'), /MAJU/)
  await copy.close()
  await page.tap('#close-board')
  await page.tap('#finish .quit')
  await page.reload()
  await page.waitForSelector('body.ready')
  await snap('phone')
  await page.tap('#career')
  assert.match(await page.textContent('#next-level'), /^[1-9]/)
  await snap('book')
  await page.tap('#close-career')
  await page.setViewportSize({ width: 844, height: 390 })
  await snap('wide')
  await page.tap('#free')
  await snap('wide-inside')
  await page.tap('#toggle')
  await page.tap('#paused .quit')
  await page.waitForSelector('#finish:visible')
  assert.equal(await page.isVisible('#post'), false)
  console.log('Career reload, opt-in post, second browser and Free Ride exclusion passed.')
} finally {
  console.log(errors.slice(0, 3))
  await browser.close()
}
assert.deepEqual(errors, [])
