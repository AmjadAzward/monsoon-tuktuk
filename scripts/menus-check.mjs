import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chromium' })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('console', (m) => {
  if (['warning', 'error'].includes(m.type())) errors.push(m.text())
})
page.on('pageerror', (e) => errors.push(e.message))
const snap = async (name) => {
  await page.waitForTimeout(360)
  await page.screenshot({ path: '/tmp/menu-' + name + '.jpg', quality: 92 })
}
try {
  await page.goto('http://localhost:5173/')
  await page.waitForSelector('body.ready', { timeout: 18000 })
  await snap('start')
  await page.click('#options')
  await page.selectOption('#graphics', 'low')
  await snap('settings')
  await page.click('#sound')
  await page.selectOption('#graphics', 'medium')
  await page.click('#done')
  await page.reload()
  await page.waitForSelector('body.ready')
  assert.equal(await page.getAttribute('#mute', 'aria-label'), 'Unmute')
  assert.equal(await page.inputValue('#graphics'), 'medium')
  await page.click('#mute')
  await page.click('#start')
  await page.keyboard.press('Space')
  assert.ok(await page.evaluate(() => drive.horn > 0))
  await page.keyboard.press('Escape')
  await snap('pause')
  await page.click('#resume')
  await snap('ride')
  console.log(
    'fps',
    await page.evaluate(async () => {
      const t = performance.now()
      for (let i = 0; i < 120; i++) await new Promise(requestAnimationFrame)
      return 120000 / (performance.now() - t)
    }),
  )
  await page.evaluate(() => {
    for (let i = 0; i < 3; i++) {
      drive.fleet.forEach((v) => (v.live = false))
      drive.grace = 0
      drive.spawn(0, 1, 'Car')
      drive.tick(0.005)
    }
  })
  await page.waitForSelector('#finish:visible')
  await snap('card')
  const download = page.waitForEvent('download', { timeout: 5000 })
  await page.click('#save-card')
  const png = await download
  assert.equal(png.suggestedFilename(), 'monsoon-score.png')
  const { default: sharp } = await import('sharp')
  const metadata = await sharp(await png.path()).metadata()
  assert.deepEqual([metadata.format, metadata.width, metadata.height], ['png', 1080, 720])
  await page.click('#finish .quit')
  await page.waitForSelector('#best:visible')
  console.log('score saved', await page.textContent('#best'))
} finally {
  console.log(errors.slice(0, 5))
  await browser.close()
}
assert.equal(errors.length, 0)
