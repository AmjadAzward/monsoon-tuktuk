import * as T from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { roads, shops, places, type World } from '../game/world'
export function island(env: T.Texture | null) {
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
        shape([0xe59758, 0x519788, 0xefca94, 0xc56750][k], a, h / 2, b, 31, h, 31)
        for (let y = 3; y < h; y += 4) shape(dark, a, y, b, 31.1, 1.4, 31.1)
        shape(white, a, h, b, 33, 0.6, 33)
      }
    }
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
    c.font = 'bold 52px sans-serif'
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
  return (w: World, player: T.Object3D, aspect: number, high: boolean, renderer: T.WebGPURenderer) => {
    marker.visible = !!w.jobs
    if (w.jobs) {
      const p = w.jobs.target
      marker.position.set(p.x, 0.08, p.z)
      rider.visible = p === w.jobs.pickup
      rider.position.set(p.x % 100 === 0 ? -6 : 0, 0, p.x % 100 === 0 ? 0 : -6)
      ring.material.color.setHex(rider.visible ? gold : 0x15ff88)
    }
    gates.forEach((a) => (a.rotation.z = (1 - w.gate) * 1.56))
    train.position.set(w.train, 0, -50)
    hazards.forEach((h, i) => {
      h.visible = i === w.event
      h.position.set(w.site[0], 0, w.site[1])
    })
    const parent = player.parent!,
      visible = player.visible,
      pos = player.position.clone(),
      rot = player.rotation.clone()
    const bike = parent.getObjectByName('island-patrol')
    if (bike?.visible) player.add(bike)
    scene.add(player)
    player.visible = true
    player.position.set(w.x, 0, w.z)
    player.rotation.y = w.yaw
    const dx = Math.sin(w.yaw),
      dz = Math.cos(w.yaw)
    cam.fov = 60 + Math.max(0, 1 - aspect) * 23
    cam.aspect = aspect
    cam.updateProjectionMatrix()
    cam.position.set(w.x + dx * 7, high ? 26 : 4.5, w.z + dz * 7)
    cam.lookAt(w.x - dx * 4, 0.75, w.z - dz * 4)
    renderer.render(scene, cam)
    if (bike?.visible) parent.add(bike)
    parent.add(player)
    player.visible = visible
    player.position.copy(pos)
    player.rotation.copy(rot)
  }
}
