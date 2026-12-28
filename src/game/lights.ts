import { districtLength, junction } from './route.ts'

// Alternating forks have a signal. Drivers, traffic and road paint share this spacing.
export const signalSpacing = 2 * districtLength
export const firstCrossing = 55.4
export const firstLine = junction
export const chaseSeconds = 12

export function nextLight(front: number) {
  const block = Math.floor(front / signalSpacing)
  return front < lineAt(block) ? block : block + 1
}

export function lineAt(index: number) {
  return firstLine + index * signalSpacing
}

export function phaseAt(index: number, elapsed: number) {
  // Stagger the lights so cruising at one speed doesn't give the same result every time.
  const time = (elapsed + index * 5.5) % 15
  return time < 6 ? 'green' : time < 9 ? 'amber' : 'red'
}
