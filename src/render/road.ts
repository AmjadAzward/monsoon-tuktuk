import { roadView } from './path'
import { forkStart } from '../game/route'
import { firstLine, signalSpacing } from '../game/lights'
import { crossingSpacing, type Drive, type Vehicle, half, width, laneWidth } from '../game/drive'
import * as T from 'three/webgpu'
import {
  uv,
  uniform,
  abs,
  float,
  smoothstep,
  reflector,
  texture,
  vec2,
  vec3,
  screenUV,
  mix,
  sin,
  fract,
  length,
} from 'three/tsl'

// A half-resolution planar reflection, broken up with two scales of scanned
// aggregate. The blue channel contains packed albedo / roughness variation.
export function wetRoad(map: T.Texture, low: boolean) {
  const mat = new T.MeshBasicNodeMaterial()
  const p = vec2(uv().x.mul(32).sub(16), float(20).sub(uv().y.mul(160)))
  const daylight = uniform(0)
  const wetness = uniform(1)
  const brake = uniform(0)
  const aim = uniform(0)
  const twoWay = uniform(0)
  const visibleAhead = uniform(150)
  const footprint = uniform(new T.Vector2(1, 1))
  const crossingAhead = uniform(0)
  const travel = uniform(0),
    driver = uniform(0)
  const track = p.sub(vec2(0, travel)),
    local = p.sub(vec2(driver, 0))
  const detail = texture(map, track.mul(0.27))
  const pool = texture(map, track.mul(vec2(0.031, 0.068)))
  const puddle = smoothstep(0.35, 0.59, pool.b)
  const mirror = reflector({ resolutionScale: low ? 0.25 : 0.6, bounces: false })
  const ripple = detail.rg.sub(0.5).mul(vec2(0.039, 0.39)).mul(puddle.mul(0.95).add(0.19))
  const offset = ripple.add(pool.rg.sub(0.5).mul(vec2(0.016, 0.126)))
  const reflected = mirror.sample(screenUV.flipX().add(offset)).rgb
  const x = abs(p.x)
  const wear = detail.b.mul(2.1).sub(0.27).saturate()
  const lane = float(1)
    .sub(smoothstep(0.045, 0.065, abs(x.sub(1.72))))
    .mul(smoothstep(0.49, 0.51, fract(track.y.add(1.61).div(5.9))))
  const segment = fract(track.y.negate().div(crossingSpacing)).mul(crossingSpacing)
  const approach = smoothstep(108, 113, segment).mul(smoothstep(126, 130, segment).oneMinus())
  const border = float(1)
    .sub(smoothstep(0.045, 0.06, abs(x.sub(5.05))))
    .mul(approach.oneMinus())
  const light = sin(track.y.mul(0.53)).mul(0.35).add(0.62)
  const divider = smoothstep(0.055, 0.085, abs(p.x.sub(1.72)))
    .oneMinus()
    .mul(twoWay)
  const lines = vec3(0.31, 0.345, 0.365)
    .mul(lane)
    .add(vec3(0.98, 0.56, 0.06).mul(border.add(divider)))
    .mul(wear)
    .mul(light)
  const asphalt = vec3(0.028, 0.048, 0.071).mul(detail.b).mul(light)
  // Forward is negative Z. Repeat around the walker's position so the paint
  // stays on the road when the simulation advances to the next crossing.
  const offsetZ = p.y.add(crossingAhead)
  const fromCenter = abs(offsetZ.sub(offsetZ.div(crossingSpacing).round().mul(crossingSpacing)))
  const band = smoothstep(1.45, 1.55, fromCenter).oneMinus()
  const stripe = abs(fract(x.mul(1.25).add(0.5)).sub(0.5))
  const crossing = smoothstep(0.25, 0.3, stripe)
    .oneMinus()
    .mul(band)
    .mul(smoothstep(5, 5.05, x).oneMinus())
  const stopZ = track.y.add(firstLine)
  const stopLine = smoothstep(
    0.2,
    0.26,
    abs(stopZ.sub(stopZ.div(signalSpacing).round().mul(signalSpacing))),
  )
    .oneMinus()
    .mul(smoothstep(5, 5.05, x).oneMinus())
  const paint = crossing.add(stopLine)
  const ground = asphalt
    .mul(daylight.mul(6).add(1))
    .add(lines.mul(band.oneMinus()))
    .add(vec3(0.52, 0.55, 0.56).mul(wear.mul(0.45).add(0.55)).mul(paint))
  const fresnel = float(0.48).add(smoothstep(0, 18, abs(p.y)).mul(0.4))
  const glossy = reflected
    .mul(fresnel)
    .mul(wetness.mul(0.68).add(0.32))
    .mul(paint.mul(-0.65).add(1))
    .mul(mix(1.16, 0.44, puddle))
    .mul(detail.b.mul(1.75).add(0.24))
  const shadow = smoothstep(0.63, 1.11, length(local.div(footprint).mul(vec2(1.02, 0.61))))
  // Near-field tyre and chassis shadows share the existing asphalt pass.
  // The uniforms store centre and inverse half-extents in road coordinates.
  const shadows = Array.from({ length: 3 }, () => uniform(new T.Vector4(0, 200, 1, 1)))
  let shade = shadow.mul(0.952).add(0.048)
  for (const rect of shadows) {
    const offset = p.sub(rect.xy).mul(rect.zw)
    const falloff = smoothstep(0.54, 1.35, length(offset))
    shade = shade.mul(falloff.mul(0.78).add(0.22))
  }
  const closest: Vehicle[] = []
  function lighting(game: Drive) {
    wetness.value = game.wet
    brake.value = game.brake ? 1 : 0
    aim.value = T.MathUtils.clamp(-game.steeringAngle * 0.075 + game.drift * 0.18, -0.27, 0.27)
    closest.length = 0
    if (game.mode !== 'home')
      for (const v of game.fleet) {
        if (!v.live || v.ahead < -7 || v.ahead > 42) continue
        let i = 0
        while (i < closest.length && Math.abs(closest[i].ahead) < Math.abs(v.ahead)) i++
        if (i < shadows.length) {
          closest.splice(i, 0, v)
          if (closest.length > shadows.length) closest.pop()
        }
      }
    for (let i = 0; i < shadows.length; i++) {
      const v = closest[i]
      const rect = shadows[i].value
      if (v) rect.set(v.track * laneWidth, -v.ahead, 1 / width[v.kind], 1 / half[v.kind])
      else rect.set(0, 200, 1, 1)
    }
  }
  const tail = length(
    vec2(
      abs(local.x).sub(footprint.x.mul(0.56)).mul(3.5),
      p.y.sub(footprint.y.mul(1.19).add(0.45)).mul(0.69),
    ),
  )
  const red = vec3(0.37, 0.003, 0.001)
    .mul(float(1).sub(smoothstep(0.0, 1.4, tail)))
    .mul(brake.mul(1.65).add(0.7))
    .mul(wetness.mul(0.65).add(0.35))
    .mul(wear)
  const lamps = uniform(1)
  // Twin cones widen down the road and sweep with the front wheels.
  const depth = p.y.negate()
  const focus = abs(local.x.sub(aim.mul(depth))).sub(footprint.x.mul(0.52))
  const spread = depth.max(0).mul(0.19).add(0.57)
  const beam = vec3(0.29, 0.254, 0.168)
    .mul(smoothstep(0.12, 1.1, abs(focus).div(spread)).oneMinus())
    .mul(smoothstep(0.55, 2.9, depth))
    .mul(smoothstep(3, 18, depth).oneMinus())
    .mul(daylight.mul(-0.84).add(1))
    .mul(wear)
  // Only reveal the reflective strip beyond the split as the car enters
  // its branch. The three fixed roads underneath keep their positions.
  mat.maskNode = p.y
    .greaterThan(visibleAhead.negate())
    .and(
      x.lessThan(
        mix(16, 5.35, smoothstep(104, 112, segment).mul(smoothstep(143, 149, segment).oneMinus())),
      ),
    )
  const walk = smoothstep(5.42, 5.66, x)
  const joints = smoothstep(0.016, 0.032, fract(p.x.mul(2))).mul(
    smoothstep(0.012, 0.026, fract(track.y.mul(1.31))),
  )
  const visibility = mix(1, joints.mul(0.44).add(0.12), walk)
  mat.colorNode = ground.add(glossy).add(red).add(beam.mul(lamps)).mul(visibility).mul(shade)
  const geometry = new T.PlaneGeometry(32, 160, 1, 160)
  const pos = geometry.attributes.position
  const road = new T.Mesh(geometry, mat)
  road.frustumCulled = false
  let previousRoute: typeof roadView.route | undefined
  let previousDistance = -1
  function shape() {
    // Don't rebuild and upload 322 vertices while idling or on the title screen.
    if (previousRoute === roadView.route && previousDistance === roadView.distance) return
    previousRoute = roadView.route
    previousDistance = roadView.distance
    const toFork = forkStart - (roadView.distance % crossingSpacing)
    const fade = T.MathUtils.smoothstep(toFork, 0, 52) + T.MathUtils.smoothstep(-toFork, 0, 16)
    visibleAhead.value = T.MathUtils.lerp(Math.max(5, toFork + 6), 150, fade)
    for (let i = 0; i <= 160; i++) {
      const p = roadView.sample(140 - i)
      pos.setXYZ(2 * i, p.x - 16, 80 - i, p.y)
      pos.setXYZ(2 * i + 1, p.x + 16, 80 - i, p.y)
    }
    pos.needsUpdate = true
  }
  road.rotation.x = -Math.PI / 2
  road.position.z = -60
  road.add(mirror.target)
  return {
    road,
    twoWay,
    shape,
    lighting,
    travel,
    crossingAhead,
    driver,
    daylight,
    lamps,
    footprint,
    reflection: mirror.reflector,
  }
}
