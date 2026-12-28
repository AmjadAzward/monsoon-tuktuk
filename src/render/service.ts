import * as T from 'three/webgpu'
import type { Drive } from '../game/drive'
import { roadView } from './path'
import { canvasMap, glow } from './art'

export function serviceBay(scene: T.Scene, game: Drive) {
  const bay = new T.Group()
  scene.add(bay)
  const green = new T.MeshBasicMaterial({ color: 0x27efaf })
  const white = new T.MeshStandardMaterial({ color: 0xe4f3ff })
  const dark = new T.MeshStandardMaterial({ color: 0x1c2938 })
  function box(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat)
    m.position.set(x, y, z)
    bay.add(m)
  }
  const sign = canvasMap(512, 128, (c) => {
    c.fillStyle = '#004839'
    c.fillRect(0, 0, 512, 128)
    c.font = '800 85px "Barlow Condensed"'
    c.textAlign = 'center'
    c.fillStyle = 'white'
    c.fillText('FUEL + REPAIR', 256, 94, 474)
  })
  const panel = new T.Mesh(new T.PlaneGeometry(3.8, 0.95), new T.MeshBasicMaterial({ map: sign }))
  panel.position.set(4, 4.75, 2.02)
  bay.add(panel)
  box(dark, 4, 4.34, 0, 3.85, 0.24, 4)
  box(green, 4, 4.19, 0, 3.85, 0.063, 4)
  for (const s of [-1, 1]) {
    box(white, 5.36, 2.21, s * 1.68, 0.14, 4.42, 0.15)
    box(green, 5.28, 0.83, s * 1.4, 0.52, 1.64, 0.69)
    box(dark, 5, 1.17, s * 1.4, 0.08, 0.34, 0.47)
    box(white, 4.96, 1.2, s * 1.4, 0.02, 0.126, 0.33)
    glow(bay, 3.84, 4, s * 1.4, 0x45ffcf, 2.2, 1.5, 0.8)
  }
  return () => {
    const gap = game.serviceAhead
    bay.visible = game.mode !== 'home' && gap < 48
    if (bay.visible) roadView.place(bay, gap)
  }
}

export function damage(tuk: T.Group, game: Drive) {
  // Clone only player body panels. Traffic templates keep their original geometry.
  const panels: Array<(level: number) => void> = []
  tuk.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    if (o.material.name === 'Running lamp') panels.push((level) => (o.visible = level < 2))
    if (o.material.name !== 'Mango enamel') return
    const geo = (o.geometry = o.geometry.clone())
    const pos = geo.attributes.position
    const base = pos.clone()
    panels.push((level) => {
      for (let i = 0; i < pos.count; i++) {
        const x = base.getX(i),
          y = base.getY(i),
          z = base.getZ(i)
        const dent = Math.exp(-8 * ((x - 0.36) ** 2 + (y - 0.66) ** 2))
        pos.setXYZ(i, x, y, z - Math.sign(z) * dent * 0.075 * level)
      }
      pos.needsUpdate = true
      geo.computeVertexNormals()
    })
  })
  const fumes = new T.Group()
  tuk.add(fumes)
  const smoke = canvasMap(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 1, 32, 32, 32)
    g.addColorStop(0, '#aab9c9')
    g.addColorStop(1, '#57667900')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })
  const puffs = Array.from({ length: 9 }, () => {
    const p = new T.Sprite(new T.SpriteMaterial({ map: smoke, transparent: true, depthWrite: false }))
    fumes.add(p)
    return p
  })
  let last = 0
  return () => {
    const level = Math.min(2, game.crashes)
    if (level !== last) {
      panels.forEach((update) => update(level))
      last = level
    }
    fumes.visible = level === 2
    if (fumes.visible)
      puffs.forEach((p, i) => {
        const t = (game.elapsed * 0.83 + i / 9) % 1
        p.position.set(
          game.spec.width * 0.67 + 0.16 * Math.sin(i * 4 + t * 7),
          0.54 + 2.5 * t,
          -game.spec.length * 0.8 + t * game.speed * 0.23,
        )
        p.scale.setScalar(0.45 + 1.36 * t)
        p.material.opacity = 0.67 * (1 - t)
      })
  }
}
