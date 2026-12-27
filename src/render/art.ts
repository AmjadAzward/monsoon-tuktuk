import * as T from 'three/webgpu'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'

export async function loadArt(renderer: T.WebGPURenderer, progress: (n: number) => void) {
  const manager = new T.LoadingManager()
  manager.onProgress = (_, done, total) => progress(10 + (65 * done) / total)
  const images = new T.TextureLoader(manager)
  const ktx = new KTX2Loader(manager).detectSupport(renderer)
  const [rasa, kavi, city, env, road, model] = await Promise.all([
    images.loadAsync('/art/rasa.webp'),
    images.loadAsync('/art/kavi.webp'),
    images.loadAsync('/art/colombo.webp'),
    new HDRLoader(manager).loadAsync('/art/city.hdr'),
    ktx.loadAsync('/art/pavement.ktx2'),
    new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).loadAsync('/art/three-wheeler.glb'),
  ])
  ktx.dispose()
  for (const map of [rasa, kavi, city]) {
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
  }
  env.mapping = T.EquirectangularReflectionMapping
  road.wrapS = road.wrapT = T.RepeatWrapping
  road.anisotropy = 4
  return { rasa, kavi, city, env, road, tuk: model.scene }
}
export type Art = Awaited<ReturnType<typeof loadArt>>

export function canvasMap(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d')!)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function randomSource(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

const halo = canvasMap(128, 128, (c) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [r, a] of [
    [0, 1],
    [0.07, 0.63],
    [0.18, 0.3],
    [0.4, 0.096],
    [0.7, 0.022],
    [1, 0],
  ])
    g.addColorStop(r, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
export function glow(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  color: number,
  w: number,
  h: number,
  strength: number,
) {
  const mat = new T.SpriteMaterial({
    map: halo,
    color,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    fog: false,
  })
  mat.color.multiplyScalar(strength)
  const sprite = new T.Sprite(mat)
  sprite.scale.set(w, h, 1)
  sprite.position.set(x, y, z)
  parent.add(sprite)
}

export function rigTuk(tuk: T.Group) {
  const rng = randomSource(792)
  const drops = canvasMap(512, 512, (c) => {
    c.fillStyle = '#777'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 4600; i++) {
      c.fillStyle = 'hsl(0 0% ' + (48 + rng() * 48) + '%)'
      c.beginPath()
      c.ellipse(rng() * 512, rng() * 512, 0.3 + rng() * 1.35, 0.6 + rng() * 1.75, 0, 0, 7)
      c.fill()
    }
  })
  drops.colorSpace = T.NoColorSpace
  drops.wrapS = drops.wrapT = T.RepeatWrapping
  drops.repeat.set(3, 2)
  tuk.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const mat: T.MeshStandardMaterial = o.material
    if (mat.name === 'Brake lens') mat.emissiveIntensity = 6
    if (mat.name === 'Running lamp') mat.emissiveIntensity = 2
    if (['Oilcloth', 'Smoked glass', 'Mango enamel'].includes(mat.name)) {
      mat.bumpMap = drops
      mat.bumpScale = mat.name === 'Oilcloth' ? 0.024 : 0.009
      if (mat.name === 'Oilcloth') {
        mat.roughnessMap = drops
        mat.roughness = 0.71
        mat.color.setHex(0x21232a)
      }
    }
  })
  // A tinted vinyl rear window, with a view of the headrest, dash and
  // street lights out of focus beyond the passenger compartment.
  const vinyl = canvasMap(768, 260, (c) => {
    const glass = c.createLinearGradient(0, 0, 0, 260)
    glass.addColorStop(0, '#071316')
    glass.addColorStop(0.65, '#3d5a61')
    glass.addColorStop(1, '#0b1820')
    c.fillStyle = glass
    c.fillRect(0, 0, 768, 260)
    c.filter = 'blur(10px)'
    for (let i = 0; i < 28; i++) {
      const x = rng() * 768
      c.fillStyle = ['#ff8112', '#cbd6eb', '#f93812', '#31dfe0'][i % 4]
      c.beginPath()
      c.arc(x, 60 + rng() * 114, rng() * 14, 0, 7)
      c.fill()
    }
    c.fillStyle = '#030608'
    c.fillRect(94, 0, 28, 260)
    c.fillRect(637, 0, 27, 260)
    c.fillRect(0, 174, 768, 120)
    c.beginPath()
    c.roundRect(236, 107, 283, 123, 41)
    c.fill()
    c.filter = 'none'
    for (let i = 0; i < 1600; i++) {
      const x = rng() * 768,
        y = rng() * 260,
        r = 0.2 + rng() ** 4 * 4
      c.fillStyle = '#03101899'
      c.beginPath()
      c.ellipse(x, y, r, r * 1.35, 0, 0, 7)
      c.fill()
      c.fillStyle = '#ceeaff88'
      c.fillRect(x - r * 0.47, y + r * 0.35, r, 0.4 + r * 0.35)
    }
  })
  const windowPane = new T.Mesh(
    new T.PlaneGeometry(0.821, 0.267),
    new T.MeshBasicMaterial({ map: vinyl, color: 0xb9c1c6 }),
  )
  windowPane.position.set(0, 1.335, 1.219)
  windowPane.rotation.x = -0.156
  tuk.add(windowPane)
  const plate = canvasMap(768, 232, (c) => {
    c.fillStyle = '#ffb900'
    c.fillRect(0, 0, 768, 232)
    c.fillStyle = '#100f10'
    c.font = '900 80px Arial'
    c.fillText('WP', 28, 112)
    c.font = 'bold 156px Arial'
    c.fillText('ABK  7325', 176, 173, 558)
    for (const x of [30, 738]) {
      c.beginPath()
      c.arc(x, 194, 8, 0, 7)
      c.fill()
    }
  })
  const decal = new T.Mesh(new T.PlaneGeometry(0.453, 0.141), new T.MeshBasicMaterial({ map: plate }))
  decal.position.set(0, 0.637, 1.269)
  decal.name = 'Registration'
  tuk.add(decal)
  const lotus = canvasMap(512, 220, (c) => {
    c.strokeStyle = '#ffcc61'
    c.lineWidth = 9
    for (let i = -2; i <= 2; i++) {
      c.save()
      c.translate(256, 199)
      c.rotate(i * 0.583)
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(-74, -90, 0, -177)
      c.quadraticCurveTo(74, -90, 0, 0)
      c.stroke()
      c.restore()
    }
  })
  const sticker = new T.Mesh(
    new T.PlaneGeometry(0.26, 0.11),
    new T.MeshBasicMaterial({ map: lotus, transparent: true }),
  )
  sticker.position.set(0, 1.044, 1.225)
  sticker.rotation.x = -0.06
  tuk.add(sticker)
  for (const s of [-1, 1]) {
    glow(tuk, s * 0.57, 0.57, 1.28, 0xff1202, 0.71, 0.69, 0.65)
    glow(tuk, s * 0.57, 0.59, 1.29, 0xff2104, 1.32, 0.062, 0.52)
  }
}
