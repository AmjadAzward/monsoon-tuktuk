import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chromium' })
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  await p.addInitScript(() => {
    const move = CanvasRenderingContext2D.prototype.moveTo
    CanvasRenderingContext2D.prototype.moveTo = function (x, y) {
      if (this.canvas.id === 'gps' && y === 83) window.position = (x - 70) / 1.18
      return move.call(this, x, y)
    }
  })
  await p.goto((process.env.URL || 'http://localhost:5173/') + '?gl')
  await p.waitForSelector('body.ready')
  await p.tap('#free')
  const read = async () => {
    await p.waitForTimeout(720)
    return p.evaluate(() => window.position)
  }
  await p.tap('#lane-right')
  const tap = await read()
  const cdp = await p.context().newCDPSession(p)
  const send = (type, x) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y: 470 }] : [] })
  await send('touchStart', 140)
  await send('touchMove', 185)
  await send('touchEnd')
  const short = await read()
  await send('touchStart', 220)
  await send('touchMove', 150)
  await send('touchEnd')
  const back = await read()
  console.log({ tap, short, back })
  assert.ok(tap > 0.1 && tap < 0.8)
  assert.ok(short > tap + 1 && short < tap + 1.6)
  assert.ok(back < short - 1.8 && back > short - 2.3)
  assert.ok(Math.abs((await read()) - back) < 0.02)
  await p.tap('#toggle')
  await p.tap('#paused .quit')
  await p.tap('#finish .quit')
  await p.tap('#options')
  await p.selectOption('#throttle', 'manual')
  await p.tap('#done')
  await p.tap('#start')
  for (let i = 0; i < 4; i++) await p.tap('#lane-left')
  const divider = await read()
  assert.ok(Math.abs(divider + 1.72) < 0.04, 'four taps should reach the divider, got ' + divider)
  await p.keyboard.down('w')
  await p.waitForFunction(() => Number(document.querySelector('#speed').textContent) > 8)
  await p.keyboard.up('w')
  assert.ok(Math.abs((await read()) - divider) < 0.02)
  console.log('Passenger ride held the divider while accelerating', divider)
} finally {
  await browser.close()
}
