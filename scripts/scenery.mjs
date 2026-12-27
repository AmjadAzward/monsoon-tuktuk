import * as T from 'three'

// Models share a local origin at the pavement. Renderers instance the
// same indexed, compressed geometry for both sides of every street.
export function scenery({ select, finish, form, add, pipe }) {
  const metal = finish('Painted steel', 0x253036, 0.38, 0.57)
  const trunk = finish('Bark', 0x241d1a, 0.72)
  const leaf = finish('Fronds', 0x102e23, 0.52).setDoubleSided(true)
  const stone = finish('Concrete', 0x383638, 0.72)
  select('Lamp')
  pipe(metal, 0.078, [0, 0, 0], [0, 4.38, 0], [0, 5.54, 0], [-0.45, 5.98, 0], [-2.13, 6.06, 0])
  add(metal, new T.CylinderGeometry(0.128, 0.177, 1.26, 10), 0, 0.65, 0)
  for (const y of [0.09, 1.24, 5.31])
    add(metal, new T.CylinderGeometry(y > 2 ? 0.1 : 0.17, y > 2 ? 0.1 : 0.185, 0.064, 16), 0, y, 0)
  form(metal, -2.13, 6.04, 0, 1.07, 0.16, 0.42, 0.074)
  select('Shop')
  form(stone, 0, 3.5, -1.6, 6.2, 7.4, 3.18, 0.021)
  for (const [y, h, d] of [
    [0.31, 0.16, 0.56],
    [4.27, 0.11, 0.64],
    [7.15, 0.21, 0.53],
    [7.3, 0.11, 0.72],
  ])
    form(metal, 0, y, 0, 6.2, h, d, 0.015)
  for (const side of [-1, 1]) {
    const x = side * 3.058
    pipe(metal, 0.065, [x, 0.25, 0.16], [x, 7.12, 0.16])
    for (const y of [0.31, 3.92, 6.93]) form(stone, x, y, 0.118, 0.22, 0.19, 0.29, 0.036)
  }
  select('Palm')
  let state = 4865
  const rng = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  pipe(trunk, 0.145, [0, 0, 0], [-0.32, 3.6, 0.22], [-1.34, 8, 0])
  const coords = []
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      u = Math.cos(a),
      v = Math.sin(a),
      reach = 2.25 + rng() * 1.64,
      lift = 1.65 + rng() * 2.9
    const rib = (t) => [-1.34 + reach * t * u, 8 + lift * t - 3.39 * t * t, reach * t * v]
    const path = new T.CatmullRomCurve3([0, 0.34, 0.69, 1].map((t) => new T.Vector3(...rib(t))))
    add(leaf, new T.TubeGeometry(path, 7, 0.022, 4))
    for (let j = 1; j < 34; j++) {
      const t = j / 35,
        e = rib(t + 0.095)
      for (const side of [-1, 1]) {
        const w = (0.35 + rng() * 0.32) * Math.sin(t * Math.PI) ** 0.65
        coords.push(
          ...rib(t),
          ...rib(t + 0.048),
          e[0] - side * v * w,
          e[1] - w * (0.68 + rng()),
          e[2] + side * u * w,
        )
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((coords.length / 3) * 2), 2))
  g.computeVertexNormals()
  add(leaf, g)
}
