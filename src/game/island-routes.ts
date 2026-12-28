export type Point = { x: number; z: number }
export const roads = [-200, -100, 0, 100, 200]
export const stops = [
  { x: 0, z: 125, name: 'Mirissa' },
  { x: 0, z: 25, name: 'Lotus Tower' },
  { x: -100, z: 25, name: 'Negombo' },
  { x: -100, z: 150, name: 'Galle Fort' },
  { x: -200, z: -75, name: 'Nine Arch Bridge' },
  { x: -100, z: -175, name: 'Jaffna' },
  { x: 0, z: -125, name: 'Dambulla' },
  { x: 100, z: -150, name: 'Sigiriya' },
  { x: 200, z: 75, name: 'Arugam Bay' },
  { x: 300, z: 0, name: 'Nuwara Eliya' },
  { x: 0, z: 300, name: 'Paddy market' },
  { x: 100, z: 250, name: 'Wewa village' },
]
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
const grid = new Map<string, Point>()
const links = new Map<Point, Point[]>()
function node(x: number, z: number) {
  const key = x + ',' + z
  if (!grid.has(key)) {
    const p = { x, z }
    grid.set(key, p)
    links.set(p, [])
  }
  return grid.get(key)!
}
function connect(a: Point, b: Point) {
  links.get(a)!.push(b)
  links.get(b)!.push(a)
}
for (const n of roads)
  for (let m = -200; m < 200; m += 25) {
    connect(node(n, m), node(n, m + 25))
    connect(node(m, n), node(m + 25, n))
  }
for (const x of [-100, 100]) for (let z = 200; z < 300; z += 25) connect(node(x, z), node(x, z + 25))
for (let x = -100; x < 100; x += 25) connect(node(x, 300), node(x + 25, 300))
// Sample the same switchbacks for navigation, road surface and vehicle height.
export const pass: { x: number; z: number; y: number }[] = []
function sample(x: number, z: number) {
  const prev = pass.at(-1)
  const point = { x, z, y: 0 }
  if (prev) connect(node(prev.x, prev.z), node(x, z))
  pass.push(point)
}
function bend(x: number, z: number, r: number, side: number) {
  for (let i = 1; i <= 24; i++) {
    const t = (i * Math.PI) / 24
    sample(x + side * r * Math.sin(t), z + r * Math.cos(t))
  }
}
for (let x = 200; x <= 340; x += 5) sample(x, 100)
bend(340, 75, 25, 1)
for (let x = 335; x >= 255; x -= 5) sample(x, 50)
bend(255, 25, 25, -1)
for (let x = 260; x <= 340; x += 5) sample(x, 0)
bend(340, -50, 50, 1)
for (let x = 335; x >= 200; x -= 5) sample(x, -100)
const summit = pass.findIndex((p) => p.x === 300 && p.z === 0)
pass.forEach(
  (p, i) => (p.y = 42 * Math.min(i / summit, (pass.length - 1 - i) / (pass.length - 1 - summit))),
)
export function surface(x: number, z: number) {
  if (x < 200) return null
  let best = 49,
    height = 0
  for (let i = 1; i < pass.length; i++) {
    const a = pass[i - 1],
      b = pass[i]
    const dx = b.x - a.x,
      dz = b.z - a.z
    const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)))
    const d = (x - a.x - t * dx) ** 2 + (z - a.z - t * dz) ** 2
    if (d < best) {
      best = d
      height = a.y + t * (b.y - a.y)
    }
  }
  return best === 49 ? null : height
}

// Compute once per stop. Rejoin the shortest path from either end of the current street.
export function directions(target: Point) {
  const end = node(target.x, target.z)
  const costs = new Map([[end, 0]]),
    next = new Map<Point, Point>()
  const open = new Set([end])
  while (open.size) {
    let p = end,
      minimum = Infinity
    for (const q of open)
      if (costs.get(q)! < minimum) {
        p = q
        minimum = costs.get(q)!
      }
    open.delete(p)
    for (const q of links.get(p)!) {
      const cost = minimum + distance(p, q)
      if (cost < (costs.get(q) ?? Infinity)) {
        costs.set(q, cost)
        next.set(q, p)
        open.add(q)
      }
    }
  }
  return (from: Point) => {
    let p = end,
      nearest = Infinity
    for (const q of links.keys()) {
      const d = distance(from, q)
      if (d < nearest) {
        p = q
        nearest = d
      }
    }
    for (const q of links.get(p)!)
      if (distance(from, q) + costs.get(q)! < distance(from, p) + costs.get(p)!) p = q
    const path = [p]
    while (next.has(p)) {
      p = next.get(p)!
      path.push(p)
    }
    // Replace the junction centre with a clockwise arc around the planted island.
    const center = path.findIndex((p) => p.x === 100 && p.z === 0)
    if (center >= 0) {
      const entry = path[center - 1] ?? from,
        exit = path[center + 1]
      if (exit) {
        const start = Math.atan2(entry.z, entry.x - 100),
          end = Math.atan2(exit.z, exit.x - 100)
        const arc = (end - start + Math.PI * 2) % (Math.PI * 2)
        const steps = Math.max(1, Math.ceil(arc * 4))
        const points = Array.from({ length: steps + 1 }, (_, i) => {
          const t = start + (arc * i) / steps
          return { x: 100 + 6 * Math.cos(t), z: 6 * Math.sin(t) }
        })
        path.splice(center, 1, ...points)
      }
    }
    return { path, meters: path.reduce((n, p, i) => n + distance(i ? path[i - 1] : from, p), 0) }
  }
}
