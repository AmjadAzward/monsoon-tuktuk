import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap, randomSource } from './art'
import { prefs, save } from '../ui/settings'
import { driver, catalogue } from '../game/profile'
import type { Drive } from '../game/drive'

export function cabin(
  scene: T.Scene,
  cam: T.PerspectiveCamera,
  tuk: T.Group,
  renderer: T.WebGPURenderer,
  game: Drive,
) {
  const button = document.getElementById('view')!
  const swap = () => {
    prefs.cockpit = !prefs.cockpit
    save('cockpit', Number(prefs.cockpit))
  }
  button.onclick = swap
  window.addEventListener('keydown', (e) => {
    if (game.mode === 'driving' && e.key.toLowerCase() === 'c' && !e.repeat && !e.metaKey && !e.ctrlKey)
      swap()
  })
  const frame = new T.Group()
  cam.add(frame)
  scene.add(cam)
  const rubber = new T.MeshStandardMaterial({ color: 0x151923, roughness: 0.65 })
  const nickel = new T.MeshStandardMaterial({ color: 0x8fa8af, roughness: 0.21, metalness: 0.83 })
  const paint = new T.MeshStandardMaterial({ color: 0xffab08, metalness: 0.22, roughness: 0.28 })
  function pad(
    parent: T.Object3D,
    m: T.Material,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    r = 0.024,
  ) {
    const o = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), m)
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  const enclosed = new T.Group(),
    handlebars = new T.Group(),
    wheel = new T.Group()
  frame.add(enclosed, handlebars, wheel)
  function tube(parent: T.Group, m: T.Material, r: number, ...p: number[][]) {
    const path = new T.CatmullRomCurve3(p.map((v) => new T.Vector3(...v)))
    parent.add(new T.Mesh(new T.TubeGeometry(path, 18, r, 10), m))
  }
  pad(enclosed, rubber, 2.4, 0.32, 0.24, 0, 0.97, -1, 0.09)
  pad(enclosed, paint, 2.4, 0.56, 0.22, 0, -0.982, -1, 0.1)
  pad(enclosed, rubber, 2.4, 0.18, 0.23, 0, -0.816, -0.992, 0.078)
  const rear = new T.PerspectiveCamera(56, 2.15, 0.14, 100)
  rear.layers.enable(1)
  const rt = new T.RenderTarget(384, 178)
  for (const s of [-1, 1]) {
    tube(
      enclosed,
      paint,
      0.052,
      [s * 0.985, -0.88, -1],
      [s * 0.964, -0.2, -1],
      [s * 0.895, 0.66, -1],
      [s * 0.76, 0.87, -1],
    )
    tube(
      enclosed,
      rubber,
      0.028,
      [s * 0.934, -0.87, -1],
      [s * 0.91, -0.2, -1],
      [s * 0.84, 0.666, -1],
      [s * 0.74, 0.84, -1],
    )
    tube(frame, nickel, 0.014, [s * 0.93, -0.66, -1], [s * 0.84, -0.53, -1], [s * 0.825, -0.282, -1])
    pad(frame, rubber, 0.21, 0.265, 0.082, 0.809 * s, -0.228, -0.98, 0.041)
    pad(frame, nickel, 0.195, 0.248, 0.042, 0.809 * s, -0.228, -0.937, 0.02)
    const glass = new T.PlaneGeometry(0.18, 0.228)
    const uv = glass.attributes.uv
    for (let i = 0; i < 4; i++) uv.setX(i, (s < 0 ? 1 : 0.34) - uv.getX(i) * 0.34)
    const mirror = new T.Mesh(glass, new T.MeshBasicMaterial({ map: rt.texture, color: 0xb1d4df }))
    mirror.position.set(s * 0.81, -0.228, -0.914)
    frame.add(mirror)
    tube(
      handlebars,
      nickel,
      0.027,
      [0, -0.74, -0.8],
      [s * 0.149, -0.686, -0.795],
      [s * 0.29, -0.59, -0.757],
      [s * 0.52, -0.56, -0.74],
    )
    pad(handlebars, rubber, 0.264, 0.091, 0.114, s * 0.441, -0.556, -0.74, 0.045)
    for (let j = 0; j < 9; j++)
      pad(handlebars, rubber, 0.01, 0.102, 0.127, s * (0.34 + j * 0.024), -0.556, -0.74, 0.005)
  }
  wheel.position.set(0, -0.789, -0.605)
  const rim = new T.Mesh(new T.TorusGeometry(0.361, 0.032, 14, 74), rubber)
  wheel.add(rim)
  pad(wheel, rubber, 0.268, 0.186, 0.07, 0, 0, 0, 0.034)
  for (const s of [-1, 1]) {
    pad(wheel, rubber, 0.264, 0.071, 0.045, 0.24 * s, 0.047, 0, 0.018).rotation.z = s * 0.16
    pad(wheel, nickel, 0.185, 0.013, 0.02, 0.224 * s, 0.045, 0.027, 0.005).rotation.z = s * 0.16
    pad(wheel, rubber, 0.041, 0.314, 0.054, s * 0.09, -0.196, 0, 0.018).rotation.z = s * 0.19
  }
  pad(wheel, paint, 0.043, 0.022, 0.015, 0, 0.39, 0, 0.006)
  // Keep impact cracks near the glass edges and out of the driver's sightline.
  const rng = randomSource(1021)
  const cracks = [1, -1].map((side) => {
    const points: T.Vector3[] = []
    for (let ray = 0; ray < 9; ray++) {
      let x = side * 0.71,
        y = side * 0.37
      const angle = ray * 0.698 + rng() * 0.38
      const length = 0.04 + rng() * 0.18
      for (let k = 0; k < 7; k++) {
        const a = angle + (rng() - 0.5) * 0.93
        points.push(new T.Vector3(x, y, -1.08))
        x += (Math.cos(a) * length) / 7
        y += (Math.sin(a) * length) / 7
        points.push(new T.Vector3(x, y, -1.08))
        if (rng() < 0.25)
          points.push(
            new T.Vector3(x, y, -1.08),
            new T.Vector3(x + 0.031 * Math.cos(a + 1), y + 0.031 * Math.sin(a + 1), -1.08),
          )
      }
    }
    const crack = new T.LineSegments(
      new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({ color: 0xc4ebf2, transparent: true, opacity: 0.56 }),
    )
    enclosed.add(crack)
    return crack
  })
  const wiper = new T.Group()
  wiper.position.set(-0.41, -0.712, -1.11)
  enclosed.add(wiper)
  pad(wiper, nickel, 0.009, 0.768, 0.012, 0, 0.384, 0)
  pad(wiper, rubber, 0.018, 0.668, 0.023, 0, 0.874, 0)
  const dash = new T.Group()
  frame.add(dash)
  function meter(radius: number, material: T.Material, z: number) {
    const mesh = new T.Mesh(
      new T.CylinderGeometry(radius, radius, 0.025, 48).rotateX(Math.PI / 2),
      material,
    )
    mesh.position.z = z
    dash.add(mesh)
  }
  meter(0.174, rubber, 0)
  meter(0.152, nickel, 0.024)
  const dialMax = 180
  const face = canvasMap(512, 512, (c) => {
    c.fillStyle = '#07151c'
    c.fillRect(0, 0, 512, 512)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#9bfbe8'
    c.font = 'bold 32px Arial'
    for (let i = 0; i <= 45; i++) {
      const a = ((i / 45) * 1.5 + 0.75) * Math.PI
      c.save()
      c.translate(256, 256)
      c.rotate(a)
      c.fillStyle = i > 34 ? '#ff6633' : '#9bfbe8'
      c.fillRect(190, -2, i % 5 === 0 ? 35 : 14, 6)
      c.restore()
      if (i % 5 === 0) c.fillText(String(i * 4), 256 + 157 * Math.cos(a), 256 + 157 * Math.sin(a))
    }
  })
  meter(0.143, new T.MeshBasicMaterial({ map: face }), 0.045)
  const needle = new T.Group()
  dash.add(needle)
  pad(needle, new T.MeshBasicMaterial({ color: 0xff4821 }), 0.009, 0.132, 0.005, 0, 0.05, 0.065)
  // A backlit LCD in the lower half of the binnacle. Refresh only when the digits change.
  const lcd = canvasMap(256, 96, () => {})
  lcd.generateMipmaps = false
  lcd.minFilter = T.LinearFilter
  const display = new T.Mesh(new T.PlaneGeometry(0.147, 0.056), new T.MeshBasicMaterial({ map: lcd }))
  display.position.set(0, -0.078, 0.066)
  dash.add(display)
  const ctx = lcd.image.getContext('2d')!
  let lastReadout = ''
  function instruments() {
    const speed = Math.round(game.speed * 3.6)
    const fuel = game.free ? 10 : Math.ceil(game.fuel / 120)
    const readout = [speed, fuel, game.speedLimit, game.vehicle].join('/')
    if (readout === lastReadout) return
    lastReadout = readout
    ctx.fillStyle = '#06131a'
    ctx.fillRect(0, 0, 256, 96)
    ctx.fillStyle = speed > game.speedLimit ? '#ff6b45' : '#99fff1'
    ctx.font = '900 74px "Barlow Condensed"'
    ctx.textAlign = 'right'
    ctx.fillText(String(speed), 132, 66)
    ctx.font = '800 27px "Barlow Condensed"'
    ctx.fillText('KM/H', 221, 63)
    ctx.fillText(game.vehicle.toUpperCase(), 221, 31, 78)
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = i >= fuel ? '#273b43' : fuel <= 2 ? '#ff6645' : '#5de0b8'
      ctx.fillRect(14 + i * 23, 76, 19, 10)
    }
    lcd.needsUpdate = true
  }
  const lights = [-1, 1].map((side) => {
    const arrow = new T.Shape()
    arrow.moveTo(0.048, 0)
    for (const [x, y] of [
      [0.005, 0.034],
      [0.005, 0.013],
      [-0.044, 0.013],
      [-0.044, -0.013],
      [0.005, -0.013],
      [0.005, -0.034],
    ])
      arrow.lineTo(x, y)
    const lamp = new T.Mesh(
      new T.ShapeGeometry(arrow),
      new T.MeshBasicMaterial({ color: new T.Color(0.12, 3, 0.66) }),
    )
    lamp.position.set(side * 0.238, 0.076, 0.032)
    if (side < 0) lamp.rotation.z = Math.PI
    dash.add(lamp)
    return lamp
  })
  let lastMirror = -1,
    sweep = 0
  return (wet: number, dt: number) => {
    const active = prefs.cockpit && game.mode !== 'home'
    frame.visible = active
    tuk.visible = !active
    button.setAttribute('aria-label', active ? 'Chase camera' : 'Cockpit camera')
    if (!active) return
    instruments()
    cracks.forEach((crack, i) => (crack.visible = game.crashes > i))
    rubber.color.setHex([0x151923, 0xb26b38, 0x008e94, 0xa42339][driver.trim] ?? 0x151923)
    paint.color.set(catalogue.Paint[driver.equipped.Paint][2])
    const aspect = cam.aspect
    cam.fov = aspect < 1 ? 87 : 68
    const jolt = Math.max(0, game.grace - 1.6) * Math.sin(game.elapsed * 102)
    cam.position.set(game.x, game.spec.eye + 0.012 * Math.sin(game.distance * 1.42) + jolt * 0.12, -0.39)
    cam.rotation.set(
      -0.077 + game.pitch * 0.44,
      -game.drift * 0.12,
      T.MathUtils.clamp(game.steeringAngle * 0.017, -0.045, 0.045) + jolt * 0.1,
    )
    cam.updateProjectionMatrix()
    const height = Math.tan((cam.fov * Math.PI) / 360)
    frame.scale.set(height * aspect, height, 1)
    const bike = game.vehicle === 'Bike'
    enclosed.visible = !bike
    handlebars.visible = bike || game.vehicle === 'Tuk-tuk'
    wheel.visible = !handlebars.visible
    wheel.rotation.z = T.MathUtils.clamp(game.steeringAngle * 0.24, -0.56, 0.56)
    wheel.scale.set(Math.min(1.45, 1 / aspect), 1, 1)
    dash.position.set(0, wheel.visible ? -0.32 : -0.42, -0.765)
    dash.scale.set(Math.min(1.22, 1 / aspect), Math.min(1, aspect * 1.2), 1)
    needle.rotation.z = (0.75 - (1.5 * game.speed * 3.6) / dialMax) * Math.PI
    lights.forEach((lamp, i) => (lamp.visible = game.indicator === (i ? 1 : -1)))
    if (game.mode === 'driving') sweep += dt * (wet > 0.05 ? 2 + wet * 3 : 0)
    wiper.rotation.z = wet < 0.05 ? -1.39 : -0.56 - 0.87 * Math.cos(sweep)
    // Both mirrors sample one lower-resolution backwards camera.
    if (game.elapsed - lastMirror > 0.09 || lastMirror > game.elapsed) {
      lastMirror = game.elapsed
      rear.position.set(game.x, game.spec.eye, game.spec.length + 0.18)
      rear.lookAt(game.x, 0.85, 10)
      frame.visible = false
      renderer.setRenderTarget(rt)
      renderer.render(scene, rear)
      renderer.setRenderTarget(null)
      frame.visible = true
    }
  }
}
