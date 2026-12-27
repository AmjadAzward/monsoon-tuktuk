import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { glow } from './art'

// Coordinates describe the right rear lens. Mirror the complete assembly on the left.
export function indicators(
  parent: T.Group,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  yaw = 0,
) {
  const lens = new RoundedBoxGeometry(width, height, 0.023, 2, 0.011)
  const amber = new T.MeshBasicMaterial({ color: new T.Color(5, 1.48, 0.012) })
  const lamps = [-1, 1].map((side) => {
    const group = new T.Group()
    group.position.set(side * x, y, z)
    group.rotation.y = side * yaw
    group.add(new T.Mesh(lens, amber))
    glow(group, 0, 0, 0.035, 0xff9706, 1.18, 0.91, 4.6)
    glow(group, 0, 0, 0.038, 0xffae16, 1.68, 0.09, 2)
    parent.add(group)
    return group
  })
  return (signal: number) => {
    lamps[0].visible = signal === -1
    lamps[1].visible = signal === 1
  }
}
