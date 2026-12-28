export const patches = [
  { x: -3, z: 151 },
  { x: 48, z: 97 },
  { x: 103, z: 57 },
  { x: -104, z: -82 },
  { x: 100, z: 224 },
  { x: -100, z: 268 },
  { x: -52, z: 300 },
  { x: 73, z: 300 },
]
// Cross the two gravel approaches and the market road, then linger on the verge.
export const crossings = [
  { name: 'Elephant', x: -100, z: 234, r: 1.7, period: 52 },
  { name: 'Buffalo', x: 100, z: 272, r: 1.2, period: 34 },
  { name: 'Cattle', x: 36, z: 300, r: 1.1, period: 38 },
  { name: 'Monkey', x: 100, z: 239, r: 0.5, period: 16 },
  { name: 'Monkey', x: -28, z: 300, r: 0.5, period: 19 },
  { name: 'Pedestrian', x: -100, z: 39, r: 0.4, period: 32 },
  { name: 'Pedestrian', x: 0, z: 43, r: 0.4, period: 27 },
]
export function walkers(time: number) {
  return crossings.map((a, i) => {
    const phase = 2 * Math.PI * (time / a.period + i * 0.17)
    const displacement = 12 * Math.sin(phase),
      east = a.z !== 300
    return {
      ...a,
      x: a.x + (east ? displacement : 0),
      z: a.z + (east ? 0 : displacement),
      yaw: (east ? 0 : -Math.PI / 2) + (Math.cos(phase) < 0 ? Math.PI : 0),
    }
  })
}
