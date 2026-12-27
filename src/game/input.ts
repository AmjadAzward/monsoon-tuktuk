import type { Drive } from './drive'
export function controls(game: Drive, start: () => void, pause: () => void) {
  const canvas = document.querySelector('canvas')!
  const down = new Set<string>()
  let emergencyPointer = -1
  const handbrake = document.getElementById('handbrake')!
  handbrake.onpointerdown = (e) => {
    emergencyPointer = e.pointerId
    handbrake.setPointerCapture(e.pointerId)
    sync()
  }
  handbrake.onlostpointercapture =
    handbrake.onpointerup =
    handbrake.onpointercancel =
      (e) => {
        if (e.pointerId === emergencyPointer) {
          emergencyPointer = -1
          sync()
        }
      }
  let gasPointer = -1
  const pedal = document.getElementById('gas')!
  pedal.onpointerdown = (e) => {
    gasPointer = e.pointerId
    pedal.setPointerCapture(e.pointerId)
    sync()
  }
  pedal.onlostpointercapture =
    pedal.onpointerup =
    pedal.onpointercancel =
      (e) => {
        if (gasPointer === e.pointerId) {
          gasPointer = -1
          sync()
        }
      }
  let finger = -1,
    origin = 0,
    swiped = false,
    holding = false
  let hold = 0
  function sync() {
    game.emergency = down.has('shift') || emergencyPointer !== -1
    game.brake = game.emergency || holding || down.has('s') || down.has('arrowdown')
    game.gas = gasPointer !== -1 || down.has('w') || down.has('arrowup')
  }
  function release() {
    clearTimeout(hold)
    finger = -1
    holding = false
    sync()
  }
  addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return
    if (e.repeat || e.altKey || e.metaKey || e.ctrlKey) return
    const k = e.key.toLowerCase()
    if (k === 'enter' && game.mode === 'home' && !(e.target instanceof HTMLButtonElement)) start()
    if (k === 'escape') {
      down.clear()
      emergencyPointer = -1
      gasPointer = -1
      release()
      pause()
      return
    }
    if (game.mode !== 'driving') return
    if (['arrowup', 'arrowleft', 'arrowright', 'arrowdown', ' '].includes(k)) e.preventDefault()
    if (k === 'a' || k === 'arrowleft') game.change(-1)
    if (k === 'd' || k === 'arrowright') game.change(1)
    if (['shift', 's', 'w', 'arrowup', 'arrowdown'].includes(k)) {
      down.add(k)
      sync()
    }
    if (k === ' ') game.honk()
    if (k === 'f') game.service()
    if (k === 'q') game.plan(-1)
    if (k === 'e') game.plan(1)
    if (k === 'r') game.plan(0)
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
    emergencyPointer = -1
    gasPointer = -1
    release()
    if (game.mode === 'driving') pause()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.mode === 'driving') pause()
  })
  document.getElementById('start')!.onclick = () => start()
  document.getElementById('toggle')!.onclick = () => {
    down.clear()
    emergencyPointer = -1
    gasPointer = -1
    release()
    pause()
  }
  document.getElementById('service')!.onclick = () => game.service()
  document.getElementById('horn')!.onclick = () => game.honk()
}
