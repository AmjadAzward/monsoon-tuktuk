import * as T from 'three/webgpu'
import {
  positionWorld,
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
  const p = positionWorld.xz
  const daylight = uniform(0)
  const footprint = uniform(new T.Vector2(1, 1))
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
  const border = float(1).sub(smoothstep(0.045, 0.06, abs(x.sub(5.05))))
  const light = sin(track.y.mul(0.53)).mul(0.35).add(0.62)
  const lines = vec3(0.31, 0.345, 0.365)
    .mul(lane)
    .add(vec3(0.98, 0.49, 0.04).mul(border))
    .mul(wear)
    .mul(light)
  const asphalt = vec3(0.028, 0.048, 0.071).mul(detail.b).mul(light)
  const crossing = smoothstep(0.48, 0.51, fract(x.mul(1.27)))
    .mul(float(1).sub(smoothstep(4.8, 5, x)))
    .mul(float(1).sub(smoothstep(1.4, 1.6, abs(fract(track.y.add(19).div(148.8)).sub(0.5).mul(148.8)))))
  const ground = asphalt
    .mul(daylight.mul(6).add(1))
    .add(lines)
    .add(vec3(0.27, 0.29, 0.3).mul(wear).mul(crossing))
  const fresnel = float(0.48).add(smoothstep(0, 18, abs(p.y)).mul(0.4))
  const glossy = reflected
    .mul(fresnel)
    .mul(mix(1.16, 0.44, puddle))
    .mul(detail.b.mul(1.75).add(0.24))
  const shadow = smoothstep(0.63, 1.11, length(local.div(footprint).mul(vec2(1.02, 0.61))))
  const tail = length(
    vec2(
      abs(local.x).sub(footprint.x.mul(0.56)).mul(3.5),
      p.y.sub(footprint.y.mul(1.19).add(0.45)).mul(0.69),
    ),
  )
  const red = vec3(0.37, 0.003, 0.001)
    .mul(float(1).sub(smoothstep(0.0, 1.4, tail)))
    .mul(wear)
  const beam = vec3(0.24, 0.208, 0.146)
    .mul(float(1).sub(smoothstep(0.02, 1.2, length(local.add(vec2(0, 5)).mul(vec2(0.38, 0.195))))))
    .mul(wear)
  const walk = smoothstep(5.42, 5.66, x)
  const joints = smoothstep(0.016, 0.032, fract(p.x.mul(2))).mul(
    smoothstep(0.012, 0.026, fract(track.y.mul(1.31))),
  )
  const visibility = mix(1, joints.mul(0.44).add(0.12), walk)
  mat.colorNode = ground.add(glossy).add(red).add(beam).mul(visibility).mul(shadow.mul(0.952).add(0.048))
  const road = new T.Mesh(new T.PlaneGeometry(32, 160), mat)
  road.rotation.x = -Math.PI / 2
  road.position.z = -60
  road.add(mirror.target)
  return { road, travel, driver, daylight, footprint, reflection: mirror.reflector }
}
