import { AdaptiveResolution } from './render/resolution'
import { rearView } from './render/mirror'
import { island } from './render/world'
import { serviceBay, damage } from './render/service'
import { junctions } from './render/junction'
import { roadView } from './render/path'
import { trafficLights } from './render/lights'
import { cabin } from './render/cabin'
import { storm } from './render/storm'
import { garage } from './ui/garage'
import { instruments } from './ui/hud'
import { stopMarker } from './render/stop'
import { Drive } from './game/drive'
import { menus } from './ui/menus'
import { prefs, level, rainModes } from './ui/settings'
import { rigVehicles } from './render/ride'
import { viewer } from './ui/viewer'
import * as T from 'three/webgpu'
import { film } from './render/lens'
import { loadArt, rigTuk } from './render/art'
import { street } from './render/street'
import { wetRoad } from './render/road'
import { monsoon } from './render/weather'
import './style.css'
import './mobile.css'

const bar = document.querySelector('progress')!
function progress(n: number) {
  bar.value = Math.max(bar.value, n)
}
const params = new URLSearchParams(location.search)
async function init() {
  let quality = level()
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
  const ambient = new T.HemisphereLight(0xbce6ff, 0x644156, 0.68)
  scene.add(ambient)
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
  await Promise.all([
    document.fonts.load('700 40px IslandSinhala', 'කඩය'),
    document.fonts.load('700 40px IslandTamil', 'தேநீர்'),
  ]).catch(() => {})
  const route = street(scene, art)
  const asphalt = wetRoad(art.road, quality === 'low')
  scene.add(asphalt.road)
  const game = new Drive()
  const mirror = rearView(renderer, game, art.tuk)
  const fork = junctions(scene, game)
  const lights = trafficLights(scene, game)
  const marker = stopMarker(scene, art.tuk, game)
  const vehicles = rigVehicles(scene, art.tuk, game)
  const bay = serviceBay(scene, game)
  const impact = damage(art.tuk, game)
  const fitLights = garage(art.tuk, game)
  const cockpit = cabin(scene, cam, art.tuk, renderer, game)
  const weatherCycle = storm(scene, rim, ambient, game)
  const hud = instruments(game)
  if (import.meta.env.DEV) Object.assign(window, { drive: game })
  const rain = monsoon(scene)
  const update = viewer(cam, game)
  const pipelines = new Map<boolean, ReturnType<typeof film>>()
  let render: (wet: number) => void
  const resolution = new AdaptiveResolution()
  function apply() {
    resolution.reset()
    quality = level()
    const low = quality === 'low'
    if (!pipelines.has(low)) pipelines.set(low, film(renderer, scene, cam, low))
    render = pipelines.get(low)!
    rain.density(rainModes[prefs.rain][1] * { high: 1, medium: 0.65, low: 0.3 }[quality])
    asphalt.reflection.resolutionScale = { high: 0.6, medium: 0.4, low: 0.23 }[quality]
    resize()
  }
  const menu = menus(game, art.city.image as CanvasImageSource, apply)
  let explore: ReturnType<typeof island> | undefined
  let redraw = true
  function resize() {
    redraw = true
    const ratio =
      Math.min(devicePixelRatio, { high: 1.4, medium: 1, low: 0.88 }[quality]) * resolution.scale
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
    // Never let the previous drawing buffer dictate the viewport after rotation.
    const { clientWidth: w, clientHeight: h } = renderer.domElement
    if (!w || !h) return
    renderer.setSize(w, h, false)
    cam.aspect = w / h
  }
  apply()
  new ResizeObserver(resize).observe(renderer.domElement)
  progress(88)
  let last = performance.now()
  function frame(now: number) {
    const interval = (now - last) / 1000
    if (
      prefs.quality === 'auto' &&
      game.mode === 'driving' &&
      !document.hidden &&
      resolution.sample(interval)
    )
      resize()
    const dt = Math.min(0.07, interval)
    last = now
    for (let t = dt; t > 0; t -= 1 / 90) game.tick(Math.min(t, 1 / 90))
    if (document.body.dataset.mode !== game.mode) {
      document.body.dataset.mode = game.mode
      redraw = true
    }
    const weather = game.mode === 'home' ? update(dt) : game.mode === 'driving'
    if (weather) rain.clock.value += dt
    const { wet, daylight } = weatherCycle()
    game.wet = wet
    menu(dt, weather ? wet : 0)
    if (!redraw && (game.mode === 'paused' || game.mode === 'over')) {
      requestAnimationFrame(frame)
      return
    }
    redraw = false
    if (game.world) {
      explore ??= island(art.env, vehicles.templates)
      vehicles(cam, dt)
      fitLights()
      hud()
      explore(game.world, art.tuk, cam.aspect, prefs.cockpit, renderer, mirror)
      requestAnimationFrame(frame)
      return
    }
    roadView.update(game.route, game.distance)
    asphalt.twoWay.value = game.twoWay ? 1 : 0
    asphalt.lighting(game)
    asphalt.shape()
    route(game.route, game.distance, (prefs.cockpit || !!game.chase) && game.mode !== 'home', daylight)
    asphalt.daylight.value = daylight
    asphalt.travel.value = game.distance
    asphalt.crossingAhead.value = game.crossingAhead
    asphalt.driver.value = game.x
    asphalt.footprint.value.set(game.spec.width / 0.655, game.spec.length / 1.19)
    rain.track.value = game.x
    rain.speed.value = game.speed
    bay()
    impact()
    asphalt.lamps.value = game.crashes >= 2 ? 0 : game.crashes ? 0.55 : 1
    fitLights()
    vehicles(cam, dt)
    marker()
    lights()
    fork()
    rain.density(wet * { high: 1, medium: 0.65, low: 0.3 }[quality])
    rain.speed.value *= 0.27 + 0.73 * wet
    cockpit(wet, dt)
    hud()
    mirror(scene, cam)
    render(wet)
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
import './expansion.css'

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('/sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      document.getElementById('offline')!.textContent =
        'Offline play ready · Scores require a connection'
    })
    .catch(() => {
      document.getElementById('offline')!.textContent = 'Offline storage unavailable'
    })
}
