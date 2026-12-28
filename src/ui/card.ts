import { classicBonus, type Drive } from '../game/drive'
import { prefs } from './settings'
export function card(game: Drive, sky: CanvasImageSource) {
  const canvas = document.getElementById('card') as HTMLCanvasElement
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(sky, 0, 0, 1080, 540)
  const shade = ctx.createLinearGradient(0, 0, 950, 260)
  shade.addColorStop(0, '#020d19f5')
  shade.addColorStop(1, '#020d191a')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 1080, 540)
  ctx.fillStyle = '#07111e'
  ctx.fillRect(0, 520, 1080, 210)
  function text(str: string, x: number, y: number, size: number, tint = '#ffffff', italic = false) {
    ctx.font = (italic ? 'italic 900 ' : '800 ') + size + 'px "Barlow Condensed"'
    ctx.fillStyle = tint
    ctx.fillText(str, x, y)
  }
  const gold = '#ffc227'
  text('MONSOON', 60, 87, 53, 'white', true)
  text('TUK-TUK', 54, 146, 69, gold, true)
  text(
    (game.world ? 'Island' : game.route.district(game.distance).name).toUpperCase() +
      (game.free ? '   /   FREE RIDE' : '   /   SHIFT'),
    668,
    80,
    30,
  )
  text(
    game.vehicle.toUpperCase() +
      (game.free
        ? ''
        : '   /   ' +
          game.fares.passengers +
          (game.fares.passengers === 1 ? ' PASSENGER' : ' PASSENGERS')),
    695,
    124,
    28,
    gold,
  )
  text(
    game.policeResult?.toUpperCase() ??
      (game.classicWin ? `CLASSIC BONUS   +Rs ${classicBonus}   +${game.timeBonus} PTS` : 'FINAL SCORE'),
    60,
    243,
    34,
    gold,
  )
  text(game.score.toLocaleString('en-US'), 48, 397, 163, 'white', true)
  text(!game.ranked ? 'UNRANKED' : 'PERSONAL BEST   ' + prefs.best.toLocaleString('en-US'), 60, 467, 37)
  const lines = [
    ['DISTANCE', Math.floor(game.distance) + ' m'],
    ['RIDES', String(game.fares.completed)],
    ['EARNED', 'Rs ' + game.fares.money],
    ['NEAR MISSES', String(game.near)],
  ]
  lines.forEach(([key, value], i) => {
    text(key, 60 + 250 * i, 585, 31, '#99bbcf')
    text(value, 60 + 250 * i, 656, 51, gold)
  })
  ctx.fillStyle = gold
  ctx.fillRect(0, 708, 1080, 12)
  return canvas
}
export function shareCard(canvas: HTMLCanvasElement) {
  const share = document.getElementById('share') as HTMLButtonElement
  const save = document.getElementById('save-card') as HTMLButtonElement
  share.disabled = save.disabled = true
  canvas.toBlob((blob) => {
    if (!blob) return
    const file = new File([blob], 'monsoon-score.png', { type: 'image/png' })
    const data = { title: 'Monsoon Tuk-Tuk', files: [file] }
    const supported = !!navigator.canShare?.(data)
    share.hidden = !supported
    save.disabled = false
    share.disabled = false
    share.onclick = async () => {
      if (supported) {
        try {
          await navigator.share(data)
          return
        } catch (e) {
          if (e instanceof DOMException && e.name === 'AbortError') return
        }
      }
      save.click()
    }
    save.onclick = () => {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = file.name
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    }
  })
}
