import type { Drive } from '../game/drive'
import { districts, districtLength, fork, type Turn } from '../game/route'

export function gps(game: Drive) {
  const canvas = document.getElementById('gps') as HTMLCanvasElement
  const ctx = canvas.getContext('2d')!
  ctx.scale(2, 2)
  const controls = document.getElementById('exits')!
  const choices = Array.from(controls.querySelectorAll('button'))
  choices.forEach((b, i) => (b.onclick = () => game.plan((i - 1) as Turn)))
  let last = -1
  return () => {
    controls.hidden = !game.choosing
    if (game.choosing) {
      const ids = game.route.exits(game.section)
      choices.forEach((b, i) => {
        b.disabled = false
        b.classList.remove('suggested')
        const name = districts[ids[i]].name
        if (b.lastElementChild!.textContent !== name) b.lastElementChild!.textContent = name
        if (b.getAttribute('aria-label')?.split(' · ')[1] !== name)
          b.setAttribute('aria-label', ['Left', 'Straight', 'Right'][i] + ' · ' + name)
        const active = game.plannedTurn === i - 1 ? 'true' : 'false'
        if (b.getAttribute('aria-pressed') !== active) b.setAttribute('aria-pressed', active)
      })
    }
    if (last <= game.elapsed && game.elapsed - last < 0.055) return
    last = game.elapsed
    const c = ctx
    const d = game.distance
    const origin = game.route.point(d).x
    const span = game.free ? 190 : Math.max(190, game.fares.remaining + 18)
    const x = (a: number) => 70 + (game.route.point(d + a).x - origin) * 1.18
    const y = (a: number) => 95 - (a * 85) / span
    function line(color: string, w: number, ...coords: number[]) {
      c.beginPath()
      c.lineCap = 'round'
      c.lineJoin = 'round'
      c.strokeStyle = color
      c.lineWidth = w
      for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1])
      c.stroke()
    }
    c.fillStyle = '#081928'
    c.fillRect(0, 0, 140, 114)
    for (let j = -1; j < 8; j++) {
      const yy = y(j * 37.2 - (d % 37.2))
      line('#182e3c', 3, 0, yy, 140, yy - 13)
      line('#152c39', 2, j * 31, 0, j * 31 + 16, 114)
    }
    for (let i = game.section; i <= game.section + 1; i++) {
      for (const turn of [-1, 0, 1]) {
        const path = []
        for (let s = 105; s <= 154; s += 2) {
          path.push(
            70 + (game.route.offset(i) + turn * fork(s) - origin) * 1.18,
            y(i * districtLength + s - d),
          )
        }
        line('#557185', 5, ...path)
      }
    }
    const path = []
    for (let a = -55; a <= span + 15; a += 3) path.push(x(a), y(a))
    line('#154e69', 10, ...path)
    line('#51dafa', 4, ...path)
    const dot = (xx: number, yy: number, r: number, color: string) => {
      c.fillStyle = color
      c.beginPath()
      c.arc(xx, yy, r, 0, Math.PI * 2)
      c.fill()
    }
    for (const v of game.fleet)
      if (v.live && v.ahead > 0 && v.ahead < span) {
        dot(
          x(v.ahead) + v.track * 5,
          y(v.ahead),
          v.parked ? 3 : 2,
          v.parked ? '#ff9d37' : v.braking ? '#ff6767' : '#d4ebf1',
        )
      }
    if (game.serviceAhead < span) {
      c.fillStyle = '#57ffb5'
      c.fillRect(x(game.serviceAhead) + 6, y(game.serviceAhead) - 3, 7, 7)
    }
    if (!game.free) {
      const f = game.fares
      if (f.rival) {
        const gap = f.remaining + f.rival * 8
        dot(x(gap) + f.side * 5, y(gap), 4, '#ff56b2')
      }
      dot(x(f.remaining) + f.side * 5, y(f.remaining), 6, '#ffffff')
      dot(x(f.remaining) + f.side * 5, y(f.remaining), 4.6, f.onboard ? '#00c893' : '#ffb404')
    }
    if (game.chase)
      dot(70, 109 - game.capture * 6, 4.5, Math.floor(game.elapsed * 3) % 2 ? '#ff544b' : '#517bff')
    // Cross-section of the road with lane stripes and the actual vehicle footprint.
    c.fillStyle = '#132637'
    c.fillRect(12, 103, 116, 10)
    c.fillStyle = '#a4bacc'
    for (const offset of [-1.72, 1.72]) c.fillRect(69 + offset * 11, 103, 2, 10)
    c.fillStyle = '#ffd148'
    c.fillRect(70 + (game.x - game.spec.width) * 11, 105, game.spec.width * 22, 6)
    const xx = 70 + game.x * 1.18
    c.beginPath()
    c.moveTo(xx, 83)
    c.lineTo(xx + 7, 100)
    c.lineTo(xx, 97)
    c.lineTo(xx - 7, 100)
    c.closePath()
    c.fillStyle = 'white'
    c.fill()
    c.font = '800 15px "Barlow Condensed"'
    c.fillStyle = '#d9f6ff'
    if (game.congested) {
      c.fillStyle = '#ffb34e'
      c.fillText('Rush hour', 77, 18)
    }
    c.fillText(game.choosing ? Math.ceil(game.junctionAhead) + ' m' : 'GPS', 8, 18)
  }
}
