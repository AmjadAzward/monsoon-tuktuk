import { half, width } from './road-fleet.ts'
import type { World } from './world'
import type { Drive, Kind } from './drive'
import { pass as hill, distance, type Point } from './island-routes.ts'

// Left-hand circuits share stretches of road so faster drivers have to pass and merge.
import { approach, color } from './junctions.ts'
type Corner = [number, number]
const circuits: Corner[][] = [
  [
    [-5, 205],
    [-5, -105],
    [105, -105],
    [105, -12],
    [107, 0],
    [105, 12],
    [105, 205],
  ],
  [
    [-105, 105],
    [-105, -105],
    [205, -105],
    [205, 105],
  ],
  [
    [-205, 205],
    [-205, -205],
    [205, -205],
    [205, 205],
  ],
  [
    [-105, -5],
    [-105, -205],
    [105, -205],
    [105, -12],
    [107, 0],
    [100, 7],
    [92, 4],
    [90, -5],
  ],
  [
    [-205, 105],
    [-205, -5],
    [88, -5],
    [100, -7],
    [112, -5],
    [205, -5],
    [205, 105],
  ],
  [
    [-5, 105],
    [-5, -205],
    [205, -205],
    [205, 105],
  ],
  [
    [-195, -195],
    [-195, 195],
    [195, 195],
    [195, -195],
  ],
  [
    [-95, -95],
    [-95, 95],
    [95, 95],
    [95, 12],
    [93, 0],
    [95, -12],
    [95, -95],
  ],
]
// Climb the pass on the left and rejoin the eastern coastal boulevard.
circuits.push([
  [205, 97],
  ...hill
    .filter((_, i) => i % 3 === 0)
    .map((p): Corner => {
      const i = hill.indexOf(p),
        a = hill[Math.max(0, i - 1)],
        b = hill[Math.min(hill.length - 1, i + 1)]
      const d = distance(a, b)
      return [p.x + (3 * (b.z - a.z)) / d, p.z - (3 * (b.x - a.x)) / d]
    }),
  [205, -97],
])
// Round each corner with a quadratic arc. Re-sample by distance for constant road speed.
function loop(points: Corner[]) {
  const path: Point[] = []
  points.forEach(([x, z], i) => {
    const approach = ([a, b]: Corner) => {
      const k = Math.min(0.4, 8 / Math.hypot(a - x, b - z))
      return { x: x + (a - x) * k, z: z + (b - z) * k }
    }
    const a = approach(points.at(i - 1)!),
      b = approach(points[(i + 1) % points.length])
    for (let j = 0; j <= 8; j++) {
      const t = j / 8,
        u = 1 - t
      path.push({
        x: u * u * a.x + 2 * t * u * x + t * t * b.x,
        z: u * u * a.z + 2 * t * u * z + t * t * b.z,
      })
    }
  })
  const lengths = path.map((p, i) => distance(p, path[(i + 1) % path.length]))
  const length = lengths.reduce((a, b) => a + b)
  function at(s: number) {
    let d = s % length
    for (let i = 0; i < path.length; i++) {
      const a = path[i],
        b = path[(i + 1) % path.length]
      if (d <= lengths[i])
        return { x: a.x + ((b.x - a.x) * d) / lengths[i], z: a.z + ((b.z - a.z) * d) / lengths[i] }
      d -= lengths[i]
    }
    return path[0]
  }
  return { length, at }
}
// Return traffic on the opposite side of the central boulevard.
circuits.push([
  [5, -95],
  [5, 195],
  [195, 195],
  [195, -95],
])
const routes = circuits.map(loop)
function make(id: number) {
  const route = routes[id >= 24 ? [9, 9, 0, 4, 9, 9][id - 24] : id === 11 ? 1 : id % 9]
  const s =
    id >= 24
      ? [175, 65, 490, 285, 360, 540][id - 24]
      : id === 1
        ? 10
        : id === 11
          ? route.length - 32
          : route.length * ((id * 0.381966 + 0.14) % 1)
  const local: Partial<Record<number, Kind>> = {
    3: 'Batta',
    4: 'Fish',
    7: 'Van',
    8: 'Tractor',
    12: 'Lorry',
    15: 'Fish',
    19: 'Van',
    26: 'Van',
    27: 'Lorry',
  }
  const kind: Kind = local[id] ?? (id % 5 === 1 ? 'Bus' : id % 4 === 2 ? 'Bike' : 'Car')
  return {
    id,
    rescue: id === 26 ? 'Ambulance' : id === 27 ? 'Fire engine' : '',
    kind,
    route,
    s,
    ...route.at(s),
    yaw: 0,
    speed: 0,
    cruise:
      id === 26 || id === 27
        ? 18
        : kind === 'Tractor'
          ? 5
          : kind === 'Bus'
            ? id === 1
              ? 11
              : 16
            : kind === 'Bike'
              ? 13
              : 9 + (id % 4),
    half: half[kind],
    width: width[kind],
    boarded: 0,
    dwellUntil: 0,
    offset: 0,
    passUntil: 0,
    yieldUntil: 0,
    braking: false,
    signal: 0,
  }
}
type Motor = ReturnType<typeof make>
export class IslandTraffic {
  cars = Array.from({ length: 30 }, (_, id) => make(id))
  waiting = 6
  siren = ''
  blocked = 0
  private warned = false
  private nextQueue = 0
  private horn = false
  tick(w: World, g: Drive, dt: number) {
    if (w.time >= this.nextQueue) {
      this.waiting = Math.min(6, this.waiting + 1)
      this.nextQueue = w.time + 7
    }
    const horn = g.horn > 0 && !this.horn
    this.horn = g.horn > 0
    if (horn) {
      const fx = -Math.sin(w.yaw),
        fz = -Math.cos(w.yaw)
      const lead = this.cars
        .filter((v) => {
          const x = v.x - w.x,
            z = v.z - w.z
          return (
            x * fx + z * fz > 0 &&
            Math.abs(x * fz - z * fx) < 2 &&
            w.range(v) < 32 &&
            Math.cos(v.yaw - w.yaw) > 0.65
          )
        })
        .sort((a, b) => w.range(a) - w.range(b))[0]
      if (lead) lead.yieldUntil = w.time + 3
    }
    this.siren = ''
    for (const car of this.cars) {
      this.advance(car, w, dt, g)
      if (!car.rescue || w.range(car) > 32) continue
      const x = w.x - car.x,
        z = w.z - car.z,
        // Ignore the visual lean during a merge when measuring lane clearance.
        heading = car.yaw + car.signal * 0.09,
        s = Math.sin(heading),
        c = Math.cos(heading)
      if (-s * x - c * z > 0 && Math.abs(x * c - z * s) < 2.5 && Math.cos(w.yaw - car.yaw) > 0.65)
        this.siren = car.rescue
    }
    const j = w.junction
    const waiting = j?.signal && color(w.time, !!j.dz) !== 'green'
    if (this.siren && w.velocity > 1 && w.velocity < 18 && !w.bell && !waiting) {
      this.blocked += dt
      if (this.blocked > 4 && !this.warned) {
        w.offence = 'Blocked ' + this.siren
        this.warned = true
      }
    } else {
      this.blocked = 0
      this.warned = false
    }
  }
  private advance(v: Motor, w: World, dt: number, g: Drive) {
    const p = v.route.at(v.s),
      q = v.route.at(v.s + 2)
    const dx = (q.x - p.x) / distance(p, q),
      dz = (q.z - p.z) / distance(p, q)
    const across = (a: Point) => (a.z - p.z) * dx - (a.x - p.x) * dz
    const ahead = (a: Point) => (a.x - p.x) * dx + (a.z - p.z) * dz
    const junction =
      Math.max(
        Math.abs(p.x - 100 * Math.round(p.x / 100)),
        Math.abs(p.z - 100 * Math.round(p.z / 100)),
      ) < 17
    const rail = p.x < 210 && Math.abs(p.z + 50) < 30 && Math.abs(dz) > 0.8
    let goal = p.x > 210 ? Math.min(10, v.cruise) : junction ? 8 : v.cruise
    const j = approach(p, Math.atan2(-dx, -dz))
    if (
      j &&
      j.gap > 10 + v.half &&
      ((j.signal && color(w.time, !!j.dz) !== 'green') || (j.ring && w.yieldRing))
    )
      goal = Math.min(goal, Math.sqrt(16 * Math.max(0, j.gap - 11 - v.half)))
    for (const person of w.walkers) {
      const gap = ahead(person)
      if (gap > 0 && gap < 23 && Math.abs(across(person) - v.offset) < 3)
        goal = Math.min(goal, Math.sqrt(16 * Math.max(0, gap - v.half - 2)))
    }
    if (w.school && Math.abs(p.x + 100) < 8 && p.z > 15 && p.z < 90) goal = Math.min(goal, 5)
    if (w.festival && Math.abs(p.z + 100) < 8 && Math.abs(p.x) < 60) goal = Math.min(goal, 6)
    // The first bus to reach the school stop picks up the queue. The second can continue.
    if (
      v.kind === 'Bus' &&
      Math.abs(p.x + 105) < 1 &&
      dz < -0.9 &&
      this.waiting &&
      v.offset < 1 &&
      p.z >= 59 &&
      p.z < 86
    ) {
      goal = Math.min(goal, Math.max(0, (p.z - 60) * 1.5))
      if (p.z < 60.5 && v.speed < 1) {
        v.boarded += this.waiting
        this.waiting = 0
        v.dwellUntil = w.time + 3
        this.nextQueue = w.time + 14
      }
    }
    if (v.dwellUntil > w.time) goal = 0
    const line = (-50 - p.z) * dz
    if (rail && w.gate && line > 6 + v.half)
      goal = Math.min(goal, Math.sqrt(14 * Math.max(0, line - 7 - v.half)))
    const [x, z] = w.site
    if (Math.abs(across({ x, z }) - v.offset) < 5 && ahead({ x, z }) > 0 && ahead({ x, z }) < 20)
      goal = Math.min(goal, w.event ? Math.max(0, ahead({ x, z }) - 6 - v.half) : 4)
    let inner = true,
      outer = true,
      pass = w.time < v.yieldUntil
    for (const a of [...this.cars, w]) {
      if (a === v || Math.abs(a.x - p.x) > 35 || Math.abs(a.z - p.z) > 35) continue
      const gap = ahead(a),
        side = across(a)
      const player = !('id' in a)
      const length = player ? 2 : a.half
      if (Math.abs(gap) < v.half + length + 6) {
        if (Math.abs(side - 3.3) < 2.6) inner = false
        if (Math.abs(side) < 2.6) outer = false
      }
      if (
        !player &&
        a.rescue &&
        gap < 0 &&
        Math.abs(side - v.offset) < 2.5 &&
        Math.cos(a.yaw - v.yaw) > 0.7
      )
        pass = true
      if (gap <= 0) continue
      const alignment = Math.cos(a.yaw - v.yaw)
      if (!player && Math.abs(alignment) < 0.6) {
        // At a crossing the nearer vehicle proceeds first. Stable IDs settle ties.
        const otherGap = (v.x - a.x) * -Math.sin(a.yaw) + (v.z - a.z) * -Math.cos(a.yaw)
        if (
          gap < 23 &&
          otherGap > -length - 1 &&
          otherGap < 18 &&
          (gap > otherGap + 0.5 || (Math.abs(gap - otherGap) <= 0.5 && v.id > a.id))
        )
          goal = Math.min(goal, Math.max(0, gap - 3 - v.half))
        continue
      }
      if (Math.abs(side - v.offset) > 2.15) continue
      const room = gap - v.half - length
      // Wait outside the railway if a queue prevents clearing the far rail.
      if (rail && line > 6 + v.half && room < line + 8 + v.half && alignment > 0.7)
        goal = Math.min(goal, Math.sqrt(16 * Math.max(0, line - 7 - v.half)))
      const speed = player ? Math.abs(w.velocity) : a.speed
      if (alignment > 0.7 && room < 20 && v.cruise > speed + 1 && v.offset < 1 && v.yieldUntil < w.time)
        pass = true
      if (room < 18) goal = Math.min(goal, Math.max(0, (room - 1.6) * 1.3))
    }
    if (v.dwellUntil <= w.time && p.x < 210 && pass && inner && !junction && !rail)
      v.passUntil = w.time + 2.3
    const target =
      (v.passUntil > w.time && inner && !junction && !rail) || (!outer && v.offset > 1) ? 3.3 : 0
    v.signal = Math.abs(target - v.offset) > 0.15 ? Math.sign(target - v.offset) : 0
    const priorOffset = v.offset
    v.offset += Math.max(-dt * 2.9, Math.min(dt * 2.9, target - v.offset))
    v.braking = goal < v.speed - 0.1
    v.speed += Math.max(-dt * 12, Math.min(dt * 4, goal - v.speed))
    const s = v.s + v.speed * dt,
      pos = v.route.at(s)
    const next = {
      x: pos.x - dz * v.offset,
      z: pos.z + dx * v.offset,
      yaw: Math.atan2(-dx, -dz) - v.signal * 0.09,
    }
    if (g.patrol.occupied(next, v.half, v.width)) {
      v.offset = priorOffset
      v.braking = true
      v.speed = 0
      return
    }
    v.s = s
    Object.assign(v, next)
  }
  collision(x: number, z: number, g: Drive) {
    return this.cars.some((v) => {
      const a = x - v.x,
        b = z - v.z,
        s = Math.sin(v.yaw),
        c = Math.cos(v.yaw)
      return (
        Math.abs(a * s + b * c) < v.half + g.spec.length * 0.8 &&
        Math.abs(a * c - b * s) < v.width + g.spec.width
      )
    })
  }
}
