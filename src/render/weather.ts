import * as T from 'three/webgpu'
import {
  attribute,
  float,
  fract,
  length,
  positionLocal,
  uniform,
  uv,
  vec3,
  smoothstep,
  abs,
  varying,
} from 'three/tsl'
import { randomSource } from './art'

export function monsoon(scene: T.Scene, low: boolean) {
  const clock = uniform(0)
  const rng = randomSource(7351)
  const layers: T.InstancedBufferGeometry[] = []
  function layer(count: number, splash: boolean) {
    const g = new T.InstancedBufferGeometry()
    const base = new T.PlaneGeometry(1, 1)
    g.index = base.index
    g.attributes = base.attributes
    const data = Float32Array.from({ length: count * 4 }, () => rng())
    g.setAttribute('rainSeed', new T.InstancedBufferAttribute(data, 4))
    const r = attribute('rainSeed', 'vec4')
    const mat = new T.MeshBasicNodeMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
    })
    const phase = fract(clock.mul(r.w.add(splash ? 1.6 : 1.05)).add(r.z))
    const x = r.x.sub(0.5).mul(splash ? 11 : 20),
      z = r.y.mul(-29).add(7)
    const t = varying(phase)
    const edge = float(1).sub(smoothstep(0.03, 0.5, abs(uv().x.sub(0.5))))
    if (splash) {
      const radius = phase.mul(0.09).add(0.019)
      mat.positionNode = vec3(
        x.add(positionLocal.x.mul(radius)),
        0.008,
        z.add(positionLocal.y.mul(radius)),
      )
      const ring = float(1).sub(smoothstep(0.02, 0.12, abs(length(uv().sub(0.5)).sub(0.36))))
      mat.opacityNode = ring.mul(t.oneMinus()).mul(0.107)
    } else {
      const dy = positionLocal.y.mul(r.w.mul(0.27).add(0.086))
      mat.positionNode = vec3(
        x.add(phase.mul(0.89)).sub(dy.mul(0.107)).add(positionLocal.x.mul(0.009)),
        phase.oneMinus().mul(8.3).add(dy),
        z,
      )
      mat.opacityNode = edge.mul(uv().y.oneMinus()).mul(0.128)
    }
    mat.colorNode = vec3(0.48, 0.74, 0.98)
    const mesh = new T.Mesh(g, mat)
    mesh.frustumCulled = false
    mesh.renderOrder = 10
    scene.add(mesh)
    layers.push(g)
  }
  layer(low ? 2600 : 8200, false)
  layer(low ? 800 : 3100, true)
  function density(scale: number) {
    for (const g of layers) g.instanceCount = Math.floor(g.attributes.rainSeed.count * scale)
  }
  density(1)
  return { clock, density }
}
