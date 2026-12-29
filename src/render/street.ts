import { cart, marketClock, board, house, shrine, placeLocal, shopBoard } from './local'
import { roadView } from './path'
import {
  districts,
  blockLength,
  exitWidth,
  forkStart,
  districtLength,
  contour,
  type Route,
} from '../game/route'
import { horizon } from './horizon'
import { landmarks } from './landmarks'
import * as T from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap, glow, randomSource, type Art } from './art'

const V = T.Vector3
const basic = (color: number, intensity = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(intensity) })
const enamel = (color: number, roughness = 0.42, metalness = 0.15) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
const iron = enamel(0x253036, 0.38, 0.57),
  cable = basic(0x050b10)
const tins = [enamel(0xc64220), enamel(0xf8c055)]
const warm = basic(0xffb565, 6),
  cool = basic(0xadfaff, 5)
const pi = Math.PI
type Pt = [number, number, number]

function lightbox(title: string, color: string, vertical: boolean) {
  const w = vertical ? 256 : 960,
    h = vertical ? 960 : 288
  const tex = canvasMap(w / 2, h / 2, (c) => {
    c.scale(0.5, 0.5)
    c.fillStyle = '#100f14'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = color
    c.shadowColor = color
    c.shadowBlur = 8
    c.lineWidth = 7
    c.strokeRect(16, 16, w - 32, h - 32)
    c.fillStyle = color
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '800 ' + (vertical ? 138 : 149) + 'px "Barlow Condensed",sans-serif'
    for (let pass = 0; pass < 2; pass++) {
      if (pass) {
        c.shadowBlur = 0
        c.fillStyle = '#fff2ca'
      }
      if (vertical)
        [...title].forEach((letter, i) =>
          c.fillText(letter, w / 2, 62 + ((i + 0.5) * (h - 124)) / title.length),
        )
      else c.fillText(title, w / 2, h * 0.465, w - 100)
    }
  })
  return new T.MeshBasicMaterial({ map: tex, color: new T.Color(1.15, 1.15, 1.15) })
}

export function street(scene: T.Scene, art: Art) {
  const rng = randomSource(2498)
  const sky = horizon(scene, art.city)
  const distantTraffic = new T.Group()
  scene.add(distantTraffic)
  glow(distantTraffic, 0, 1, -55, 0x4582a6, 53, 13, 0.52)
  for (let j = 0; j < 16; j++) {
    const z = -41 - rng() * 38,
      x = (rng() - 0.5) * 10
    glow(distantTraffic, x, 0.61 + rng() * 0.75, z, x > 0 ? 0xacfaff : 0xff2106, 1.7, 1.7, 1.3)
  }

  // Recycle full blocks behind the camera. Select the next variant well
  // beyond the fog so the two neighbours never change under the driver.
  const assets = [...art.tuk.children].filter(
    (part): part is T.Mesh => part instanceof T.Mesh && /^(Lamp|Shop|Palm)/.test(part.name),
  )
  assets.forEach((part) => {
    part.updateMatrix()
    art.tuk.remove(part)
  })
  const blocks = new Map<number, T.Group>()
  const active: T.Group[] = []
  function blockId(route: Route, n: number) {
    return route.at(Math.floor(n / 4)) * 4 + (((n % 4) + 4) % 4)
  }
  function getBlock(id: number) {
    let block = blocks.get(id)
    if (!block) {
      block = new T.Group()
      buildBlock(block, art, id, assets)
      block.visible = false
      for (const o of block.children) if (o instanceof T.Sprite) o.material.fog = true
      blocks.set(id, block)
      scene.add(block)
    }
    return block
  }
  // Prepare at most one new street per idle period, including side exits.
  let pending = false
  return (route: Route, distance: number, mirrors: boolean, daylight: number) => {
    sky(route, distance, daylight)
    const area = route.district(distance).scene
    distantTraffic.visible = area === 'market' || area === 'rail' || area === 'city'
    const toFork = forkStart - (distance % districtLength)
    distantTraffic.visible &&= toFork > 54 || toFork < -20
    const far = roadView.sample(54)
    distantTraffic.position.x = far.x + 1.8 * Math.sin(distance * 0.031)
    distantTraffic.position.y = far.y
    const index = Math.floor(distance / blockLength)
    for (const block of active) block.visible = false
    active.length = 0
    for (let offset = mirrors ? -1 : 0; offset <= 2; offset++) {
      const n = index + offset
      // Build each signed approach in its own position before the fork.
      // Selecting one must never move the block at the end of another.
      if (n > 0 && n % 4 === 0) {
        const prior = n / 4 - 1
        const exits = route.exits(prior)
        for (const [i, id] of exits.entries()) {
          if (n < index && i - 1 !== route.turn(prior)) continue
          const branch = getBlock(id * 4)
          branch.visible = true
          for (const part of branch.children) if (part.userData.detail) part.visible = offset !== 2
          roadView.block(branch, n * blockLength, route.offset(prior) + (i - 1) * exitWidth)
          active.push(branch)
        }
        continue
      }
      const block = getBlock(blockId(route, n))
      block.visible = true
      for (const part of block.children) if (part.userData.detail) part.visible = offset !== 2
      roadView.block(block, n * blockLength, route.offset(Math.floor(n / 4)))
      active.push(block)
    }
    // Prepare the next block off the rendering path while the driver approaches it.
    if (!pending && window.requestIdleCallback) {
      const next = index + 3
      const id =
        next % 4 === 0
          ? route.exits(next / 4 - 1).find((area) => !blocks.has(area * 4))
          : blockId(route, next)
      if (id === undefined) return
      const block = next % 4 === 0 ? id * 4 : id
      if (blocks.has(block)) return
      pending = true
      window.requestIdleCallback(
        () => {
          pending = false
          getBlock(block)
        },
        { timeout: 400 },
      )
    }
  }
}
function buildBlock(scene: T.Group, art: Art, id: number, assets: T.Mesh[]) {
  const district = districts[Math.floor(id / 4)]
  const section = id % 4
  // The fourth block is an open junction with three driveable exits.
  if (section === 3) return
  const variant = district.scene === 'market' ? [0, 1, 3, 5][section] : id + 10
  const instances = assets.map((part) => {
    const mesh = new T.InstancedMesh(part.geometry, part.material, 12)
    mesh.count = 0
    mesh.name = part.name
    scene.add(mesh)
    return { part, mesh }
  })
  const placement = new T.Object3D()
  const matrixProduct = new T.Matrix4()
  function place(name: string, x: number, z: number, angle: number, scale = 1) {
    placement.position.set(x, 0, z)
    placement.rotation.y = angle
    placement.scale.set(1, scale, 1)
    placement.updateMatrix()
    for (const { mesh, part } of instances) {
      if (mesh.name.startsWith(name))
        mesh.setMatrixAt(mesh.count++, matrixProduct.multiplyMatrices(placement.matrix, part.matrix))
    }
  }

  const rng = randomSource(4198 + variant * 237)
  const batches = new Map<T.Material, T.BufferGeometry[]>()
  function put(g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, ry = 0) {
    if (!batches.has(m)) batches.set(m, [])
    if (g.index) g = g.toNonIndexed()
    batches.get(m)!.push(g.rotateY(ry).translate(x, y, z))
  }
  function rail(m: T.Material, x: number, y: number, z: number, w: number, h: number, d: number, r = 0) {
    put(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), m, x, y, z)
  }
  function tube(m: T.Material, r: number, ...points: Pt[]) {
    put(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((v) => new V(...v))),
        points.length * 4,
        r,
        6,
      ),
      m,
      0,
      0,
      0,
    )
  }
  const bridge = district.scene === 'river' && (section === 0 || section === 3)
  const shopsVisible = district.scene === 'market'

  const market = variant === 3
  if (bridge) {
    const strip = section === 0 ? cool : warm
    for (let j = 0; j <= 6; j++) {
      const z = 7 - j * 6.2
      tube(
        iron,
        0.163,
        [-5.9, 0, z],
        [-5.9, 5.35, z],
        [-5.15, 6.92, z],
        [0, 7.3, z],
        [5.15, 6.92, z],
        [5.9, 5.35, z],
        [5.9, 0, z],
      )
      rail(strip, 0, 7.045, z, 6, 0.057, 0.078)
      if (j === 6) continue
      for (const s of [-1, 1]) {
        tube(iron, 0.117, [s * 5.94, j % 2 ? 1 : 5.6, z], [s * 5.94, j % 2 ? 5.6 : 1, z - 6.2])
        rail(strip, s * 5.87, 1.05, z - 3.1, 0.085, 0.058, 6.2)
        rail(iron, s * 5.96, 5.4, z - 3.1, 0.23, 0.21, 6.2)
        rail(iron, s * 5.98, 0.55, z - 3.1, 0.32, 0.9, 6.2)
        glow(scene, s * 5.75, 1.1, z, section === 0 ? 0x39dcff : 0xff6a09, 2, 2, 0.75)
      }
    }
  }
  if (market) {
    for (let j = 0; j < 5; j++) {
      const z = 4 - j * 7.44
      tube(cable, 0.02, [-7, 5.3, z], [0, 4.36, z], [7, 5.3, z])
      for (let i = -5; i <= 5; i++) {
        const x = i * 1.12,
          y = 4.3 + x * x * 0.02
        put(new T.SphereGeometry(0.115, 8, 6).scale(1, 1.54, 1), i % 2 ? warm : cool, x, y, z)
        if (i % 3 === 0) glow(scene, x, y, z + 0.12, 0xff8d33, 1.3, 1.5, 0.74)
      }
    }
  }
  const shops = [art.rasa, art.kavi].map(
    (map) => new T.MeshBasicMaterial({ map, color: new T.Color(0.95, 1, 1.08) }),
  )
  // Independent shop bays. The left row reads from near to far, the right
  // row in reverse so lettering and interior perspective stay upright.
  function shop(s: number, z: number, style: number, bay: number, height: number) {
    const w = 6.2,
      x = (8 + rng() * 0.65) * s
    const edges = style === 0 ? [0, 0.356, 0.672, 1] : [0, 0.329, 0.663, 1]
    const facade = new T.PlaneGeometry(w, height)
    const uv = facade.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) ? edges[bay + 1] : edges[bay])
    put(facade, shops[style], x, height / 2 + 0.15, z, (-s * pi) / 2)
    place('Shop', x, z, (-s * pi) / 2, height / 7)
    // Fold a second UV section over a pitched awning, including the valance.
    if ((style === 0 && bay !== 2) || (style === 1 && bay === 1)) {
      const v = style === 1 ? 0.535 : bay === 1 ? 0.486 : 0.586
      const depth = 1.31
      const y = 0.15 + height * v
      const awning = facade.clone()
      const pos = awning.getAttribute('position'),
        uvs = awning.getAttribute('uv')
      for (let i = 0; i < pos.count; i++) {
        const top = uvs.getY(i)
        uvs.setY(i, v - (1 - top) * 0.092)
        pos.setXYZ(i, pos.getX(i), -0.53 * (1 - top), depth * (1 - top))
      }
      awning.computeVertexNormals()
      put(awning, shops[style], x, y, z, (-s * pi) / 2)
      const lip = facade.clone(),
        luv = lip.getAttribute('uv')
      for (let i = 0; i < luv.count; i++) luv.setY(i, v - 0.117 + luv.getY(i) * 0.025)
      put(lip.scale(1, 0.22 / height, 1), shops[style], x - s * depth, y - 0.64, z, (-s * pi) / 2)
      rail(iron, x - (s * depth) / 2, y - 0.565, z, depth, 0.095, w)
      rail(warm, x - s * 0.92, y - 0.636, z, 0.061, 0.04, w * 0.72)
    }
    // Tea tins on counters under the shop awnings.
    if (bay === 1) {
      rail(iron, x - s * 0.46, 0.62, z, 0.79, 1.03, 4.7)
      for (let i = 0; i < 9; i++) {
        const centre = z - 2 + i * 0.49
        rail(tins[i % 2], x - s * 0.83, 1.26, centre, 0.12, 0.21, 0.29)
        rail(iron, x - s * 0.83, 1.395, centre, 0.14, 0.046, 0.3)
      }
    }
    if (!(style === 0 && bay === 1)) {
      const cold = style === 1 ? bay === 0 : bay === 2
      glow(scene, x - s * 0.55, 2.55, z, cold ? 0x4bfbff : 0xff7b25, 6, 4, 0.27)
    }
  }

  if (!shopsVisible && !bridge) landmarks(district, section, { scene, put, place, lightbox, shop, rng })
  if (shopsVisible && section === 1) placeLocal(scene, marketClock(), -8.8, -8.4, 0.22, 0.82)
  if (shopsVisible || district.scene === 'rail') {
    placeLocal(scene, cart(section + (shopsVisible ? 0 : 3)), -6.9, -11.8, 0.63, 0.87)
    placeLocal(scene, cart((section + 5) % 8), 6.9, -19.2, -0.68, 0.88)
  }
  if (district.scene === 'lake' && section !== 1) placeLocal(scene, house(section), 13, -10, -pi / 2)
  if (district.scene === 'tea' && section === 0) placeLocal(scene, shrine(1), 13, -18, -pi / 2)
  if (district.scene === 'coast' && section === 0) placeLocal(scene, cart(1), -7.96, -18, 0.75)
  const curbLight = enamel(0x696457),
    curbDark = enamel(0x191b1e)
  const curb = new RoundedBoxGeometry(0.34, 0.21, 0.947, 1, 0.024)
  const curbs = new T.InstancedMesh(curb, curbLight, 76)
  const matrix = new T.Matrix4()
  let count = 0
  for (const s of [-1, 1]) {
    for (let j = 0; j < 38; j++) {
      curbs.setMatrixAt(count, matrix.makeTranslation(s * 5.52, 0.082, 6.9 - (j * 37.2) / 38))
      curbs.setColorAt(count++, j % 2 === 0 ? curbDark.color : new T.Color(0.86, 0.84, 0.74))
    }
    if (shopsVisible)
      for (let i = 0; i < 6; i++) {
        if (section === 1 && s === -1 && i === 2) continue
        const style = (Math.floor(i / 3) + variant + (s === 1 ? 1 : 0)) % 2
        const bay = ((s === 1 ? 2 - (i % 3) : i % 3) + variant) % 3
        shop(s, 4 - i * 6.2 + (s === 1 ? -1.25 : 0), style, bay, 5.92 + rng() * 1.6)
      }
    if (shopsVisible)
      for (let i = 0; i < 3; i++) {
        const z = 2.2 - 12.4 * i + (s === 1 ? -3.15 : 0)
        const x = s * 5.98,
          lx = s * 3.85
        const cold = ((i + variant) % 3 === 1) !== (s === 1)
        place('Lamp', x, z, s === 1 ? 0 : pi)
        rail(cold ? cool : warm, lx, 5.953, z, 0.96, 0.062, 0.311, 0.022)
        glow(scene, lx, 5.91, z + 0.06, cold ? 0x7fe9ff : 0xff973e, 5.7, 5.45, 1.23)
        glow(scene, lx, 5.946, z + 0.08, cold ? 0xb7ffff : 0xffcf73, 8.1, 0.12, 0.61)
        {
          for (let j = 0; j < 4; j++) {
            const y = 5.46 + j * 0.14
            tube(
              cable,
              j === 0 ? 0.022 : 0.011,
              [x, y, z],
              [x + s * 0.27, y - 0.68 - rng() * 0.53, z + 6],
              [x, y, z + 12.4],
            )
          }
        }
        if ((i + variant) % 3 !== 2)
          place(
            'Palm',
            s * (6.33 + rng() * 0.53),
            z - 5.1,
            (s === 1 ? 0 : pi) + rng() - 0.5,
            0.81 + rng() * 0.26,
          )
      }
  }
  scene.add(curbs)
  if (shopsVisible)
    for (let k = 0; k < 1; k++)
      for (let j = 0; j < 2; j++) {
        const z = -16 - k * 20 - rng() * 2.7
        tube(
          cable,
          j === 0 ? 0.023 : 0.013,
          [-8, 7.12, z],
          [1, 6.44 + j * 0.237, z + 1.3],
          [8, 7.5, z + 3.7],
        )
      }
  if (shopsVisible) {
    const text = [
      ['පිටකොටුව', 'புறக்கோட்டை  •  PETTAH'],
      ['ඔරලෝසු කණුව', 'CLOCK TOWER'],
      ['පලතුරු', 'பழங்கள்  •  FRUIT MARKET'],
      ['රෙදි පිළි', 'TEXTILES'],
    ][section]
    rail(iron, -6.64, 3.88, -1, 2.8, 0.085, 0.2)
    put(new T.PlaneGeometry(2.55, 0.85), board(text, '#104039'), -6.64, 3.35, -1, 0.25)
  }
  const signs: [number, number, string, string, boolean][] = [
    [-1, -7.5, 'HOTEL', '#ff3926', true],
    [1, -5.6, 'KAVI TEA', '#ffbe43', false],
    [1, -14.5, 'OPEN', '#34ffdf', true],
    [-1, -17, 'NILA', '#35ecff', false],
    [1, -27, 'ROOMS', '#ff3545', true],
    [-1, -31, 'CAFE', '#ff9f37', true],
  ]
  const names = [
    'MANGO',
    'TEA',
    'LOTUS',
    'SPICE',
    'RASA',
    'LIME',
    'CAFE',
    'NILA',
    'RICE',
    'KAVI',
    'OPEN',
  ]
  if (shopsVisible)
    for (const [s, z, label, color, vert] of signs) {
      const title = variant ? names[(variant * 3 + Math.round(-z)) % names.length] : label
      const w = vert ? 0.83 : 2.29,
        h = vert ? 3.18 : 0.73,
        y = vert ? 4.4 : 3.44,
        x = s * (vert ? 6.54 : 6.84)
      rail(iron, s * 7.3, y + h * 0.37, z, 2.44, 0.074, 0.087)
      rail(iron, x, y, z, w + 0.08, h + 0.08, 0.23, 0.035)
      put(
        new T.PlaneGeometry(w, h),
        vert ? lightbox(title, color, true) : shopBoard((section * 2 + (s === 1 ? 4 : 5)) % 8),
        x,
        y,
        z + 0.12,
      )
      glow(scene, x, y, z + 0.19, Number('0x' + color.slice(1)), vert ? 3.6 : 5, vert ? 5.3 : 2, 0.36)
    }
  // Low shopfront clutter, pavement railings and utility markings.
  const timber = enamel(0x805f42, 0.76)
  const paint = basic(0xffbc57, 0.75)
  const foliage = enamel(0x47743a)
  for (const s of [-1, 1]) {
    if (!shopsVisible) continue
    for (let i = 0; i < 24; i++) {
      const z = 3 - i * 1.54
      const x = s * 5.84
      if (i % 6 >= 4) continue
      put(new T.CylinderGeometry(0.041, 0.051, 0.86, 10), iron, x, 0.51, z)
      put(new T.CylinderGeometry(0.049, 0.049, 0.108, 10), paint, x, 0.775, z)
      if (i % 6 !== 3) {
        for (const y of [0.51, 0.93]) tube(iron, 0.029, [x, y, z], [x, y, z - 1.54])
      }
    }
    for (const z of [-1, -3.6, -9.5, -14, -23]) {
      const x = s * 7.23
      for (let i = 0; i < 3; i++) {
        const h = 0.11 + i * 0.33
        rail(timber, x, h, z, 0.73, 0.036, 0.92)
        for (let j = 0; j < 3; j++) {
          rail(timber, x - 0.34 * s, h + 0.07 + j * 0.102, z, 0.067, 0.084, 0.91)
          rail(timber, x, h + 0.07 + j * 0.102, z + 0.43, 0.73, 0.084, 0.056)
        }
        for (const e of [-1, 1]) rail(iron, x - 0.375 * s, h + 0.153, z + e * 0.31, 0.016, 0.31, 0.058)
      }
      for (let j = 0; j < 21; j++)
        put(
          new T.IcosahedronGeometry(0.112, 0),
          foliage,
          x - 0.23 + (j % 3) * 0.21,
          0.985 + rng() * 0.11,
          z - 0.35 + Math.floor(j / 3) * 0.117,
        )
    }
  }
  for (const [m, list] of batches) {
    const batch = new T.Mesh(mergeGeometries(list), m)
    batch.userData.detail = [timber, foliage, paint].includes(m as T.MeshStandardMaterial)
    scene.add(batch)
    list.forEach((g) => g.dispose())
  }
  // Bend each cached block once, including instanced kerbs, palms and shop bays.
  const start = section * blockLength
  function shift(p: T.Vector3) {
    const d = contour(Math.floor(id / 4), start - p.z)
    p.x += d.x
    p.y += d.y
  }
  const vertex = new T.Vector3()
  for (const obj of scene.children) {
    if (obj instanceof T.InstancedMesh) {
      for (let i = 0; i < obj.count; i++) {
        obj.getMatrixAt(i, matrixProduct)
        shift(vertex.setFromMatrixPosition(matrixProduct))
        obj.setMatrixAt(i, matrixProduct.setPosition(vertex))
      }
    } else if (obj instanceof T.Mesh) {
      const pos = obj.geometry.attributes.position
      for (let i = 0; i < pos.count; i++) {
        shift(vertex.fromBufferAttribute(pos, i))
        pos.setXYZ(i, vertex.x, vertex.y, vertex.z)
      }
    } else shift(obj.position)
  }
}
