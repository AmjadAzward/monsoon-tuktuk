// Fictional, compressed route. Four blocks form one neighbourhood.
export const blockLength = 37.2
export const districtLength = blockLength * 4
export const districts = [
  { name: 'Pettah', scene: 'market', stops: ['Main Street', 'Spice Market', 'Textile Arcade'] },
  { name: 'Fort', scene: 'rail', stops: ['Fort Station', 'Dutch Hospital', 'Clock Tower'] },
  { name: 'Galle Face', scene: 'coast', stops: ['Galle Face Green', 'Promenade', 'Ocean Pier'] },
  { name: 'Colombo Port', scene: 'port', stops: ['Harbour Gate', 'East Terminal', 'Customs House'] },
  { name: 'Kandy', scene: 'lake', stops: ['Lake Round', 'Kandy Market', 'Lake Gardens'] },
  { name: 'Nuwara Eliya', scene: 'tea', stops: ['Tea Estate', 'Hilltop Lodge', 'Tea Factory'] },
  { name: 'Port City', scene: 'city', stops: ['Marina Plaza', 'Skyline Mall', 'Trade Towers'] },
  { name: 'Kelani River', scene: 'river', stops: ['River Walk', 'Ferry Landing', 'North Bridge'] },
  { name: 'Katunayake', scene: 'air', stops: ['Airport Gate', 'Arrivals', 'Sky Hotel'] },
  { name: 'Ella', scene: 'pass', stops: ['Ella Pass', 'Ridge Road', 'Valley Lookout'] },
] as const
export type District = (typeof districts)[number]
export class Route {
  private order: number[] = []
  private lap = 0
  readonly start: number
  constructor(start = 0) {
    this.start = start
    this.order = this.shuffle(-1)
  }
  private shuffle(previous: number) {
    const ids = districts.map((_, i) => i)
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[ids[i], ids[j]] = [ids[j], ids[i]]
    }
    const lead = previous === -1 ? (this.start === 0 ? [0, 1] : [this.start]) : []
    if (ids[0] === previous) ids.reverse()
    return [...lead, ...ids.filter((id) => !lead.includes(id))]
  }
  // Retain the last lap for mirrors and prefetch one lap for distant fares.
  at(index: number) {
    if (index < 0) return this.order[this.start === 0 ? 2 : 1]
    const count = districts.length
    while (index >= this.lap * count + this.order.length) {
      this.order.push(...this.shuffle(this.order[this.order.length - 1]))
      if (this.order.length > 3 * count) {
        this.order.splice(0, count)
        this.lap++
      }
    }
    return this.order[index - this.lap * count]
  }
  private turns = new Map<number, Turn>()
  private offsets = new Map<number, number>()
  private branches = new Map<number, number[]>()
  turn(index: number) {
    return this.turns.get(index) ?? 0
  }
  offset(index: number) {
    return this.offsets.get(index) ?? this.offsets.get(index - 1) ?? this.offsets.get(index - 2) ?? 0
  }
  // Promote an upcoming area and keep the skipped stops in the itinerary.
  exits(index: number) {
    if (!this.branches.has(index)) {
      // Keep the next three options distinct, even when detours cross a lap boundary.
      const ids = [this.at(index)]
      for (let i = 1; i <= 3; i++) {
        const id = this.at(index + i)
        if (!ids.includes(id)) {
          ids.push(id)
          continue
        }
        // Long strings of the same turn can defer the same two areas indefinitely.
        // Skip redundant future copies instead of filling the queue with them.
        const start = index + i - this.lap * districts.length
        while (this.order.length > start && ids.includes(this.order[start])) this.order.splice(start, 1)
        if (this.order.length === start) this.order.push(...this.shuffle(ids[i - 1]))
        const from = this.order.findIndex((entry, k) => k >= start && !ids.includes(entry))
        const [next] = this.order.splice(from, 1)
        this.order.splice(start, 0, next)
        ids.push(next)
      }
      this.branches.set(index, [ids[2], ids[1], ids[3]])
      for (const table of [this.turns, this.offsets, this.branches])
        for (const key of table.keys()) if (key < index - 3) table.delete(key)
    }
    return this.branches.get(index)!
  }
  private lastMove?: { index: number; from: number }
  choose(index: number, turn: Turn) {
    const options = this.exits(index)
    const id = options[turn + 1]
    const start = index + 1 - this.lap * districts.length
    if (this.lastMove?.index === index) {
      this.order.splice(
        this.lastMove.from - this.lap * districts.length,
        0,
        ...this.order.splice(start, 1),
      )
    }
    const from = this.order.indexOf(id, start)
    if (from < start) return
    this.lastMove = { index, from: from + this.lap * districts.length }
    this.turns.set(index, turn)
    this.offsets.set(index + 1, this.offset(index) + turn * exitWidth)
    this.order.splice(start, 0, ...this.order.splice(from, 1))
  }
  // Traffic that already cleared the split stays on the original road.
  straightPoint(index: number, distance: number) {
    const s = distance - (index + 1) * districtLength
    const p = contour(this.exits(index)[1], Math.max(0, s))
    return { x: this.offset(index) + p.x, y: p.y }
  }
  // Sample the same centre line for pavement, vehicles, GPS and the camera.
  point(distance: number) {
    const index = Math.floor(distance / districtLength)
    const s = distance - index * districtLength
    const p = contour(this.at(index), s)
    p.x += this.offset(index) + this.turn(index) * fork(s)
    return p
  }
  district(distance: number) {
    return districts[this.at(Math.floor(distance / districtLength))]
  }
}

// Coordinates are metres along the drive. A short flat section joins the three exits.
export const junction = 105
// Eight metres of shared pavement after the stop line leave room to steer.
export const forkStart = junction + 8
export const exitWidth = 22
export type Turn = -1 | 0 | 1
export function fork(s: number) {
  // Integrate a smooth acceleration ramp at either end, with constant
  // heading through the middle. Both slope and curvature finish at zero.
  const span = districtLength - forkStart
  const ramp = span * 0.38
  const run = Math.max(0, Math.min(span, s - forkStart))
  const u = Math.min(run, span - run)
  const k = u / ramp
  const x = (exitWidth * (u < ramp ? ramp * k * k * k * (1 - k * 0.5) : u - ramp * 0.5)) / (span - ramp)
  return run <= span / 2 ? x : exitWidth - x
}
const contours = [
  [5, 0.6],
  [-7, 1.4],
  [8, 0.8],
  [-4, 0.4],
  [13, 4.3],
  [-16, 5.4],
  [6, 1.1],
  [-9, 2.5],
  [3, 0.4],
  [17, 6.4],
]
export function contour(id: number, s: number) {
  const t = Math.min(1, Math.max(0, s / junction)) * Math.PI
  const [bend, hill] = contours[id]
  const wave = Math.sin(t) ** 2
  return { x: bend * wave, y: hill * wave }
}
