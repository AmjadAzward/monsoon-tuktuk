import * as T from 'three/webgpu'
import { laneWidth, types, half, type Drive, type Kind, type Vehicle } from '../game/drive'
import { glow } from './art'
export function rigVehicles(scene: T.Scene, tuk: T.Group, game: Drive) {
  const templates = { Car: new T.Group(), Bike: new T.Group(), Bus: new T.Group() }
  const pivots = new Map<string, T.Group>()
  const chassis = new T.Group()
  tuk.add(chassis)
  for (const part of [...tuk.children]) {
    if (part === chassis) continue
    const kind = types.find((t) => part.name.startsWith(t))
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
        ;(wheel ? tuk : chassis).add(pivot)
      }
      pivots.get(id)!.attach(part)
    } else chassis.add(part)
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
    for (const part of model.children) {
      if (!(part instanceof T.Mesh)) continue
      if (part.material.name === 'Lacquer' || part.material.name === 'Cobalt') {
        part.material = part.material.clone()
        part.material.color.setHex(paints[(index + (kind === 'Car' ? 0 : 1)) % paints.length])
      }
      part.userData.fine = ['Polished nickel', 'Indicators', 'Running lamp'].includes(part.material.name)
    }
    for (const side of [-1, 1])
      glow(
        model,
        side * (kind === 'Car' ? 0.66 : kind === 'Bus' ? 0.99 : 0.09),
        kind === 'Car' ? 0.7 : 0.85,
        half[kind] + 0.07,
        0xff2505,
        1.1,
        0.66,
        0.68,
      )
    list.push(model)
    scene.add(model)
    return model
  }
  let follow = 0
  const blade = new T.Vector3(0, -0.244, 0.97).normalize()
  return (cam: T.PerspectiveCamera, dt: number) => {
    const home = game.mode === 'home'
    const x = home ? 0 : game.x
    // Keep paint and accessories stable when a closer vehicle is overtaken.
    for (const [v, m] of assigned)
      if (home || !v.live || v.ahead > 76) {
        m.visible = false
        assigned.delete(v)
      }
    for (const v of game.fleet) {
      if (!v.live || home || v.ahead > 76) continue
      const model = assigned.get(v) ?? acquire(v.kind)
      model.visible = true
      assigned.set(v, model)
      model.position.set(v.lane * laneWidth, 0, -v.ahead)
      for (const part of model.children) if (part.userData.fine) part.visible = v.ahead < 34
    }

    const turn = home ? 0 : T.MathUtils.clamp((x - game.lane * laneWidth) * 0.65, -1, 1)
    const bump = home ? 0 : Math.sin(game.distance * 1.5) * Math.min(0.014, game.speed * 0.001)
    const shake = home ? 0 : Math.max(0, game.grace - 1.54) * 0.42
    tuk.position.x = x
    tuk.rotation.y = turn * 0.16
    chassis.rotation.z = -turn * 0.083 + shake * 0.44
    chassis.position.y = bump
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
      3.08 + portrait * 1.3 + bump + shake * Math.cos(76 * game.elapsed),
      6.6 + portrait * 2.1,
    )
    cam.lookAt(follow * 0.88, 1.71, 0)
    cam.updateProjectionMatrix()
  }
}
