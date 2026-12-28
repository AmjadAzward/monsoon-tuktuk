import type { Drive } from './drive'
import { distance, surface, type Point } from './island-routes.ts'
import { half, width, laneWidth } from './road-fleet.ts'
import { onStreet } from './junctions.ts'

type Pose = Point & { yaw: number }
type Sample = Point & { s: number }
type Bike = Pose & { s: number; speed: number; pitch: number; height: number }

// Project both bodies onto the bike and vehicle axes, including the panniers.
function overlaps(b: Pose, a: Pose, length: number, radius: number) {
  const x = b.x - a.x,
    z = b.z - a.z
  if (Math.abs(x) > length + radius + 2 || Math.abs(z) > length + radius + 2) return false
  const c = Math.abs(Math.cos(b.yaw - a.yaw)),
    s = Math.abs(Math.sin(b.yaw - a.yaw))
  function separated(yaw: number, l: number, w: number) {
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw)
    return Math.abs(x * sin + z * cos) > l || Math.abs(x * cos - z * sin) > w
  }
  return (
    !separated(a.yaw, length + 1.16 * c + 0.56 * s, radius + 0.56 * c + 1.16 * s) &&
    !separated(b.yaw, 1.16 + length * c + radius * s, 0.56 + radius * c + length * s)
  )
}

export class Patrol {
  bikes: Bike[] = []
  private trail: Sample[] = []
  private end = 0
  delayed = false
  occupied(a: Pose, length: number, radius: number) {
    return this.bikes.some((b) => overlaps(b, a, length, radius))
  }
  private at(s: number): Pose {
    let i = this.trail.length - 2
    while (i > 0 && this.trail[i].s > s) i--
    const a = this.trail[i],
      b = this.trail[i + 1],
      t = (s - a.s) / (b.s - a.s)
    return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: Math.atan2(a.x - b.x, a.z - b.z) }
  }
  private clear(p: Pose, g: Drive, player: Pose, index: number) {
    if (
      overlaps(p, player, g.spec.length, g.spec.width) ||
      this.bikes.some((b, i) => i !== index && overlaps(p, b, 1.12, 0.51))
    )
      return false
    const w = g.world
    if (!w)
      return !g.fleet.some(
        (v) =>
          v.live &&
          overlaps(
            p,
            { x: v.track * laneWidth, z: -g.distance - v.ahead, yaw: 0 },
            half[v.kind],
            width[v.kind],
          ),
      )
    if (!onStreet(p.x, p.z, true) && surface(p.x, p.z) === null) return false
    if (Math.hypot(p.x - 100, p.z) < 3.8 || w.walkers.some((a) => distance(p, a) < a.r + 1)) return false
    if (w.event && Math.hypot(p.x - w.site[0], p.z - w.site[1]) < 4) return false
    if (
      p.x < 210 &&
      w.gate > 0.7 &&
      Math.abs(p.z + 50) < 6 &&
      Math.abs((this.bikes[index]?.z ?? 0) + 50) >= 6
    )
      return false
    return !w.traffic.cars.some((v) => overlaps(p, v, v.half, v.width))
  }
  tick(g: Drive, dt: number) {
    const w = g.world,
      player = w ?? { x: g.x, z: -g.distance, yaw: 0 }
    const last = this.trail.at(-1)
    // Classic uses absolute distance along its spline. Island coordinates are in metres.
    if (!last || distance(last, player) > 8) {
      this.bikes = []
      this.trail = []
      for (let d = 18; d >= 0; d--)
        this.trail.push({
          x: player.x + d * Math.sin(player.yaw),
          z: player.z + d * Math.cos(player.yaw),
          s: -d,
        })
      this.end = 0
    } else {
      this.end = last.s + distance(last, player)
      if (this.end - last.s >= 0.25) this.trail.push({ x: player.x, z: player.z, s: this.end })
    }
    // Keep a short approach history even before the offence, so a pursuit can start on a bend.
    const count = g.chase && g.mode === 'driving' ? (g.wanted >= 2 ? 2 : 1) : 0
    this.delayed = count > 0
    if (this.bikes.length > count) this.bikes.length = count
    const oldest = Math.min(this.end - 22, ...this.bikes.map((b) => b.s - 2))
    while (this.trail.length > 2 && this.trail[1].s < oldest) this.trail.shift()
    for (let i = 0; i < count; i++) {
      let b = this.bikes[i]
      const gap = g.spec.length + 2.9 - 0.55 * g.capture + i * 3.5
      if (!b) {
        for (let d = gap + 1; d < 18; d += 0.5) {
          const s = this.end - d,
            p = this.at(s)
          if (s < this.trail[0].s || !this.clear(p, g, player, i)) continue

          b = { ...p, s, speed: g.speed, height: 0, pitch: 0 }
          this.bikes.push(b)
          break
        }
        if (!b) break
      }
      const room = this.end - b.s - gap
      let goal = Math.min(48, Math.max(0, g.speed + room * 2))
      // When regaining ground, brake for a queue before reaching its tail.
      const sight = Math.min(room, 22, (b.speed * b.speed) / 36 + 2)
      for (let d = 1; d < sight; d++) {
        if (this.clear(this.at(b.s + d), g, player, i)) continue
        goal = Math.min(goal, Math.sqrt(36 * (d - 1)))
        break
      }
      b.speed += Math.max(-18 * dt, Math.min(9 * dt, goal - b.speed))
      // Sweep in short increments so a fast bike can't jump a queue on a slow frame.
      let travel = Math.min(b.speed * dt, room)
      while (travel > 0) {
        const step = Math.min(0.25, travel),
          next = this.at(b.s + step)
        if (!this.clear(next, g, player, i)) {
          b.speed = 0
          break
        }
        Object.assign(b, next)
        b.s += step
        travel -= step
      }
      if (!i) this.delayed = this.end - b.s > gap + 1.5
      if (w) {
        b.height = surface(b.x, b.z) ?? 0
        const dx = 0.7 * Math.sin(b.yaw),
          dz = 0.7 * Math.cos(b.yaw)
        b.pitch = Math.atan2(
          (surface(b.x - dx, b.z - dz) ?? 0) - (surface(b.x + dx, b.z + dz) ?? 0),
          1.4,
        )
      }
    }
  }
}
