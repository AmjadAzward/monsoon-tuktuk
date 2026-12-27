import { districtLength } from './route.ts'
import { vehicles, type Ride } from './vehicles.ts'
import type { Drive } from './drive'
export class Fares {
  onboard = false
  name = ''
  private dropAt = 0
  private destination(game: Drive) {
    const pickup = game.distance + this.remaining
    this.dropAt = pickup + 100 + this.price * 0.3 + Math.round(Math.min(1, pickup / 2400) * 75)
    const stops = game.route.district(this.dropAt).stops
    const options = stops.filter((stop) => stop !== this.name)
    this.name = options[this.name ? Math.floor(Math.random() * options.length) : 0]
  }
  get destinationAt() {
    return this.dropAt
  }
  reroute(game: Drive) {
    // A detour keeps the promised destination. Extend the deadline for extra road only.
    const old = Math.floor(this.dropAt / districtLength)
    if (old <= game.section || game.route.district(this.dropAt).stops.some((s) => s === this.name))
      return
    const min = game.distance + (this.onboard ? 0 : this.remaining) + 10
    for (let i = game.section + 1; i <= game.section + 22; i++) {
      const change = (i - old) * districtLength
      if (
        this.dropAt + change < min ||
        !game.route.district(this.dropAt + change).stops.some((s) => s === this.name)
      )
        continue
      this.dropAt += change
      if (this.onboard) {
        this.remaining += change
        const extra = Math.ceil(Math.max(0, change) / game.cruise)
        this.seconds += extra
        this.budget += extra
      }
      break
    }
  }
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
  first(vehicle: Ride, game: Drive) {
    this.offer(180, vehicle === 'Tuk-tuk' ? 1 : vehicles[vehicle].seats)
    this.destination(game)
  }
  money = 0
  tips = 0
  completed = 0
  roughness = 0
  lastTip = 0
  next(game: Drive) {
    this.onboard = false
    this.side = Math.random() < 0.5 ? -1 : 1
    // Include time to change lanes before braking for a high-speed pickup.
    const approach = game.stoppingDistance + game.speed * 1.25
    this.remaining = Math.round(Math.max(approach, 48 + Math.random() * 26 + game.difficulty * 26))
    const parked = game.fleet.find((v) => v.live && v.parked && Math.abs(v.ahead - this.remaining) < 14)
    if (parked) this.side = -parked.lane
    this.budget = this.seconds = 13 - game.difficulty * 3
    this.offer(150 + Math.floor(Math.random() * 7) * 30, 1 + Math.floor(Math.random() * game.spec.seats))
    this.destination(game)
  }
  tick(game: Drive, dt: number) {
    this.remaining -= game.speed * dt
    // A legal stop at a signal or occupied crossing shouldn't cost fare time or tips.
    const waiting =
      game.light !== 'green' &&
      game.lightAhead < game.stoppingDistance + 30 &&
      (game.brake || game.speed < 0.5)
    if (!waiting && !game.crossing) this.seconds -= dt
    const inZone = Math.abs(this.remaining) <= 6 && Math.abs(game.x - this.side * 3.44) < 1.13
    if (this.seconds <= 0 || this.remaining < -6) {
      game.announce(this.onboard ? 'Fare missed' : 'Passenger missed')
      this.next(game)
    } else if (inZone && !this.onboard && game.brake && game.speed < 0.65) {
      this.onboard = true
      this.roughness = 0
      this.side = -this.side
      this.remaining = this.dropAt - game.distance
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
    } else if (!waiting && this.onboard && game.brake && game.speed > 8) this.roughness += dt * 0.23
  }
}
