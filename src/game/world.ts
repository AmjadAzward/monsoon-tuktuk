import { IslandTraffic } from './island-traffic.ts'
import type { Drive } from './drive'
import { directions, roads, stops, surface } from './island-routes.ts'
export { roads }
import type { IslandJobs } from './island-jobs.ts'
export const places = [
  { x: 38, z: 42, name: 'Lotus Tower' },
  { x: -145, z: -50, name: 'Nine Arch Bridge' },
  { x: 148, z: -148, name: 'Sigiriya' },
  { x: -145, z: 149, name: 'Galle Fort' },
]
export const shops = [
  { x: -10, z: 130, name: 'Petrol' },
  { x: 110, z: 25, name: 'Garage' },
  { x: -110, z: -130, name: 'Food' },
]
export const events = ['Flood', 'Roadworks', 'Fallen tree', 'Accident']
const sites = [
  [0, 62],
  [100, -150],
  [-100, 48],
  [155, 100],
]
export class World {
  jobs: IslandJobs | null = null
  guide: { target: (typeof stops)[number]; route: ReturnType<typeof directions> } | null = null
  navigate(index: number) {
    const target = stops[index]
    this.guide = target ? { target, route: directions(target) } : null
  }
  traffic = new IslandTraffic()
  get school() {
    return this.time % 90 < 32
  }
  get festival() {
    return this.time % 90 >= 32 && this.time % 90 < 68
  }
  height = 0
  pitch = 0
  x = 0
  z = 174
  yaw = 0
  velocity = 0
  steer = 0
  analog = 0
  pulse = 0
  time = 0
  boost = 0
  get alley() {
    return this.z > 107 && this.z < 193 && Math.abs(Math.abs(this.x) - 50) < 2
  }
  get shop() {
    return shops.find((s) => Math.hypot(this.x - s.x, this.z - s.z) < 16)
  }
  get landmark() {
    return [...places, ...stops].reduce((a, b) => (this.range(a) < this.range(b) ? a : b))
  }
  range(p: { x: number; z: number }) {
    return Math.hypot(this.x - p.x, this.z - p.z)
  }
  get event() {
    return Math.floor(this.time / 32) % 4
  }
  get site() {
    return sites[this.event]
  }
  get cycle() {
    return this.time % 28
  }
  get gate() {
    return Math.max(0, Math.min(1, (this.cycle - 8) / 2, (24 - this.cycle) / 2))
  }
  get train() {
    return (this.cycle - 16) * 50
  }
  get bell() {
    return this.x < 210 && this.gate > 0 && Math.abs(this.z + 50) < 75
  }
  interact(g: Drive) {
    const shop = this.shop
    if (!shop || g.speed > 0.6) return
    if (shop.name === 'Petrol') g.fuel = 1200
    if (shop.name === 'Garage') g.crashes = 0
    if (shop.name === 'Food') this.boost = 30
    g.announce(
      shop.name === 'Food' ? 'Tea break · 30s boost' : shop.name === 'Garage' ? 'Repaired' : 'Full tank',
    )
  }
  tick(g: Drive, dt: number) {
    this.time += dt
    this.traffic.tick(this, g, dt)
    this.boost = Math.max(0, this.boost - dt)
    const v = this.velocity
    const accel =
      g.brake && !g.emergency && (!g.chase || v > 0.5)
        ? v > 0
          ? -19
          : -5
        : g.gas && !g.emergency
          ? 8 * g.spec.acceleration * (this.boost ? 1.5 : 1)
          : -Math.sign(v) * Math.min(Math.abs(v) / dt, g.emergency ? 28 : 4)
    this.velocity = Math.max(-7, Math.min(g.fuel ? g.spec.topKmh / 3.6 : 6, v + dt * accel))
    this.yaw -=
      (this.steer || this.analog || Math.sign(this.pulse)) *
      Math.max(-1, Math.min(1, this.velocity / 5)) *
      dt *
      1.65 *
      g.spec.steering *
      g.response
    this.pulse = Math.sign(this.pulse) * Math.max(0, Math.abs(this.pulse) - dt)
    const step = this.velocity * dt
    const x = this.x - Math.sin(this.yaw) * step,
      z = this.z - Math.cos(this.yaw) * step
    const [hx, hz] = this.site
    const hazard = Math.hypot(hx - x, hz - z) < 4
    const alley = g.spec.width < 0.8 && z >= 100 && z <= 200 && Math.abs(Math.abs(x) - 50) < 2
    const height = surface(x, z)
    const impact = !g.grace && this.traffic.collision(x, z, g)
    const blocked =
      height === null &&
      (Math.max(Math.abs(x), Math.abs(z)) > 207 ||
        (!alley && !roads.some((r) => Math.min(Math.abs(x - r), Math.abs(z - r)) < 7)))
    // Drivers already inside the crossing can clear a closing barrier.
    const barrier = x < 210 && this.gate > 0.7 && Math.abs(z + 50) < 6 && Math.abs(this.z + 50) >= 6
    const train = x < 210 && Math.abs(z + 50) < 2.5 && Math.abs(x - this.train) < 27
    if (
      impact ||
      Math.hypot(x - 100, z) < 3.2 ||
      blocked ||
      barrier ||
      train ||
      (hazard && this.event && Math.hypot(hx - this.x, hz - this.z) >= 4)
    ) {
      if (impact && Math.abs(v) <= 3) g.grace = 1
      if (!g.grace && Math.abs(v) > 3) {
        g.crashes++
        g.grace = 1.5
        g.announce(train || barrier ? 'Rail crossing' : 'Impact · Visit garage')
      }
      this.velocity = 0
    } else {
      const rise = (height ?? 0) - this.height
      this.height = height ?? 0
      if (Math.abs(step) > 0.001) {
        this.pitch += (Math.atan(rise / step) - this.pitch) * Math.min(1, dt * 10)
        this.velocity -= 9.81 * Math.sin(this.pitch) * dt
      }
      this.x = x
      this.z = z
      if (hazard) this.velocity *= Math.exp(-dt * 3)
      g.distance += Math.abs(step)
      g.fuel = Math.max(0, g.fuel - Math.abs(step))
    }
    g.speed = Math.abs(this.velocity)
  }
}
