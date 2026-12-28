import { laneWidth, type Drive } from './drive'
export function controls(game: Drive, start: () => void, pause: () => void) {
  const canvas = document.querySelector('canvas')!
  const down = new Set<string>()
  // Capture each pedal separately so steering, horn and brake work under a second thumb.
  const pedals = ['gas', 'brake', 'handbrake'].map((id) => {
    const button = document.getElementById(id)!
    const pointers = new Set<number>()
    button.onpointerdown = (e) => {
      if (game.mode !== 'driving') return
      button.setPointerCapture(e.pointerId)
      pointers.add(e.pointerId)
      sync()
    }
    button.onlostpointercapture =
      button.onpointerup =
      button.onpointercancel =
        (e) => {
          if (pointers.delete(e.pointerId)) sync()
        }
    return { button, pointers }
  })
  const arrows = [new Set<number>(), new Set<number>()]
  for (const side of [-1, 1]) {
    const button = document.getElementById(side < 0 ? 'lane-left' : 'lane-right')!
    const pointers = arrows[side < 0 ? 0 : 1]
    button.onpointerdown = (e) => {
      if (game.mode !== 'driving') return
      button.setPointerCapture(e.pointerId)
      pointers.add(e.pointerId)
      sync()
    }
    button.onlostpointercapture =
      button.onpointercancel =
      button.onpointerup =
        (e) => {
          if (pointers.delete(e.pointerId)) sync(e.type === 'pointerup')
        }
    button.onclick = (e) => {
      if (e.detail === 0) game.nudge(side)
    }
  }
  let finger = -1,
    origin = 0,
    startX = 0,
    swiped = false,
    holding = false
  let hold = 0
  function sync(allowTap = true) {
    const [gas, brake, emergency] = pedals.map(({ button, pointers }) => {
      button.classList.toggle('held', pointers.size > 0)
      return pointers.size > 0
    })
    const steer =
      Number(arrows[1].size > 0 || down.has('d') || down.has('arrowright')) -
      Number(arrows[0].size > 0 || down.has('a') || down.has('arrowleft'))
    if (game.world) {
      if (steer && steer !== game.world.steer) game.world.turnIntoStreet(steer)
      game.world.steer = steer
    } else game.steer(steer, allowTap)
    game.emergency = down.has('shift') || emergency
    game.brake = game.emergency || brake || holding || down.has('s') || down.has('arrowdown')
    game.gas = gas || down.has('w') || down.has('arrowup')
  }
  function reset() {
    down.clear()
    arrows.forEach((pointers) => pointers.clear())
    game.steer(0, false)
    pedals.forEach((p) => p.pointers.clear())
    release()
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
      reset()
      pause()
      return
    }
    if (game.mode !== 'driving') return
    if (['arrowup', 'arrowleft', 'arrowright', 'arrowdown', ' '].includes(k)) e.preventDefault()
    if (['a', 'd', 'arrowleft', 'arrowright'].includes(k)) {
      down.add(k)
      sync()
      return
    }
    if (['shift', 's', 'w', 'arrowup', 'arrowdown'].includes(k)) {
      down.add(k)
      sync()
    }
    if (k === ' ') game.honk()
    if (k === 'f') game.service()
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
    startX = game.intendedX
    swiped = false
    hold = window.setTimeout(() => {
      holding = true
      sync()
    }, 125)
  }
  canvas.onpointermove = (e) => {
    if (game.mode !== 'driving' || finger !== e.pointerId) return
    const dx = e.clientX - origin
    if (!swiped && Math.abs(dx) < (game.world ? 26 : 5)) return
    if (!swiped) {
      swiped = true
      clearTimeout(hold)
      holding = false
      sync()
      if (game.world) game.nudge(Math.sign(dx))
    }
    // Map each drag to its starting position, including reversals within the gesture.
    if (!game.world) game.aimAt(startX + (dx * laneWidth) / Math.min(220, canvas.clientWidth * 0.3))
  }
  canvas.onlostpointercapture =
    canvas.onpointerup =
    canvas.onpointercancel =
      (e) => {
        if (finger === e.pointerId) release()
      }
  document.getElementById('dispatch')!.addEventListener('close', reset)
  addEventListener('blur', () => {
    reset()
    if (game.mode === 'driving') pause()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      reset()
      if (game.mode === 'driving') pause()
    }
  })
  screen.orientation?.addEventListener('change', reset)
  window.addEventListener('pagehide', reset)
  document.getElementById('again')!.addEventListener('click', reset)
  document.getElementById('toggle')!.onclick = () => {
    reset()
    pause()
  }
  document.getElementById('service')!.onclick = () => game.service()
  document.getElementById('horn')!.onclick = () => game.honk()
}
