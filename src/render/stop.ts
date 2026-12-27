import * as T from 'three/webgpu'
import { laneWidth, type Drive } from '../game/drive'
import { canvasMap, glow } from './art'
export function stopMarker(scene: T.Scene, tuk: T.Group, game: Drive) {
  const root = new T.Group(),
    passenger = new T.Group()
  for (const part of [...tuk.children]) if (part.name.startsWith('Passenger')) passenger.add(part)
  const walker = passenger.clone()
  scene.add(walker)

  scene.add(root)
  root.add(passenger)
  const texture = canvasMap(256, 768, (c) => {
    c.fillStyle = '#ffffff20'
    c.fillRect(0, 0, 256, 768)
    c.strokeStyle = 'white'
    c.lineWidth = 6
    c.strokeRect(5, 5, 246, 758)
    for (let y = 96; y < 760; y += 150) {
      c.beginPath()
      c.moveTo(62, y)
      c.lineTo(128, y - 44)
      c.lineTo(194, y)
      c.stroke()
    }
  })
  const zone = new T.Mesh(
    new T.PlaneGeometry(2.95, 12),
    new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: T.FrontSide }),
  )
  zone.position.y = 0.024
  zone.rotation.x = -Math.PI / 2
  root.add(zone)
  const disc = canvasMap(192, 224, (c) => {
    c.fillStyle = 'white'
    c.beginPath()
    c.arc(96, 93, 89, 0, 7)
    c.fill()
    c.beginPath()
    c.moveTo(63, 164)
    c.lineTo(96, 218)
    c.lineTo(129, 164)
    c.fill()
    c.fillStyle = '#06131f'
    c.beginPath()
    c.arc(96, 67, 23, 0, 7)
    c.fill()
    c.beginPath()
    c.roundRect(49, 98, 94, 42, [36, 36, 8, 8])
    c.fill()
  })
  const pin = new T.Sprite(new T.SpriteMaterial({ map: disc, depthWrite: false, transparent: true }))
  root.add(pin)
  const flare = new T.Group()
  root.add(flare)
  glow(flare, 0, 1.5, 0, 0xffbc39, 4, 5, 0.66)
  return () => {
    const ahead = game.crossAt - game.distance
    const step = game.crossed === game.crossAt ? 1 - game.crossing / 5.5 : 0
    walker.visible = game.mode !== 'home' && ahead < 65
    walker.position.set(
      -5.27 + step * 10.54,
      step > 0 && step < 1 ? 0.042 * Math.abs(Math.sin(step * 36)) : 0,
      -ahead,
    )
    walker.rotation.y = 1.57
    const f = game.fares
    root.visible = !game.free && game.mode !== 'home' && f.remaining < 72
    root.position.set(f.side * laneWidth, 0, -f.remaining)
    const tint = f.onboard ? 0x37ffd6 : 0xffbd19
    zone.material.color.setHex(tint).multiplyScalar(1.38)
    passenger.visible = flare.visible = !f.onboard
    passenger.position.x = f.side * 1.72
    passenger.rotation.y = -f.side * 0.55
    flare.position.x = passenger.position.x
    pin.material.color.setHex(tint)
    const size = Math.max(0.8, f.remaining * 0.083)
    pin.position.set(
      f.onboard ? 0 : f.side * 1.46,
      2.71 + size * 0.5 + 0.09 * Math.sin(game.elapsed * 5),
      0,
    )
    pin.scale.set(size, size * 1.16, 1)
  }
}
