import * as T from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from './art'

const boards = new Map<string, T.MeshBasicMaterial>()
export function board(lines: string[], bg = '#103d45', ink = '#fff3bc') {
  const key = [bg, ink, ...lines].join('/')
  if (!boards.has(key)) {
    const map = canvasMap(768, 256, (c) => {
      c.fillStyle = bg
      c.fillRect(0, 0, 768, 256)
      c.strokeStyle = ink
      c.lineWidth = 6
      c.strokeRect(9, 9, 750, 238)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      lines.forEach((s, i) => {
        c.fillStyle = i === 0 ? ink : '#fff8ef'
        c.font =
          '700 ' +
          (lines.length === 1 ? 162 : i === 0 ? 98 : 70) +
          'px "Barlow Condensed",IslandSinhala,IslandTamil,sans-serif'
        c.fillText(s, 384, lines.length === 1 ? 128 : i === 0 ? 80 : 181, 718)
      })
    })
    boards.set(key, new T.MeshBasicMaterial({ map, side: T.DoubleSide }))
  }
  return boards.get(key)!
}
const finish = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 })
// Batch the coloured components into one draw call per prop. Signs share cached textures.
export function kit() {
  const group = new T.Group(),
    parts: T.BufferGeometry[] = []
  function part(g: T.BufferGeometry, color: number, x: number, y: number, z: number) {
    const geo = g.index ? g.toNonIndexed() : g
    const c = new T.Color(color),
      n = geo.attributes.position.count
    const colors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3)
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(geo.translate(x, y, z))
  }
  const box = (c: number, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) =>
    part(new T.BoxGeometry(w, h, d).rotateZ(tilt), c, x, y, z)
  const ball = (c: number, x: number, y: number, z: number, w: number, h: number, d: number) =>
    part(new T.SphereGeometry(1, 10, 7).scale(w, h, d), c, x, y, z)
  function sign(m: T.Material, x: number, y: number, z: number, w: number, h: number, angle = 0) {
    const plane = new T.Mesh(new T.PlaneGeometry(w, h), m)
    plane.position.set(x, y, z)
    plane.rotation.y = angle
    group.add(plane)
  }
  function done() {
    if (parts.length) group.add(new T.Mesh(mergeGeometries(parts), finish))
    return group
  }
  return { part, box, ball, sign, done }
}
const shops = [
  ['කොත්තු', 'கொத்து  •  KOTTU'],
  ['ඉස්සෝ වඩේ', 'இறால் வடை  •  ISSO WADE'],
  ['තැඹිලි', 'இளநீர்  •  KING COCONUT'],
  ['බේකරිය', 'வெதுப்பகம்  •  BAKERY'],
  ['සිල්ලර කඩය', 'மளிகை  •  GROCERY'],
  ['ඔසුසල', 'மருந்தகம்  •  PHARMACY'],
  ['රීලෝඩ්', 'மீள்நிரப்பு  •  MOBILE RELOAD'],
  ['ලොතරැයි', 'லொத்தர்  •  LOTTERY'],
]
const red = 0xc63d28,
  gold = 0xffaa16,
  white = 0xffefce,
  wood = 0x7e432c,
  dark = 0x193039,
  green = 0x29825b
const palette = ['#9e201c', '#13429b', '#006946', '#8b3019', '#12415d', '#006653', '#831251', '#be2e18']
export function shopBoard(i: number) {
  return board(shops[i % 8], palette[i % 8])
}
const cached = new Map<number, T.Group>()
export function cart(i: number) {
  i %= 8
  if (cached.has(i)) return cached.get(i)!.clone()
  const { box, ball, sign, done } = kit()
  const paint = parseInt(palette[i].slice(1), 16)
  box(paint, 0, 0.68, 0, 1.65, 0.84, 1)
  box(white, 0, 1.1, 0, 1.8, 0.07, 1.14)
  for (const s of [-1, 1]) {
    box(wood, s * 0.75, 1.69, -0.4, 0.07, 2.02, 0.07)
    ball(dark, s * 0.76, 0.29, 0.19, 0.09, 0.28, 0.28)
    ball(white, s * 0.81, 0.29, 0.19, 0.06, 0.15, 0.15)
  }
  for (let j = 0; j < 10; j++) box(j % 2 ? white : paint, -0.9 + j * 0.2, 2.5, 0, 0.2, 0.14, 1.46)
  sign(shopBoard(i), 0, 2.2, 0.74, 1.97, 0.63)
  // Steel hotplate, fried snacks, fruit or racks of fresh bread.
  box(dark, 0, 1.16, 0.03, 1.38, 0.06, 0.79)
  for (let j = 0; j < 12; j++) {
    const x = ((j % 4) - 1.5) * 0.33,
      z = (Math.floor(j / 4) - 1) * 0.23
    if (!i) box(j % 2 ? gold : green, x, 1.21, z, 0.24, 0.055, 0.15)
    else if (i === 1) {
      ball(gold, x, 1.23, z, 0.14, 0.05, 0.1)
      ball(red, x, 1.29, z, 0.07, 0.028, 0.035)
    } else if (i === 2 || i === 4)
      ball(i === 2 ? gold : j % 2 ? green : red, x, 1.32, z, 0.15, 0.18, 0.13)
    else if (i === 3) ball(0xd68239, x, 1.25, z, 0.15, 0.09, 0.085)
    else box(j % 2 ? white : gold, x, 1.3, z, 0.19, 0.25, 0.12)
  }
  if (!i) for (const s of [-1, 1]) box(0xc6dada, s * 0.33, 1.41, 0.1, 0.18, 0.4, 0.028, s * 0.38)
  box(0x24869b, 0, 1.1, -0.7, 0.5, 0.85, 0.35)
  ball(0x9e5a34, 0, 1.73, -0.7, 0.18, 0.24, 0.19)
  ball(dark, 0, 1.88, -0.7, 0.2, 0.12, 0.21)
  if (i === 7) sign(board(['Rs 40'], '#ffe033', '#421721'), 0, 0.72, 0.52, 1.32, 0.42)
  const result = done()
  cached.set(i, result)
  return result.clone()
}
// A stepped brick clock tower inspired by the entrance to Pettah market.
export function marketClock() {
  const { box, part, done } = kit()
  const brick = 0xaa5237,
    ivory = 0xffe1ac
  box(brick, 0, 4.75, 0, 3.35, 9.5, 3.35)
  for (const y of [0.4, 1, 6.4, 7, 9.6, 12.8]) box(ivory, 0, y, 0, 3.83, 0.24, 3.83)
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) box(ivory, s * 1.57, 5, d * 1.57, 0.32, 9, 0.32)
    box(dark, 0, 4.1, s * 1.69, 1.55, 3.9, 0.06)
    box(dark, s * 1.69, 4.1, 0, 0.06, 3.9, 1.55)
  }
  box(brick, 0, 11.2, 0, 3.55, 3.2, 3.55)
  part(new T.ConeGeometry(2.91, 2.4, 4).rotateY(Math.PI / 4), dark, 0, 14, 0)
  part(new T.CylinderGeometry(0.04, 0.12, 1.75, 8), gold, 0, 15.66, 0)
  const clock = new T.MeshBasicMaterial({
    map: canvasMap(256, 256, (c) => {
      c.fillStyle = '#ffd68b'
      c.fillRect(0, 0, 256, 256)
      c.translate(128, 128)
      c.fillStyle = '#202e32'
      for (let i = 0; i < 60; i++) {
        c.fillRect(-2, -117, i % 5 === 0 ? 7 : 3, i % 5 === 0 ? 23 : 9)
        c.rotate(Math.PI / 30)
      }
      c.rotate(Math.PI / 3)
      c.fillRect(-4, -91, 8, 98)
      c.rotate(-Math.PI * 0.65)
      c.fillRect(-6, -66, 12, 72)
    }),
    color: new T.Color(2.5, 2.1, 1.75),
  })
  const tower = done()
  for (let i = 0; i < 4; i++) {
    const dial = new T.Mesh(new T.CircleGeometry(1.32, 40), clock)
    dial.rotation.y = (i * Math.PI) / 2
    dial.position.set(Math.sin(dial.rotation.y) * 1.79, 11.2, Math.cos(dial.rotation.y) * 1.79)
    tower.add(dial)
  }
  return tower
}

export function house(style: number) {
  const { box, part, ball, sign, done } = kit()
  const color = [0xffb854, 0x38a394, 0xe47568][style % 3]
  box(color, 0, 1.75, 0, 8, 3.5, 5)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 25; j++)
      box(j % 2 ? red : 0xb54a2c, s * 2.18, 4.06, -2.9 + j * 0.24, 4.72, 0.21, 0.25, -s * 0.33)
    box(wood, s * 2.3, 1.94, 2.52, 1.52, 1.46, 0.12)
    for (const t of [-1, 1]) box(dark, s * 2.3 + t * 0.33, 1.94, 2.59, 0.56, 1.2, 0.07)
    box(color, s * 2.8, 0.62, 4, 3.7, 1.24, 0.32)
    box(white, s * 2.8, 1.26, 4, 3.78, 0.12, 0.38)
  }
  box(wood, 0, 1.32, 2.54, 1.33, 2.64, 0.13)
  box(wood, -4, 1.93, 3, 0.27, 3.9, 0.26)
  for (let j = 0; j < 9; j++)
    part(
      new T.SphereGeometry(1, 8, 6)
        .scale(1.54, 0.14, 0.42)
        .translate(1, 0, 0)
        .rotateZ(j % 2 ? 0.35 : -0.27)
        .rotateY(j * 0.7),
      green,
      -4,
      3.8,
      3,
    )
  for (let j = 0; j < 6; j++) ball(gold, -3.72 + (j % 2) * 0.13, 3.7 - 0.12 * j, 3.26, 0.094, 0.19, 0.09)
  sign(board(['VOTE  07'], '#2454af'), 2.4, 0.82, 4.18, 1.38, 0.51)
  // Resting street dog by the gate.
  ball(wood, 1.2, 0.26, 4.65, 0.51, 0.22, 0.24)
  ball(wood, 0.82, 0.51, 4.65, 0.21, 0.23, 0.2)
  ball(dark, 0.68, 0.45, 4.79, 0.1, 0.08, 0.09)
  for (const s of [-1, 1]) box(wood, 0.69, 0.1, 4.66 + s * 0.13, 0.59, 0.14, 0.11)
  return done()
}
export function shrine(style: number) {
  const { box, ball, part, done } = kit()
  const wall = style === 1 ? 0x38a5ad : white
  box(wall, 0, 2, 0, 7, 4, 6)
  for (const x of [-2, 0, 2]) {
    box(dark, x, 1.33, 3, 0.99, 2.67, 0.08)
    ball(dark, x, 2.65, 3, 0.5, 0.61, 0.06)
  }
  if (style === 0) {
    ball(white, 0, 4, 0, 3.2, 3.2, 3.2)
    box(white, 0, 7, 0, 1.6, 1.2, 1.6)
    part(new T.ConeGeometry(0.86, 4, 14), gold, 0, 9.5, 0)
  } else if (style === 1) {
    for (let j = 0; j < 7; j++) {
      const w = 7 - j * 0.83
      box([red, green, 0x3f91dc][j % 3], 0, 4 + j, 0, w, 0.87, w * 0.75)
      box(gold, 0, 4.47 + j, 0, w + 0.5, 0.16, w * 0.75 + 0.22)
      for (let k = -2; k <= 2; k++)
        ball(k % 2 ? white : gold, (k * w) / 6, 4 + j, w * 0.38, 0.18, 0.35, 0.16)
    }
  } else if (style === 2) {
    ball(green, 0, 4, 0, 3, 2.96, 3)
    for (const s of [-1, 1]) {
      part(new T.CylinderGeometry(0.54, 0.75, 9, 12), white, 3 * s, 4.5, 2)
      ball(green, 3 * s, 9, 2, 0.78, 1, 0.78)
      box(gold, 3 * s, 10, 2, 0.08, 1.5, 0.08)
    }
  } else {
    box(white, 0, 6, 1, 3, 5, 3)
    part(new T.ConeGeometry(2.35, 4, 4).rotateY(0.785), red, 0, 10, 1)
    box(white, 0, 12.5, 1, 0.15, 2, 0.15)
    box(white, 0, 12.85, 1, 1.26, 0.14, 0.14)
  }
  return done()
}
export function placeLocal(
  parent: T.Object3D,
  model: T.Group,
  x: number,
  z: number,
  yaw = 0,
  scale = 1,
) {
  model.position.set(x, 0.12, z)
  model.rotation.y = yaw
  model.scale.setScalar(scale)
  parent.add(model)
}
