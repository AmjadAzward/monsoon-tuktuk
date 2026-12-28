import { districtLength } from './route.ts'
import { vehicles, type Ride } from './vehicles.ts'
import type { Drive } from './drive'
export class Fares {
  rival = 0
  accepted = false
  category = 'City ride'
  rider = 'Nila'
  surge = 1
  message = 'Can you pick me up here?'
  lastStars = 0
  stars = 0
  private fastTime = 0
  private responded = false
  private talked = false
  private serial = 0
  quote(game: Drive) {
    this.surge = 1 + (game.rushHour ? 0.25 : 0) + (game.wet >= 0.75 ? 0.25 : 0)
    const scene = game.route.district(this.dropAt).scene
    this.category =
      scene === 'air'
        ? 'Airport transfer'
        : this.party >= 3
          ? 'Group'
          : this.serial % 3 === 1
            ? 'VIP'
            : this.serial % 3 === 2
              ? 'Tourist'
              : 'City ride'
    const premium =
      this.category === 'VIP'
        ? 60
        : this.category === 'Airport transfer'
          ? 50
          : this.category === 'Tourist'
            ? 30
            : 0
    this.price = Math.round((this.price + premium) * this.surge)
    this.rival =
      !game.city && this.serial > 0 && this.price >= 260 ? Math.min(10, this.seconds * 0.8) : 0
    this.rider = ['Nila', 'Dilan', 'Zara', 'Amal', 'Meera'][this.serial % 5]
    this.message =
      this.category === 'Airport transfer'
        ? 'Aiya, ikmanata yamu! I have a flight to catch.'
        : this.category === 'Tourist'
          ? 'Ayubowan! Can we take the scenic route?'
          : this.party > 1
            ? 'Vanakkam! We’re waiting together.'
            : 'Ayubowan! Can you pick me up here?'
    this.accepted = this.responded = this.talked = false
    this.fastTime = 0
  }
  reply(game: Drive) {
    if (!this.onboard) return
    this.responded = true
    this.message =
      this.rider === 'Meera' ? 'Nandri! Thanks for taking care.' : 'Istuti! Thanks for taking care.'
    game.announce(this.rider + ' · ' + this.message, 2)
  }
  boarding() {
    const greeting =
      this.rider === 'Meera' ? 'Vanakkam!' : this.rider === 'Dilan' ? 'Machan, yamu!' : 'Hari, yamu!'
    this.message = greeting + ' ' + this.name + ', please.'
    return greeting
  }
  slowDown(game: Drive) {
    this.react(game, this.rider === 'Meera' ? 'Anna, methuva ponga!' : 'Aiya, poddak slow yanna!')
  }
  react(game: Drive, text: string) {
    if (!this.onboard) return
    this.message = text
    game.announce(this.rider + ' · ' + text, 2.1)
  }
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
        if (change > 0 && !game.chase) game.announce('Detour · +' + Math.round(change) + ' m')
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
    this.quote(game)
  }
  money = 0
  tips = 0
  completed = 0
  roughness = 0
  lastTip = 0
  next(game: Drive) {
    this.serial++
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
    this.quote(game)
  }
  tick(game: Drive, dt: number, travel = game.speed * dt) {
    this.remaining -= travel
    if (this.onboard) {
      if (game.speed * 3.6 > game.speedLimit + 5) {
        this.fastTime += dt
        this.roughness += dt * 0.045
        if (this.fastTime > 1 && !this.talked) {
          this.talked = true
          this.slowDown(game)
        }
      }
    }
    // A legal stop at a signal or occupied crossing shouldn't cost fare time or tips.
    const waiting =
      game.light !== 'green' &&
      game.lightAhead < game.stoppingDistance + 30 &&
      (game.brake || game.speed < 0.5)
    if (!game.city && !waiting && !game.crossing) this.seconds -= dt
    if (this.rival && !this.onboard && !waiting && !game.crossing) {
      this.rival = Math.max(0, this.rival - dt)
      if (!this.rival) {
        game.announce('Rival taxi took the fare')
        this.next(game)
        return
      }
    }
    const inZone = Math.abs(this.remaining) <= 6 && Math.abs(game.x - this.side * 3.44) < 1.13
    // City fares wait for a stop at both markers, even when coasting to rest.
    const stopped = game.speed < 0.65 && (game.city ? !game.chase : game.brake)
    if (this.seconds <= 0 || this.remaining < -6) {
      game.announce(this.onboard ? 'Fare missed' : 'Passenger missed')
      this.next(game)
    } else if (inZone && !this.onboard && stopped) {
      this.rival = 0
      this.onboard = true
      this.accepted = true
      const greeting = this.boarding()
      this.roughness = 0
      this.side = -this.side
      this.remaining = this.dropAt - game.distance
      this.budget = this.seconds = Math.ceil(this.remaining / game.cruise + 12 - game.difficulty * 5)
      game.announce(greeting + (game.city ? ' · ' + this.name : ' · Release brake'), 1.9)
    } else if (inZone && this.onboard && (!game.city || stopped)) {
      this.completed++
      this.passengers += this.party
      const fast = this.seconds / this.budget
      this.lastStars = Math.max(
        1,
        Math.min(
          5,
          Math.round(
            5 - Math.min(4, this.roughness * 3.7) - (fast < 0.12 ? 1 : 0) + (this.responded ? 0.25 : 0),
          ),
        ),
      )
      const tip = game.city
        ? Math.round(this.price * 0.04 * this.lastStars)
        : Math.round(this.price * (0.18 + 0.55 * fast) * Math.max(0, 1 - this.roughness))
      this.stars += this.lastStars
      this.lastTip = tip
      this.money += this.price + tip
      this.tips += tip
      game.points += (this.price + tip) * game.multiplier
      game.announce(this.lastStars + ' ★ · Rs ' + this.price + (tip ? ' + ' + tip + ' tip' : ''), 2.8)
      if (!game.classicWin) this.next(game)
    } else if (!waiting && this.onboard && game.brake && game.speed > 8) this.roughness += dt * 0.23
  }
}
