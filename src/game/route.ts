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
  district(distance: number) {
    return districts[this.at(Math.floor(distance / districtLength))]
  }
}
