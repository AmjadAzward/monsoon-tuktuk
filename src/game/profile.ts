import type { Ride } from './vehicles.ts'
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
    trim: 0,
    fleet: {} as Partial<Record<Ride, { since: number; hired: boolean; accrued: number }>>,
    penalties: 0,
    suspendedUntil: 0,
    today: emptyDay(),
    alias: '',
    id: '',
    challenges: 0,
    owned: slots.map((s) => s + 0),
    equipped: { Paint: 0, Rims: 0, Lights: 0, Engine: 0 },
    earnings: 0,
    stars: 0,
    rated: 0,
    passengers: 0,
    rides: 0,
    tips: 0,
    near: 0,
    distance: 0,
    runs: 0,
  }
}
function restore() {
  const data = initial()
  if (typeof window === 'undefined') return data
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null')
    if (!saved) return data
    for (const slot of slots) {
      if (!catalogue[slot][saved.equipped[slot]] || !saved.owned.includes(slot + saved.equipped[slot]))
        return data
    }
    data.passengers = saved.rides || 0
    return Object.assign(data, saved as typeof data)
  } catch {
    return data
  }
}
export const driver = restore()
export function persist() {
  if (typeof window === 'undefined') return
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

// Colombo midnight is 18:30 UTC. Credit a shift on the day it ends.
function emptyDay(now = Date.now()) {
  return {
    date: Math.floor((now + 19800000) / 86400000),
    rides: 0,
    earnings: 0,
    distance: 0,
    paid: false,
  }
}
export function daily(now = Date.now()) {
  const day = emptyDay(now)
  if (driver.today.date !== day.date) driver.today = day
  const tasks = [
    ['rides', 2, 'Complete 2 trips'],
    ['distance', 1000, 'Drive 1,000 m'],
    ['earnings', 400, 'Earn Rs 400 in fares'],
  ] as const
  const [key, target, goal] = tasks[day.date % tasks.length]
  return { target, goal, progress: driver.today[key] }
}
export function career() {
  const xp =
    Math.floor(driver.distance / 10) + driver.rides * 80 + driver.near * 15 + driver.challenges * 100
  const level = 1 + Math.floor(xp / 500)
  const title = ['Rookie', 'Local', 'Regular', 'Veteran', 'Colombo legend'][
    Math.min(4, Math.floor((level - 1) / 2))
  ]
  const badges = [
    ['First fare', driver.rides >= 1],
    ['10 km club', driver.distance >= 10000],
    ['Rs 1,000 in tips', driver.tips >= 1000],
    ['10 near misses', driver.near >= 10],
    ['5 daily goals', driver.challenges >= 5],
    ['25 passengers', driver.passengers >= 25],
  ] as const
  return { xp, level, title, badges }
}
export function suspension(now = Date.now()) {
  return Math.max(0, Math.ceil((driver.suspendedUntil - now) / 1000))
}
export function bank(g: Drive, now = Date.now()) {
  if (g.free) return ''
  const before = career()
  daily(now)
  const meters = Math.floor(g.distance)
  driver.earnings += g.fares.money
  driver.cash += g.fares.money
  let ticket = ''
  if (g.policeResult) {
    const surrender = g.policeResult === 'Surrendered'
    const fine = Math.min(driver.cash, surrender ? 75 : 150)
    driver.cash -= fine
    driver.penalties += surrender ? 1 : 2
    ticket = 'Fine Rs ' + fine + ' · ' + driver.penalties + '/6 points'
    if (driver.penalties >= 6) {
      driver.penalties = 0
      driver.suspendedUntil = now + 60000
      ticket += ' · Licence suspended 60s'
    }
  }
  driver.tips += g.fares.tips
  driver.stars += g.fares.stars
  driver.rated += g.fares.completed
  driver.rides += g.fares.completed
  driver.passengers += g.fares.passengers
  driver.distance += meters
  driver.near += g.near
  driver.runs++
  driver.today.earnings += g.fares.money
  driver.today.rides += g.fares.completed
  driver.today.distance += meters
  const { progress, target } = daily(now)
  const bonus = !driver.today.paid && progress >= target
  if (bonus) {
    driver.today.paid = true
    driver.challenges++
    driver.cash += 200
  }
  persist()
  const after = career()
  const badge = after.badges.find(([, earned], i) => earned && !before.badges[i][1])
  return [
    ticket,
    '+' + (after.xp - before.xp) + ' XP',
    'Level ' + after.level,
    bonus ? 'Daily +Rs 200' : badge?.[0],
  ]
    .filter(Boolean)
    .join(' · ')
}
