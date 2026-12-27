import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { districts } from '../src/game/route.ts'
const browser = await chromium.launch({ channel: 'chromium' })
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error' || e.type() === 'warning') errors.push(e.text().slice(0, 200))
  })
  const url = (process.env.URL || 'http://localhost:5173/') + '?gl'
  await p.goto(url)
  await p.waitForSelector('body.ready')
  const snap = async (name) => {
    await p.waitForTimeout(200)
    await p.screenshot({ path: '/tmp/game-' + name + '.jpg', quality: 90 })
  }
  await snap('phone-title')
  for (const [index, d] of districts.entries()) {
    await p.tap('#location')
    await p.locator('#districts button').nth(index).tap()
    assert.equal(await p.textContent('#location span'), d.name)
    await snap('phone-' + d.scene)
  }
  await p.reload()
  await p.waitForSelector('body.ready')
  assert.equal(await p.textContent('#location span'), districts.at(-1).name)
  await p.tap('#free')
  await p.waitForFunction(
    (name) => document.querySelector('#area').textContent === name,
    districts.at(-1).name,
  )
  await p.tap('#horn')
  if (!process.env.URL) await p.waitForFunction(() => drive.fleet[1].lane !== 0)
  await p.setViewportSize({ width: 844, height: 390 })
  await snap('wide-route')
  console.log('Selected every starting location, reloaded and started in the saved area.')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
