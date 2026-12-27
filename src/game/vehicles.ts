// Sizes are half extents in metres. Capacity excludes the driver.
export const vehicles = {
  'Tuk-tuk': {
    topKmh: 90,
    seats: 3,
    width: 0.655,
    length: 1.19,
    acceleration: 1,
    steering: 1,
    eye: 1.54,
    pitch: 1,
  },
  Car: {
    topKmh: 150,
    seats: 4,
    width: 0.91,
    length: 2.02,
    acceleration: 1.13,
    steering: 0.96,
    eye: 1.23,
    pitch: 0.82,
  },
  Bike: {
    topKmh: 165,
    seats: 1,
    width: 0.39,
    length: 1,
    acceleration: 1.28,
    steering: 1.22,
    eye: 1.7,
    pitch: 1.45,
  },
  Van: {
    topKmh: 115,
    seats: 6,
    width: 0.95,
    length: 2.33,
    acceleration: 0.88,
    steering: 0.84,
    eye: 1.76,
    pitch: 0.69,
  },
} as const
export type Ride = keyof typeof vehicles
export const rides = Object.keys(vehicles) as Ride[]
