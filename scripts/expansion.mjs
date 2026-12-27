import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chromium' })
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(process.env.URL || 'http://localhost:5173/?gl')
  await p.waitForSelector('body.ready')
  p.setDefaultTimeout(5000)
  await p.tap('#start')
  await p.tap('#job')
  const first = await p.textContent('#trip-title')
  await p.tap('#skip')
  await p.waitForSelector('body[data-mode=driving]')
  await p.tap('#job')
  assert.notEqual(await p.textContent('#trip-title'), first)
  await p.tap('#accept')
  await p.waitForSelector('body[data-mode=driving]')
  await p.tap('#toggle')
  await p.tap('#paused .quit')
  await p.tap('#finish .quit')
  assert.deepEqual(errors, [])
  console.log('Mobile review, skip, accept and return passed')
} finally {
  await b.close()
}
