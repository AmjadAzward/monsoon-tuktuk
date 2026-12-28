import { steering } from './steering'
import { company } from './company'
import { IslandJobs } from '../game/island-jobs'
import { stops } from '../game/island-routes'
import { World } from '../game/world'
import { dispatch } from './dispatch'
import { locations } from './locations'
import { Route } from '../game/route'
import { picker } from './fleet'
import { careerMenus } from './career'
import { bank, driver, suspension } from '../game/profile'
import { Drive } from '../game/drive'
import { controls } from '../game/input'
import { soundscape } from '../audio/street'
import { prefs, save, level, rainModes } from './settings'
import { card, shareCard } from './card'

export function menus(game: Drive, sky: CanvasImageSource, apply: () => void) {
  const el = (id: string) => document.getElementById(id)!
  dispatch(game)
  careerMenus(game)
  company()
  const { feedback, startSteering } = steering(game)
  picker(game)
  locations(game)
  const settings = el('settings') as HTMLDialogElement
  const graphics = el('graphics') as HTMLSelectElement
  for (const key of ['dynamic', 'flashes', 'daylight'] as const) {
    const node = el(key) as HTMLInputElement
    node.checked = prefs[key]
    node.onchange = () => save(key, Number((prefs[key] = node.checked)))
  }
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
  const guide = el('island-guide') as HTMLSelectElement
  stops.forEach((p, i) => guide.add(new Option(p.name, String(i))))
  type Mode = 'city' | 'classic' | 'free' | 'island' | 'explore'
  let over = false
  let current: Mode = 'city'
  function start(mode: Mode) {
    const free = mode === 'free' || mode === 'explore'
    const explore = mode === 'island' || mode === 'explore'
    const city = mode === 'city'
    if (settings.open) return
    if (!free && suspension()) {
      const dialog = el('suspended') as HTMLDialogElement
      const refreshTimer = () => {
        el('remaining').textContent =
          suspension() + ' seconds remaining. Free Ride and Explore are available.'
        if (!suspension()) dialog.close()
      }
      dialog.showModal()
      refreshTimer()
      const timer = setInterval(refreshTimer, 500)
      dialog.onclose = () => clearInterval(timer)
      return
    }
    activate()
    document.body.classList.remove('clean')
    over = false
    current = mode
    startSteering()
    game.start(
      free,
      prefs.throttle === 'default' ? free || city : prefs.throttle === 'manual',
      prefs.response,
      game.vehicle,
      city,
      free && !explore,
    )
    if (game.twoWay) game.announce('Keep left · Oncoming traffic on right', 4)
    if (explore) {
      game.world = new World()
      game.world.x = -3
      if (free) game.world.navigate(guide.selectedIndex - 1)
      if (!free) {
        game.world.jobs = new IslandJobs()
        game.world.jobs.offer(game, game.world)
      }
      game.manual = true
      game.speed = 0
      game.announce('Hold to steer · Brake to reverse', 4)
    }
    document.body.classList.toggle('exploring', explore)
    document.body.classList.toggle('free', free)
    el('paused').querySelector('p')!.textContent = explore
      ? 'Steer into an open street near the junction. Steer the other way to cancel a turn. Brake to reverse. Stop beside P for fuel, G for repairs or F for tea. Use F or tap the shop. Camera switches to overhead.'
      : city
        ? 'Stop in yellow for pickup and in green for drop-off. No fare countdown. End the shift whenever you like.'
        : free
          ? 'Keep left. Traffic in the right lane approaches you. End the ride whenever you like.'
          : 'Complete 3 fares in 3 minutes for Rs 300 plus 10 points per second left. Stop in yellow, drive through green. Three crashes end the shift.'
    if (!explore)
      el('paused').querySelector('p')!.textContent +=
        ' Steer left or right at a fork, or stay in the centre for straight ahead.'
    el('finish').querySelector('h2')!.textContent = free ? 'Free ride complete' : 'Run complete'
    game.engine = driver.equipped.Engine
    document.body.dataset.mode = game.mode
  }
  function pause() {
    if (!document.querySelector('dialog[open]')) game.pause()
  }
  controls(game, () => start('city'), pause)
  el('city').onclick = () => start('city')
  el('start').onclick = () => start('classic')
  el('again').onclick = () => start(current)
  el('island-shift').onclick = () => {
    ;(el('places') as HTMLDialogElement).close()
    start('island')
  }
  el('explore').onclick = () => {
    ;(el('places') as HTMLDialogElement).close()
    start('explore')
  }
  el('free').onclick = () => start('free')
  const throttle = el('throttle') as HTMLSelectElement
  const response = el('response') as HTMLSelectElement
  throttle.value = prefs.throttle
  response.value = String(prefs.response)
  throttle.onchange = () => {
    save('throttle', (prefs.throttle = throttle.value))
    game.manual = game.world
      ? true
      : prefs.throttle === 'default'
        ? game.free || game.city
        : prefs.throttle === 'manual'
  }
  response.onchange = () => save('response', (game.response = prefs.response = Number(response.value)))
  el('resume').onclick = pause
  for (const b of document.querySelectorAll<HTMLButtonElement>('.overlay .quit'))
    b.onclick = () => {
      if (game.mode === 'paused') {
        game.mode = 'over'
        game.grace = 0
        game.speed = 0
        return
      }
      document.body.classList.remove('exploring')
      Object.assign(game, new Drive(), { vehicle: game.vehicle, route: new Route(game.route.start) })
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
    if (
      !(e.target instanceof HTMLInputElement) &&
      !e.repeat &&
      e.key.toLowerCase() === 'm' &&
      !e.metaKey &&
      !e.ctrlKey
    )
      el('mute').click()
  })
  refresh()
  return (dt: number, weather: number) => {
    if (game.mode === 'over' && !over) {
      if (game.policeResult) el('finish').querySelector('h2')!.textContent = game.policeResult
      else if (game.ranked)
        el('finish').querySelector('h2')!.textContent = game.classicWin
          ? 'Shift complete'
          : !game.shiftRemaining
            ? 'Time’s up'
            : game.crashes >= 3
              ? 'Out of hearts'
              : 'Shift ended'
      el('rewards').textContent = bank(game)
      el('post').hidden = !game.ranked || game.distance < 1
      if (game.ranked) prefs.best = Math.max(prefs.best, game.score)
      save('best', prefs.best)
      refresh()
      shareCard(card(game, sky))
    }
    over = game.mode === 'over'
    feedback()
    audio?.update(game, prefs.muted, weather, dt)
  }
}
