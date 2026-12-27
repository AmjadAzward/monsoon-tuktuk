import { Drive } from '../game/drive'
import { controls } from '../game/input'
import { soundscape } from '../audio/street'
import { prefs, save, level, rainModes } from './settings'
import { card, shareCard } from './card'

export function menus(game: Drive, sky: CanvasImageSource, apply: () => void) {
  const el = (id: string) => document.getElementById(id)!
  const settings = el('settings') as HTMLDialogElement
  const graphics = el('graphics') as HTMLSelectElement
  let audio: ReturnType<typeof soundscape> | undefined
  function activate() {
    if (window.AudioContext) audio ??= soundscape()
    audio?.unlock()
  }
  document.addEventListener(
    'click',
    (e) => {
      if ((e.target as Element).closest('button')) {
        activate()
        audio?.click()
      }
    },
    true,
  )
  function start() {
    if (settings.open) return
    activate()
    document.body.classList.remove('clean')
    game.start()
    document.body.dataset.mode = game.mode
  }
  function pause() {
    if (!settings.open) game.pause()
  }
  controls(game, start, pause)
  el('again').onclick = start
  el('resume').onclick = pause
  for (const b of document.querySelectorAll<HTMLButtonElement>('.quit'))
    b.onclick = () => {
      if (game.mode === 'paused') {
        game.mode = 'over'
        game.grace = 0
        game.speed = 0
        return
      }
      Object.assign(game, new Drive())
    }
  function refresh() {
    el('best').textContent = 'Best  ' + prefs.best.toLocaleString('en-US')
    el('best').hidden = prefs.best === 0
    el('sound').textContent = prefs.muted ? 'Off' : 'On'
    el('mute').setAttribute('aria-label', prefs.muted ? 'Unmute' : 'Mute')
    el('mute').title = (prefs.muted ? 'Unmute' : 'Mute') + ' (M)'
    el('mute')
      .querySelector('use')!
      .setAttribute('href', prefs.muted ? '#silent' : '#speaker')
    el('intensity').querySelector('span')!.textContent = rainModes[prefs.rain][0]
    graphics.value = prefs.quality
    el('hardware').textContent = document.body.dataset.backend + ' · ' + level() + ' quality'
  }
  el('mute').onclick = el('sound').onclick = () => {
    prefs.muted = !prefs.muted
    save('muted', Number(prefs.muted))
    refresh()
  }
  el('intensity').onclick = () => {
    prefs.rain = (prefs.rain + 1) % 3
    save('rain', prefs.rain)
    refresh()
    apply()
  }
  graphics.onchange = () => {
    prefs.quality = graphics.value as typeof prefs.quality
    save('quality', prefs.quality)
    refresh()
    apply()
  }
  el('options').onclick = el('pause-options').onclick = () => settings.showModal()
  el('done').onclick = () => settings.close()
  addEventListener('keydown', (e) => {
    if (!e.repeat && e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey) el('mute').click()
  })
  refresh()
  let over = false
  return (dt: number, weather: boolean) => {
    if (game.mode === 'over' && !over) {
      prefs.best = Math.max(prefs.best, game.score)
      save('best', prefs.best)
      refresh()
      shareCard(card(game, sky))
    }
    over = game.mode === 'over'
    audio?.update(game, prefs.muted, weather ? rainModes[prefs.rain][1] : 0, dt)
  }
}
