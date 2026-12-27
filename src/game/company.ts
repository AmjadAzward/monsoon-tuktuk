import { driver, persist } from './profile.ts'
import { rides, type Ride } from './vehicles.ts'
export const deals = {
  Bike: [180, 2, 'Kasun'],
  'Tuk-tuk': [350, 4, 'Asha'],
  Car: [650, 7, 'Ravi'],
  Van: [950, 10, 'Maya'],
} as const
export function income(ride: Ride, now = Date.now()) {
  const unit = driver.fleet[ride]
  if (!unit) return 0
  const minutes = unit.accrued + (unit.since ? Math.max(0, now - unit.since) / 60000 : 0)
  return Math.min(480, minutes) * deals[ride][1]
}
export function manage(ride: Ride, now = Date.now()) {
  const unit = driver.fleet[ride]
  const cost = !unit ? deals[ride][0] : unit.hired ? 0 : 100
  if (driver.cash < cost) return
  driver.cash -= cost
  if (!unit) driver.fleet[ride] = { hired: false, since: 0, accrued: 0 }
  else {
    unit.accrued = income(ride, now) / deals[ride][1]
    unit.hired = true
    unit.since = unit.since ? 0 : now
  }
  persist()
}
export function collect(now = Date.now()) {
  for (const ride of rides) {
    const unit = driver.fleet[ride]
    if (!unit) continue
    const balance = income(ride, now)
    driver.cash += Math.floor(balance)
    unit.accrued = (balance % 1) / deals[ride][1]
    if (unit.since) unit.since = now
  }
  persist()
}
