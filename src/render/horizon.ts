import * as T from 'three/webgpu'
import { districts, districtLength, forkStart, type Route } from '../game/route'
import { canvasMap, randomSource } from './art'

// Each panorama uses the storm clouds from the original skyline with a different
// horizon. The nearest buildings, trains, bridges and trees are world geometry.
const palettes = [
  ['#13384f', '#387892'],
  ['#241e47', '#ca7d78'],
  ['#123d69', '#ee9061'],
  ['#151e34', '#da8651'],
  ['#271f42', '#db78a4'],
  ['#153959', '#6fc9b0'],
  ['#20134c', '#6287dc'],
  ['#152949', '#61baba'],
  ['#1f2043', '#926cc2'],
  ['#222148', '#d69165'],
]
function panorama(id: number, city: T.Texture) {
  if (!id) return city
  const rng = randomSource(id * 891)
  const kind = districts[id].scene
  const hills = ['pass', 'lake', 'tea', 'river'].includes(kind)
  const urban = ['city', 'rail', 'port'].includes(kind)
  const water = ['river', 'lake', 'coast', 'port'].includes(kind)
  const [top, base] = palettes[id]
  return canvasMap(1536, 768, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 562)
    sky.addColorStop(0, '#030d1c')
    sky.addColorStop(0.59, top)
    sky.addColorStop(1, base)
    c.fillStyle = sky
    c.fillRect(0, 0, 1536, 768)
    c.globalCompositeOperation = 'screen'
    c.globalAlpha = 0.62
    const img = city.image as HTMLImageElement
    c.drawImage(img, 0, 0, img.width * 0.51, img.height * 0.55, 0, 0, 1536, 575)
    c.globalAlpha = 1
    for (let i = 0; i < 400; i++) {
      c.fillStyle = 'rgba(218,246,255,' + rng() * 0.65 + ')'
      c.fillRect(rng() * 1536, rng() * 426, 1.5, 1.5)
    }
    if (water || hills) {
      const x = 768 + (id % 2 ? 1 : -1) * (65 + rng() * 115),
        y = 225 + rng() * 115
      const glow = c.createRadialGradient(x, y, 0, x, y, 135)
      glow.addColorStop(0, '#ffeabf')
      glow.addColorStop(0.18, '#fee5bb57')
      glow.addColorStop(1, '#ffead400')
      c.fillStyle = glow
      c.fillRect(x - 136, y - 136, 272, 272)
      c.fillStyle = '#fff4ce'
      c.beginPath()
      c.arc(x, y, 17, 0, Math.PI * 2)
      c.fill()
    }
    c.globalCompositeOperation = 'source-over'
    if (hills)
      for (let j = 0; j < 5; j++) {
        const height = kind === 'pass' ? 211 : kind === 'river' ? 65 : 148
        const phase = rng() * 10
        const shade = c.createLinearGradient(0, 328, 0, 573)
        shade.addColorStop(0, '#0a192d')
        shade.addColorStop(1, kind === 'tea' ? '#205c52' : '#354058')
        c.fillStyle = shade
        c.globalAlpha = 0.46 + j * 0.12
        c.beginPath()
        c.moveTo(0, 768)
        for (let x = 0; x <= 1536; x += 2) {
          const y =
            485 +
            j * 17 -
            height * (0.43 + 0.29 * Math.sin(x * 0.014 + phase) + 0.17 * Math.cos(x * 0.027 + phase)) +
            Math.sin(x * 0.17) * 4 +
            rng() * 6
          c.lineTo(x, y)
          if (rng() < 0.12) {
            c.fillStyle = '#ffd287'
            c.fillRect(x, y - 2, 2, 2)
            c.fillStyle = shade
          }
        }
        c.lineTo(1536, 768)
        c.fill()
      }
    c.globalAlpha = 1
    if (urban || kind === 'air') {
      for (let j = 0; j < 3; j++) {
        for (let x = 0; x < 1536; x += 12 + rng() * 34) {
          const w = 17 + rng() * 48
          const h =
            (kind === 'city' ? 300 : kind === 'rail' ? 175 : 77) * (0.17 + rng() * 0.83) * (1 - j * 0.21)
          const y = 568 - h
          c.fillStyle = ['#30324c', '#142539', '#0a1523'][j]
          c.fillRect(x, y, w, h + 60)
          if (h > 100) {
            c.fillRect(x + 5, y - 10, w - 10, 12)
            c.fillRect(x + w * 0.51, y - 38, 1.5, 40)
            c.fillStyle = '#ff5f58'
            c.fillRect(x + w * 0.51, y - 39, 2, 2)
            c.fillStyle = kind === 'city' ? '#58deff' : '#ffc786'
            c.fillRect(x, y + 4, w, 2)
          }
          for (let u = x + 4; u < x + w - 3; u += 6)
            for (let v = y + 10; v < 568; v += 8)
              if (rng() < 0.26) {
                c.fillStyle = rng() < 0.45 ? '#f2b573' : '#739ebc'
                c.fillRect(u, v, 3, 3)
              }
        }
      }
    }
    c.fillStyle = water ? '#102a40' : '#081626'
    c.fillRect(0, 558, 1536, 210)
    for (let i = 0; i < 280; i++) {
      const x = rng() * 1536
      c.fillStyle = i % 3 ? '#ffd091' : '#acffff'
      c.fillRect(x, 554 - rng() * 5, 2, 2)
      if (water)
        for (let j = 0; j < 18; j++) {
          c.globalAlpha = 0.33 * (1 - j / 18)
          c.fillRect(x + rng() * 7 - 4, 559 + j * 3, 3 + rng() * 5, 1)
        }
      c.globalAlpha = 1
    }
  })
}
export function horizon(scene: T.Scene, city: T.Texture) {
  const textures = new Map<number, T.Texture>([[0, city]])
  function layer(order: number) {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        map: city,
        fog: false,
        transparent: true,
        depthWrite: false,
        color: 0xb4d0e0,
      }),
    )
    mesh.renderOrder = -10 + order
    scene.add(mesh)
    return mesh
  }
  const back = layer(0),
    front = layer(1)
  function show(mesh: typeof back, id: number, opacity: number) {
    if (!textures.has(id)) textures.set(id, panorama(id, city))
    mesh.material.map = textures.get(id)!
    mesh.scale.set(id ? 320 : 228, id ? 160 : 114, 1)
    mesh.position.set(id ? 0 : -24, id ? 36 : 17, -140)
    mesh.material.opacity = opacity
    mesh.visible = opacity > 0.001
  }
  return (route: Route, distance: number, daylight: number) => {
    const phase = distance / districtLength
    const index = Math.floor(phase)
    const blend = T.MathUtils.smoothstep(phase - index, forkStart / districtLength, 1)
    const fade = 1 - daylight * 0.78
    show(back, route.at(index), (fade * (1 - blend)) / (1 - blend * fade || 1))
    show(front, route.at(index + 1), blend * fade)
  }
}
