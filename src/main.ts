import { Drive } from './game/drive'
import { controls } from './game/input'
import { rigVehicles } from './render/ride'
import { viewer } from './ui/viewer'
import * as T from 'three/webgpu'
import { film } from './render/lens'
import { loadArt, rigTuk } from './render/art'
import { street } from './render/street'
import { wetRoad } from './render/road'
import { monsoon } from './render/weather'
import './style.css'

const progress = (n: number) => (document.querySelector('progress')!.value = n)
const params = new URLSearchParams(location.search)
async function init() {
  const low = params.has('low') || innerWidth < 700
  const renderer = new T.WebGPURenderer({ forceWebGL: params.has('gl'), antialias: false })
  document.body.prepend(renderer.domElement)
  await renderer.init()
  document.body.dataset.backend = 'isWebGPUBackend' in renderer.backend ? 'WebGPU' : 'WebGL 2'
  progress(10)
  const art = await loadArt(renderer, progress)
  const scene = new T.Scene()
  const cam = new T.PerspectiveCamera(48, 1, 0.08, 250)
  scene.environment = art.env
  scene.environmentIntensity = 0.049
  scene.background = new T.Color(0x0a2031)
  scene.fog = new T.FogExp2(0x223950, 0.032)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.91
  scene.add(new T.HemisphereLight(0xbce6ff, 0x644156, 0.68))
  function light(c: number, p: number, x: number, y: number, z: number) {
    const l = new T.PointLight(c, p, 14)
    l.position.set(x, y, z)
    scene.add(l)
  }
  light(0xffa352, 39, -3.61, 4.74, 2.7)
  light(0x62dbff, 75, 3.86, 4, -1.71)
  light(0xffefbf, 8, 0.4, 3.15, 4)
  light(0xff4321, 12, -5, 3, -5)
  const rim = new T.DirectionalLight(0x75c5ff, 1.35)
  rim.position.set(-2, 4, -5)
  scene.add(rim)
  rigTuk(art.tuk)
  scene.add(art.tuk)
  await document.fonts.load('800 36px "Barlow Condensed"')
  const route = street(scene, art)
  const asphalt = wetRoad(art.road, low)
  scene.add(asphalt.road)
  const game = new Drive()
  const vehicles = rigVehicles(scene, art.tuk, game)
  const start = () => {
    game.start()
    document.body.dataset.mode = game.mode
  }
  controls(game, start, () => game.pause())
  const hud = document.getElementById('stats')!
  const notice = document.getElementById('notice')!
  if (import.meta.env.DEV) Object.assign(window, { drive: game })
  const rain = monsoon(scene, low)
  const update = viewer(cam, rain.density)
  const render = film(renderer, scene, cam, low)
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 1.4))
    renderer.setSize(innerWidth, innerHeight)
    cam.aspect = innerWidth / innerHeight
  }
  resize()
  addEventListener('resize', resize)
  progress(88)
  let last = performance.now()
  function frame(now: number) {
    const dt = Math.min(0.07, (now - last) / 1000)
    last = now
    for (let t = dt; t > 0; t -= 1 / 90) game.tick(Math.min(t, 1 / 90))
    if (document.body.dataset.mode !== game.mode) document.body.dataset.mode = game.mode
    if (game.mode === 'home' ? update(dt) : game.mode === 'driving') rain.clock.value += dt
    route(game.distance)
    asphalt.travel.value = game.distance
    asphalt.driver.value = game.x
    vehicles(cam, dt)
    hud.textContent =
      Math.round(game.speed * 3.6) +
      ' km/h • ' +
      Math.floor(game.distance) +
      ' m • ' +
      game.crashes +
      ' crashes'
    notice.textContent =
      game.mode === 'paused' ? 'Paused' : game.noticeTime ? game.notice : game.horn ? 'Beep!' : ''
    render()
    requestAnimationFrame(frame)
  }
  frame(last)
  progress(100)
  document.body.classList.add('ready')
}
init().catch((e) => {
  document.querySelector('#loading')!.textContent = 'Could not load the street. ' + e.message
  console.error(e)
})
