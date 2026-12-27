import type { PerspectiveCamera } from 'three/webgpu'

const shots = [
  { name: 'Chase cam', x: 0, y: 2.14, z: 6.42, aim: 1.46, fov: 48 },
  { name: 'Kerbside', x: -3.65, y: 1.18, z: 4.77, aim: 1.13, fov: 42 },
  { name: 'High angle', x: 2.84, y: 4.15, z: 6.27, aim: 1.28, fov: 45 },
  { name: 'Close up', x: 0.86, y: 1.33, z: 4.71, aim: 1.05, fov: 44 },
]
const button = (id: string) => document.getElementById(id) as HTMLButtonElement
function icon(id: string, label: string, name: string) {
  const control = button(id)
  control.setAttribute('aria-label', label)
  control.title = label
  control.querySelector('use')!.setAttribute('href', '#' + name)
}

export function viewer(cam: PerspectiveCamera, density: (value: number) => void) {
  let active = 0,
    paused = false,
    intensity = 0
  const pose = { ...shots[0] }
  const levels = [
    ['Heavy rain', 1],
    ['Light rain', 0.22],
    ['Steady rain', 0.56],
  ] as const
  function change(delta: number) {
    active = (active + delta + shots.length) % shots.length
    button('current').querySelector('span')!.textContent = shots[active].name
  }
  button('prev').onclick = () => change(-1)
  button('current').onclick = button('next').onclick = () => change(1)
  button('motion').onclick = () => {
    paused = !paused
    icon('motion', paused ? 'Resume rain (P)' : 'Pause rain (P)', paused ? 'play' : 'pause')
  }
  button('intensity').onclick = () => {
    intensity = (intensity + 1) % levels.length
    const [label, value] = levels[intensity]
    button('intensity').querySelector('span')!.textContent = label
    density(value)
  }
  button('hide').onclick = () => {
    document.body.classList.toggle('clean')
    button('hide').blur()
  }
  document.querySelector('canvas')!.onclick = () => document.body.classList.remove('clean')
  if (!document.fullscreenEnabled) button('screen').remove()
  else {
    button('screen').onclick = async () => {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }
    document.onfullscreenchange = () => {
      const full = !!document.fullscreenElement
      icon('screen', full ? 'Exit full screen (F)' : 'Full screen (F)', full ? 'shrink' : 'expand')
    }
  }
  window.addEventListener('keydown', (e) => {
    if (document.body.dataset.mode !== 'home') return
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
    const key = e.key.toLowerCase()
    const id: Record<string, string> = {
      arrowright: 'next',
      arrowleft: 'prev',
      p: 'motion',
      h: 'hide',
      f: 'screen',
      c: 'current',
      r: 'intensity',
    }
    if (id[key]) button(id[key])?.click()
    if (key === 'escape') document.body.classList.remove('clean')
  })

  return function update(dt: number) {
    const target = shots[active]
    const k = 1 - Math.exp(-6 * dt)
    for (const key of ['x', 'y', 'z', 'aim', 'fov'] as const) pose[key] += (target[key] - pose[key]) * k
    const portrait = Math.max(0, 1 - cam.aspect)
    cam.fov = pose.fov + portrait * 29
    cam.position.set(pose.x, pose.y, pose.z + portrait * 0.9)
    cam.lookAt(0, pose.aim, 0)
    cam.updateProjectionMatrix()
    return !paused
  }
}
