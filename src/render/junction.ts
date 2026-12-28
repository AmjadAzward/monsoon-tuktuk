import * as T from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { districts, districtLength, junction, forkStart, fork, exitWidth } from '../game/route'
import type { Drive } from '../game/drive'
import { canvasMap } from './art'
import { roadView } from './path'

export function junctions(scene: T.Scene, game: Drive) {
  const root = new T.Group()
  scene.add(root)
  const signs = districts.map(
    (d) =>
      new T.MeshBasicMaterial({
        map: canvasMap(512, 112, (c) => {
          c.fillStyle = '#064a43'
          c.fillRect(0, 0, 512, 112)
          c.lineWidth = 5
          c.fillStyle = c.strokeStyle = 'white'
          c.strokeRect(5, 5, 502, 102)
          c.font = '800 73px "Barlow Condensed"'
          c.textAlign = 'center'
          c.fillText(d.name.toUpperCase(), 256, 81, 455)
        }),
      }),
  )
  const pavement = new T.MeshBasicMaterial({ color: 0x253342 })
  const edge = new T.MeshBasicMaterial({ color: 0xffce61 })
  const steel = new T.MeshStandardMaterial({ color: 0x749098 })
  const white = new T.MeshBasicMaterial({ color: 0xb8c6c7 })
  const branches = [-1, 0, 1].map((side) => {
    const pieces = new Map<T.Material, T.BufferGeometry[]>()
    function box(m: T.Material, x: number, y: number, s: number, w: number, h: number, d: number) {
      if (!pieces.has(m)) pieces.set(m, [])
      pieces.get(m)!.push(new T.BoxGeometry(w, h, d).translate(x, y, -s))
    }
    // Paint an arrow on each approach lane before the three roads diverge.
    const arrow = new T.Shape()
    arrow.moveTo(-0.1, -1.6)
    arrow.lineTo(0.1, -1.6)
    arrow.lineTo(0.1, 0.55)
    arrow.lineTo(0.6, 0.28)
    arrow.lineTo(0, 1.6)
    arrow.lineTo(-0.6, 0.28)
    arrow.lineTo(-0.1, 0.55)
    arrow.closePath()
    const marking = new T.ShapeGeometry(arrow)
      .rotateX(-Math.PI / 2)
      .rotateY(-side * 0.55)
      .translate(side * 3.44, 0.025, -(forkStart - 4))
    root.add(new T.Mesh(marking, white))
    const exit = side * exitWidth
    const sign = new T.Mesh(new T.PlaneGeometry(6.4, 1.4), signs[0])
    sign.position.set(exit, 6.6, -140)
    root.add(sign)
    for (const dir of [-1, 1]) {
      box(steel, exit + dir * 5.55, 3.65, 141, 0.14, 7.3, 0.14)
      for (let i = 0; i < 6; i++) {
        const s = 129 + i * 2.8
        const x = side * fork(s) + dir * 5.58
        box(steel, x, 0.49, s, 0.13, 0.98, 0.13)
        box(edge, x, 0.91, s, 0.16, 0.15, 0.16)
      }
    }
    box(steel, exit, 7.3, 141, 11.3, 0.16, 0.16)
    const spur = new T.Group()
    root.add(spur)
    const start = forkStart
    const road = new T.PlaneGeometry(10.5, 74, 1, 74)
    const pos = road.attributes.position
    for (let i = 0; i <= 74; i++) {
      const s = start + i
      for (const dir of [-1, 1])
        pos.setXYZ(2 * i + (1 - dir) / 2, side * fork(s) + dir * 5.25, -0.018, -s)
      if (i > 14)
        for (const dir of [-1, 1]) {
          const middle = (fork(s) + fork(s + 1)) * 0.5
          const delta = side * (fork(s + 1) - fork(s))
          const angle = -Math.atan(delta)
          const mark = (x: number, w: number) => {
            if (!pieces.has(white)) pieces.set(white, [])
            pieces
              .get(white)!
              .push(
                new T.BoxGeometry(w, 0.006, Math.hypot(1, delta))
                  .rotateY(angle)
                  .translate(side * middle + dir * x, -0.01, -s - 0.5),
              )
          }
          mark(5, 0.12)
          if (i % 6 < 3) mark(1.72, 0.09)
        }
    }
    spur.add(new T.Mesh(road, pavement))
    for (const [mat, geometries] of pieces) {
      const mesh = new T.Mesh(mergeGeometries(geometries), mat)
      ;(mat === white ? spur : root).add(mesh)
    }
    return { side, sign, spur }
  })
  return () => {
    const n = game.section - (game.distance % districtLength < 9 && game.section > 0 ? 1 : 0)
    const origin = n * districtLength
    root.visible = game.mode !== 'home' && origin + junction - game.distance < 94
    if (!root.visible) return
    roadView.block(root, origin, game.route.offset(n))
    const exits = game.route.exits(n)
    for (const { side, sign, spur } of branches) {
      sign.material = signs[exits[side + 1]]
      spur.visible = game.route.turn(n) !== side
    }
  }
}
