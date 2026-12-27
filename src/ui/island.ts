import { roads, places, shops, events } from '../game/world'
import type { Drive } from '../game/drive'
export function islandHUD(g: Drive, set: (id: string, s: string) => void) {
  const w = g.world!
  const c = document.querySelector<HTMLCanvasElement>('#gps')!.getContext('2d')!
  c.save()
  c.fillStyle = '#072837'
  c.fillRect(0, 0, 140, 114)
  c.translate(70, 57)
  c.scale(0.24, 0.24)
  c.fillStyle = '#58858d'
  for (const r of roads) {
    c.fillRect(r - 8, -208, 16, 416)
    c.fillRect(-208, r - 8, 416, 16)
  }
  c.fillStyle = '#50ebc4'
  for (const x of [-50, 50]) c.fillRect(x - 4, 100, 8, 100)
  c.fillStyle = w.gate ? '#ff7151' : '#fff'
  c.fillRect(-210, -52, 420, 4)
  c.fillStyle = '#ffc643'
  c.textAlign = 'center'
  c.font = 'bold 40px sans-serif'
  for (const p of shops) c.fillText(p.name[0], p.x, p.z + 14)
  for (const p of places) c.fillText('★', p.x, p.z + 14)
  c.fillStyle = '#ff6231'
  c.fillRect(w.site[0] - 12, w.site[1] - 12, 24, 24)
  c.translate(w.x, w.z)
  c.rotate(-w.yaw)
  c.fillStyle = 'white'
  c.beginPath()
  c.moveTo(0, -26)
  c.lineTo(20, 20)
  c.lineTo(-20, 20)
  c.fill()
  c.restore()
  for (const id of ['light', 'exits']) document.getElementById(id)!.hidden = true
  document.getElementById('gas')!.hidden = false
  const b = document.getElementById('service') as HTMLButtonElement
  b.hidden = !w.shop
  b.disabled = g.speed > 0.6
  set('service', (b.disabled ? 'Stop · ' : 'F · ') + (w.shop?.name || ''))
  document.getElementById('pursuit')!.hidden = !g.chase
  set('wanted', 'Police ' + Math.round(g.capture * 100) + '%')
  set('chase-time', Math.ceil(g.chase) + 's')
  document.getElementById('capture')!.style.setProperty('--risk', g.capture * 100 + '%')
  document.getElementById('limit')!.classList.toggle('fast', g.speed * 3.6 > 60)
  set('limit', '60')
  set('camera-info', '')
  set('score', String(g.crashes))
  set('combo', 'hits')
  set('lives', 'Explore')
  set('speed', (w.velocity < 0 ? 'R ' : '') + Math.round(g.speed * 3.6))
  set('area', w.landmark.name)
  set('tank', 'Fuel ' + Math.ceil(g.fuel / 12) + '%')
  set('meters', Math.floor(g.distance) + ' m')
  set(
    'notice',
    g.noticeTime
      ? g.notice
      : w.bell
        ? 'Rail crossing · Wait'
        : Math.hypot(w.x - w.site[0], w.z - w.site[1]) < 34
          ? events[w.event]
          : w.boost
            ? 'Boost ' + Math.ceil(w.boost) + 's'
            : '',
  )
  set(
    'advice',
    g.chase
      ? 'Keep moving · Brake to surrender'
      : g.elapsed < 4
        ? '★ Landmarks · P Fuel · G Garage · F Food'
        : w.alley
          ? 'Shortcut'
          : w.landmark.name + ' · ' + Math.round(w.range(w.landmark)) + ' m',
  )
  set('result', Math.floor(g.distance) + ' m · ' + g.crashes + ' impacts')
}
