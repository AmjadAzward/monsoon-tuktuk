import * as T from 'three/webgpu'
import { kit, board } from './local'
import { half, width, type Kind } from '../game/road-fleet'
import { read, save } from '../ui/settings'
const tyre = 0x151d24,
  steel = 0xb1bbb9,
  red = 0xce2532,
  cream = 0xfff6cb,
  blue = 0x008caa,
  gold = 0xffae28
function commercial(kind: 'Batta' | 'Lorry' | 'Fish' | 'Tractor') {
  const { box, part, ball, sign, done } = kit()
  const l = half[kind],
    w = width[kind],
    farm = kind === 'Tractor',
    mini = kind === 'Batta'
  const hue = farm ? red : mini ? cream : kind === 'Fish' ? blue : 0xf3771f
  const cab = mini ? 1.44 : 1.9
  box(tyre, 0, 0.52, 0, w * 1.72, 0.28, l * 2)
  for (const side of [-1, 1]) {
    for (const front of [-1, 1]) {
      const r = farm && front === 1 ? 0.67 : mini ? 0.32 : 0.44
      const x = side * (w - 0.14),
        z = front * (l - r - 0.38)
      for (const [size, depth, color] of [
        [r, 0.28, tyre],
        [r * 0.55, 0.3, farm ? gold : steel],
        [r * 0.21, 0.32, tyre],
      ]) {
        part(new T.CylinderGeometry(size, size, depth, 16).rotateZ(Math.PI / 2), color, x, r, z)
      }
    }
    box(red, side * w * 0.76, 0.71, l - 0.03, 0.24, 0.14, 0.09)
  }
  if (farm) {
    box(hue, 0, 1, -0.88, 1, 0.74, 1.8)
    box(tyre, 0.32, 1.87, -0.54, 0.09, 1.34, 0.09)
    box(tyre, 0, 1.1, 0.78, 0.74, 0.74, 0.2)
    box(blue, 0, 1.32, 0.52, 0.51, 0.68, 0.43)
    ball(0x884934, 0, 1.86, 0.52, 0.19, 0.23, 0.2)
    for (const s of [-1, 1]) {
      box(red, 0.73 * s, 1.42, 0.7, 0.46, 0.11, 1.6)
      box(tyre, s * 0.54, 1.82, 1, 0.07, 1.56, 0.07)
    }
    box(red, 0, 2.58, 0.54, 1.67, 0.09, 1.8)
  } else {
    box(hue, 0, 1.29, -l + cab / 2, w * 2, 1.7, cab)
    box(0x193848, 0, 1.67, -l + cab / 2, w * 2 + 0.01, 0.68, cab + 0.02)
    box(hue, 0, 2.15, -l + cab / 2, w * 2, 0.14, cab)
    for (const s of [-1, 1]) {
      box(hue, s * (w - 0.05), 1.7, -l + 0.05, 0.1, 0.9, 0.1)
      box(cream, s * w * 0.72, 0.84, -l - 0.015, 0.28, 0.18, 0.04)
    }
    const length = 2 * l - cab - 0.12
    box(steel, 0, 0.85, cab / 2, w * 2, 0.28, length)
    if (kind === 'Fish') {
      box(cream, 0, 1.91, cab / 2, w * 1.97, 2, length)
      sign(board(['මාළු', 'மீன் • FRESH FISH'], '#005986'), 0, 2.14, l, 1.86, 0.73)
      for (const s of [-1, 1]) box(steel, s * 0.56, 1.34, l, 0.05, 0.63, 0.04)
    } else {
      for (let i = 0; i < (mini ? 3 : 6); i++) {
        const h = 1 + i * 0.19
        for (const s of [-1, 1]) box(hue, s * (w - 0.05), h, cab / 2, 0.1, 0.15, length)
        box(hue, 0, h, l - 0.06, w * 2, 0.15, 0.1)
      }
      for (let i = 0; i < 5; i++)
        box(
          i % 2 ? gold : 0x2b8e54,
          0,
          1.15 + (i % 2) * 0.13,
          l - 0.45 - (i * length) / 6,
          w * 1.7,
          0.86,
          length / 6,
        )
      if (!mini) sign(board(['LANKA CARGO'], '#8e1f15'), 0, 1.48, l + 0.02, 1.68, 0.44)
    }
  }
  return done()
}
export function workVehicles() {
  return {
    Batta: commercial('Batta'),
    Lorry: commercial('Lorry'),
    Fish: commercial('Fish'),
    Tractor: commercial('Tractor'),
  }
}
const series: Record<Kind, string> = {
  Car: 'CAB',
  Bus: 'NC',
  Bike: 'BFX',
  Van: 'PD',
  Tractor: 'RD',
  Lorry: 'LE',
  Batta: 'PX',
  Fish: 'LK',
}
export function dressTraffic(model: T.Group, kind: Kind, id: number) {
  const { box, sign, done } = kit()
  const province = ['WP', 'CP', 'SP', 'NP', 'NW', 'EP'][id % 6]
  const plate =
    province + ' ' + series[kind] + ' ' + (1043 + ((id * 673 + series[kind].charCodeAt(0) * 37) % 8800))
  const z = kind === 'Car' ? 2.07 : kind === 'Bike' ? 0.92 : kind === 'Bus' ? 3.79 : half[kind] + 0.04
  sign(
    board([plate], '#ffbd19', '#17120a'),
    0,
    kind === 'Bus' ? 0.83 : kind === 'Bike' ? 0.61 : kind === 'Van' ? 0.78 : 0.59,
    z,
    kind === 'Bike' ? 0.32 : 0.55,
    0.16,
  )
  if (kind === 'Van')
    sign(board(['පාසල් සේවය', 'SCHOOL SERVICE'], '#ffd129', '#140d04'), 0, 1.52, z, 1.25, 0.45)
  if (kind === 'Bus') {
    const privateBus = id % 2 === 1
    for (const mesh of model.children)
      if (mesh instanceof T.Mesh && mesh.material.name === 'Cobalt') {
        mesh.material = mesh.material.clone()
        mesh.material.color.setHex(privateBus ? 0x008e99 : 0xc51b26)
      }
    const destination = privateBus ? ['මහනුවර', 'கண்டி  •  KANDY'] : ['කොළඹ', 'கொழும்பு  •  COLOMBO']
    const route = board(destination, privateBus ? '#0d1844' : '#641017')
    sign(route, 0, 2.61, 3.79, 2.04, 0.61)
    sign(route, 0, 2.61, -3.79, 2.04, 0.61, Math.PI)
    sign(
      board([privateBus ? 'HILL STAR  •  01' : 'SLTB  •  138'], privateBus ? '#9e156b' : '#961323'),
      0,
      1.64,
      3.77,
      1.73,
      0.35,
    )
    for (const s of [-1, 1]) {
      if (privateBus) {
        // Curtain folds and hanging tassels inside the rear window.
        for (let j = 0; j < 4; j++)
          box(j % 2 ? 0xd7216a : 0x82247a, s * (0.76 + j * 0.075), 2.09, 3.756, 0.08, 0.39, 0.02)
        for (let j = 0; j < 6; j++) box(gold, s * (0.08 + j * 0.12), 2.24, 3.768, 0.04, 0.12, 0.02)
      }
      box(privateBus ? gold : cream, 1.205 * s, 1.55, 0, 0.02, 0.09, 7.28)
      for (let j = 0; j < 7; j++) {
        const z = j - 3
        box(privateBus ? 0x962886 : 0x993333, 1.21 * s, 2.43, z + 0.34, 0.03, 0.91, 0.16)
        box(privateBus ? gold : cream, 1.211 * s, 2.83, z, 0.028, 0.095, 0.92)
      }
    }
  }
  model.add(done())
}
export function tuckTrim(chassis: T.Group) {
  const { box, sign, done } = kit()
  for (const side of [-1, 1]) {
    box(steel, side * 0.5, 0.601, 1.26, 0.034, 0.45, 0.045)
    box(steel, side * 0.47, 0.39, 1.28, 0.15, 0.039, 0.043)
  }
  // Rear engine vents, chrome sill and corner reflectors.
  for (let i = 0; i < 5; i++) box(tyre, 0, 0.414 + i * 0.025, 1.236, 0.7, 0.012, 0.012)
  box(steel, 0, 0.368, 1.266, 1.05, 0.023, 0.026)
  for (const side of [-1, 1]) {
    box(tyre, side * 0.402, 0.62, 1.238, 0.088, 0.16, 0.015)
    box(red, side * 0.402, 0.62, 1.25, 0.06, 0.117, 0.013)
  }
  const quotes = ['KING OF THE ROAD', 'NO MONEY, NO HONEY', 'සුබ ගමන්', 'No sticker']
  const select = document.getElementById('tuk-quote') as HTMLSelectElement
  const mats = quotes.map((q) => board([q], '#191525', '#ffdd6b'))
  sign(mats[0], 0, 1.066, 1.24, 0.87, 0.132)
  const group = done()
  const decal = group.children[0] as T.Mesh
  chassis.add(group)
  for (const q of quotes) select.add(new Option(q))
  const update = () => {
    const i = select.selectedIndex
    decal.visible = i < 3
    decal.material = mats[i]
  }
  select.selectedIndex = Math.max(0, quotes.indexOf(read('tukQuote') ?? ''))
  update()
  select.onchange = () => {
    save('tukQuote', select.value)
    update()
  }
}
