import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Drive } from '../game/drive'
import type { Ride } from '../game/vehicles'
import { glow, canvasMap } from './art'
import { kit } from './local'
import { indicators } from './signals'

const layouts = {
  Car: {
    wheel: 0.324,
    axles: [-1.267, 1.257],
    lamp: [0.732, 0.768, 2.046, 0.205, 0.062, 0.27],
    plate: [0.57, 2.061, 0.39, 0.125],
  },
  Bike: {
    wheel: 0.302,
    axles: [-0.699, 0.692],
    lamp: [0.233, 0.753, 0.888, 0.086, 0.068, 0],
    plate: [0.61, 0.909, 0.247, 0.164],
  },
  Van: {
    wheel: 0.341,
    axles: [-1.512, 1.518],
    lamp: [0.813, 0.914, 2.36, 0.135, 0.122, 0],
    plate: [0.78, 2.336, 0.5, 0.158],
  },
} as const
type Alternative = Exclude<Ride, 'Tuk-tuk'>

function label(text: string, w: number, h: number, light = false) {
  const map = canvasMap(512, 192, (c) => {
    c.fillStyle = light ? '#ffe292' : '#ffc63b'
    c.fillRect(0, 0, 512, 192)
    c.strokeStyle = c.fillStyle = '#1b1412'
    c.lineWidth = 8
    c.strokeRect(9, 9, 494, 174)
    c.font = '800 138px "Barlow Condensed"'
    c.textAlign = 'center'
    c.fillText(text, 256, 146, 463)
  })
  return new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, color: light ? new T.Color(1.8, 1.8, 1.8) : 0xffffff }),
  )
}

export function playerModel(root: T.Group, kind: Alternative, template: T.Group, pillion: T.Group) {
  const layout = layouts[kind]
  const model = new T.Group(),
    body = new T.Group()
  const wheels = layout.axles.map((z) => {
    const axle = new T.Group()
    axle.position.set(0, layout.wheel, z)
    model.add(axle)
    return axle
  })
  // Clone player finishes before garage changes so traffic keeps its own paint.
  for (const part of template.children) {
    if (!(part instanceof T.Mesh)) continue
    const mesh = part.clone()
    mesh.material = part.material.clone()
    if (['Lacquer', 'Cobalt'].includes(mesh.material.name)) mesh.material.name = 'Mango enamel'
    if (mesh.name.includes('wheel')) wheels[mesh.name.includes('Front') ? 0 : 1].attach(mesh)
    else body.add(mesh)
  }
  const [y, z, w, h] = layout.plate
  const plate = label(
    kind === 'Bike' ? 'WP BZ 4021' : kind === 'Van' ? 'WP PK 8720' : 'WP CK 6015',
    w,
    h,
  )
  plate.position.set(0, y, z)
  body.add(plate)
  if (kind === 'Bike') body.add(pillion)
  if (kind === 'Car') {
    const sign = new T.Mesh(
      new RoundedBoxGeometry(0.5, 0.169, 0.24, 3, 0.04),
      new T.MeshStandardMaterial({ color: 0x15222b }),
    )
    sign.position.set(0, 1.57, 0.13)
    const taxi = label('TAXI', 0.432, 0.135, true)
    taxi.position.z = 0.121
    sign.add(taxi)
    body.add(sign)
  }
  const [x, ly, lz, lw, lh, angle] = layout.lamp
  // Merge the fixed trim into a single mesh per vehicle.
  const { box, part, done } = kit()
  const graphite = 0x19232a,
    alloy = 0xaebcc2
  if (kind === 'Bike') {
    for (const side of [-1, 1]) {
      const x = side * 0.185
      for (let i = 0; i < 7; i++)
        part(
          new T.TorusGeometry(0.045, 0.009, 5, 12).rotateX(Math.PI / 2),
          0xffac24,
          x,
          0.38 + i * 0.033,
          0.68,
        )
      box(alloy, x, 0.48, 0.68, 0.033, 0.36, 0.033)
    }
    part(new T.CylinderGeometry(0.067, 0.08, 0.45, 14).rotateX(Math.PI / 2), alloy, 0.24, 0.38, 0.7)
    part(
      new T.CylinderGeometry(0.045, 0.045, 0.025, 12).rotateX(Math.PI / 2),
      graphite,
      0.24,
      0.38,
      0.93,
    )
  } else {
    const van = kind === 'Van'
    for (const side of [-1, 1]) {
      box(graphite, side * 0.6, 0.35, z, 0.32, 0.095, 0.055)
      box(0xb21915, side * 0.6, 0.36, z + 0.031, 0.24, 0.035, 0.01)
      if (van) {
        box(graphite, side * 0.63, 2.04, 0, 0.06, 0.06, 3.08)
        for (const dz of [-1, 1]) box(alloy, side * 0.63, 1.97, dz, 0.065, 0.17, 0.09)
        box(alloy, side * 0.65, 1.04, z, 0.15, 0.04, 0.04)
      }
    }
    box(graphite, 0, van ? 1.04 : 0.88, z, 0.42, 0.056, 0.047)
    box(alloy, 0, van ? 1.05 : 0.89, z + 0.025, 0.33, 0.018, 0.01)
  }
  body.add(done())
  const stopLamp = new T.Mesh(
    new T.BoxGeometry(kind === 'Bike' ? 0.135 : 0.38, 0.037, 0.018),
    new T.MeshBasicMaterial({ color: new T.Color(4, 0.035, 0.009) }),
  )
  stopLamp.position.set(0, kind === 'Van' ? 1.78 : kind === 'Bike' ? 0.78 : 0.962, z + 0.012)
  body.add(stopLamp)
  const blink = indicators(body, x, ly, lz, lw, lh, angle)
  for (const s of [-1, 1]) {
    const lx = kind === 'Bike' ? 0.078 : kind === 'Car' ? 0.64 : 0.813
    const height = kind === 'Bike' ? 0.82 : kind === 'Car' ? 0.69 : 1.28
    glow(
      body,
      s * lx,
      height,
      z + 0.067,
      0xff1605,
      kind === 'Bike' ? 0.38 : 0.77,
      kind === 'Van' ? 1.02 : 0.54,
      0.74,
    )
  }
  model.add(body)
  root.add(model)
  return (game: Drive, turn: number, bump: number, shake: number) => {
    model.visible = game.vehicle === kind
    if (!model.visible) return
    const damage = Math.min(2, game.crashes)
    blink(game.indicator)
    stopLamp.visible = game.brake
    if (kind === 'Bike') pillion.visible = game.fares.onboard
    plate.rotation.z = damage * 0.072
    body.rotation.x = game.pitch
    body.position.y = bump - damage * 0.01
    body.rotation.z = kind === 'Bike' ? turn * 0.26 : -turn * 0.044 + shake * 0.32
    for (const axle of wheels) axle.rotation.x = -game.distance / layout.wheel
  }
}
