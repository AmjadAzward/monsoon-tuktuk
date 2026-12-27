import { districtLength } from './route.ts'

// Signals are halfway between zebra crossings. All lanes share a stop line.
export const firstCrossing = 55.4
export const firstLine = firstCrossing + districtLength / 2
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
