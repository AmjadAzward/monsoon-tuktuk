import { approach, color, path, follow, onStreet } from './junctions.ts'
import { patches, walkers } from './countryside.ts'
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
  wet = 0
  walkers = walkers(0)
  get village() {
    return this.z > 208
  }
  get patch() {
    return patches.some((p) => ((this.x - p.x) / 3) ** 2 + ((this.z - p.z) / 4) ** 2 < 1)
  }
  get flood() {
    return (
      this.event === 0 && Math.hypot(this.x - this.site[0], this.z - this.site[1]) < 4 + this.wet * 2
    )
  }
  get warning() {
    const a = this.walkers.find(
      (a) =>
        this.range(a) < 29 &&
        (this.x - a.x) * Math.sin(this.yaw) + (this.z - a.z) * Math.cos(this.yaw) > 0,
    )
    return a
      ? a.name + ' crossing'
      : this.village
        ? this.patch
          ? 'Mud · Low grip'
          : 'Village · Gravel road'
        : this.wet > 0.68
          ? 'Monsoon · Brake early'
          : ''
  }
  offence = ''
  assisted?: ReturnType<typeof path>
  get junction() {
    return approach(this, this.yaw, true)
  }
  get yieldRing() {
    return this.traffic.cars.some((a) => Math.hypot(a.x - 100, a.z) < 10)
  }
  // A steering input in the junction mouth follows that street. A new
  // input against the turn gives immediate manual control back to the driver.
  private manualTurn = false
  turnIntoStreet(input: number) {
    if (this.velocity < 0) {
      this.assisted = undefined
      return
    }
    const side = Math.abs(input) > 0.35 ? (input < 0 ? -1 : 1) : 0
    if (!side) this.manualTurn = false
    if (this.manualTurn) return
    if (this.assisted) {
      if (!side || side === this.assisted.turn) return
      this.manualTurn = this.assisted.turn !== 0
      this.assisted = undefined
      if (this.manualTurn) return
    }
    const j = this.junction
    if (!j || j.gap > 26 || !j.exits[side + 1]) return
    if (side || (j.ring && j.gap <= 15)) this.assisted = path(j, side)
  }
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
    this.offence = ''
    this.time += dt
    this.wet = g.wet
    this.walkers = walkers(this.time)
    this.traffic.tick(this, g, dt)
    this.boost = Math.max(0, this.boost - dt)
    const v = this.velocity
    const loose = this.village
    const grip =
      1 - this.wet * 0.22 - (loose ? 0.14 : 0) - (this.patch ? (loose ? 0.32 : 0.24 * this.wet) : 0)
    const accel =
      g.brake && !g.emergency && (!g.chase || v > 0.5)
        ? v > 0
          ? -19 * grip
          : -5
        : g.gas && !g.emergency
          ? 8 * g.spec.acceleration * (this.boost ? 1.5 : 1)
          : -Math.sign(v) * Math.min(Math.abs(v) / dt, g.emergency ? 28 * grip : 4)
    this.velocity = Math.max(-7, Math.min(g.fuel ? g.spec.topKmh / 3.6 : 6, v + dt * accel))
    if (loose) this.velocity *= Math.exp(-dt * (this.patch ? 1.3 : 0.38))
    const input = this.steer || this.analog || Math.sign(this.pulse)
    this.turnIntoStreet(input)
    this.yaw -=
      (this.assisted ? 0 : input) *
      Math.max(-1, Math.min(1, this.velocity / 5)) *
      dt *
      1.65 *
      grip *
      g.spec.steering *
      g.response
    this.pulse = Math.sign(this.pulse) * Math.max(0, Math.abs(this.pulse) - dt)
    const step = this.velocity * dt
    const next = this.assisted && step > 0 ? follow(this, this.assisted.points, step) : null
    const x = next?.x ?? this.x - Math.sin(this.yaw) * step,
      z = next?.z ?? this.z - Math.cos(this.yaw) * step
    const [hx, hz] = this.site
    const hazard = Math.hypot(hx - x, hz - z) < 4
    const height = surface(x, z)
    const crossing = this.walkers.find(
      (a) =>
        Math.hypot(a.x - x, a.z - z) < a.r + g.spec.width &&
        Math.hypot(a.x - x, a.z - z) < this.range(a),
    )
    const impact = !g.grace && this.traffic.collision(x, z, g)
    const blocked = height === null && !onStreet(x, z)
    // Drivers already inside the crossing can clear a closing barrier.
    const barrier = x < 210 && this.gate > 0.7 && Math.abs(z + 50) < 6 && Math.abs(this.z + 50) >= 6
    const train = x < 210 && Math.abs(z + 50) < 2.5 && Math.abs(x - this.train) < 27
    if (
      g.patrol.occupied({ x, z, yaw: next?.yaw ?? this.yaw }, g.spec.length, g.spec.width) ||
      crossing ||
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
        g.announce(
          crossing
            ? crossing.name + ' crossing'
            : train || barrier
              ? 'Rail crossing'
              : 'Impact · Visit garage',
        )
      }
      this.velocity = 0
    } else {
      const rise = (height ?? 0) - this.height
      this.height = height ?? 0
      if (Math.abs(step) > 0.001) {
        this.pitch += (Math.atan(rise / step) - this.pitch) * Math.min(1, dt * 10)
        this.velocity -= 9.81 * Math.sin(this.pitch) * dt
      }
      const j = this.junction
      if (j && j.gap >= 11 && (j.x - x) * j.dx + (j.z - z) * j.dz < 11) {
        if (j.signal && color(this.time, !!j.dz) === 'red') this.offence = 'Red light'
        if (j.ring && this.yieldRing) this.offence = 'Failed to yield'
      }
      if (next && this.assisted) {
        // Ease through waypoint headings along the short arc, even across ±π.
        const look = follow(this, this.assisted.points, step + 1.35)
        const heading = Math.atan2(this.x - look.x, this.z - look.z)
        const difference = heading - this.yaw
        this.yaw += Math.atan2(Math.sin(difference), Math.cos(difference)) * (1 - Math.exp(-step / 0.72))
        this.assisted.points.splice(0, next.index)
        if (!this.assisted.points.length) this.assisted = undefined
      }
      this.x = x
      this.z = z
      if (this.flood) this.velocity *= Math.exp(-dt * (2 + this.wet * 2))
      g.distance += Math.abs(step)
      g.fuel = Math.max(0, g.fuel - Math.abs(step))
    }
    g.speed = Math.abs(this.velocity)
  }
}
