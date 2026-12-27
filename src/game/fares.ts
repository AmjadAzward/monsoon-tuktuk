import { vehicles, type Ride } from './vehicles.ts'
import type { Drive } from './drive'
const stops = [
  'Fort Station',
  'Galle Face',
  'Dutch Hospital',
  'Town Hall',
  'Slave Island',
  'Lotus Tower',
  'Viharamahadevi Park',
]
export class Fares {
  onboard = false
  name = stops[0]
  side = -1
  remaining = 39
  seconds = 15
  budget = 15
  price = 180
  party = 1
  passengers = 0
  private offer(base: number, party: number) {
    this.party = party
    this.price = Math.min(330, base + 15 * (party - 1))
  }
  first(vehicle: Ride) {
    this.offer(180, vehicle === 'Tuk-tuk' ? 1 : vehicles[vehicle].seats)
  }
  money = 0
  tips = 0
  completed = 0
  roughness = 0
  hold = 0
  lastTip = 0
  next(game: Drive) {
    this.onboard = false
    this.name =
      stops[
        (stops.indexOf(this.name) + 1 + Math.floor(Math.random() * (stops.length - 1))) % stops.length
      ]
    this.side = Math.random() < 0.5 ? -1 : 1
    // Include time to change lanes before braking for a high-speed pickup.
    const approach = game.speed ** 2 / 38 + game.speed * 1.25
    this.remaining = Math.round(Math.max(approach, 48 + Math.random() * 26 + game.difficulty * 26))
    this.budget = this.seconds = 13 - game.difficulty * 3
    this.offer(150 + Math.floor(Math.random() * 7) * 30, 1 + Math.floor(Math.random() * game.spec.seats))
  }
  tick(game: Drive, dt: number) {
    this.remaining -= game.speed * dt
    this.seconds -= dt
    this.hold = Math.max(0, this.hold - dt)
    const inZone = Math.abs(this.remaining) <= 6 && Math.abs(game.x - this.side * 3.44) < 1.13
    if (this.seconds <= 0 || this.remaining < -6) {
      game.announce(this.onboard ? 'Fare missed' : 'Passenger missed')
      this.next(game)
    } else if (inZone && !this.onboard && game.brake && game.speed < 0.65) {
      game.speed = 0
      this.onboard = true
      this.roughness = 0
      this.hold = 0.65
      this.side = -this.side
      this.remaining = 100 + this.price * 0.3 + Math.round(game.difficulty * 75)
      this.budget = this.seconds = Math.ceil(this.remaining / game.cruise + 12 - game.difficulty * 5)
      game.announce(this.party + ' on board · Release brake', 1.9)
    } else if (inZone && this.onboard) {
      this.completed++
      this.passengers += this.party
      const fast = this.seconds / this.budget
      const tip = Math.round(this.price * (0.18 + 0.55 * fast) * Math.max(0, 1 - this.roughness))
      this.lastTip = tip
      this.money += this.price + tip
      this.tips += tip
      game.points += (this.price + tip) * game.multiplier
      game.announce('Rs ' + this.price + ' earned' + (tip ? ' + ' + tip + ' tip' : ''), 2.8)
      this.next(game)
    } else if (this.onboard && game.brake && game.speed > 8) this.roughness += dt * 0.23
  }
}
