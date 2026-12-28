import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Drive } from '../game/drive'
import { chaseSeconds } from '../game/lights'
import { roadView } from './path'
import { prefs } from '../ui/settings'
import { canvasMap, glow } from './art'

export function patrol(scene: T.Scene, template: T.Group, game: Drive) {
  const bike = template.clone()
  bike.name = 'island-patrol'
  scene.add(bike)
  bike.visible = false
  const white = new T.MeshStandardMaterial({ color: 0xe7f3fc, roughness: 0.3 })
  const navy = new T.MeshStandardMaterial({ color: 0x102d66 })
  const vest = new T.MeshBasicMaterial({ color: 0xc6ef49 })
  function casePart<M extends T.Material>(
    mat: M,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    radius = 0.04,
  ) {
    const part = new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, radius), mat)
    part.position.set(x, y, z)
    bike.add(part)
    return part
  }
  casePart(white, 0, 1.74, 0.01, 0.413, 0.36, 0.45, 0.161)
  casePart(vest, 0, 1.26, 0.174, 0.395, 0.38, 0.297).rotation.x = -0.24
  casePart(white, 0, 1.09, 0.286, 0.39, 0.047, 0.134)
  const label = canvasMap(384, 128, (c) => {
    c.fillStyle = '#102649'
    c.fillRect(0, 0, 384, 128)
    c.fillStyle = 'white'
    c.textAlign = 'center'
    c.font = '800 106px "Barlow Condensed"'
    c.fillText('POLICE', 192, 103)
  })
  const badge = new T.Mesh(new T.PlaneGeometry(0.4, 0.14), new T.MeshBasicMaterial({ map: label }))
  badge.position.set(0, 1.3, 0.345)
  badge.rotation.x = -0.24
  bike.add(badge)
  const beacons = [-1, 1].map((side) => {
    const x = side * 0.315
    casePart(white, x, 0.725, 0.598, 0.245, 0.406, 0.69)
    casePart(navy, x, 0.752, 0.6, 0.25, 0.108, 0.704)
    const tint = side < 0 ? 0xff1620 : 0x126cff
    const lamp = casePart(new T.MeshBasicMaterial({ color: tint }), x, 0.987, 0.76, 0.21, 0.123, 0.21)
    glow(lamp, 0, 0, 0.135, tint, 1.55, 1.55, 1.9)
    glow(lamp, 0, 0, -0.135, tint, 1.55, 1.55, 1.9)
    return lamp
  })
  const backup = bike.clone()
  backup.name = 'island-backup'
  scene.add(backup)
  // A close pursuer between the bumper and the chase camera would obscure the driver.
  // Keep it in the rear cameras and overhead view, with its full physics still active.
  for (const model of [bike, backup]) model.traverse((part) => part.layers.set(1))
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  return () => {
    const live = game.mode === 'driving'
    for (const [i, model] of [bike, backup].entries()) {
      const rider = game.patrol.bikes[i]
      model.visible = !!rider && !!game.chase
      if (!model.visible) continue
      if (game.world) {
        model.position.set(rider.x, rider.height, rider.z)
        model.rotation.set(rider.pitch, rider.yaw, 0, 'YXZ')
      } else roadView.place(model, -game.distance - rider.z, rider.x, 0, rider.yaw)
    }
    if (game.chase && live) {
      const age = chaseSeconds - game.chase
      const steady = reduced.matches || !prefs.flashes
      beacons.forEach((lamp, i) => {
        const on = steady || Math.floor(age * 4) % 2 === i
        lamp.material.color.setHex(i ? 0x126cff : 0xff1620).multiplyScalar(on ? 1.7 : 0.09)
        lamp.children.forEach((halo) => (halo.visible = on))
      })
    } else if (game.mode !== 'paused') bike.visible = false
  }
}
