import { roads, surface, distance, type Point } from './island-routes.ts'
import type { Turn } from './route'
export const lights = [
  { x: 0, z: 100 },
  { x: -100, z: 0 },
  { x: 100, z: -100 },
]
export function color(time: number, vertical: boolean) {
  const phase = (time + (vertical ? 0 : 12)) % 24
  return phase < 9 ? 'green' : phase < 11 ? 'amber' : 'red'
}
export function gravel(x: number, z: number) {
  return z >= 200 && z < 307 && (Math.abs(Math.abs(x) - 100) < 7 || (Math.abs(x) < 107 && z > 293))
}
// Shared bounds for the driver and police, including the narrow southern alleys.
export function onStreet(x: number, z: number, narrow: boolean) {
  if (gravel(x, z)) return true
  if (narrow && z >= 100 && z <= 200 && Math.abs(Math.abs(x) - 50) < 2) return true
  return (
    Math.max(Math.abs(x), Math.abs(z)) <= 207 &&
    roads.some((r) => Math.min(Math.abs(x - r), Math.abs(z - r)) < 7)
  )
}
function direction(dx: number, dz: number, t: Turn) {
  return t ? { x: -dz * t, z: dx * t } : { x: dx, z: dz }
}
export function approach(p: Point, yaw: number) {
  const horizontal = Math.abs(Math.sin(yaw)) > 0.85
  if (!horizontal && Math.abs(Math.cos(yaw)) < 0.85) return
  const dx = horizontal ? -Math.sign(Math.sin(yaw)) : 0,
    dz = horizontal ? 0 : -Math.sign(Math.cos(yaw))
  const x = Math.round((p.x + dx * 30) / 100) * 100,
    z = Math.round((p.z + dz * 30) / 100) * 100
  const gap = (x - p.x) * dx + (z - p.z) * dz
  if (
    gap < 8 ||
    gap > 55 ||
    Math.abs((x - p.x) * dz - (z - p.z) * dx) > 8 ||
    !roads.includes(x) ||
    (!roads.includes(z) && !(z === 300 && Math.abs(x) === 100))
  )
    return
  const exits = ([-1, 0, 1] as const).map((t) => {
    const d = direction(dx, dz, t),
      a = x + d.x * 16,
      b = z + d.z * 16
    return Math.max(Math.abs(a), Math.abs(b)) <= 200 || gravel(a, b) || surface(a, b) !== null
  })
  return {
    x,
    z,
    dx,
    dz,
    gap,
    exits,
    ring: x === 100 && z === 0,
    signal: lights.some((l) => l.x === x && l.z === z),
  }
}
// Follow the left side of each street. Distance comes exclusively from the pedals.
export function path(j: NonNullable<ReturnType<typeof approach>>, turn: Turn) {
  const { x, z, dx, dz, gap } = j,
    d = direction(dx, dz, turn)
  const a = { x: x + 3 * dz - dx * Math.min(12, gap - 1), z: z - 3 * dx - dz * Math.min(12, gap - 1) }
  const b = { x: x + 3 * d.z + 12 * d.x, z: z - 3 * d.x + 12 * d.z }
  const points = [a]
  if (j.ring) {
    for (let i = 0; i <= 8 * (turn + 2) - 4; i++) {
      const angle = Math.atan2(-dz, -dx) + ((i + 2) * Math.PI) / 16
      points.push({ x: x + 6.6 * Math.cos(angle), z: z + 6.6 * Math.sin(angle) })
    }
  } else if (turn) {
    const c = dx ? { x: b.x, z: a.z } : { x: a.x, z: b.z }
    for (let i = 1; i < 12; i++) {
      const t = i / 12,
        u = 1 - t
      points.push({
        x: u * u * a.x + 2 * t * u * c.x + t * t * b.x,
        z: u * u * a.z + 2 * t * u * c.z + t * t * b.z,
      })
    }
  }
  points.push(b, { x: b.x + d.x * 6, z: b.z + d.z * 6 })
  return { turn, points }
}
export function follow(p: Point, points: Point[], step: number) {
  let a = p,
    index = 0,
    yaw = 0
  for (const b of points) {
    const len = distance(a, b)
    if (len > 0) yaw = Math.atan2(a.x - b.x, a.z - b.z)
    if (len > step)
      return { x: a.x + ((b.x - a.x) * step) / len, z: a.z + ((b.z - a.z) * step) / len, yaw, index }
    step -= len
    a = b
    index++
  }
  return { x: a.x - step * Math.sin(yaw), z: a.z - step * Math.cos(yaw), yaw, index }
}
