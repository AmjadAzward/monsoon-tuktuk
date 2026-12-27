import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'

const base = process.env.URL || 'http://localhost:5173/'
const dir = process.env.SHOTS || join(tmpdir(), 'monsoon-tuktuk')
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chromium' })
const errors = []
async function check(name, params, mobile = false) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 }
  const page = await browser.newPage({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 3 : 1,
  })
  page.on('pageerror', (e) => errors.push(e.stack))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
    if (msg.type() === 'warning') console.warn(msg.text())
  })
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
  })
  const shot = (key) => page.screenshot({ path: join(dir, key + '.png'), scale: 'css' })
  await page.goto(base + params)
  await page.waitForSelector('body.ready')
  await page.waitForTimeout(1250)
  const stats = await page.evaluate(async () => {
    const times = []
    while (times.length < 181) {
      times.push(await new Promise((resolve) => requestAnimationFrame(resolve)))
      if (times.at(-1) - times[0] > 6000) break
    }
    const canvas = document.querySelector('canvas')
    return {
      backend: document.body.dataset.backend,
      buffer: [canvas.width, canvas.height],
      frames: times.length - 1,
      fps: ((1000 * (times.length - 1)) / (times.at(-1) - times[0])).toFixed(1),
    }
  })
  console.log(name, stats)
  if (params.includes('gl')) assert.equal(stats.backend, 'WebGL 2')
  await shot(name)
  const click = (id) => (mobile ? page.tap('#' + id) : page.click('#' + id))
  await click('motion')
  assert.equal(await page.getAttribute('#motion use', 'href'), '#play')
  await click('motion')
  await click('intensity')
  assert.equal(await page.textContent('#intensity span'), 'Light rain')
  await click('intensity')
  await click('intensity')
  await click('hide')
  await page.waitForSelector('body.clean')
  await clickCanvas()
  async function clickCanvas() {
    if (mobile) await page.tap('canvas')
    else await page.click('canvas')
    await page.waitForSelector('body:not(.clean)')
  }
  for (const [i, angle] of ['Kerbside', 'High angle', 'Close up', 'Chase cam'].entries()) {
    await click('next')
    assert.equal(await page.textContent('#current span'), angle)
    if (name === 'chase' && i !== 3) {
      await page.waitForTimeout(1250)
      await shot('angle-' + (i + 1))
    }
  }
  if (!mobile) {
    await page.keyboard.press('ArrowLeft')
    assert.equal(await page.textContent('#current span'), 'Close up')
    await page.keyboard.press('c')
    if (await page.locator('#screen').count()) {
      await click('screen')
      await page.waitForFunction(() => document.fullscreenElement !== null)
      await click('screen')
      await page.waitForFunction(() => document.fullscreenElement === null)
    }
  }
  await page.close()
}
try {
  await check('chase', '')
  await check('webgl', '?gl')
  await check('portrait', '?gl', true)
  assert.deepEqual(errors, [])
  console.log('Scene checks passed. Images in', dir)
} finally {
  await browser.close()
}
