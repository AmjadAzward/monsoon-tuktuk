const quality = ['auto', 'high', 'medium', 'low'] as const
type Quality = (typeof quality)[number]
export function read(key: string) {
  try {
    return localStorage.getItem('monsoon.' + key)
  } catch {
    return null
  }
}
export function save(key: string, value: string | number) {
  try {
    localStorage.setItem('monsoon.' + key, String(value))
  } catch {
    /* Private storage may be disabled. */
  }
}
const stored = read('quality') as Quality
export const prefs = {
  quality: quality.includes(stored) ? stored : 'auto',
  cockpit: read('cockpit') === '1',
  daylight: read('daylight') !== '0',
  dynamic: read('dynamic') !== '0',
  flashes: read('flashes') !== '0',
  muted: read('muted') === '1',
  rain: Math.max(0, Math.min(2, Number(read('rain')) || 0)) | 0,
  throttle: read('throttle') || 'default',
  response: Number(read('response')) || 1,
  best: Number(read('best')) || 0,
}
export function level() {
  if (new URLSearchParams(location.search).has('low')) return 'low'
  if (prefs.quality !== 'auto') return prefs.quality
  const cores = navigator.hardwareConcurrency || 4
  if (innerWidth < 700 || cores <= 4) return 'low'
  if (matchMedia('(pointer:coarse)').matches || cores < 8) return 'medium'
  return 'high'
}
export const rainModes = [
  ['Heavy rain', 1],
  ['Light rain', 0.22],
  ['Steady rain', 0.56],
] as const
