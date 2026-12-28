import { dressTraffic } from './local-vehicles'
import { lights, color } from '../game/junctions'
import { village } from './village'
import { prefs } from '../ui/settings'
import { monsoon } from './weather'
import { kit, board, cart, house, shrine, placeLocal } from './local'
import * as T from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { roads, shops, places, type World } from '../game/world'
import { pass, stops, surface } from '../game/island-routes'
import type { Kind } from '../game/drive'
export function island(env: T.Texture | null, templates: Record<Kind, T.Group>) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(60, 1, 0.1, 650)
  scene.background = new T.Color(0xb9e7ff)
  scene.fog = new T.FogExp2(0xffedd0, 0.007)
  scene.environment = env
  scene.environmentIntensity = 0.22
  const sun = new T.DirectionalLight(0xffe7bb, 2.6)
  sun.position.set(5, 9, -4)
  scene.add(sun, new T.HemisphereLight(0xc7edff, 0x866854, 1.6))
  const batch = new Map<number, T.BufferGeometry[]>()
  const cube = new T.BoxGeometry(),
    round = new T.SphereGeometry(1, 12, 10)
  function shape(
    c: number,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
    geo: T.BufferGeometry = cube,
    angle = 0,
  ) {
    const g = geo.clone().scale(a, b, d).rotateZ(angle).translate(x, y, z)
    if (!batch.has(c)) batch.set(c, [])
    batch.get(c)!.push(g)
  }
  const white = 0xffedce,
    dark = 0x283f4e,
    gold = 0xffac25,
    red = 0xb53235
  shape(0x21979f, 0, -1, 0, 1300, 1, 1300)
  shape(0x748c50, 0, -0.35, 0, 424, 0.6, 424)
  for (const i of roads) {
    shape(dark, i, -0.05, 0, 16, 0.12, 416)
    shape(dark, 0, -0.05, i, 416, 0.13, 16)
    for (let j = -190; j < 200; j += 10)
      if (j % 100) {
        shape(white, i, 0.025, j, 0.16, 0.02, 4)
        shape(white, j, 0.025, i, 4, 0.02, 0.16)
        for (const sign of [-1, 1]) {
          const x = i + 10 * sign
          if (
            Math.abs(x) > 208 ||
            Math.abs(j + 50) < 5 ||
            shops.some((s) => Math.hypot(s.x - x, s.z - j) < 10)
          )
            continue
          if (j % 30 === 0) {
            shape(0x815339, x, 2, j, 0.44, 4, 0.44)
            shape(0x216953, x, 5, j, 2, 2.8, 2, round)
          }
        }
      }
  }
  for (const x of [-50, 50]) {
    shape(0x4c7779, x, 0, 150, 5, 0.03, 100)
    for (const z of [110, 190]) label('Bike + Tuk', x, 4, z)
  }
  for (let x = -150; x <= 150; x += 100)
    for (let z = -150; z <= 150; z += 100) {
      if (places.some((p) => Math.hypot(p.x - x, p.z - z) < 45) || z === -50) continue
      for (let k = 0; k < 4; k++) {
        const a = x + (k % 2 ? 24 : -24),
          b = z + (k < 2 ? 24 : -24),
          h = 6 + (Math.abs(a * 7 + b) % 15)
        if (k === 0 && z === 150) {
          placeLocal(scene, house(Math.abs(x) % 3), a, b - 9, Math.PI)
          placeLocal(scene, house(1), a + 13, b - 9, Math.PI)
          continue
        }
        if (k === 1 && z === -150) {
          placeLocal(scene, shrine((x + 150) / 100), a, b + 10, Math.PI / 2)
          continue
        }
        // Leave room for the stalls and courtyards along these blocks.
        if (
          stops.some((p) => Math.abs(p.x - a) < 37 && Math.abs(p.z - b) < 24) ||
          (Math.abs(a + 113) < 16 && Math.abs(b - 25) < 26)
        )
          continue
        shape([0xe59758, 0x519788, 0xefca94, 0xc56750][k], a, h / 2, b, 31, h, 31)
        for (let y = 3; y < h; y += 4) shape(dark, a, y, b, 31.1, 1.4, 31.1)
        shape(white, a, h, b, 33, 0.6, 33)
      }
    }
  placeLocal(scene, shrine(3), -42, -38, -0.16)
  // Tower petals, rock terraces, viaduct and coastal ramparts.
  shape(0x47a591, 38, 36, 42, 2, 72, 2)
  shape(0xe93488, 38, 74, 42, 10, 8, 10, round)
  for (let i = 0; i < 8; i++)
    shape(
      0xff77a1,
      38 + 8 * Math.sin((i * Math.PI) / 4),
      76,
      42 + 8 * Math.cos((i * Math.PI) / 4),
      3,
      8,
      3,
      round,
    )
  shape(white, 38, 90, 42, 0.65, 35, 0.65)
  for (let i = 0; i < 7; i++)
    shape(i === 6 ? 0x669444 : 0xa55332, 148, i * 6, -148, 32 - i * 2, 9, 29 - i, round)
  for (let i = 0; i < 36; i++) shape(0xc68b5b, 148, i, -110 - i * 0.66, 5, 1.2, 1)
  shape(0xb99571, -150, 14, -50, 81, 3, 6)
  for (let i = 0; i < 10; i++) {
    const x = -190.5 + 9 * i
    shape(0xb99571, x, 7, -50, 2, 14, 6)
    if (i < 9)
      shape(0xb99571, x + 4.5, 9, -50, 4.5, 4.5, 3, new T.TorusGeometry(0.98, 0.15, 6, 16, Math.PI))
  }
  shape(0xb89c75, -145, 4, 149, 69, 8, 60)
  for (let i = 0; i < 14; i++) shape(0xd4b485, -178 + 5 * i, 9, 119, 3, 2, 3)
  shape(white, -123, 21, 133, 4, 28, 4, new T.CylinderGeometry(0.65, 1, 1, 16))
  shape(dark, -123, 35, 133, 8, 3, 8)
  shape(red, -123, 38, 133, 6, 3, 6, new T.ConeGeometry(1, 1, 12))
  function label(name: string, x: number, y: number, z: number) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 96
    const c = canvas.getContext('2d')!
    c.fillStyle = '#09323b'
    c.fillRect(0, 0, 512, 96)
    c.fillStyle = '#fff1b7'
    c.font = '700 52px IslandSinhala,IslandTamil,sans-serif'
    c.textAlign = 'center'
    c.fillText(name, 256, 66, 490)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const s = new T.Sprite(new T.SpriteMaterial({ map }))
    s.scale.set(16, 3, 1)
    s.position.set(x, y, z)
    scene.add(s)
  }
  places.forEach((p, i) => label(p.name, p.x, [56, 18, 45, 15][i], p.z))
  for (const s of shops) {
    shape(gold, s.x, 1.8, s.z, 4, 3.6, 9)
    shape(red, s.x, 4, s.z, 6, 0.6, 11)
    shape(dark, s.x, 2, s.z, 4.1, 1.6, 7)
    label(s.name, s.x, 6, s.z)
  }
  for (const z of [-51, -49]) shape(0x999999, 0, 0.07, z, 420, 0.1, 0.18)
  function moving(
    c: number,
    parent: T.Object3D,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    d: number,
  ) {
    const m = new T.Mesh(cube, new T.MeshStandardMaterial({ color: c }))
    m.position.set(x, y, z)
    m.scale.set(a, b, d)
    parent.add(m)
    return m
  }
  const signals: Array<(time: number) => void> = []
  for (const center of [...lights, { x: 100, z: 0 }]) {
    for (const side of [-1, 1])
      for (const vertical of [true, false]) {
        const x = center.x + side * (vertical ? -8.3 : 10),
          z = center.z + side * (vertical ? 10 : 8.3)
        shape(
          white,
          center.x + side * (vertical ? -3.8 : 11),
          0.05,
          center.z + side * (vertical ? 11 : 3.8),
          vertical ? 7 : 0.38,
          0.03,
          vertical ? 0.38 : 7,
        )
        shape(dark, x, 1.9, z, 0.15, 3.8, 0.15)
        if (center.x === 100 && center.z === 0) {
          const sign = kit()
          sign.sign(board(['GIVE WAY'], '#ac2622'), 0, 3.6, 0, 2.7, 0.9)
          placeLocal(
            scene,
            sign.done(),
            x,
            z,
            vertical ? (side === 1 ? 0 : Math.PI) : (side * Math.PI) / 2,
          )
          continue
        }
        shape(0x101a25, x, 3.8, z, vertical ? 0.94 : 0.5, 2.4, vertical ? 0.5 : 0.94)
        const lamp = moving(
          red,
          scene,
          x + (vertical ? 0 : 0.29 * side),
          4,
          z + (vertical ? 0.29 * side : 0),
          vertical ? 0.65 : 0.1,
          0.58,
          vertical ? 0.1 : 0.65,
        )
        signals.push((time) => {
          const c = color(time, vertical)
          lamp.position.y = c === 'red' ? 4.51 : c === 'amber' ? 3.8 : 3.09
          lamp.material.emissive.setHex(c === 'red' ? 0xff1611 : c === 'amber' ? gold : 0x00ff66)
          lamp.material.color.setHex(0)
        })
      }
  }
  const marker = new T.Group()
  const ring = new T.Mesh(
    new T.RingGeometry(5.6, 6, 48),
    new T.MeshBasicMaterial({ color: gold, side: T.DoubleSide }),
  )
  ring.rotation.x = -Math.PI / 2
  marker.add(ring)
  scene.add(marker)
  const rider = new T.Group()
  marker.add(rider)
  moving(0x165194, rider, 0, 0.48, 0, 0.38, 0.96, 0.32)
  moving(gold, rider, 0, 1.18, 0, 0.55, 0.68, 0.36)
  moving(0xad6537, rider, 0, 1.72, 0, 0.36, 0.38, 0.36)
  // The two verges share the same cross sections as the cliff and asphalt.
  function ribbon(from: number, to: number, y1: number, y2: number, color: number) {
    const coords: number[] = [],
      indices: number[] = []
    pass.forEach((p, i) => {
      const a = pass[Math.max(0, i - 1)],
        b = pass[Math.min(pass.length - 1, i + 1)]
      const n = Math.hypot(b.x - a.x, b.z - a.z),
        nx = (b.z - a.z) / n,
        nz = (a.x - b.x) / n
      coords.push(p.x + from * nx, p.y + y1, p.z + from * nz, p.x + to * nx, p.y + y2, p.z + to * nz)
      const j = 2 * i
      if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
      if (from === -7 && i % 3 === 1)
        for (const side of [-1, 1]) {
          shape(white, p.x + nx * 7 * side, p.y + 0.5, p.z + nz * 7 * side, 0.32, 1, 0.32)
          shape(gold, p.x + nx * 7 * side, p.y + 1, p.z + nz * 7 * side, 0.35, 0.24, 0.35)
        }
    })
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    scene.add(new T.Mesh(geo, new T.MeshStandardMaterial({ color, side: T.DoubleSide })))
  }
  ribbon(-7, 7, 0.03, 0.03, dark)
  ribbon(-0.09, 0.09, 0.065, 0.065, white)
  for (const side of [-1, 1]) {
    ribbon(side * 7, side * 10, 0, -0.3, 0x558547)
    ribbon(side * 10, side * 17, -0.3, -49, 0x795647)
  }
  shape(0x62834b, 305, 19, -13, 25, 21, 8, round)
  label('Nuwara Eliya', 300, 49, 0)
  label('Hill road →', 212, 6, 100)
  shape(0x658942, 302, 19, -42, 28, 21, 30, round)
  shape(0x718c45, 267, 13, 75, 37, 14, 14, round)
  const falls = new T.Group()
  scene.add(falls)
  for (let i = 0; i < 9; i++) {
    shape(i % 2 ? 0x5acada : 0xbcefff, 280 + i, 18, -13, 1.1, 37, 2)
    moving(white, falls, 280 + i, 10, -11.9, 0.65, 3, 0.3)
  }
  // Roadside markets, fishing boats, hill cottages and a temple courtyard.
  function stall(x: number, z: number, color: number) {
    shape(0x864728, x, 0.55, z, 3, 1.1, 2)
    for (const dx of [-1.4, 1.4]) shape(dark, x + dx, 1.6, z, 0.12, 3, 0.12)
    for (let i = 0; i < 8; i++) shape(i % 2 ? white : color, x - 1.75 + 0.5 * i, 3, z, 0.5, 0.32, 3)
    for (let i = 0; i < 6; i++)
      shape(i % 2 ? gold : 0x85ba43, x - 1.25 + i * 0.5, 1.25, z, 0.26, 0.25, 0.31, round)
    shape(0x258280, x, 1, z + 1.4, 0.48, 1.6, 0.45)
    shape(0x975532, x, 2, z + 1.4, 0.24, 0.29, 0.24, round)
  }
  for (const [i, p] of stops.entries()) {
    if (i === 9) continue
    const dx = p.z === 300 ? 0 : p.x === 200 ? -12 : 12
    label(p.name, p.x + dx, 5, p.z + (dx ? 0 : 11))
    placeLocal(scene, cart(i), p.x + dx, p.z + (dx ? 0 : 11), dx > 0 ? -0.95 : 0.95, 1.28)
  }
  label('තේ කඩය · தேநீர்', 12, 5, 137)
  placeLocal(scene, cart(2), 12, 137, -0.95, 1.2)
  for (let i = 0; i < 5; i++) {
    if (i % 2 === 0) stall(-113, 15 + i * 5, red)
    else placeLocal(scene, cart(i + 3), -112, 15 + i * 5, 1.14, 1.3)
    shape(0xb74832, -218 - i * 6, 0, 20 + i * 7, 2.8, 1, 6, round)
    shape(white, -218 - i * 6, 3, 20 + i * 7, 0.12, 7, 0.12)
    shape(i % 2 ? gold : red, 215 + i * 3, 0, 65 + i * 6, 0.7, 0.4, 3.6, round)
  }
  label('மீன் சந்தை', -113, 6, 25)
  shape(white, 20, 3, -128, 10, 8, 10, round)
  shape(gold, 20, 13, -128, 2, 11, 2, new T.ConeGeometry(1, 1, 12))
  for (let i = 0; i < 6; i++)
    shape(i % 2 ? gold : 0xc26d31, -118, 2 + 2 * i, -175, 16 - i * 2, 2, 11 - i)
  for (let i = 0; i < 3; i++) {
    shape(white, 285 + i * 14, 42, -10, 8, 5, 5)
    shape(red, 285 + i * 14, 46, -10, 7, 4, 5, new T.ConeGeometry(1, 1, 4))
  }
  for (let i = 0; i < 5; i++) {
    const x = 14 + i * 5
    shape(0x735239, x, 3, 158, 0.36, 6, 0.36)
    for (const sign of [-1, 1]) shape(0x187652, x + sign * 1.4, 6, 158, 2, 0.5, 1.4, round, sign * 0.31)
  }
  shape(0xdeb772, 26, 0.12, 150, 32, 0.38, 28)
  shape(0xdeb772, 190, 0.12, 49, 15, 0.38, 54)

  // Keep pedestrians on the pavement, with the station crowd tied to train arrivals.
  shape(dark, 100, 0.02, 0, 11, 0.02, 11, new T.CylinderGeometry(1, 1, 1, 40))
  shape(white, 100, 0.23, 0, 3, 0.46, 3, new T.CylinderGeometry(1, 1, 1, 32))
  shape(0x489354, 100, 0.55, 0, 2.8, 0.6, 2.8, new T.CylinderGeometry(1, 1, 1, 32))
  shape(0x6c5037, 100, 2, 0, 0.4, 4, 0.4)
  shape(0x1c7651, 100, 4, 0, 2.6, 2, 2.6, round)
  for (let i = 0; i < 16; i++) {
    const t = (i * Math.PI) / 8
    shape(gold, 100 + 4 * Math.cos(t), 0.07, 4 * Math.sin(t), 0.28, 0.05, 0.28)
  }
  label('School', -114, 6, 65)
  shape(white, -119, 3, 62, 12, 6, 27)
  shape(red, -119, 6, 62, 14, 1, 29)
  for (let i = 0; i < 7; i++) shape(dark, -112.9, 3, 52 + i * 3, 0.1, 2, 2)
  label('Station', -173, 6, -59)
  shape(white, -166, 0.4, -56, 39, 0.8, 5)
  shape(0x387784, -166, 4.5, -56, 39, 0.4, 5)
  for (let i = 0; i < 5; i++) shape(dark, -184 + i * 9, 2, -58, 0.2, 4, 0.2)
  for (let i = 0; i < 20; i++)
    shape([red, gold, white][i % 3], -37 + i * 4, 5, -110, 0.75, 1.2, 0.75, round)
  const rural = village(scene)
  const shower = new T.Group()
  scene.add(shower)
  const rain = monsoon(shower)
  const stormSky = new T.Color(0x819bad)
  const people = new T.InstancedMesh(cube, new T.MeshStandardMaterial(), 64 * 7)
  people.frustumCulled = false
  scene.add(people)
  const temp = new T.Object3D(),
    tint = new T.Color()
  function crowd(w: World) {
    let count = 0
    function person(x: number, z: number, y: number, color: number, phase: number, talk = false) {
      const stride = 0.16 * Math.sin(phase)
      function part(c: number, a: number, b: number, d: number, sx: number, sy: number, sz: number) {
        temp.position.set(x + a, y + b, z + d)
        temp.scale.set(sx, sy, sz)
        temp.updateMatrix()
        people.setMatrixAt(count, temp.matrix)
        people.setColorAt(count++, tint.setHex(c))
      }
      part(dark, -0.12, 0.36, stride, 0.17, 0.72, 0.19)
      part(dark, 0.12, 0.36, -stride, 0.17, 0.72, 0.19)
      for (const s of [-1, 1])
        part(
          color,
          s * 0.34,
          talk ? 1.28 + stride * s : 1.04,
          talk ? 0.27 : s * stride,
          0.14,
          talk ? 0.23 : 0.58,
          talk ? 0.57 : 0.16,
        )
      if (talk) part(gold, 0.39, 0.88, 0, 0.31, 0.36, 0.24)
      part(color, 0, 1.06, 0, 0.54, 0.75, 0.38)
      part(0x9e613b, 0, 1.62, 0, 0.32, 0.39, 0.34)
    }
    for (let i = 0; i < 12; i++) {
      if (i < w.traffic.waiting) person(-109, 58 + i * 0.82, 0, white, i)
      if (w.school) person(-110 - (i % 2), 47 + ((i * 2 + w.time * 0.9) % 32), 0, white, w.time * 6 + i)
      if (w.festival)
        person(
          -38 + ((i * 5 + w.time * 1.7) % 75),
          -110 - (i % 2),
          0,
          [gold, red, white][i % 3],
          w.time * 7 + i,
        )
      if (w.gate || i < 3)
        person(-182 + i * 2.8, -56 + Math.sin(w.time + i), 0.8, i % 2 ? gold : 0x4488b8, w.time * 3 + i)
    }
    for (const a of w.walkers) if (a.name === 'Pedestrian') person(a.x, a.z, 0, gold, w.time * 7)
    for (const i of [0, 1, 2]) {
      const phase = (w.time + 5 * i) % 16
      const pause = phase >= 4 && phase < 12
      const z = 15 + 10 * i - Math.max(0, 4 - phase, phase - 12) - 1.7
      person(-113, z, 0, [red, gold, white][i], w.time * (pause ? 3 : 6), pause)
      person(-112.5, 16.8 + 10 * i, 0, 0x20a491, w.time * 3 + Math.PI, true)
    }
    person(10, 125 + Math.abs((w.time % 18) - 9), 0, red, w.time * 6)
    people.count = count
    people.instanceMatrix.needsUpdate = true
    if (people.instanceColor) people.instanceColor.needsUpdate = true
  }
  const motors = new Map<number, T.Group>()
  function traffic(w: World) {
    for (const v of w.traffic.cars) {
      let model = motors.get(v.id)
      if (w.range(v) > 115) {
        if (model) model.visible = false
        continue
      }
      if (!model) {
        model = templates[v.kind].clone()
        motors.set(v.id, model)
        scene.add(model)
        for (const m of model.children)
          if (m instanceof T.Mesh && m.material.name === 'Lacquer') {
            m.material = m.material.clone()
            m.material.color.setHex([red, 0x089981, white, gold, 0x324268][v.id % 5])
          }
        if (v.rescue) {
          const fire = v.kind === 'Lorry',
            h = fire ? 3 : 2.25
          const { box, sign, done } = kit()
          if (fire) {
            box(red, 0, 1.88, 0.83, 2 * v.width, 2.08, 2 * v.half - 1.6)
            for (const side of [-1, 1]) box(white, 0.42 * side, h, 0, 0.1, 0.1, 4.6)
            for (let i = -2; i <= 2; i += 0.4) box(white, 0, h, i, 0.86, 0.09, 0.09)
          } else {
            box(white, 0, 1.4, 0.35, 2 * v.width, 1.55, 2 * v.half - 0.64)
            for (const side of [-1, 1]) {
              box(red, side * v.width, 1.52, 0.65, 0.05, 0.8, 0.26)
              box(red, side * v.width, 1.52, 0.65, 0.05, 0.26, 0.8)
            }
          }
          sign(board([v.rescue.toUpperCase()], '#ba1724', '#ffffff'), 0, 1.47, v.half + 0.08, 1.76, 0.51)
          box(dark, 0, h, -0.9, 1.58, 0.15, 0.36)
          model.add(done())
          for (const side of [-1, 1]) {
            const beacon = moving(
              side === 1 ? 0xff1020 : 0x105aff,
              model,
              0.38 * side,
              h + 0.18,
              -0.9,
              0.72,
              0.22,
              0.34,
            )
            beacon.material.emissive.copy(beacon.material.color)
            beacon.userData.beacon = side
          }
        } else dressTraffic(model, v.kind, v.id)
        for (const side of [-1, 1]) {
          const lamp = moving(gold, model, side * v.width * 0.8, 0.82, v.half + 0.09, 0.19, 0.13, 0.09)
          lamp.userData.side = side
          const brake = moving(red, model, side * v.width * 0.6, 0.68, v.half + 0.09, 0.24, 0.13, 0.09)
          brake.userData.brake = true
        }
      }
      model.visible = true
      model.position.set(v.x, surface(v.x, v.z) ?? 0, v.z)
      model.rotation.y = v.yaw
      for (const m of model.children) {
        if (m.userData.beacon)
          m.visible = !prefs.flashes || m.userData.beacon === (w.time % 0.6 < 0.3 ? 1 : -1)
        if (m.userData.side) m.visible = m.userData.side === v.signal && w.time % 0.54 < 0.27
        if (m.userData.brake) m.visible = v.braking
      }
    }
  }

  const train = new T.Group()
  scene.add(train)
  for (let i = -2; i <= 2; i++) {
    moving(red, train, i * 10, 2, 0, 9.8, 4, 3.5)
    moving(dark, train, i * 10, 2.7, 0, 9, 1.3, 3.6)
    moving(white, train, i * 10, 4, 0, 10, 0.35, 3.7)
  }
  const gates: T.Group[] = []
  for (const x of roads)
    for (const z of [-56, -44]) {
      const arm = new T.Group()
      arm.position.set(x - 7, 1, z)
      scene.add(arm)
      gates.push(arm)
      moving(red, arm, 7, 0, 0, 14, 0.26, 0.24)
      for (let i = 1; i < 14; i += 2) moving(white, arm, i, 0, 0, 1, 0.27, 0.25)
      shape(dark, x - 7, 0.6, z, 0.45, 1.2, 0.45)
    }
  const hazards = Array.from({ length: 4 }, () => new T.Group())
  scene.add(...hazards)
  moving(0x3994b8, hazards[0], 0, 0.07, 0, 9, 0.1, 9)
  for (let i = -3; i <= 3; i += 2) moving(gold, hazards[1], i, 0.7, 0, 0.8, 1.4, 0.8)
  moving(0x633613, hazards[2], 0, 0.5, 0, 8, 1, 1)
  moving(0x317947, hazards[2], 3, 1, 0, 3, 2, 3)
  for (const i of [-1, 1])
    moving(i === 1 ? red : white, hazards[3], i * 1.6, 0.8, 0, 2, 1.6, 4).rotation.y = i * 0.6
  for (const [color, parts] of batch)
    scene.add(new T.Mesh(mergeGeometries(parts), new T.MeshStandardMaterial({ color })))
  batch.clear()
  let chaseView = 0,
    renderTime = 0
  return (w: World, player: T.Object3D, aspect: number, high: boolean, renderer: T.WebGPURenderer) => {
    rural(w)
    shower.position.set(w.x, w.height + 0.06, w.z)
    shower.rotation.y = w.yaw
    rain.clock.value = w.time
    rain.density(0.65 * w.wet)
    rain.speed.value = Math.abs(w.velocity) * (w.flood ? 3 : w.wet * (w.patch ? 2.5 : 1))
    const fog = scene.fog as T.FogExp2
    fog.density = 0.007 + w.wet * 0.009 + w.height * 0.00014
    fog.color.setHex(0xffedd0).lerp(stormSky, w.wet)
    ;(scene.background as T.Color).setHex(0xb9e7ff).lerp(stormSky, w.wet)
    sun.intensity = 2.6 - w.wet * 1.6
    hazards[0].scale.setScalar(1 + w.wet * 0.5)
    for (const signal of signals) signal(w.time)
    crowd(w)
    traffic(w)
    falls.children.forEach((m, i) => (m.position.y = 36 - ((i * 13 + w.time * 18) % 35)))
    marker.visible = !!w.jobs || !!w.guide
    if (marker.visible) {
      const p = w.jobs?.target ?? w.guide!.target
      marker.position.set(p.x, 0.12 + (surface(p.x, p.z) ?? 0), p.z)
      rider.visible = p === w.jobs?.pickup
      rider.position.set(
        p.x % 100 === 0 && p.x <= 200 ? -6 : 0,
        0,
        p.x % 100 === 0 && p.x <= 200 ? 0 : -6,
      )
      ring.material.color.setHex(rider.visible ? gold : 0x15ff88)
    }
    gates.forEach((a) => (a.rotation.z = (1 - w.gate) * 1.56))
    train.position.set(w.train, 0, -50)
    train.visible = Math.abs(w.train) < 242
    hazards.forEach((h, i) => {
      h.visible = i === w.event
      h.position.set(w.site[0], 0, w.site[1])
    })
    const parent = player.parent!,
      visible = player.visible,
      pos = player.position.clone(),
      rot = player.rotation.clone()
    // Patrols have their own road poses, independent of the player's chassis.
    const patrols = ['island-patrol', 'island-backup'].map((name) => parent.getObjectByName(name))
    for (const rider of patrols) if (rider?.visible) scene.add(rider)
    scene.add(player)
    player.visible = true
    player.position.set(w.x, w.height, w.z)
    player.rotation.set(w.pitch, w.yaw, 0, 'YXZ')
    const dx = Math.sin(w.yaw),
      dz = Math.cos(w.yaw)
    cam.fov = 60 + Math.max(0, 1 - aspect) * 23
    cam.aspect = aspect
    cam.updateProjectionMatrix()
    if (w.time < renderTime) chaseView = 0
    const count = patrols.filter((p) => p?.visible).length
    chaseView = T.MathUtils.damp(
      chaseView,
      count ? 1 + (count - 1) * 0.55 : 0,
      6,
      Math.max(0, w.time - renderTime),
    )
    renderTime = w.time
    const pull = high ? 0 : chaseView,
      back = 7 + 4.5 * pull,
      focus = 4 - 4.3 * pull
    cam.position.set(
      w.x + dx * back,
      w.height + (high ? 26 : 4.5 + 4 * pull - back * Math.sin(w.pitch)),
      w.z + dz * back,
    )
    cam.lookAt(w.x - dx * focus, w.height + 0.75 + focus * Math.sin(w.pitch), w.z - dz * focus)
    renderer.render(scene, cam)
    for (const rider of patrols) if (rider?.visible) parent.add(rider)
    parent.add(player)
    player.visible = visible
    player.position.copy(pos)
    player.rotation.copy(rot)
  }
}
