import type { Drive } from './drive'
export const catalogue = {
  Paint: [
    ['Mango', 0, '#ffab08'],
    ['Lagoon', 240, '#0acbcc'],
    ['Chilli', 260, '#ec252f'],
    ['Orchid', 420, '#b551ed'],
    ['Pearl', 520, '#f2f6ff'],
  ],
  Rims: [
    ['Silver', 0, '#c6ced9'],
    ['Copper', 160, '#d65b1d'],
    ['Gold', 360, '#ffbd31'],
  ],
  Lights: [
    ['Standard', 0, '#fff6cd'],
    ['Glacier', 180, '#64dcff'],
    ['Magenta', 330, '#ff4cba'],
  ],
  Engine: [
    ['Stock', 0, 'Original acceleration'],
    ['Sport', 620, '15% quicker acceleration'],
    ['Racing', 1250, '30% quicker acceleration'],
  ],
} as const
export type Slot = keyof typeof catalogue
export const slots = Object.keys(catalogue) as Slot[]
const key = 'monsoon.driver'
function initial() {
  return {
    cash: 300,
    owned: slots.map((s) => s + 0),
    equipped: { Paint: 0, Rims: 0, Lights: 0, Engine: 0 },
    earnings: 0,
    rides: 0,
    tips: 0,
    near: 0,
    distance: 0,
    runs: 0,
  }
}
function restore() {
  const data = initial()
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null')
    if (!saved) return data
    for (const slot of slots) {
      if (!catalogue[slot][saved.equipped[slot]] || !saved.owned.includes(slot + saved.equipped[slot]))
        return data
    }
    return Object.assign(data, saved as typeof data)
  } catch {
    return data
  }
}
export const driver = restore()
export function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(driver))
  } catch {
    /* Keep the session playable in private browsing. */
  }
}
export function equip(slot: Slot, id: number) {
  const item = catalogue[slot][id]
  if (!item) return
  if (!driver.owned.includes(slot + id)) {
    if (driver.cash < item[1]) return
    driver.cash -= item[1]
    driver.owned.push(slot + id)
  }
  driver.equipped[slot] = id
  persist()
}
export function bank(g: Drive) {
  if (g.free) return
  driver.earnings += g.fares.money
  driver.cash += g.fares.money
  driver.tips += g.fares.tips
  driver.rides += g.fares.completed
  driver.distance += Math.floor(g.distance)
  driver.near += g.near
  driver.runs++
  persist()
}
