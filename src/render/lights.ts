import { roadView } from './path'
import * as T from 'three/webgpu'
import { type Drive } from '../game/drive'
import { lineAt, nextLight, phaseAt } from '../game/lights'
import { glow } from './art'

export function trafficLights(scene: T.Scene, game: Drive) {
  const gantry = new T.Group()
  scene.add(gantry)
  const steel = new T.MeshStandardMaterial({ color: 0x8095a2, metalness: 0.42 })
  const shell = new T.MeshStandardMaterial({ color: 0x10161a })
  const trim = new T.MeshBasicMaterial({ color: 0xe1a52e })
  const dark = new T.MeshBasicMaterial({ color: 0x212932 })
  function box(x: number, y: number, z: number, w: number, h: number, d: number, mat: T.Material) {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), mat)
    part.position.set(x, y, z)
    gantry.add(part)
  }
  box(0, 6.2, 0, 11.1, 0.16, 0.2, steel)
  const faces = { red: new T.Group(), amber: new T.Group(), green: new T.Group() }
  gantry.add(...Object.values(faces))
  const lens = new T.CircleGeometry(0.188, 24)
  for (const side of [-1, 1]) {
    const post = side * 5.47
    box(post, 3.1, 0, 0.2, 6.2, 0.2, steel)
    box(post, 0.5, 0, 0.31, 1, 0.31, shell)
    box(post, 0.87, 0, 0.32, 0.12, 0.32, trim)
    const x = side * 2.5
    box(x, 5.37, 0, 0.67, 1.64, 0.32, trim)
    box(x, 5.37, 0.1, 0.59, 1.56, 0.18, shell)
    for (const [i, name] of (['red', 'amber', 'green'] as const).entries()) {
      const y = 5.87 - i * 0.5
      const tint = [0xff180d, 0xffa100, 0x00ff81][i]
      const unlit = new T.Mesh(lens, dark)
      unlit.position.set(x, y, 0.2)
      gantry.add(unlit)
      box(x, y + 0.22, 0.32, 0.48, 0.04, 0.29, shell)
      const lamp = new T.Mesh(
        lens,
        new T.MeshBasicMaterial({
          color: new T.Color(tint).multiplyScalar(3),
          fog: false,
        }),
      )
      lamp.position.set(x, y, 0.21)
      faces[name].add(lamp)
      glow(faces[name], x, y, 0.28, tint, 2.4, 2.4, 1.45)
    }
  }
  const officer = new T.Group()
  scene.add(officer)
  for (const [x, y, a, b, mat] of [
    [0, 0.45, 0.34, 0.9, shell],
    [0, 1.14, 0.49, 0.68, trim],
    [0, 1.65, 0.3, 0.36, steel],
    [0, 1.86, 0.38, 0.1, shell],
    [0.35, 1.37, 0.33, 0.22, dark],
    [0.38, 1.39, 0.1, 0.1, trim],
  ] as const) {
    const part = new T.Mesh(new T.BoxGeometry(a, b, 0.3), mat)
    part.position.set(x, y, a === 0.1 ? 0.18 : 0)
    officer.add(part)
  }
  const camera = new T.Group()
  scene.add(camera)
  const pole = new T.Mesh(new T.CylinderGeometry(0.07, 0.1, 4), steel)
  pole.position.y = 2
  const boxCamera = new T.Mesh(new T.BoxGeometry(0.68, 0.89, 0.56), trim)
  boxCamera.position.y = 3.85
  const lensCamera = new T.Mesh(new T.CircleGeometry(0.2, 20), shell)
  lensCamera.position.set(0, 3.94, 0.29)
  camera.add(pole, boxCamera, lensCamera)
  return () => {
    officer.visible = game.radarAhead < 28 && game.radarAhead > -8
    if (officer.visible) roadView.place(officer, game.radarAhead + game.spec.length, -5.5)
    const gap = game.cameraAhead + game.spec.length
    camera.visible = gap > -8 && gap < 78
    if (camera.visible) roadView.place(camera, gap, 5.33)
    // Keep the lights overhead while the back of the vehicle clears the line.
    const index = nextLight(game.distance - 12)
    const ahead = lineAt(index) - game.distance
    gantry.visible = game.mode !== 'home' && ahead < 145
    roadView.place(gantry, ahead + 2)
    const color = phaseAt(index, game.elapsed)
    faces.red.visible = color === 'red'
    faces.amber.visible = color === 'amber'
    faces.green.visible = color === 'green'
  }
}
