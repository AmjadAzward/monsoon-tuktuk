// Shared metre scale with the player, headlights facing -Z.
import * as T from 'three'
export function fleet({
  select,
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
}) {
  const lacquer = finish('Lacquer', 0xc36634, 0.22, 0.32)
  const ivory = finish('Cream', 0xf4d6a0, 0.31, 0.21)
  const blue = finish('Cobalt', 0x14558f, 0.31, 0.26)
  const leather = finish('Jacket', 0x326366, 0.5)
  const pi = Math.PI
  function tyre(x, y, z, w) {
    add(trim, new T.TorusGeometry(y - w, w, 8, 24).rotateY(pi / 2), x, y, z)
    add(chrome, new T.CylinderGeometry(y - w * 1.33, y - w * 1.33, w * 1.7, 18).rotateZ(pi / 2), x, y, z)
    add(trim, new T.CylinderGeometry(y * 0.28, y * 0.28, w * 1.9, 18).rotateZ(pi / 2), x, y, z)
  }
  select('Car')
  shell(lacquer, [
    [0.19, 0.77, -1.91, 1.92],
    [0.31, 0.876, -2, 2.02],
    [0.58, 0.9, -2.04, 2.03],
    [0.83, 0.884, -1.91, 1.98],
    [0.95, 0.83, -1.68, 1.87],
    [0.975, 0.77, -1.45, 1.74],
    [0.98, 0, 0, 0],
  ])
  shell(glass, [
    [0.9, 0.85, -1.38, 1.72],
    [1.35, 0.726, -0.77, 1.11],
    [1.459, 0.695, -0.54, 0.92],
  ])
  form(lacquer, 0, 1.455, 0.18, 1.38, 0.09, 1.52, 0.044)
  form(trim, 0, 0.263, 0.01, 1.5, 0.232, 3.93, 0.08)
  form(trim, 0, 0.473, 2.016, 1.58, 0.096, 0.06)
  form(amber, 0, 0.57, 2.046, 0.383, 0.124, 0.022)
  form(red, 0, 0.69, 2.049, 1.51, 0.033, 0.027)
  form(red, 0, 1.373, 1.093, 0.31, 0.024, 0.033)
  form(chrome, 0, 0.873, 1.951, 1.33, 0.021, 0.043)
  for (const s of [-1, 1]) {
    for (const z of [-1.267, 1.257]) tyre(s * 0.804, 0.324, z, 0.11)
    pipe(
      lacquer,
      0.048,
      [s * 0.813, 0.908, 1.58],
      [s * 0.666, 1.431, 0.86],
      [s * 0.668, 1.431, -0.51],
      [s * 0.811, 0.911, -1.34],
    )
    pipe(trim, 0.045, [s * 0.829, 0.932, -0.13], [s * 0.69, 1.45, -0.12])
    form(lacquer, s * 0.961, 1.032, -0.893, 0.226, 0.134, 0.152, 0.064)
    form(red, s * 0.64, 0.705, 1.991, 0.351, 0.126, 0.114, 0.051, 0, s * 0.27)
    form(white, s * 0.64, 0.757, -1.952, 0.352, 0.086, 0.091, 0.039, 0, -s * 0.31)
  }
  select('Bus')
  form(blue, 0, 1.28, 0, 2.39, 1.91, 7.43, 0.205)
  form(ivory, 0, 2.43, 0, 2.355, 1.46, 7.382, 0.178)
  form(blue, 0, 3.144, 0, 2.28, 0.11, 7.18, 0.05)
  form(trim, 0, 0.457, 0, 2.41, 0.257, 7.64, 0.08)
  form(chrome, 0, 0.605, 0, 2.39, 0.081, 7.585)
  form(ivory, 0, 1.362, 0, 2.403, 0.132, 7.466)
  form(amber, 0, 0.822, 3.751, 0.49, 0.148, 0.035)
  for (const s of [-1, 1]) {
    for (const z of [-2.27, 2.27]) tyre(s * 1.106, 0.46, z, 0.146)
    for (let j = 0; j < 7; j++) {
      const z = j * 1.002 - 3
      form(glass, 1.167 * s, 2.396, z, 0.065, 1.028, 0.934, 0.031)
      form(chrome, 1.202 * s, 2.63, z, 0.013, 0.021, 0.937)
      form(trim, 1.193 * s, 1.006, z, 0.018, 0.47, 0.91)
      form(blue, 1.201 * s, 1.006, z, 0.018, 0.445, 0.883)
    }
    form(glass, 0, 2.39, s * 3.685, 2.086, 1.035, 0.115, 0.053)
    form(trim, 0, 2.422, s * 3.744, 0.044, 1.013, 0.025)
    form(trim, 0.992 * s, 0.987, 3.711, 0.211, 0.623, 0.092, 0.04)
    for (let j = 0; j < 3; j++)
      disc(j === 2 ? amber : red, 0.992 * s, 0.832 + j * 0.183, 3.775, 0.076, 0.057)
    disc(red, s * 0.951, 3.012, 3.659, 0.056, 0.093)
    for (let j = 0; j < 5; j++) form(trim, 0.52 * s, 0.807 + j * 0.069, 3.72, 0.475, 0.032, 0.022)
  }
  select('Bike')
  for (const z of [-0.699, 0.692]) tyre(0, 0.302, z, 0.074)
  form(trim, 0, 0.65, 0, 0.396, 0.312, 1.76, 0.13, 0.05)
  form(blue, 0, 0.873, -0.273, 0.449, 0.366, 0.604, 0.176)
  form(trim, 0, 0.836, 0.386, 0.408, 0.165, 0.81, 0.078)
  form(red, 0, 0.819, 0.902, 0.298, 0.11, 0.085, 0.04)
  form(amber, 0, 0.61, 0.887, 0.243, 0.161, 0.035)
  disc(white, 0, 0.991, -0.843, 0.144, 0.152)
  for (const s of [-1, 1]) {
    pipe(chrome, 0.035, [s * 0.125, 0.302, -0.699], [s * 0.125, 0.91, -0.532], [s * 0.359, 1.05, -0.482])
    pipe(chrome, 0.058, [s * 0.243, 0.329, -0.07], [s * 0.243, 0.39, 0.44], [s * 0.243, 0.456, 0.891])
    disc(amber, 0.233 * s, 0.753, 0.848, 0.044, 0.066)
    pipe(trim, 0.102, [s * 0.122, 0.963, 0.194], [s * 0.262, 0.717, -0.149], [s * 0.221, 0.409, 0.24])
    pipe(leather, 0.08, [s * 0.139, 1.377, 0.063], [s * 0.305, 1.091, -0.077], [s * 0.359, 1.05, -0.482])
  }
  add(leather, new T.CapsuleGeometry(0.219, 0.27, 5, 10).rotateX(-0.24), 0, 1.202, 0.089)
  form(trim, 0, 1.689, 0.006, 0.396, 0.413, 0.425, 0.186)
  form(glass, 0, 1.697, -0.098, 0.405, 0.167, 0.336, 0.076)
  form(ivory, 0, 1.641, 0.212, 0.18, 0.026, 0.019)

  select('Passenger')
  const skin = finish('Skin', 0x95502e, 0.63)
  const raincoat = finish('Raincoat', 0xeba41d, 0.42)
  const canopy = finish('Umbrella', 0xf43223, 0.37)
  for (const side of [-1, 1]) {
    const x = side * 0.102
    form(trim, x, 0.069, 0.027, 0.141, 0.13, 0.266, 0.058)
    pipe(blue, 0.085, [x, 0.122, 0], [x, 0.47, 0.024], [x, 0.88, -0.009])
    pipe(
      raincoat,
      0.072,
      [side * 0.184, 1.344, 0],
      [side * 0.264, 1.102, 0],
      [side * 0.214, side === 1 ? 1.281 : 0.928, 0.158],
    )
    add(skin, new T.SphereGeometry(0.067, 10, 8), side * 0.214, side === 1 ? 1.281 : 0.928, 0.158)
    add(trim, new T.SphereGeometry(0.013, 8, 6), side * 0.046, 1.587, 0.121)
  }
  shell(raincoat, [
    [0.704, 0.218, -0.14, 0.149, 0.67],
    [1.065, 0.187, -0.119, 0.136, 0.79],
    [1.33, 0.222, -0.124, 0.14, 0.68],
    [1.414, 0.101, -0.079, 0.09, 0.76],
    [1.446, 0, 0, 0],
  ])
  form(skin, 0, 1.553, 0, 0.249, 0.326, 0.26, 0.116)
  form(trim, 0, 1.676, -0.029, 0.278, 0.167, 0.249, 0.081)
  pipe(chrome, 0.012, [0.214, 1.143, 0.158], [0.214, 2.206, 0.158])
  for (let i = 0; i < 10; i++) {
    const a = (i * pi) / 5
    const cap = new T.SphereGeometry(0.667, 5, 6, a, pi / 5, 0, pi / 2).scale(1, 0.43, 1)
    add(i % 2 ? canopy : raincoat, cap, 0.214, 1.867, 0.158)
    pipe(
      trim,
      0.007,
      [0.214, 2.158, 0.158],
      [0.214 - 0.48 * Math.cos(a), 2.076, 0.158 + 0.48 * Math.sin(a)],
      [0.214 - 0.667 * Math.cos(a), 1.867, 0.158 + 0.667 * Math.sin(a)],
    )
  }
}
