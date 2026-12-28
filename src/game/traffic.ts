import type { Drive, Vehicle } from './drive'
import { lineAt, nextLight, phaseAt, signalSpacing, firstLine } from './lights.ts'
import { half as radius, width, laneWidth } from './road-fleet.ts'

// Reserve both lanes during a merge. Front and rear checks include a
// closing-speed margin and leave the player time to react to the indicator.
function openLane(g: Drive, v: Vehicle, lane: number, yielding: boolean) {
  if (Math.abs(lane) > 1 || (g.twoWay && lane === 1)) return false
  // A driver moving out of our lane may respond at closer range than one cutting in.
  if (yielding) {
    if (v.ahead <= radius[v.kind] + g.spec.length || lane === g.lane) return false
  } else if (v.ahead < Math.max(18, g.speed * 1.7)) return false
  if (!g.free && lane === g.fares.side && Math.abs(v.ahead - g.fares.remaining) < 13) return false
  return !g.fleet.some(
    (o) =>
      o !== v &&
      o.live &&
      (o.lane === lane || o.target === lane || (o.filterSide && o.lane + o.filterSide === lane)) &&
      Math.abs(o.ahead - v.ahead) <
        radius[o.kind] + radius[v.kind] + 6 + Math.abs(o.speed - v.speed) * 1.4,
  )
}

// A bike may share the space between two queues, but must wait until its
// original lane is clear before returning. Red lights still apply below.
function filterBike(g: Drive, v: Vehicle, dt: number) {
  if (v.kind !== 'Bike' || v.lane !== v.target) return
  const neighbours = g.fleet.filter((o) => o !== v && o.live && Math.abs(o.ahead - v.ahead) < 18)
  const blocked = neighbours.some((o) => o.lane === v.lane && o.ahead > v.ahead && o.speed < 4)
  if (
    !v.filterSide &&
    blocked &&
    g.congested &&
    !g.crossing &&
    v.ahead > Math.max(20, g.speed * 2) &&
    v.yieldUntil <= g.elapsed
  ) {
    for (const side of [-1, 1]) {
      const other = v.lane + side
      if (
        (g.twoWay && other === 1) ||
        Math.abs(other) > 1 ||
        !neighbours.some((o) => o.lane === other && o.speed < 4)
      )
        continue
      const line = v.lane + 0.5 * side
      if (
        neighbours.every(
          (o) =>
            !o.filterSide &&
            o.lane === o.target &&
            Math.abs(o.track - line) * laneWidth > width[o.kind] + width.Bike + 0.1,
        )
      ) {
        v.filterSide = side
        break
      }
    }
  }
  if (!v.filterSide) return
  const canReturn =
    !blocked &&
    neighbours.every(
      (o) => Math.abs(o.track - v.lane) > 0.6 || Math.abs(o.ahead - v.ahead) > radius[o.kind] + 4,
    )
  const aim = v.lane + (canReturn ? 0 : v.filterSide * 0.5)
  v.track += Math.sign(aim - v.track) * Math.min(dt * 0.85, Math.abs(aim - v.track))
  if (v.track === v.lane) v.filterSide = 0
}

// Reverse traffic uses signed speed so collisions, passing and the camera
// all use the same longitudinal coordinates as the forward fleet.
function approach(g: Drive, v: Vehicle, dt: number, travel: number) {
  const nose = g.distance - travel + v.ahead - radius[v.kind]
  const index = Math.floor((nose - firstLine) / signalSpacing)
  let clear = Infinity
  if (index >= 0 && phaseAt(index, g.elapsed) !== 'green') clear = nose - lineAt(index)
  if (g.crossing && nose > g.crossAt) clear = Math.min(clear, nose - g.crossAt - 2)
  for (const o of g.fleet) {
    if (!o.live || o.lane !== 1 || o.ahead >= v.ahead) continue
    clear = Math.min(clear, v.ahead - o.ahead - radius[v.kind] - radius[o.kind] - 2)
  }
  // Leave room for a stopped player at the repair bay.
  if (v.ahead > 0 && g.x > laneWidth - width[v.kind] - g.spec.width - 0.25)
    clear = Math.min(clear, v.ahead - radius[v.kind] - g.spec.length - 1)
  const target = Math.min(10, Math.sqrt(9 * Math.max(0, clear - 0.4)))
  v.braking = -v.speed > target
  v.speed = -Math.min(
    Math.max(0, clear - 0.2) / Math.max(dt, 0.0001),
    Math.max(0, -v.speed + Math.max(-5 * dt, Math.min(2.8 * dt, target + v.speed))),
  )
}

export function traffic(g: Drive, v: Vehicle, dt: number, travel: number) {
  if (v.parked) return
  if (g.incoming(v)) return approach(g, v, dt, travel)
  filterBike(g, v, dt)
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
  let slowerAhead = false
  let clearance = Infinity
  for (const o of g.fleet) {
    if (o === v || !o.live || o.ahead <= v.ahead) continue
    if (v.filterSide || o.filterSide) {
      if (Math.abs(v.track - o.track) * laneWidth > width[o.kind] + width[v.kind] + 0.1) continue
    } else if (o.lane !== v.lane && o.lane !== v.target && o.target !== v.lane && o.target !== v.target)
      continue
    const space = o.ahead - v.ahead - radius[o.kind] - radius[v.kind]
    clearance = Math.min(clearance, space)
    if (space < 18 && o.speed + 1 < v.cruise) slowerAhead = true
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
  const yielding = v.yieldUntil > g.elapsed && v.lane === g.lane
  const atStop = v.kind === 'Bus' && v.lane === -1 && gapToStop < 11
  const atCrossing = g.crossing > 0 && Math.abs(world - g.crossAt) < 14
  const overtaking =
    !v.cooldown &&
    slowerAhead &&
    !stopping &&
    v.kind !== 'Tractor' &&
    (v.kind !== 'Bus' || (v.lane !== -1 && world > 115))
  if (
    v.lane === v.target &&
    !v.filterSide &&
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
  // Hard clearance cap protects stationary queues during sudden braking.
  if (dt > 0) v.speed = Math.min(v.speed, Math.max(0, clearance - 0.5) / dt)
  if (stopping && dt > 0) v.speed = Math.min(v.speed, Math.max(0, gap - 0.2) / dt)
}
