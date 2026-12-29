import * as T from 'three/webgpu'
import { board } from './local'
import { canvasMap, glow } from './art'
import type { District } from '../game/route'

type Tools = {
  scene: T.Group
  put: (
    geometry: T.BufferGeometry,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    ry?: number,
  ) => void
  place: (name: string, x: number, z: number, angle: number, scale?: number) => void
  lightbox: (text: string, color: string, vertical: boolean) => T.Material
  shop: (side: number, z: number, style: number, bay: number, height: number) => void
  rng: () => number
}
const pi = Math.PI
const alloy = (color: number) => new T.MeshStandardMaterial({ color, roughness: 0.51, metalness: 0.23 })
const lit = (color: number, k = 2) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k) })
const iron = alloy(0x233141),
  stone = alloy(0xa49888),
  ivory = alloy(0xf7dbb8),
  teal = alloy(0x087a82),
  red = alloy(0xab382a),
  gold = alloy(0xe49325),
  glass = alloy(0x092037)
const leaves = [0x145648, 0x467341, 0x237264].map(alloy)
const neon = [0x51eaff, 0xffb252, 0xff397c, 0x9882ff, 0x99ffbf].map((c) => lit(c, 4))
const windows = neon.map((m, k) => {
  const map = canvasMap(192, 384, (c) => {
    c.fillStyle = '#0b1624'
    c.fillRect(0, 0, 192, 384)
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 8; j++) {
        c.fillStyle =
          (i * 31 + j * 9 + i * j * 7 + k) % 11 < 4
            ? ['#95d8f7', '#ffd59b', '#ffbebc', '#cbc0ff', '#93f2e7'][k]
            : '#233045'
        c.fillRect(j * 24 + 2, i * 16 + 1, 20, 11)
        c.fillStyle = '#060f1980'
        c.fillRect(j * 24 + 10, i * 16 + 1, 2, 11)
      }
  })
  return new T.MeshBasicMaterial({ map })
})
const foam = lit(0x75d3ec, 1.16)
const bush = new T.IcosahedronGeometry(1, 2)
const water = new T.MeshBasicMaterial({
  map: canvasMap(256, 512, (c) => {
    c.fillStyle = '#0a2636'
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 2900; i++) {
      c.fillStyle = i % 7 ? '#66adc02b' : '#a7e3e541'
      c.fillRect(Math.random() * 256, Math.random() * 512, Math.random() * 19 + 1, Math.random() * 2)
    }
  }),
})

// All static details are merged by material for each block in street.ts.
export function landmarks(
  district: District,
  n: number,
  { scene, put, place, lightbox, shop, rng }: Tools,
) {
  const mode = district.scene
  const tint = {
    rail: 1,
    city: 3,
    air: 0,
    port: 1,
    coast: 0,
    tea: 4,
    pass: 1,
    lake: 2,
    river: 0,
    market: 1,
  }[mode]
  const light = neon[tint]
  const sides = [-1, 1]
  function box(
    m: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle = 0,
  ) {
    put(new T.BoxGeometry(w, h, d, 1, 1, Math.ceil(d / 4)), m, x, y, z, angle)
  }
  function post(m: T.Material, x: number, y: number, z: number, r: number, h: number, top = r) {
    put(new T.CylinderGeometry(top, r, h, 12), m, x, y, z)
  }
  function beam(m: T.Material, r: number, a: number[], b: number[]) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b)
    const dir = end.clone().sub(start)
    const pole = new T.CylinderGeometry(r, r, dir.length(), 7)
    pole.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()))
    const mid = start.lerp(end, 0.5)
    put(pole, m, mid.x, mid.y, mid.z)
  }
  function tree(x: number, z: number, h: number) {
    post(iron, x, h * 0.38, z, 0.19, h * 0.76, 0.085)
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4
      put(
        new T.IcosahedronGeometry(1, 1).scale(1.5 + rng() * 0.62, 1.15 + rng(), 1.64),
        leaves[i % 3],
        x + Math.sin(a) * 1.08,
        h * (0.65 + i * 0.085),
        z + Math.cos(a) * 1.06,
      )
    }
  }
  function tower(x: number, z: number, w: number, h: number, d: number, k: number) {
    box(windows[k], x, h / 2, z, w, h, d)
    for (const s of sides) {
      box(iron, x + (s * w) / 2, h / 2, z + d / 2, 0.29, h, 0.28)
      box(neon[k], x + s * w * 0.501, h / 2, z + d / 2 + 0.13, 0.081, h, 0.095)
    }
    box(iron, x, h, z, w + 0.42, 0.47, d + 0.44)
    box(neon[k], x, h + 0.27, z, w + 0.49, 0.1, d + 0.46)
    box(iron, x, h + 1, z, w * 0.65, 2, d * 0.68)
  }
  function railing(s: number, m: T.Material) {
    for (let j = 0; j < 20; j++) box(iron, 6.67 * s, 0.5, 7 - j * 1.86, 0.085, 1, 0.087)
    box(m, 6.67 * s, 0.99, -11.6, 0.117, 0.048, 37.2)
    box(iron, 6.67 * s, 0.45, -11.6, 0.068, 0.074, 37.2)
  }
  function sea(s: number) {
    put(new T.PlaneGeometry(66, 37.2, 1, 12).rotateX(-pi / 2), water, s * 39.7, -0.2, -11.6)
    railing(s, stone)
    for (let j = 0; j < 3; j++) {
      const x = s * (15 + rng() * 23),
        z = 2 - j * 12
      put(new T.CylinderGeometry(1, 0.69, 0.76, 10).scale(1.3, 1, 3.6), iron, x, 0.17, z)
      box(ivory, x, 0.79, z + 1, 1.45, 0.92, 2.23)
      post(iron, x, 2.74, z, 0.054, 5.33)
      const sail = new T.PlaneGeometry(1, 1)
      const pos = sail.attributes.position
      pos.setXYZ(0, 0, 5, 0)
      pos.setXYZ(1, 0, 1, -2.91)
      pos.setXYZ(2, 0, 1, 0)
      pos.setXYZ(3, 0, 1, 0)
      if (s === -1) sail.rotateY(pi)
      sail.computeVertexNormals()
      put(sail, ivory, x, 0, z)
      glow(scene, x, 5.39, z, 0xffac51, 1.2, 1.2, 2)
    }
  }
  function station(s: number) {
    box(iron, s * 11, 0.21, -11.6, 7, 0.43, 37.2)
    box(stone, s * 10, 5.61, -11.6, 8, 0.28, 37.2)
    box(light, s * 6.11, 5.57, -11.6, 0.12, 0.167, 37.2)
    for (let i = 0; i < 6; i++) {
      const z = 4 - i * 6.2
      post(iron, s * 7.21, 2.8, z, 0.149, 5.6)
      beam(iron, 0.071, [s * 7.21, 3.71, z], [s * 7.21, 5.58, z - 2.81])
      box(light, s * 8, 5.425, z, 2.6, 0.051, 0.133)
      if (mode === 'rail' && i % 2) shop(s, z, n % 2, (n + i) % 3, 5.25)
      if (mode === 'air') {
        box(glass, s * 9.43, 2.86, z, 0.17, 5.53, 6.24)
        box(neon[0], s * 9.29, 3.94, z, 0.17, 0.09, 6.21)
        box(iron, s * 9.24, 2.86, z, 0.26, 5.53, 0.11)
      }
    }
  }
  // Warm platforms, blue seaside lights and low bollards in the highlands.
  for (const s of sides) {
    for (let j = 0; j < 3; j++) {
      const z = 4.2 - j * 12.4 - (s === 1 ? 2.5 : 0)
      if (mode === 'pass' || mode === 'tea') {
        post(iron, s * 5.81, 0.54, z, 0.091, 1.08)
        post(light, s * 5.81, 0.91, z, 0.098, 0.17)
        glow(scene, s * 5.81, 0.94, z, 0xffaf53, 1.49, 1.49, 1)
      } else if (mode !== 'rail') {
        const h = mode === 'lake' ? 3.45 : 5.6
        post(iron, s * 5.91, h * 0.5, z, 0.102, h, 0.055)
        beam(iron, 0.06, [s * 5.91, h - 0.39, z], [s * 4.58, h, z])
        box(light, s * 4.57, h, z, 0.82, 0.093, 0.26)
        glow(scene, s * 4.54, h - 0.04, z, tint === 1 ? 0xffac70 : 0x80dfff, 4.2, 3.5, 1.37)
      }
    }
  }
  if (mode === 'coast' || mode === 'river' || mode === 'lake') {
    sea(-1)
    if (mode === 'river') sea(1)
    else
      for (let i = 0; i < 5; i++) {
        const z = 3 - i * 7.44
        place('Palm', 7.44 + rng(), z, rng() * pi, 1 + rng() * 0.43)
        if (mode === 'coast') {
          tower(16, z, 9, 7 + rng() * 17, 6.6, (i + n) % 5)
          box(iron, 9, 2.4, z, 4, 0.19, 5.4)
          box(light, 7, 2.32, z, 0.11, 0.16, 5.4)
        } else if (n !== 1) tree(11, z, 7 + rng() * 3)
      }
    if (mode === 'coast' && n === 1) {
      post(ivory, -10, 7, -13, 1.82, 14, 0.93)
      for (let i = 0; i < 3; i++) post(red, -10, 3 + i * 4, -13, 1.73 - i * 0.25, 1.25)
      post(iron, -10, 14, -13, 1.62, 0.54)
      post(neon[1], -10, 15, -13, 1, 1.57)
      post(red, -10, 16.48, -13, 1.47, 1.38, 0.14)
      glow(scene, -10, 15, -13, 0xffd986, 14, 8, 2)
    }
    if (mode === 'lake') {
      for (let j = 0; j < 3; j++) {
        const z = 3 - j * 12.4
        for (const s of sides) post(red, s * 6.12, 3.45, z, 0.129, 6.9)
        box(red, 0, 6.78, z, 14, 0.28, 0.36)
        box(gold, 0, 7.13, z, 15, 0.34, 0.45)
        for (let k = -4; k <= 4; k++) {
          const y = 5.81 + 0.025 * k * k
          post(iron, k * 1.34, (y + 6.78) * 0.5, z, 0.017, 6.78 - y)
          put(
            new T.SphereGeometry(0.222, 10, 8).scale(1, 1.53, 1),
            k % 2 ? neon[1] : neon[2],
            k * 1.34,
            y,
            z,
          )
          post(gold, k * 1.34, y - 0.37, z, 0.116, 0.1)
        }
      }
    }
  } else if (mode === 'rail') {
    station(1)
    if (n === 0) {
      // Fort station canopy with a bilingual roof board and platform number.
      for (let i = 0; i < 7; i++) {
        const x = 6.2 + i * 1.16
        box(i % 2 ? ivory : red, x, 6.1, -5, 1.16, 0.47, 4.2)
        post(ivory, x, 7.35, -3.1, 0.068, 2.6)
      }
      box(iron, 9.69, 7.5, -3, 7.48, 2.28, 0.2)
      put(
        new T.PlaneGeometry(7.25, 2.1),
        board(['කොළඹ කොටුව', 'கொழும்பு கோட்டை  •  COLOMBO FORT'], '#173057'),
        9.69,
        7.5,
        -2.86,
      )
      put(new T.PlaneGeometry(0.95, 0.95), board(['01'], '#183046'), 6.6, 4.73, -2.82)
    }
    for (const x of [-12, -18]) {
      for (const s of sides) box(stone, x + s * 0.82, 0.19, -11.6, 0.107, 0.18, 37.2)
      for (let j = 0; j < 37; j++) box(iron, x, 0.08, 6.9 - j, 2.59, 0.14, 0.23)
    }
    for (const z of n === 1 ? [-20.9] : [-2.3, -20.9]) {
      box(red, -11.7, 1.44, z, 3.28, 2.11, 17.94)
      box(ivory, -11.7, 2.97, z, 3.24, 1.61, 17.9)
      box(iron, -11.7, 3.87, z, 3.31, 0.266, 17.99)
      box(iron, -11.7, 0.48, z, 2.24, 0.72, 16.4)
      for (let j = 0; j < 11; j++) {
        box(glass, -10.059, 2.98, z + 7.5 - j * 1.5, 0.059, 0.988, 1.22)
        box(j % 3 ? neon[1] : neon[0], -10.01, 3.37, z + 7.5 - j * 1.5, 0.051, 0.075, 1.13)
      }
      box(glass, -11.7, 2.951, z + 8.978, 2.72, 1, 0.058)
      for (const x of [-12.7, -10.7]) box(light, x, 1.21, z + 9, 0.41, 0.22, 0.14)
    }
    for (let i = 0; i < 3; i++) {
      const z = 2 - i * 12.4
      for (const s of sides) post(iron, s * 6, 4, z, 0.137, 8)
      box(iron, 0, 7.96, z, 13, 0.24, 0.33)
      box(light, 0, 7.81, z, 10, 0.055, 0.12)
      beam(iron, 0.105, [-6, 4.37, z], [-2.75, 7.95, z])
      beam(iron, 0.105, [6, 4.37, z], [2.75, 7.95, z])
    }
  } else if (mode === 'city') {
    for (const s of sides) {
      for (let j = 0; j < 4; j++) {
        const z = 2.35 - j * 9.3
        tower(s * (11.8 + rng() * 2), z, 8.35, 16 + rng() * 28, 8.96, (n + j + (s + 1)) % 5)
        for (let k = 0; k < 3; k++) box(iron, s * 7, 2.26, z + 3.1 - k * 3.1, 0.51, 4.52, 0.48)
        box(glass, s * 8, 4.58, z, 4, 0.24, 9.23)
        box(neon[(n + j) % 5], s * 6, 4.5, z, 0.152, 0.12, 9.21)
      }
    }
    if (n % 2 === 0) {
      box(glass, 0, 9, -15, 20, 3.2, 5.3)
      for (let i = -8; i <= 8; i++) box(iron, i, 9, -12.26, 0.074, 3.26, 0.19)
      for (const y of [7.39, 10.61]) box(light, 0, y, -12.25, 20, 0.102, 0.18)
    }
  } else if (mode === 'port') {
    const cargo = [teal, red, stone, gold, iron]
    for (const s of sides) {
      for (let j = 0; j < 6; j++) {
        const z = 3.9 - j * 6.2,
          x = s * (9.7 + rng() * 2.4)
        const count = 1 + Math.floor(rng() * 3)
        for (let i = 0; i < count; i++) {
          const y = 1.32 + i * 2.55,
            m = cargo[Math.floor(rng() * 5)]
          box(m, x, y, z, 2.57, 2.51, 6.06)
          for (let k = 0; k < 13; k++) box(m, x - s * 1.31, y, z + 2.8 - k * 0.457, 0.085, 2.43, 0.106)
          for (const e of sides) box(iron, x + e * 0.61, y, z + 3.06, 0.057, 2.36, 0.089)
        }
      }
      const x = s * 12,
        z = s * 7 - 11
      for (const dx of [-3, 3]) beam(gold, 0.33, [x + dx, 0, z], [x, 17, z])
      beam(gold, 0.28, [x, 15, z], [-x * 0.47, 16, z])
      beam(iron, 0.081, [x, 18, z], [-x * 0.46, 16.2, z])
      box(gold, x, 15, z, 4, 2, 2.3)
      glow(scene, x, 17, z, 0xff4213, 3, 3, 3)
    }
  } else if (mode === 'air') {
    for (const s of sides) {
      railing(s, iron)
      for (let j = 0; j < 10; j++) box(neon[0], s * 7, 0.16, 6 - j * 3.72, 0.142, 0.25, 0.14)
    }
    if (n === 0 || n === 3) station(1)
    if (n === 1) {
      post(stone, 12, 9, -18, 1.53, 18, 1.2)
      post(iron, 12, 18, -18, 2.4, 2, 4.3)
      post(glass, 12, 20, -18, 4.3, 2, 4.86)
      post(light, 12, 21, -18, 4.91, 0.22)
      post(iron, 12, 21.67, -18, 5, 1.16, 2)
      post(iron, 12, 24, -18, 0.09, 6)
      glow(scene, 12, 27, -18, 0xff1f09, 3, 3, 2)
    }
    const x = n % 2 ? -22 : 22,
      z = -13
    put(new T.SphereGeometry(1, 24, 12).scale(2.31, 2.25, 15), ivory, x, 3.85, z)
    for (let i = -9; i < 10; i++) box(glass, x - Math.sign(x) * 2.21, 4.13, z + i, 0.21, 0.41, 0.45)
    for (const s of sides) {
      box(ivory, x + s * 6.21, 3.55, z - 1, 13.4, 0.21, 2.9, s * 0.33)
      put(new T.CylinderGeometry(0.93, 0.77, 3.33, 20).rotateX(pi / 2), teal, x + s * 4.58, 2.36, z + 1)
      put(
        new T.CylinderGeometry(0.72, 0.72, 0.08, 20).rotateX(pi / 2),
        iron,
        x + s * 4.58,
        2.36,
        z + 2.7,
      )
      box(red, x + s * 2.8, 5, z - 11, 6, 0.136, 2.09)
      post(iron, x + s * 1.1, 1.15, z, 0.12, 2.31)
    }
    put(new T.BoxGeometry(0.32, 6, 3.1).rotateX(-0.42), teal, x, 7, z - 11.2)
  } else {
    for (const s of sides) {
      for (let j = 0; j < 9; j++) {
        const z = 5 - j * 4.13
        if (mode === 'pass') {
          const h = 5 + rng() * 9
          put(new T.DodecahedronGeometry(1, 1).scale(3.16, h, 3.14), stone, s * 9.5, 0, z)
          if (j % 3 === 0) tree(s * 9.5, z, h + 4)
        } else {
          for (let row = n === 1 && s === -1 ? 2 : 0; row < 5; row++) {
            const y = 0.65 + row * 1.25 + Math.sin((z - n * 37.2) * 0.19) * 0.61
            put(bush.clone().scale(2.51, 1.62, 3.92), leaves[row % 3], s * (9.6 + row * 3.7), y, z)
          }
          if (j % 2 === 1) tree(s * 7.71, z, 5 + rng() * 5)
        }
      }
      railing(s, stone)
    }
    if (mode === 'pass' && n === 1) {
      const tunnel = new T.CylinderGeometry(6.5, 6.5, 37.2, 32, 10, true, -Math.PI / 2, Math.PI)
      tunnel.rotateX(-Math.PI / 2)
      const shell = alloy(0x232e3e)
      shell.side = T.DoubleSide
      put(tunnel, shell, 0, 1.35, -11.6)
      for (const side of sides) {
        box(iron, side * 6.45, 0.72, -11.6, 0.21, 1.46, 37.2)
        box(light, side * 6.28, 1.14, -11.6, 0.12, 0.09, 37.2)
      }
    }
    if (mode === 'pass' && n !== 2) {
      for (let j = 0; j < 5; j++) {
        const z = 5 - j * 7.44
        put(new T.TorusGeometry(6.66, 0.48, 7, 28, pi), iron, 0, 1.31, z)
        put(new T.TorusGeometry(6.16, 0.065, 6, 28, pi), light, 0, 1.31, z + 0.08)
        for (const s of sides) box(iron, 6.56 * s, 0.77, z, 0.75, 1.58, 0.76)
      }
    }
  }
  // Location-specific landmarks sit beside the driving lanes.
  if (mode === 'rail' && n === 1) {
    for (const z of [-5.8, -7.4]) box(stone, 0, 0.034, z, 19, 0.063, 0.112)
    for (let i = -8; i <= 8; i++) box(iron, i, 0.012, -6.6, 0.18, 0.03, 2.8)
    for (const s of sides) {
      const x = s * 5.24
      post(iron, x, 1.6, -4, 0.077, 3.2)
      for (const d of sides) {
        beam(ivory, 0.094, [x - 0.64, 2.92 + 0.44 * d, -4], [x + 0.64, 2.92 - 0.44 * d, -4])
        box(red, x + d * 0.23, 2.05, -4, 0.38, 0.42, 0.24)
      }
      for (let j = 0; j < 9; j++) box(j % 2 ? ivory : red, x, 0.3 + j * 0.44, -4.37, 0.133, 0.44, 0.12)
    }
  }
  if (mode === 'lake' && n === 1) {
    // White dagoba with a stepped terrace, square chamber and gilded spire.
    const x = 10,
      z = -12
    for (let j = 0; j < 4; j++) post(ivory, x, 0.25 + j * 0.5, z, 4.68 - j * 0.28, 0.5)
    put(new T.SphereGeometry(3.65, 28, 16, 0, 2 * pi, 0, pi / 2), ivory, x, 2, z)
    box(ivory, x, 5.89, z, 2.27, 0.98, 2.27)
    for (let j = 0; j < 8; j++) post(gold, x, 6.53 + j * 0.32, z, 0.97 - j * 0.11, 0.28)
    post(gold, x, 9.4, z, 0.166, 1.4, 0.02)
    glow(scene, x, 10.2, z, 0xffb039, 3, 3, 2)
    for (let i = 0; i < 11; i++) box(neon[1], 6.14, 0.77, 1 - i * 2.4, 0.173, 0.19, 0.18)
  }
  if (mode === 'coast' && n !== 1) {
    box(stone, -11.8, 0, -11.6, 10, 0.16, 37.2)
    for (let i = 0; i < 5; i++) {
      const x = -9 - rng() * 3,
        z = 2 - i * 6.7
      post(ivory, x, 1.26, z, 0.048, 2.52)
      for (let j = 0; j < 10; j++)
        put(
          new T.ConeGeometry(1.86, 0.73, 2, 1, true, (j * pi) / 5, pi / 5),
          j % 2 ? ivory : i % 2 ? red : teal,
          x,
          2.52,
          z,
        )
      box(ivory, x + 0.53, 0.38, z, 0.71, 0.14, 1.94)
      box(teal, x + 0.53, 0.53, z - 0.8, 0.71, 0.33, 0.46)
    }
  }
  if (mode === 'tea' && n === 1) {
    for (let i = 0; i < 4; i++) {
      const x = -10.7,
        z = 3 - i * 8.1
      box(i % 2 ? ivory : teal, x, 2.1, z, 5.8, 4.2, 6.3)
      put(new T.ConeGeometry(5.32, 2.68, 4).rotateY(pi / 4), red, x, 5.33, z)
      box(iron, x + 3, 1.48, z, 0.21, 2.96, 1.18)
      for (const d of sides) {
        box(neon[1], x + 2.95, 2.44, z + 1.94 * d, 0.14, 1.19, 1.28)
        box(iron, x + 3.05, 2.44, z + 1.94 * d, 0.12, 1.23, 0.058)
      }
    }
  }
  if (mode === 'pass' && n === 2) {
    for (let i = 0; i < 32; i++) {
      const h = 10 + rng() * 6,
        z = -17 + i * 0.291
      const x = 6.02 + rng() * 0.27
      beam(i % 4 ? foam : ivory, 0.21, [x + 0.25, h, z], [x, 1, z + 0.6])
      put(new T.IcosahedronGeometry(0.4 + rng() * 0.34, 1), foam, x, 0.68, z)
    }
    glow(scene, 6.61, 1.42, -11, 0x92f5ff, 4, 8, 0.85)
  }
  if (n === 0 || n === 2) {
    const z = -7.6
    post(iron, -5.94, 3.37, z, 0.084, 6.74)
    box(iron, -3.85, 6.6, z, 4.35, 0.11, 0.135)
    const title = n === 0 ? district.name : district.stops[2]
    const size = Math.max(3.5, title.length * 0.345)
    put(
      new T.PlaneGeometry(size, 1.04),
      lightbox(title.toUpperCase(), '#8af3ed', false),
      -3.55,
      6.04,
      z + 0.133,
    )
  }
}
