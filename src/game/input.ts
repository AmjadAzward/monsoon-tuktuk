import type { Drive } from './drive'
export function controls(game: Drive, start: () => void, pause: () => void) {
  const canvas = document.querySelector('canvas')!
  const down = new Set<string>()
  let finger = -1,
    origin = 0,
    swiped = false,
    holding = false
  let hold = 0
  function sync() {
    game.brake = holding || down.size > 0
  }
  function release() {
    clearTimeout(hold)
    finger = -1
    holding = false
    sync()
  }
  addEventListener('keydown', (e) => {
    if (e.repeat || e.altKey || e.metaKey || e.ctrlKey) return
    const k = e.key.toLowerCase()
    if (k === 'enter' && game.mode === 'home' && !(e.target instanceof HTMLButtonElement)) start()
    if (k === 'escape') {
      pause()
      return
    }
    if (game.mode !== 'driving') return
    if (['arrowleft', 'arrowright', 'arrowdown', ' '].includes(k)) e.preventDefault()
    if (k === 'a' || k === 'arrowleft') game.change(-1)
    if (k === 'd' || k === 'arrowright') game.change(1)
    if (k === 's' || k === 'arrowdown') {
      down.add(k)
      sync()
    }
    if (k === ' ') game.honk()
  })
  addEventListener('keyup', (e) => {
    down.delete(e.key.toLowerCase())
    sync()
  })
  canvas.onpointerdown = (e) => {
    if (game.mode !== 'driving' || finger !== -1) return
    canvas.setPointerCapture(e.pointerId)
    finger = e.pointerId
    origin = e.clientX
    swiped = false
    hold = window.setTimeout(() => {
      holding = true
      sync()
    }, 125)
  }
  canvas.onpointermove = (e) => {
    if (game.mode !== 'driving' || finger !== e.pointerId || swiped || Math.abs(origin - e.clientX) < 26)
      return
    swiped = true
    clearTimeout(hold)
    holding = false
    sync()
    game.change(Math.sign(e.clientX - origin))
  }
  canvas.onpointerup = canvas.onpointercancel = (e) => {
    if (finger === e.pointerId) release()
  }
  addEventListener('blur', () => {
    down.clear()
    release()
    if (game.mode === 'driving') pause()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.mode === 'driving') pause()
  })
  document.getElementById('start')!.onclick = start
  document.getElementById('toggle')!.onclick = pause
  document.getElementById('horn')!.onclick = () => game.honk()
}
