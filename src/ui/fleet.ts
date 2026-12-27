import type { Drive } from '../game/drive'
import { rides, vehicles, type Ride } from '../game/vehicles'
import { read, save } from './settings'

export function picker(game: Drive) {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('#fleet button'))
  function choose(ride: Ride) {
    if (game.mode !== 'home') return
    game.vehicle = ride
    for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.ride === ride))
  }
  for (const b of buttons) {
    const ride = b.dataset.ride as Ride
    const count = vehicles[ride].seats
    b.setAttribute('aria-label', ride + ', ' + count + (count === 1 ? ' passenger' : ' passengers'))
    b.onclick = () => {
      choose(ride)
      save('vehicle', ride)
    }
  }
  const stored = read('vehicle') as Ride
  choose(rides.includes(stored) ? stored : 'Tuk-tuk')
}
