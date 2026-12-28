import { roads, places, shops, events } from '../game/world'
import { color } from '../game/junctions'
import { pass } from '../game/island-routes'
import type { Drive } from '../game/drive'
export function islandHUD(g: Drive, set: (id: string, s: string) => void) {
  const w = g.world!
  const c = document.querySelector<HTMLCanvasElement>('#gps')!.getContext('2d')!
  c.save()
  c.fillStyle = '#072837'
  c.fillRect(0, 0, 140, 114)
  c.translate(50, 46)
  c.scale(0.2, 0.2)
  c.beginPath()
  for (const p of pass) c.lineTo(p.x, p.z)
  c.lineWidth = 16
  c.strokeStyle = '#96ac70'
  c.stroke()
  c.fillStyle = '#58858d'
  for (const r of roads) {
    c.fillRect(r - 8, -208, 16, 416)
    c.fillRect(-208, r - 8, 416, 16)
  }
  c.fillStyle = '#e2b26e'
  for (const x of [-100, 100]) c.fillRect(x - 7, 200, 14, 107)
  c.fillRect(-100, 293, 200, 14)
  c.fillStyle = '#50ebc4'
  for (const x of [-50, 50]) c.fillRect(x - 4, 100, 8, 100)
  c.fillStyle = w.gate ? '#ff7151' : '#fff'
  c.fillRect(-210, -52, 420, 4)
  c.fillStyle = '#ffc643'
  c.textAlign = 'center'
  c.font = 'bold 40px sans-serif'
  for (const p of shops) c.fillText(p.name[0], p.x, p.z + 14)
  for (const p of places) c.fillText('★', p.x, p.z + 14)
  c.fillText('▲', 300, 14)
  c.fillStyle = '#ff6231'
  c.fillRect(w.site[0] - 12, w.site[1] - 12, 24, 24)
  const jobs = w.jobs,
    f = g.fares
  const guide = w.guide?.route(w)
  if (guide && w.guide) {
    c.strokeStyle = '#60eaff'
    c.lineWidth = 9
    c.beginPath()
    c.moveTo(w.x, w.z)
    for (const p of guide.path) c.lineTo(p.x, p.z)
    c.stroke()
    c.fillStyle = '#60eaff'
    c.fillRect(w.guide.target.x - 13, w.guide.target.z - 13, 26, 26)
  }
  if (jobs) {
    const color = f.onboard ? '#41ffad' : '#ffd148'
    c.strokeStyle = color
    c.lineWidth = 9
    c.beginPath()
    c.moveTo(w.x, w.z)
    for (const p of jobs.path) c.lineTo(p.x, p.z)
    c.stroke()
    c.fillStyle = color
    c.beginPath()
    c.arc(jobs.target.x, jobs.target.z, 17, 0, Math.PI * 2)
    c.fill()
    const p = jobs.path.find((p) => w.range(p) > 10) ?? jobs.target
    const angle = Math.atan2(p.x - w.x, w.z - p.z) + w.yaw
    set(
      'guide',
      w.range(jobs.target) <= 8
        ? '●'
        : ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][((Math.round((angle * 4) / Math.PI) % 8) + 8) % 8],
    )
    set('direction', (f.onboard ? 'Drop off' : 'Pickup') + ' · ' + Math.round(f.remaining) + ' m')
    set('destination', jobs.target.name)
    set('booking', f.onboard ? f.rider + ' · Chat' : f.accepted ? 'Accepted' : 'Review ride')
    set('time', '×' + f.party)
    set('money', 'Rs ' + f.money)
    set('fare', 'Rs ' + f.price)
    const card = document.getElementById('job')!
    card.classList.toggle('aboard', f.onboard)
    card.classList.remove('urgent')
  }
  c.fillStyle = '#badaeb'
  for (const v of w.traffic.cars) c.fillRect(v.x - 4, v.z - 4, 8, 8)
  c.fillStyle = '#4ae2b1'
  c.beginPath()
  c.arc(100, 0, 10, 0, Math.PI * 2)
  c.fill()
  c.translate(w.x, w.z)
  c.rotate(-w.yaw)
  c.fillStyle = 'white'
  c.beginPath()
  c.moveTo(0, -26)
  c.lineTo(20, 20)
  c.lineTo(-20, 20)
  c.fill()
  c.restore()
  const j = w.junction
  const route = jobs?.path ?? guide?.path
  const turnIndex = j && route?.findIndex((p) => Math.hypot(p.x - j.x, p.z - j.z) < 9)
  const out =
    j && turnIndex !== undefined && turnIndex >= 0
      ? route?.slice(turnIndex + 1).find((p) => Math.hypot(p.x - j.x, p.z - j.z) > 9)
      : null
  const recommended = j && out ? 1 + Math.sign((out.z - j.z) * j.dx - (out.x - j.x) * j.dz) : -1
  const exits = document.getElementById('exits')!,
    light = document.getElementById('light')!
  exits.hidden = !j
  if (j)
    exits.querySelectorAll('button').forEach((b, i) => {
      b.classList.toggle('suggested', recommended === i)
      const label = (j.ring ? ['1st', '2nd', '3rd'] : ['Left', 'Ahead', 'Right'])[i]
      b.disabled = !j.exits[i]
      if (b.lastElementChild!.textContent !== label) b.lastElementChild!.textContent = label
      b.setAttribute('aria-label', label + ' exit')
      b.setAttribute('aria-pressed', String(w.assisted?.turn === i - 1))
    })
  light.hidden = !j?.signal
  if (j?.signal) {
    light.dataset.color = color(w.time, !!j.dz)
    set('light-info', light.dataset.color + ' · ' + Math.max(0, Math.ceil(j.gap - 11)) + ' m')
  }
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
  set('lives', w.city ? 'City taxi' : jobs ? 'Island taxi' : 'Explore')
  set('speed', (w.velocity < 0 ? 'R ' : '') + Math.round(g.speed * 3.6))
  set('area', w.landmark.name)
  set('tank', 'Fuel ' + Math.ceil(g.fuel / 12) + '%')
  set('meters', w.height > 1 ? Math.round(w.height) + ' m high' : Math.floor(g.distance) + ' m')
  set(
    'notice',
    w.traffic.siren
      ? w.traffic.siren + ' · Give way'
      : j?.ring && w.yieldRing
        ? 'Yield to circulating traffic'
        : g.noticeTime
          ? g.notice
          : w.warning
            ? w.warning
            : Math.hypot(w.x - 100, w.z) < 30
              ? 'Roundabout · Keep left'
              : w.school && Math.hypot(w.x + 100, w.z - 65) < 32
                ? 'School traffic · Slow down'
                : w.festival && Math.hypot(w.x, w.z + 100) < 45
                  ? 'Festival procession'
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
      : guide && w.guide
        ? w.guide.target.name +
          (guide.meters < 8 ? ' · Arrived' : ' · ' + Math.round(guide.meters) + ' m')
        : jobs
          ? w.range(jobs.target) <= 8
            ? 'Stop here · Release both pedals'
            : (f.onboard ? 'Drop off at ' : 'Pick up at ') + jobs.target.name
          : g.elapsed < 4
            ? '★ Landmarks · P Fuel · G Garage · F Food'
            : w.alley
              ? 'Shortcut'
              : w.landmark.name + ' · ' + Math.round(w.range(w.landmark)) + ' m',
  )
  set(
    'result',
    jobs
      ? f.completed + ' trips · Rs ' + f.money
      : Math.floor(g.distance) + ' m · ' + g.crashes + ' impacts',
  )
}
