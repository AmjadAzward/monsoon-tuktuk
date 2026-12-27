import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Drive } from '../game/drive'
import { chaseSeconds } from '../game/lights'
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
  scene.add(backup)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let side = 1
  let zoom = 0
  return (dt: number) => {
    backup.visible = game.wanted >= 2 && game.chase > 0
    if (backup.visible) {
      backup.position.set(
        T.MathUtils.clamp(game.x - side * 1.85, -4.42, 4.42),
        0,
        game.spec.length + 2.85 - game.capture,
      )
      backup.rotation.copy(bike.rotation)
    }
    const live = game.mode === 'driving'
    if (game.mode === 'home' || (game.elapsed < 1 && !game.chase)) zoom = 0
    if (live) zoom = T.MathUtils.damp(zoom, game.chase ? 1 : 0, 4, dt)
    if (game.chase && live) {
      const age = chaseSeconds - game.chase
      if (!bike.visible) {
        side = game.x > 0 ? -1 : 1
        bike.position.x = game.x + side * 1.5
        bike.position.z = game.spec.length + 7
      }
      bike.visible = true
      if (game.lane) side = -game.lane
      // Trail the rider in the gap between lanes, then lean into each turn.
      const target = game.x + side * (prefs.cockpit ? 1.1 : 1.55)
      const offset = target - bike.position.x
      bike.position.x += T.MathUtils.clamp(offset * 4, -8, 8) * dt
      // Close alongside the driver as the arrest meter fills.
      const retreat = Math.max(0, 1.4 - game.chase) ** 2 * 3
      const tail = T.MathUtils.lerp(
        1.68 + 0.29 * Math.sin(age * 2) + retreat,
        -game.spec.length,
        game.capture,
      )
      bike.position.z = T.MathUtils.damp(bike.position.z, game.spec.length + tail, 4, dt)
      bike.rotation.z = T.MathUtils.clamp(-offset * 0.18, -0.26, 0.26)
      bike.rotation.y = bike.rotation.z * 0.6
      const steady = reduced.matches || !prefs.flashes
      beacons.forEach((lamp, i) => {
        const on = steady || Math.floor(age * 4) % 2 === i
        lamp.material.color.setHex(i ? 0x126cff : 0xff1620).multiplyScalar(on ? 1.7 : 0.09)
        lamp.children.forEach((halo) => (halo.visible = on))
      })
    } else if (game.mode !== 'paused') bike.visible = false
    return zoom
  }
}
