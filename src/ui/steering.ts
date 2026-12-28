import type { Drive } from '../game/drive'
import { read, save } from './settings'
export function steering(g: Drive) {
  const wheel = document.getElementById('wheel')!
  const mode = document.querySelector<HTMLSelectElement>('#steering')!
  const feedback = document.querySelector<HTMLInputElement>('#haptics')!
  const info = document.getElementById('sensor-info')!
  feedback.disabled = typeof navigator.vibrate !== 'function'
  feedback.checked = !feedback.disabled && read('haptics') !== '0'
  feedback.onchange = () => save('haptics', Number(feedback.checked))
  let neutral: number | undefined,
    wheelDown = 0,
    wheelStart = 0,
    analog = 0,
    tilt = false
  function move(value: number) {
    analog = Math.min(1, Math.max(-1, value))
    wheel.firstElementChild!.setAttribute('style', 'transform:rotate(' + analog * 80 + 'deg)')
    if (g.mode !== 'driving') return
    if (g.world) g.world.analog = analog
    else g.steerAnalog(analog)
  }
  let wheelPointer: number | undefined
  function reset() {
    wheelPointer = undefined
    neutral = undefined
    g.steerAnalog(0)
    move(0)
    if (g.world) g.world.analog = 0
  }
  const sensor = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
    requestPermission?: () => Promise<string>
  }
  const saved = read('steering')
  // Restoring a preference must never trigger a permission prompt on page load.
  const restoreTilt = saved === 'tilt' && sensor
  mode.value = restoreTilt ? 'tilt' : saved === 'wheel' ? 'wheel' : 'buttons'
  function apply() {
    reset()
    tilt = mode.value === 'tilt'
    document.body.classList.toggle('wheel-mode', mode.value === 'wheel')
    info.textContent = tilt
      ? 'Hold level to centre. Buttons remain available.'
      : mode.value === 'wheel'
        ? 'Drag gently to steer. Release to hold your line.'
        : ''
  }
  apply()
  if (saved === 'tilt' && !restoreTilt) info.textContent = 'Tilt unavailable. Use buttons or the wheel.'
  let pending = Boolean(restoreTilt && sensor.requestPermission)
  async function selectMode(restoring = false) {
    pending = false
    if (mode.value === 'tilt') {
      try {
        if (!sensor || (sensor.requestPermission && (await sensor.requestPermission()) !== 'granted'))
          throw Error()
      } catch {
        if (mode.value !== 'tilt') return
        mode.value = 'buttons'
        save('steering', mode.value)
        if (g.mode === 'driving') g.announce('Tilt unavailable · Use arrows', 3)
        apply()
        info.textContent = 'Tilt unavailable. Use buttons or the wheel.'
        return
      }
    }
    if (restoring) return
    apply()
    save('steering', mode.value)
  }
  mode.onchange = () => selectMode()
  addEventListener('deviceorientation', (e) => {
    if (!tilt || g.mode !== 'driving' || e.gamma === null || e.beta === null) return
    const angle = ((screen.orientation?.angle ?? 0) * Math.PI) / 180
    const value = e.gamma * Math.cos(angle) + e.beta * Math.sin(angle)
    neutral ??= value
    const delta = value - neutral
    move(Math.abs(delta) < 4 ? 0 : delta / 24)
  })
  screen.orientation?.addEventListener('change', reset)
  function drag(e: PointerEvent) {
    const box = wheel.getBoundingClientRect()
    move((2 * (e.clientX - box.left)) / box.width - 1)
  }
  wheel.onpointerdown = (e) => {
    if (g.mode !== 'driving' || wheelPointer !== undefined) return
    wheelPointer = e.pointerId
    wheelDown = g.elapsed
    wheelStart = g.intendedX
    wheel.setPointerCapture(e.pointerId)
    drag(e)
  }
  wheel.onpointermove = (e) => {
    if (wheelPointer === e.pointerId && wheel.hasPointerCapture(e.pointerId)) drag(e)
  }
  wheel.onpointerup = (e) => {
    if (wheelPointer !== e.pointerId) return
    if (!g.world && g.elapsed - wheelDown < 0.12) g.aimAt(wheelStart + analog * 0.43)
    reset()
  }
  wheel.onpointercancel = wheel.onlostpointercapture = (e) => {
    if (wheelPointer === e.pointerId) reset()
  }
  let crashes = 0,
    gas = false,
    notice = 0,
    speed = 0
  function feedbackFrame() {
    if (g.mode !== 'driving') {
      if (wheelPointer !== undefined || analog || neutral !== undefined) reset()
    } else if (feedback.checked) {
      const ms =
        g.crashes > crashes
          ? 90
          : g.noticeTime > notice
            ? 35
            : (g.gas && !gas) || (speed === 0 && g.speed > 0)
              ? 12
              : 0
      if (ms) navigator.vibrate(ms)
    }
    crashes = g.crashes
    gas = g.gas
    notice = g.noticeTime
    speed = g.speed
  }
  return {
    feedback: feedbackFrame,
    startSteering() {
      if (pending) void selectMode(true)
    },
  }
}
