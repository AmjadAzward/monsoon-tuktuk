import type { Drive } from '../game/drive'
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

export function viewer(cam: PerspectiveCamera, game: Drive) {
  let active = 0,
    paused = false
  const pose = { ...shots[0] }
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
    if (document.body.dataset.mode !== 'home' || document.querySelector('dialog[open]')) return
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
    const extra = game.spec.length - 1.19
    if (document.body.classList.contains('tuning')) {
      cam.position.set(-3.48 - extra, 1.44 + extra * 0.35, 4.42 + extra * 1.6)
      cam.fov = cam.aspect < 1 ? 60 : 44
      cam.lookAt(0, 1.01, 0)
      if (cam.aspect < 1) cam.translateY(-1.3)
      else cam.translateX(1.27)
      cam.updateProjectionMatrix()
      return !paused
    }
    const target = shots[active]
    const k = 1 - Math.exp(-6 * dt)
    for (const key of ['x', 'y', 'z', 'aim', 'fov'] as const) pose[key] += (target[key] - pose[key]) * k
    const portrait = Math.max(0, 1 - cam.aspect)
    cam.fov = pose.fov + portrait * 29
    cam.position.set(pose.x, pose.y + extra * 0.27, pose.z + portrait * 0.9 + extra * 1.5)
    cam.lookAt(0, pose.aim, 0)
    cam.updateProjectionMatrix()
    return !paused
  }
}
