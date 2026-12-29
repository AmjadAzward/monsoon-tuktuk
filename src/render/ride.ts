import { workVehicles, tuckTrim, dressTraffic } from './local-vehicles'
import { roadView } from './path'
import { patrol } from './police'
import { playerModel } from './rides'
import { indicators } from './signals'
import * as T from 'three/webgpu'
import { laneWidth, half, type Drive, type Kind, type Vehicle } from '../game/drive'
import { glow } from './art'
export function rigVehicles(scene: T.Scene, tuk: T.Group, game: Drive) {
  const templates = {
    ...workVehicles(),
    Van: new T.Group(),
    Pillion: new T.Group(),
    Car: new T.Group(),
    Bike: new T.Group(),
    Bus: new T.Group(),
  }
  const original = new T.Group()
  const pivots = new Map<string, T.Group>()
  const chassis = new T.Group()
  original.add(chassis)
  for (const part of [...tuk.children]) {
    const kind = (Object.keys(templates) as (keyof typeof templates)[]).find((t) =>
      part.name.startsWith(t),
    )
    if (kind) {
      templates[kind].add(part)
      continue
    }
    const wheel = part.name.includes('wheel')
    const wiper = part.name.startsWith('Wiper')
    if (wheel || wiper) {
      const id = part.name.split('|')[0]
      if (!pivots.has(id)) {
        const pivot = new T.Group()
        if (wiper) pivot.position.set(-0.45, 1.02, -1.28)
        else pivot.position.set(0, 0.251, id.startsWith('Front') ? -1.087 : 0.693)
        pivots.set(id, pivot)
        ;(wheel ? original : chassis).add(pivot)
      }
      pivots.get(id)!.attach(part)
    } else chassis.add(part)
  }
  tuckTrim(chassis)
  tuk.add(original)
  const options = (['Car', 'Bike', 'Van'] as const).map((kind) =>
    playerModel(tuk, kind, templates[kind], templates.Pillion),
  )
  const pursue = patrol(scene, templates.Bike, game)
  const blink = indicators(chassis, 0.57, 0.712, 1.269, 0.139, 0.089, 0.245)
  const brakeLamp = new T.Mesh(
    new T.BoxGeometry(0.32, 0.032, 0.018),
    new T.MeshBasicMaterial({ color: new T.Color(4, 0.035, 0.009) }),
  )
  brakeLamp.position.set(0, 1.52, 1.2)
  chassis.add(brakeLamp)
  const plate = chassis.getObjectByName('Registration')!
  const interceptor = templates.Car.clone()
  scene.add(interceptor)
  for (const part of interceptor.children) {
    if (part instanceof T.Mesh && part.material.name === 'Lacquer') {
      part.material = part.material.clone()
      part.material.color.setHex(0xeaf3ff)
    }
  }
  for (const s of [-1, 1]) {
    const color = s < 0 ? 0xff0808 : 0x125aff
    const lamp = new T.Mesh(new T.BoxGeometry(0.55, 0.16, 0.24), new T.MeshBasicMaterial({ color }))
    lamp.position.set(s * 0.29, 1.59, 0)
    interceptor.add(lamp)
    glow(interceptor, s * 0.29, 1.61, 0.18, color, 2, 2, 2)
  }
  const pool = new Map<Kind, T.Group[]>()
  const assigned = new Map<Vehicle, T.Group>()
  const paints = [0xc43421, 0x167287, 0xf3e6d8, 0x616b81, 0x28654c]
  function acquire(kind: Kind) {
    const list = pool.get(kind) ?? []
    pool.set(kind, list)
    const available = list.find((model) => !model.visible)
    if (available) return available
    const index = list.length
    const model = templates[kind].clone()
    model.userData.kind = kind
    for (const part of model.children) {
      if (!(part instanceof T.Mesh)) continue
      if (part.material.name === 'Lacquer' || part.material.name === 'Cobalt') {
        part.material = part.material.clone()
        part.material.color.setHex(paints[(index + (kind === 'Car' ? 0 : 1)) % paints.length])
      }
      part.userData.fine = ['Polished nickel', 'Indicators', 'Running lamp'].includes(part.material.name)
    }
    dressTraffic(model, kind, index)
    for (const side of [-1, 1])
      glow(
        model,
        side * (kind === 'Bike' ? 0.09 : kind === 'Bus' ? 0.99 : 0.7),
        kind === 'Car' ? 0.7 : 0.85,
        half[kind] + 0.07,
        0xff2505,
        1.1,
        0.66,
        0.68,
      )
    for (const s of [-1, 1]) {
      glow(
        model,
        s * (kind === 'Bus' ? 1 : kind === 'Bike' ? 0.22 : 0.75),
        kind === 'Bus' ? 1.17 : 0.77,
        half[kind] + 0.1,
        0xff8506,
        1.45,
        1.45,
        3,
      )
      model.children.at(-1)!.userData.blink = s
      if (kind !== 'Bike' || s === 1) {
        glow(
          model,
          kind === 'Bike' ? 0 : s * 0.65,
          kind === 'Bike' ? 0.98 : 0.69,
          -half[kind] - 0.06,
          0xfff3cf,
          2.8,
          1.45,
          2.2,
        )
        model.children.at(-1)!.userData.headlight = true
      }
    }
    list.push(model)
    scene.add(model)
    return model
  }
  let follow = 0
  const blade = new T.Vector3(0, -0.244, 0.97).normalize()
  const update = (cam: T.PerspectiveCamera, dt: number) => {
    const home = game.mode === 'home'
    pursue()
    const block = game.blockade
    interceptor.visible = !!block && !home
    if (block) roadView.place(interceptor, block.ahead, block.track * laneWidth, 0, 0.48)
    const x = home ? 0 : game.x
    // Keep paint and accessories stable when a closer vehicle is overtaken.
    for (const [v, m] of assigned)
      if (
        home ||
        m.userData.kind !== v.kind ||
        (!game.fleet.includes(v) && !game.departing.includes(v)) ||
        v.blockade ||
        !v.live ||
        v.ahead > 76
      ) {
        m.visible = false
        assigned.delete(v)
      }
    for (const v of game.departing.length ? [...game.fleet, ...game.departing] : game.fleet) {
      if (!v.live || v.blockade || home || v.ahead > 76) continue
      const model = assigned.get(v) ?? acquire(v.kind)
      model.visible = true
      assigned.set(v, model)
      const reverse = game.incoming(v)
      roadView.place(
        model,
        v.ahead,
        v.track * laneWidth,
        0,
        reverse ? Math.PI : v.signal > 0 ? 0 : (v.track - v.target) * 0.19,
        game.departing.includes(v) ? game.departureSection : undefined,
      )
      for (const part of model.children)
        if (part instanceof T.Sprite) {
          part.visible = part.userData.headlight ? reverse : !reverse
          if (!part.visible || part.userData.headlight) continue
          const blink = part.userData.blink
          if (blink)
            part.visible =
              (v.parked || blink === v.target - v.lane) &&
              ((v.mergingForHorn && v.signal > 0) || game.elapsed % 0.56 < 0.29)
          else part.scale.set(v.braking ? 2.8 : 1.1, v.braking ? 1.55 : 0.66, 1)
        }
      for (const part of model.children) if (part.userData.fine) part.visible = v.ahead < 34
    }

    const turn = home ? 0 : T.MathUtils.clamp(game.steeringAngle * 0.65, -1, 1)
    const bump = home ? 0 : game.suspension
    const shake = home ? 0 : Math.max(0, game.grace - 1.54) * 0.42
    original.visible = game.vehicle === 'Tuk-tuk'
    for (const option of options) option(game, turn, bump, shake)
    brakeLamp.visible = game.brake
    blink(game.indicator)
    tuk.position.x = x
    tuk.rotation.y = turn * 0.16 - game.drift * 0.27 + (game.world || home ? 0 : roadView.heading)
    chassis.rotation.x = game.pitch
    chassis.rotation.z = -turn * 0.083 + shake * 0.44
    const damage = Math.min(game.crashes, 2)
    plate.rotation.z = damage * 0.072
    plate.position.y = 0.637 - damage * 0.013
    chassis.position.y = bump - damage * 0.014
    for (const [id, p] of pivots) {
      if (id === 'Wiper')
        p.quaternion.setFromAxisAngle(blade, 0.32 + 0.42 * Math.sin(game.elapsed * 5.9))
      else p.rotation.x = -game.distance / 0.251
    }
    if (home) {
      follow = 0
      return
    }
    follow += (x - follow) * (1 - Math.exp(-9 * dt))
    const portrait = Math.max(0, 1 - cam.aspect)
    cam.fov = 50 + game.speed * 0.32 + portrait * 41
    cam.position.set(
      follow * 0.83 + shake * Math.sin(game.elapsed * 106),
      3.08 +
        (game.vehicle === 'Van' ? 0.65 : 0) +
        portrait * 1.3 +
        bump +
        shake * Math.cos(76 * game.elapsed),
      6.6 + (game.spec.length - 1.19) * 1.19 + portrait * 2.1,
    )
    cam.lookAt(follow * 0.88, 1.71, 0)
    cam.updateProjectionMatrix()
  }
  return Object.assign(update, { templates })
}
