import { roadView } from './path'
import { vehicles } from '../game/vehicles'
import * as T from 'three/webgpu'
import { laneWidth, walkingSeconds, type Drive } from '../game/drive'
import { canvasMap, glow } from './art'
export function stopMarker(scene: T.Scene, tuk: T.Group, game: Drive) {
  const root = new T.Group(),
    passenger = new T.Group()
  for (const part of [...tuk.children]) if (part.name.startsWith('Passenger')) passenger.add(part)
  const walker = passenger.clone()
  scene.add(walker)

  scene.add(root)
  const queue = Array.from({ length: vehicles.Van.seats }, (_, i) => {
    const person = i ? passenger.clone() : passenger
    if (i)
      person.traverse((o) => {
        if (o instanceof T.Mesh && ['Raincoat', 'Umbrella'].includes(o.material.name)) {
          o.material = o.material.clone()
          o.material.color.setHex([0, 0x13aaaf, 0x794bd1, 0xe76025, 0x4589f1, 0xbddb3a][i])
        }
      })
    person.position.z = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.44
    person.scale.setScalar(1 - 0.035 * (i % 3))
    root.add(person)
    return person
  })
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
    const ahead = game.crossingAhead
    const step = game.crossed === game.crossAt ? 1 - game.crossing / walkingSeconds : 0
    walker.visible = game.mode !== 'home' && ahead < 65
    roadView.place(
      walker,
      ahead,
      -5.27 + step * 10.54,
      step > 0 && step < 1 ? 0.042 * Math.abs(Math.sin(step * 36)) : 0,
      1.57,
    )
    const f = game.fares
    root.visible = !game.free && game.mode !== 'home' && f.remaining < Math.max(72, game.speed * 2.6)
    roadView.place(root, f.remaining, f.side * laneWidth)
    const tint = f.onboard ? 0x37ffd6 : 0xffbd19
    zone.material.color.setHex(tint).multiplyScalar(1.38)
    flare.visible = !f.onboard
    queue.forEach((person, i) => {
      person.visible = !f.onboard && i < f.party
      person.position.x = f.side * (1.9 + 0.18 * (i % 2))
      person.rotation.y = -f.side * (0.55 + 0.065 * i)
    })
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
