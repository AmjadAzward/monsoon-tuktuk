import * as T from 'three/webgpu'
import type { Drive } from '../game/drive'
import { prefs, rainModes } from '../ui/settings'

export function storm(scene: T.Scene, rim: T.DirectionalLight, ambient: T.HemisphereLight, game: Drive) {
  const fog = scene.fog as T.FogExp2
  const night = new T.Color(0x223950),
    sky = new T.Color(0x57788f)
  const background = scene.background as T.Color
  const dark = new T.Color(0x0a2031),
    horizon = new T.Color(0xffab76),
    noon = new T.Color(0x94c5df)
  const moon = new T.Color(0x75c5ff),
    sun = new T.Color(0xfff1d0),
    haze = new T.Color()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  return () => {
    const t = game.elapsed % 84
    const dynamic = prefs.dynamic && game.mode !== 'home'
    const rain = dynamic ? 1 - T.MathUtils.smoothstep(t, 24, 47) + T.MathUtils.smoothstep(t, 57, 80) : 1
    const wave =
      dynamic && t > 11 && t < 12 && !reduced.matches && prefs.flashes ? Math.exp(-(t - 11) * 5) : 0
    const wet = rain * rainModes[prefs.rain][1]
    const phase = game.elapsed % 168
    const daylight =
      prefs.daylight && game.mode !== 'home'
        ? T.MathUtils.smoothstep(phase, 27, 63) - T.MathUtils.smoothstep(phase, 102, 138)
        : 0
    haze.copy(horizon).lerp(noon, T.MathUtils.smoothstep(daylight, 0.35, 1))
    background.copy(dark).lerp(haze, daylight)
    ambient.intensity = 0.68 + daylight * 2.3
    rim.color.copy(moon).lerp(sun, daylight)
    fog.density = 0.018 + 0.014 * wet
    fog.color
      .copy(night)
      .lerp(sky, 0.34 * (1 - wet) + wave * 0.65)
      .lerp(haze, daylight * 0.78)
    scene.environmentIntensity = 0.049 + 0.018 * (1 - wet) + 0.08 * wave + daylight * 0.19
    rim.intensity = 1.35 + wave * 5 + daylight * 1.9
    return { wet, daylight }
  }
}
