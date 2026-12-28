export const laneWidth = 3.44
// Both maps use the same body dimensions, in metres from the centre to each edge.
export const half = {
  Car: 2,
  Bus: 3.8,
  Bike: 1,
  Van: 2.33,
  Batta: 1.9,
  Lorry: 3.25,
  Fish: 2.95,
  Tractor: 1.82,
}
export const width = {
  Car: 0.91,
  Bus: 1.2,
  Bike: 0.39,
  Van: 0.95,
  Batta: 0.78,
  Lorry: 1.14,
  Fish: 1.08,
  Tractor: 0.97,
}
export type Kind = keyof typeof half
export const types = Object.keys(half) as Kind[]
export const streets: Kind[] = ['Bike', 'Car', 'Bus', 'Van', 'Bike', 'Car', 'Batta', 'Bus']
export function trafficKind(area: string, roll: number): Kind {
  const choices: Kind[] =
    area === 'tea' || area === 'pass'
      ? ['Tractor', 'Batta', 'Van', 'Lorry']
      : area === 'coast'
        ? ['Fish', 'Fish', 'Van', 'Batta']
        : area === 'port'
          ? ['Lorry', 'Batta', 'Fish', 'Lorry']
          : ['Van', 'Lorry', 'Bus', 'Batta']
  const n = Math.floor(roll * (streets.length + choices.length))
  return streets[n] ?? choices[n - streets.length]
}
