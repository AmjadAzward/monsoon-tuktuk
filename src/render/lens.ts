import * as T from 'three/webgpu'
import {
  pass,
  screenUV,
  length,
  smoothstep,
  vec3,
  vec4,
  texture,
  uniform,
  vec2,
  float,
  fract,
  sin,
  dot,
} from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { canvasMap, randomSource } from './art'

// The lens map encodes the local refraction direction in RG and the
// thickness of each bead in B. Leave the centre of focus clear.
function droplets() {
  const rng = randomSource(91)
  const map = canvasMap(1536, 960, (c) => {
    c.fillStyle = 'rgb(128,128,0)'
    c.fillRect(0, 0, 1536, 960)
    for (let i = 0; i < 490; i++) {
      const x = rng() * 1536,
        y = rng() * 960
      if (Math.hypot(x - 768, y - 480) < 422) continue
      const r = 1.2 + rng() ** 4 * 10
      c.save()
      c.translate(x, y)
      c.rotate(0.2 * rng())
      c.scale(r, r * (1.07 + rng() * 0.75))
      c.beginPath()
      c.arc(0, 0, 1, 0, 7)
      c.clip()
      const hue = c.createLinearGradient(-1, 0, 1, 0)
      hue.addColorStop(0, 'rgb(0,0,208)')
      hue.addColorStop(1, 'rgb(255,0,208)')
      c.fillStyle = hue
      c.fillRect(-1, -1, 2, 2)
      c.globalCompositeOperation = 'lighter'
      const tilt = c.createLinearGradient(0, -1, 0, 1)
      tilt.addColorStop(0, 'rgb(0,0,0)')
      tilt.addColorStop(1, 'rgb(0,255,0)')
      c.fillStyle = tilt
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}

export function film(renderer: T.WebGPURenderer, scene: T.Scene, cam: T.Camera, low: boolean) {
  const pipeline = new T.RenderPipeline(renderer)
  const main = pass(scene, cam)
  const color = main.getTextureNode()
  const shift = uniform(0),
    water = uniform(1)
  const radius = length(screenUV.sub(0.5))
  const vignette = smoothstep(0.21, 0.78, radius).mul(-0.58).add(1)
  let result = color.rgb
  if (!low) {
    const bead = texture(droplets(), screenUV)
    const warp = bead.rg.sub(0.502).mul(bead.b.mul(water)).mul(vec2(0.064, 0.093))
    const uv = screenUV.add(warp)
    const farFocus = smoothstep(20, 70, main.getViewZNode().negate()).mul(0.00068)
    const blur = farFocus
      .add(smoothstep(0.25, 0.72, radius).mul(0.00078))
      .add(shift)
      .add(bead.b.mul(water).mul(0.0024))
    const axis = vec2(blur, blur.mul(0.64))
    const edges = color.sample(uv.add(axis)).rgb.add(color.sample(uv.sub(axis)).rgb)
    const grain = fract(sin(dot(screenUV, vec2(732.5, 841.2))).mul(4532.1))
      .sub(0.5)
      .mul(0.0021)
    result = color
      .sample(uv)
      .rgb.mul(0.54)
      .add(edges.mul(0.23))
      .mul(float(1).sub(bead.b.mul(water).mul(0.18)))
      .add(bloom(color, 0.31, 0.39, 0.75).rgb)
      .add(grain)
  }
  pipeline.outputNode = vec4(result.mul(vignette).mul(vec3(0.94, 1, 1.04)), 1)
  const last = cam.position.clone()
  return (wet: number) => {
    water.value = wet
    shift.value = Math.min(0.003, cam.position.distanceTo(last) * 0.013)
    last.copy(cam.position)
    pipeline.render()
  }
}
