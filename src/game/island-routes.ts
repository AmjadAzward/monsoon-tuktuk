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
    return { path, meters: distance(from, path[0]) + costs.get(path[0])! }
  }
}
