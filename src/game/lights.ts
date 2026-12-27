import { districtLength, junction } from './route.ts'

// Each fork has a single stop line across all three lanes.
export const firstCrossing = 55.4
export const firstLine = junction
export const chaseSeconds = 12

export function nextLight(front: number) {
  const block = Math.floor(front / districtLength)
  return front < lineAt(block) ? block : block + 1
}

export function lineAt(index: number) {
  return firstLine + index * districtLength
}

export function phaseAt(index: number, elapsed: number) {
  // Stagger the lights so cruising at one speed doesn't give the same result every time.
  const time = (elapsed + index * 5.5) % 15
  return time < 6 ? 'green' : time < 9 ? 'amber' : 'red'
}
