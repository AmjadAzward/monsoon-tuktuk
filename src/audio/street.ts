import type { Drive } from '../game/drive'

// All sources are generated locally. Continuous sounds share one noise buffer
// but start at independent offsets so their filters don't cancel each other.
export function soundscape() {
  const ctx = new AudioContext()
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  const samples = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
  const raw = samples.getChannelData(0)
  for (let i = 0; i < raw.length; i++) raw[i] = Math.random() * 2 - 1
  function voice(type: OscillatorType | BiquadFilterType, hz: number, level: number, noise = false) {
    const gain = ctx.createGain()
    gain.gain.value = level
    gain.connect(master)
    if (noise) {
      const source = ctx.createBufferSource()
      source.buffer = samples
      source.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = type as BiquadFilterType
      filter.frequency.value = hz
      source.connect(filter).connect(gain)
      source.start(0, Math.random() * 4)
      return { source, gain: gain.gain, pitch: filter.frequency }
    }
    const source = ctx.createOscillator()
    source.frequency.value = hz
    source.type = type as OscillatorType
    source.connect(gain)
    source.start()
    return { source, gain: gain.gain, pitch: source.frequency }
  }
  function burst(
    type: OscillatorType | BiquadFilterType,
    start: number,
    end: number,
    level: number,
    length: number,
    noise = false,
  ) {
    const v = voice(type, start, 0, noise)
    const now = ctx.currentTime
    v.pitch.exponentialRampToValueAtTime(end, now + length)
    v.gain.linearRampToValueAtTime(level, now + Math.min(length * 0.15, 0.12))
    v.gain.exponentialRampToValueAtTime(0.0001, now + length)
    v.source.stop(now + length + 0.01)
  }
  const rain = voice('bandpass', 3300, 0.07, true)
  const hiss = voice('lowpass', 880, 0.11, true)
  const spray = voice('bandpass', 1550, 0, true)
  const motor = voice('sawtooth', 45, 0)
  const siren = voice('triangle', 680, 0)
  const thrum = voice('triangle', 72, 0)
  let bell = -1
  let horn = false,
    signal = 0,
    hits = 0,
    passes = 0,
    aboard = false,
    fares = 0,
    thunder = -1
  return {
    unlock() {
      if (ctx.state === 'suspended') void ctx.resume()
    },
    click() {
      burst('sine', 720, 280, 0.085, 0.095)
    },
    update(g: Drive, muted: boolean, amount: number, dt: number) {
      const now = ctx.currentTime
      const live = g.mode === 'driving'
      const rpm = live ? g.speed / g.topSpeed : 0
      const set = (param: AudioParam, value: number) => param.setTargetAtTime(value, now, 0.055)
      set(master.gain, muted || document.hidden ? 0 : g.mode === 'paused' ? 0.16 : 0.58)
      set(rain.gain, 0.066 * amount)
      set(hiss.gain, 0.14 * amount)
      set(spray.gain, rpm * (0.113 + 0.034 * Math.sin(g.distance * 0.91)))
      set(motor.gain, live ? 0.032 + rpm * 0.032 : 0)
      set(siren.gain, live && g.chase ? 0.052 : 0)
      if (g.chase) set(siren.pitch, 830 + 260 * Math.sin(g.elapsed * 6))
      set(thrum.gain, live ? 0.076 : 0)
      const hz = 39 + rpm * 81 + 1.65 * Math.sin(g.elapsed * 19)
      set(motor.pitch, hz * g.spec.pitch)
      set(thrum.pitch, 2.014 * hz * g.spec.pitch)
      if (live && g.world?.bell && bell !== Math.floor(g.elapsed * 2)) {
        bell = Math.floor(g.elapsed * 2)
        burst('sine', 980, 950, 0.22, 0.4)
      }
      if (live && g.indicator && signal !== g.indicator) burst('bandpass', 2200, 740, 0.19, 0.066, true)
      signal = g.indicator
      if (g.horn > 0 && !horn) {
        burst('square', 392, 388, 0.08, 0.31)
        burst('sawtooth', 496, 490, 0.12, 0.38)
      }
      if (g.crashes > hits) {
        burst('lowpass', 1700, 92, 0.56, 0.61, true)
        burst('triangle', 130, 31, 0.4, 0.43)
      }
      if (g.passes > passes) burst('bandpass', 2300, 170, 0.25, 0.8, true)
      if (g.fares.onboard && !aboard) burst('sine', 540, 845, 0.13, 0.28)
      if (g.fares.completed > fares) burst('triangle', 525, 1510, 0.15, 0.39)
      if (g.elapsed < 1) thunder = -1
      horn = g.horn > 0
      hits = g.crashes
      passes = g.passes
      aboard = g.fares.onboard
      fares = g.fares.completed
      if (
        live &&
        amount > 0.08 &&
        g.elapsed % 84 >= 12 &&
        g.elapsed % 84 < 13 &&
        Math.floor(g.elapsed / 84) !== thunder
      ) {
        burst('lowpass', 185, 46, 0.77, 3.8, true)
        thunder = Math.floor(g.elapsed / 84)
      }
    },
  }
}
