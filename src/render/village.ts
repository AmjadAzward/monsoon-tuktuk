import * as T from 'three/webgpu'
import { kit, house, placeLocal } from './local'
import { crossings, patches } from '../game/countryside'
import type { World } from '../game/world'

export function village(scene: T.Scene) {
  const { box, ball, done } = kit()
  box(0x81914b, 0, -0.39, 261, 264, 0.65, 112)
  for (const x of [-100, 100]) {
    box(0xbb8957, x, 0, 257, 15, 0.04, 99)
    for (let z = 216; z <= 288; z += 12) {
      ball(0x694837, x + 8, 0.3, z, 0.34, 0.36, 0.42)
      box(0x62402a, x - 8, 0.68, z, 0.18, 1.36, 0.18)
    }
    placeLocal(scene, house(x > 0 ? 1 : 2), x * 1.18, 258, x > 0 ? -Math.PI / 2 : Math.PI / 2)
  }
  box(0xb88451, 0, 0, 300, 214, 0.05, 15)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 3; j++) {
      const x = -75 + i * 30,
        z = 224 + j * 27
      box((i + j) % 3 ? 0xaac141 : 0x75a998, x, -0.01, z, 29, 0.08, 25)
      for (let n = -12; n <= 12; n += 3)
        box((i + j) % 3 ? 0x749d2f : 0x95bd52, x + n, 0.17, z, 0.67, 0.3, 24)
    }
  for (let i = 0; i < 350; i++) {
    const s = Math.sin(35 * i) * 6
    const t = ((i * 17) % 185) - 92
    const x = i % 3 === 0 ? t : i % 3 === 1 ? 100 + s : -100 + s
    box(
      i % 2 ? 0x997349 : 0xd7ae74,
      x,
      0.035,
      i % 3 === 0 ? 300 + s : 210 + ((i * 13) % 83),
      0.19,
      0.03,
      0.13,
    )
  }
  for (const a of crossings)
    if (a.name === 'Pedestrian')
      for (let n = -7; n <= 7; n++) box(0xfff3d7, a.x + n, 0.05, a.z, 0.57, 0.04, 3.1)
  scene.add(done())
  const pools = patches.map((p) => {
    const mud = p.z > 208
    const m = new T.Mesh(
      new T.CircleGeometry(1, 22),
      new T.MeshStandardMaterial({ color: mud ? 0x774226 : 0x7197aa, roughness: 0.12, metalness: 0.3 }),
    )
    m.rotation.x = -Math.PI / 2
    m.position.set(p.x, 0.065, p.z)
    scene.add(m)
    return { m, mud }
  })
  const animals = crossings.map((a) => {
    if (a.name === 'Pedestrian') return
    const elephant = a.name === 'Elephant',
      monkey = a.name === 'Monkey',
      cow = a.name === 'Cattle'
    const shade = elephant ? 0x827e79 : monkey ? 0x975833 : cow ? 0xd59454 : 0x403d37
    const { ball, box, done } = kit()
    ball(shade, 0, 1.03, 0, 0.91, 0.53, 0.48)
    ball(shade, 0.86, 1.25, 0, 0.43, 0.44, 0.39)
    for (const s of [-1, 1]) {
      ball(0x251509, 1.15, 1.35, s * 0.24, 0.06, 0.06, 0.06)
      ball(shade, 0.72, 1.32, s * 0.4, 0.24, elephant ? 0.45 : 0.16, 0.15)
      if (!elephant && !monkey) box(0xffdfa5, 0.88, 1.64, s * 0.31, 0.11, 0.37, 0.11)
      if (cow) ball(0xfff2cd, -0.32, 1.14, s * 0.4, 0.32, 0.29, 0.09)
    }
    if (elephant) {
      ball(shade, 1.18, 0.82, 0, 0.15, 0.62, 0.16)
      ball(shade, 1.29, 0.31, 0, 0.22, 0.12, 0.13)
    }
    if (monkey) ball(shade, -0.85, 1.51, 0, 0.1, 0.61, 0.09)
    const body = done()
    body.scale.setScalar(elephant ? 1.75 : monkey ? 0.36 : 1)
    const legs = Array.from({ length: 4 }, (_, i) => {
      const leg = new T.Mesh(
        new T.BoxGeometry(0.22, 0.8, 0.21),
        new T.MeshStandardMaterial({ color: shade }),
      )
      leg.position.set(i < 2 ? -0.54 : 0.54, 0.42, i % 2 ? 0.24 : -0.24)
      body.add(leg)
      return leg
    })
    scene.add(body)
    return { body, legs }
  })
  return (w: World) => {
    for (const { m, mud } of pools) {
      m.visible = mud || w.wet > 0.05
      m.scale.set(3, 4, 1).multiplyScalar(mud ? 1 : Math.sqrt(w.wet))
    }
    animals.forEach((a, i) => {
      if (!a) return
      const p = w.walkers[i]
      a.body.visible = w.range(p) < 110
      a.body.position.set(p.x, 0.03, p.z)
      a.body.rotation.y = p.yaw
      a.legs.forEach(
        (leg, n) => (leg.rotation.z = Math.sin(w.time * 5) * 0.35 * (n === 1 || n === 2 ? 1 : -1)),
      )
    })
  }
}
