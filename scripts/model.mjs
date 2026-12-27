import { scenery } from './scenery.mjs'
// Author the rickshaw in metres, facing -Z. Batch rigid parts by finish.
import * as T from 'three'
import { fleet } from './fleet.mjs'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'

const doc = new Document(),
  scene = doc.createScene(),
  buffer = doc.createBuffer()
const parts = new Map()
const finish = (name, rgb, rough, metal = 0, glow = [0, 0, 0]) =>
  doc
    .createMaterial(name)
    .setBaseColorFactor([...new T.Color(rgb).toArray(), 1])
    .setRoughnessFactor(rough)
    .setMetallicFactor(metal)
    .setEmissiveFactor(glow)
const paint = finish('Mango enamel', 0xffab08, 0.25, 0.22)
const trim = finish('Rubber', 0x121216, 0.52)
const hood = finish('Oilcloth', 0x15141b, 0.39)
const chrome = finish('Polished nickel', 0xd2d6db, 0.2, 0.88)
const glass = finish('Smoked glass', 0x071822, 0.09, 0.38)
const stripe = finish('Saffron piping', 0xffb326, 0.38, 0.2)
const red = finish('Brake lens', 0xf42a0a, 0.21, 0.1, [1, 0.006, 0.001])
const amber = finish('Indicators', 0xff7303, 0.25, 0.1, [0.65, 0.105, 0.001])
const white = finish('Running lamp', 0xffede0, 0.26, 0.1, [1, 0.8, 0.46])
const pi = Math.PI
let group = 'Coachwork'
function add(mat, geo, x = 0, y = 0, z = 0) {
  if (geo.index) geo = geo.toNonIndexed()
  geo.translate(x, y, z)
  const key = group + '|' + mat.getName()
  if (!parts.has(key)) parts.set(key, { mat, geos: [] })
  parts.get(key).geos.push(geo)
}
function form(mat, x, y, z, w, h, d, r = 0.018, ax = 0, ay = 0) {
  add(mat, new RoundedBoxGeometry(w, h, d, 2, r).rotateX(ax).rotateY(ay), x, y, z)
}
function pipe(mat, r, ...path) {
  add(
    mat,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(path.map((v) => new T.Vector3(...v))),
      path.length * 4,
      r,
      8,
    ),
  )
}
function disc(mat, x, y, z, r, depth, ax = pi / 2) {
  add(mat, new T.CylinderGeometry(r, r, depth, 32).rotateX(ax), x, y, z)
}
// Superelliptic body stations [height, half-width, front, back, shape exponent].
function shell(mat, stations, cloth = false) {
  const points = [],
    indices = [],
    uv = [],
    n = 100
  const pow = (u, k) => Math.sign(u) * Math.pow(Math.abs(u) < 1e-8 ? 0 : Math.abs(u), k)
  for (const [i, [y, w, a, b, k = 0.31]] of stations.entries()) {
    for (let j = 0; j <= n; j++) {
      const t = (j * 2 * pi) / n,
        x = w * pow(Math.sin(t), k)
      let z = (a + b + (b - a) * pow(Math.cos(t), k)) / 2
      if (cloth) z += 0.006 * Math.sin(x * 23 + y * 8) * Math.sin(x * 42 - y * 4)
      points.push(x, y, z)
      uv.push(j / n, i / (stations.length - 1))
      const q = i * (n + 1) + j
      if (i && j < n) indices.push(q - n - 1, q - n, q, q, q - n, q + 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  // Match normals on either side of the UV seam down the rear centre.
  const normals = geo.attributes.normal
  for (let i = 0; i < stations.length; i++) {
    const a = i * (n + 1),
      b = a + n
    const v = new T.Vector3().fromBufferAttribute(normals, a)
    v.add(new T.Vector3().fromBufferAttribute(normals, b)).normalize()
    for (const id of [a, b]) normals.setXYZ(id, v.x, v.y, v.z)
  }
  add(mat, geo)
}
form(trim, 0, 0.31, 0, 1.05, 0.18, 2.13, 0.075)
form(paint, 0, 0.425, 0, 1.39, 0.14, 2.13, 0.055)
shell(paint, [
  [0.32, 0.59, 0.05, 1.12],
  [0.365, 0.675, 0.03, 1.19],
  [0.46, 0.693, 0.015, 1.21],
  [0.78, 0.701, 0.01, 1.215],
  [0.872, 0.697, 0.01, 1.2],
  [0.904, 0.672, 0.03, 1.175],
])
shell(trim, [
  [0.826, 0.703, 0.005, 1.213],
  [0.855, 0.703, 0.005, 1.213],
])
shell(chrome, [
  [0.854, 0.704, 0.005, 1.214],
  [0.862, 0.704, 0.005, 1.214],
])
// Rolled fabric rear and arched roof.
const back = [
  [0.875, 0.685, 0.39, 1.186],
  [0.891, 0.712, 0.39, 1.214],
  [0.935, 0.713, 0.39, 1.217],
]
for (let i = 1; i <= 15; i++) {
  const t = i / 15
  back.push([
    0.935 + 0.701 * t,
    0.713 - 0.047 * t,
    0.39 + 0.14 * t,
    1.217 - 0.106 * t * t,
    0.28 + 0.14 * t,
  ])
}
shell(hood, back, true)
shell(hood, [
  [1.558, 0.617, -1.065, 1.046],
  [1.59, 0.674, -1.115, 1.113],
  [1.63, 0.685, -1.135, 1.126],
  [1.708, 0.679, -1.114, 1.111],
  [1.781, 0.624, -1.044, 1.06],
  [1.83, 0.54, -0.97, 0.967],
  [1.867, 0.37, -0.85, 0.84],
  [1.896, 0.01, -0.2, 0.2],
  [1.896, 0, 0, 0],
])
shell(stripe, [
  [1.615, 0.685, -1.135, 1.124],
  [1.628, 0.687, -1.136, 1.128],
])
shell(trim, [
  [0.889, 0.715, 0.39, 1.218],
  [0.919, 0.718, 0.39, 1.22],
])
form(trim, 0, 1.335, 1.173, 0.946, 0.372, 0.064, 0.032, -0.156)
form(chrome, 0, 1.335, 1.191, 0.868, 0.306, 0.036, 0.018, -0.156)
form(glass, 0, 1.335, 1.199, 0.855, 0.292, 0.032, 0.016, -0.156)
for (let i = -2; i <= 2; i++)
  form(trim, 0, 1.335 + i * 0.046, 1.216 - i * 0.00725, 0.817, 0.002, 0.002, 0.001)
// Rear service hatch with pressed louvres and registration frame.
form(trim, 0, 0.601, 1.209, 0.962, 0.423, 0.022, 0.011)
form(paint, 0, 0.601, 1.22, 0.946, 0.41, 0.026, 0.013)
form(trim, 0, 0.637, 1.25, 0.48, 0.17, 0.035)
form(chrome, 0, 0.745, 1.25, 0.19, 0.042, 0.067)
form(white, 0, 0.724, 1.269, 0.136, 0.009, 0.022)
for (let j = -5; j <= 5; j++) disc(chrome, j * 0.109, 0.935, 1.224 - 0.029 * (j / 5) ** 6, 0.009, 0.009)
pipe(
  chrome,
  0.029,
  [-0.705, 0.317, 0.88],
  [-0.688, 0.311, 1.15],
  [-0.585, 0.31, 1.255],
  [0, 0.31, 1.287],
  [0.585, 0.31, 1.255],
  [0.688, 0.311, 1.15],
  [0.705, 0.317, 0.88],
)
form(trim, 0, 0.342, 1.198, 1.254, 0.09, 0.094, 0.038)
disc(chrome, -0.385, 0.192, 1.141, 0.044, 0.271)
disc(trim, -0.385, 0.192, 1.278, 0.036, 0.005)
for (const s of [-1, 1]) {
  for (let i = 0; i < 7; i++) {
    form(trim, s * 0.353, 0.479 + i * 0.039, 1.235, 0.145, 0.021, 0.012, 0.006)
    form(paint, s * 0.353, 0.489 + i * 0.039, 1.238, 0.151, 0.014, 0.018, 0.007, 0.22)
  }
  for (let j = 0; j < 2; j++) form(trim, s * 0.13, 0.461 + j * 0.038, 1.234, 0.201, 0.018, 0.012)
  form(trim, s * 0.549, 0.605, 1.179, 0.177, 0.37, 0.096, 0.043, 0, s * 0.245)
  form(chrome, s * 0.559, 0.605, 1.212, 0.151, 0.34, 0.05, 0.023, 0, s * 0.245)
  for (const [m, y, h] of [
    [red, 0.579, 0.15],
    [amber, 0.712, 0.088],
    [red, 0.474, 0.043],
  ]) {
    form(m, s * 0.565, y, 1.235, 0.127, h, 0.045, 0.02, 0, s * 0.245)
    for (let i = 1; i < h / 0.011; i++)
      form(m, s * 0.57, y - h / 2 + i * 0.011, 1.258, 0.103, 0.003, 0.004, 0.001, 0, s * 0.245)
  }
  form(trim, s * 0.49, 0.317, 1.267, 0.125, 0.112, 0.087, 0.025)
  form(trim, s * 0.568, 0.187, 1.026, 0.231, 0.306, 0.024, 0.011, 0.1)
  form(stripe, s * 0.568, 0.089, 1.031, 0.193, 0.012, 0.006)
  pipe(
    trim,
    0.012,
    [s * 0.543, 0.923, 1.195],
    [s * 0.53, 1.19, 1.171],
    [s * 0.509, 1.44, 1.129],
    [s * 0.464, 1.61, 1.077],
  )
  pipe(chrome, 0.018, [s * 0.638, 0.86, 0.39], [s * 0.638, 1.605, 0.51])
  pipe(chrome, 0.019, [s * 0.645, 0.425, -0.89], [s * 0.645, 1.608, -0.91])
  pipe(chrome, 0.012, [s * 0.65, 1, -0.915], [s * 0.86, 1.2, -0.96], [s * 0.916, 1.325, -0.95])
  form(trim, s * 0.909, 1.352, -0.944, 0.165, 0.224, 0.073, 0.036, 0.07, s * 0.46)
  form(chrome, s * 0.921, 1.352, -0.917, 0.146, 0.204, 0.04, 0.02, 0.07, s * 0.46)
  pipe(chrome, 0.024, [s * 0.703, 0.364, -0.93], [s * 0.733, 0.363, -0.72], [s * 0.733, 0.363, 0.77])
  form(trim, s * 0.671, 1.605, -0.22, 0.084, 0.115, 1.481, 0.042)
  form(stripe, s * 0.679, 1.594, -0.22, 0.082, 0.01, 1.36)
  form(paint, s * 0.597, 0.653, -0.976, 0.113, 0.48, 0.307, 0.045)
}
// Step plates, passenger grab rail, floor mat and steering assembly.
form(trim, 0, 0.493, -0.441, 1.361, 0.031, 0.923, 0.015)
for (let i = 0; i < 12; i++) form(hood, 0, 0.513, -0.82 + i * 0.066, 1.31, 0.014, 0.031, 0.007)
for (const s of [-1, 1]) {
  pipe(
    chrome,
    0.014,
    [s * 0.692, 0.547, -0.906],
    [s * 0.692, 0.547, -0.26],
    [s * 0.692, 0.741, -0.08],
    [s * 0.684, 0.744, 0.23],
  )
  form(trim, s * 0.707, 0.633, 0.219, 0.019, 0.048, 0.312, 0.009)
  form(chrome, s * 0.718, 0.632, 0.22, 0.013, 0.022, 0.256, 0.006)
  form(trim, s * 0.696, 0.469, -0.45, 0.025, 0.037, 0.819, 0.012)
  pipe(trim, 0.018, [0, 0.913, -0.865], [s * 0.194, 0.974, -0.795], [s * 0.347, 0.94, -0.69])
  pipe(
    chrome,
    0.014,
    [s * 0.529, 0.487, -0.155],
    [s * 0.528, 1.147, -0.133],
    [s * 0.317, 1.183, -0.146],
    [0, 1.183, -0.146],
  )
}
form(hood, 0, 0.809, -0.891, 0.644, 0.213, 0.274, 0.075)
pipe(chrome, 0.029, [0, 0.516, -0.835], [0, 0.947, -0.865])
form(trim, 0, 0.617, 0.383, 1.187, 0.16, 0.6, 0.079)
form(trim, 0, 0.914, 0.727, 1.191, 0.456, 0.18, 0.073, -0.14)
form(trim, 0, 0.75, -0.354, 0.675, 0.166, 0.463, 0.08)
form(trim, 0, 0.94, -0.165, 0.631, 0.39, 0.12, 0.052)
form(hood, 0, 1.126, -0.162, 0.653, 0.073, 0.153, 0.033)
form(paint, 0, 0.752, -1.122, 1.228, 0.572, 0.465, 0.215)
form(trim, 0, 1.305, -1.111, 1.234, 0.758, 0.156, 0.076, -0.247)
form(glass, 0, 1.305, -1.114, 1.189, 0.721, 0.163, 0.08, -0.247)
group = 'Wiper'
pipe(trim, 0.011, [-0.45, 1.02, -1.28], [0.127, 1.28, -1.219], [0.345, 1.42, -1.185])
group = 'Coachwork'
disc(chrome, 0, 0.787, -1.349, 0.144, 0.082)
disc(white, 0, 0.787, -1.395, 0.119, 0.035)
for (const [x, z, id] of [
  [-0.585, 0.693, 'Left'],
  [0.585, 0.693, 'Right'],
  [0, -1.087, 'Front'],
]) {
  group = id + ' wheel'
  for (let i = -1; i <= 1; i++)
    add(trim, new T.TorusGeometry(0.184, 0.067, 12, 40).rotateY(pi / 2), x + i * 0.017, 0.251, z)
  add(chrome, new T.CylinderGeometry(0.138, 0.138, 0.172, 32).rotateZ(pi / 2), x, 0.251, z)
  for (let k = 0; k < 6; k++)
    add(
      trim,
      new T.CylinderGeometry(0.022, 0.022, 0.176, 12).rotateZ(pi / 2),
      x,
      0.251 + 0.091 * Math.sin((k * pi) / 3),
      z + 0.091 * Math.cos((k * pi) / 3),
    )
}
fleet({
  select: (name) => (group = name),
  add,
  finish,
  form,
  pipe,
  disc,
  shell,
  trim,
  chrome,
  glass,
  red,
  white,
  amber,
})
scenery({ select: (name) => (group = name), finish, form, add, pipe })
function accessor(type, array) {
  return doc.createAccessor().setType(type).setArray(array).setBuffer(buffer)
}
for (const [name, { mat, geos }] of parts) {
  const geo = mergeVertices(mergeGeometries(geos), 0.00001)
  const primitive = doc
    .createPrimitive()
    .setMaterial(mat)
    .setIndices(accessor('SCALAR', geo.index.array))
  for (const [key, attr, type] of [
    ['POSITION', 'position', 'VEC3'],
    ['NORMAL', 'normal', 'VEC3'],
    ['TEXCOORD_0', 'uv', 'VEC2'],
  ])
    primitive.setAttribute(key, accessor(type, geo.attributes[attr].array))
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive)))
}
await MeshoptEncoder.ready
await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'high' }))
await new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
  .write('public/art/three-wheeler.glb', doc)
