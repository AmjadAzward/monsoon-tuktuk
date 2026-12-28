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
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto((process.env.URL || 'http://localhost:4173/') + '?gl')
  await page.waitForSelector('body.ready')
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await page.context().setOffline(true)
  await page.reload()
  await page.waitForSelector('body.ready')
  await page.tap('#career')
  await page.tap('#dealer')
  await page.getByText('Buy · 180', { exact: true }).tap()
  await page.getByText('Hire · 100', { exact: true }).tap()
  assert.match(await page.textContent('#funds'), /Rs 20$/)
  await page.selectOption('#trim', { index: 2 })
  await page.tap('#close-company')
  await page.tap('#close-career')
  await page.tap('#options')
  await page.selectOption('#steering', 'wheel')
  await page.tap('#done')
  await page.tap('#start')
  await page.waitForSelector('#wheel')
  const box = await page.locator('#wheel').boundingBox()
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: box.x + box.width * 0.08, y: box.y + box.height * 0.5 }],
  })
  await page.waitForFunction(() => document.getElementById('guide').textContent === '↑')
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  assert.deepEqual(errors, [])
  console.log('Offline restart, dealership, driver hire, trim and wheel passed')
} finally {
  await browser.close()
}
