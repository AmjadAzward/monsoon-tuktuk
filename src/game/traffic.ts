import type { Drive, Vehicle } from './drive'
import { lineAt, nextLight, phaseAt } from './lights.ts'
const radius = { Car: 2, Bus: 3.8, Bike: 1 }

// Reserve both lanes during a merge. Front and rear checks include a
// closing-speed margin and leave the player time to react to the indicator.
function openLane(g: Drive, v: Vehicle, lane: number, yielding: boolean) {
  if (Math.abs(lane) > 1) return false
  // A driver moving out of our lane may respond at closer range than one cutting in.
  if (yielding) {
    if (v.ahead <= radius[v.kind] + g.spec.length || lane === g.lane) return false
  } else if (v.ahead < Math.max(18, g.speed * 1.7)) return false
  if (!g.free && lane === g.fares.side && Math.abs(v.ahead - g.fares.remaining) < 13) return false
  return !g.fleet.some(
    (o) =>
      o !== v &&
      o.live &&
      (o.lane === lane || o.target === lane) &&
      Math.abs(o.ahead - v.ahead) <
        radius[o.kind] + radius[v.kind] + 6 + Math.abs(o.speed - v.speed) * 1.4,
  )
}

export function traffic(g: Drive, v: Vehicle, dt: number, travel: number) {
  if (v.parked) return
  v.cooldown = Math.max(0, v.cooldown - dt)
  // The player moved this step but the other vehicles still have their previous offsets.
  const world = g.distance - travel + v.ahead
  const gapToStop = v.stop - world
  let desired = v.cruise
  if (g.congested) {
    // A rolling queue slows the inner lanes while bikes filter through gaps.
    const wave = Math.sin(world * 0.052 - g.elapsed * 0.75)
    desired *= v.kind === 'Bike' ? 0.92 : v.lane === 1 ? 0.83 : 0.48 + 0.38 * wave
  }
  if (v.kind === 'Bus' && v.lane === -1) {
    if (gapToStop < 11) {
      desired = Math.min(desired, Math.sqrt(5 * Math.max(0, gapToStop)))
      if (gapToStop < 0.25) {
        desired = 0
        v.dwell += dt
        if (v.dwell > 3.5) {
          v.stop += 148.8
          v.dwell = 0
        }
      }
    }
  }
  for (const o of g.fleet) {
    if (o === v || !o.live || o.ahead <= v.ahead) continue
    if (o.lane !== v.lane && o.lane !== v.target && o.target !== v.lane && o.target !== v.target)
      continue
    const space = o.ahead - v.ahead - radius[o.kind] - radius[v.kind]
    desired = Math.min(desired, Math.max(0, (space - 2) * 0.75 + o.speed * 0.75))
    if (space < 1.5) desired = 0
  }
  if (g.crossing > 0 && world < g.crossAt)
    desired = Math.min(desired, Math.sqrt(7 * Math.max(0, g.crossAt - world - radius[v.kind] - 2)))
  const front = world + radius[v.kind]
  const index = nextLight(front)
  const gap = lineAt(index) - front
  const light = phaseAt(index, g.elapsed)
  // Clear amber only when there isn't room to brake before the line.
  const stopping = light === 'red' || (light === 'amber' && gap >= v.speed ** 2 / 10)
  if (stopping) desired = Math.min(desired, Math.sqrt(7 * Math.max(0, gap - 0.8)))
  const blocked = desired < v.cruise - 1
  const yielding = v.yieldUntil > g.elapsed && v.lane === g.lane
  const atStop = v.kind === 'Bus' && v.lane === -1 && gapToStop < 11
  const atCrossing = g.crossing > 0 && Math.abs(world - g.crossAt) < 14
  const overtaking = v.kind !== 'Bus' && !v.cooldown && (blocked || world > 115)
  if (
    v.lane === v.target &&
    !atStop &&
    !atCrossing &&
    !(stopping && gap < 15) &&
    (yielding || overtaking)
  ) {
    const direction = v.lane === 1 ? -1 : 1
    for (const lane of [v.lane + direction, v.lane - direction]) {
      if (!openLane(g, v, lane, yielding)) continue
      v.target = lane
      v.signal = yielding ? 0.22 : 0.75
      v.mergingForHorn = yielding
      v.yieldUntil = 0
      break
    }
    // A blocked horn request stays active briefly in case a gap opens.
    v.cooldown = 4 + Math.abs(v.lane) * 2
  }
  if (v.signal > 0) v.signal = Math.max(0, v.signal - dt)
  else if (v.target !== v.lane) {
    const delta = v.target - v.track
    v.track +=
      Math.sign(delta) *
      Math.min(Math.abs(delta), dt * (v.mergingForHorn ? (v.kind === 'Bus' ? 1 : 1.48) : 0.83))
    if (v.track === v.target) {
      v.lane = v.target
      v.mergingForHorn = false
    }
  }
  v.braking = desired < v.speed - 0.3 || v.speed < 0.3
  v.speed += Math.max(-dt * 5, Math.min(dt * 2.8, desired - v.speed))
  if (stopping && dt > 0) v.speed = Math.min(v.speed, Math.max(0, gap - 0.2) / dt)
}
