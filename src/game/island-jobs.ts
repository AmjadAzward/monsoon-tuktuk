import type { Drive } from './drive'
import type { World } from './world'
import { stops, directions, distance } from './island-routes.ts'
export class IslandJobs {
  pickup = stops[0]
  drop = stops[1]
  target = this.pickup
  private route = directions(this.pickup)
  path = [this.target as { x: number; z: number }]
  private serial = 0
  private hits = 0
  private lastUpdate = -1
  private prompted = false
  offer(g: Drive, w: World) {
    const f = g.fares
    if (this.serial) {
      const nearby = stops
        .filter((s) => distance(s, w) > 22 && s !== this.pickup && s !== this.drop)
        .sort((a, b) => distance(w, a) - distance(w, b))
      this.pickup = nearby[Math.floor(Math.random() * Math.min(3, nearby.length))]
      const options = stops.filter(
        (s) => s !== this.pickup && s !== this.drop && distance(s, this.pickup) >= 90,
      )
      this.drop = options[Math.floor(Math.random() * options.length)]
    }
    this.serial++
    f.rider = ['Nila', 'Ravi', 'Meera', 'Asha', 'Dilan'][(this.serial - 1) % 5]
    f.onboard = f.accepted = false
    f.rival = 0
    f.party = 1 + Math.floor(Math.random() * g.spec.seats)
    f.name = this.drop.name
    f.category = 'Island ride'
    f.message =
      (f.rider === 'Meera' ? 'Vanakkam! ' : 'Ayubowan! ') + 'Meet me at ' + this.pickup.name + '.'
    f.surge = 1 + (g.rushHour ? 0.25 : 0) + (g.wet >= 0.75 ? 0.25 : 0)
    f.price = Math.round(
      (100 + directions(this.drop)(this.pickup).meters * 0.65 + 15 * f.party) * f.surge,
    )
    this.setTarget(this.pickup, w, g)
  }
  private setTarget(stop: typeof this.target, w: World, g: Drive) {
    this.target = stop
    this.route = directions(stop)
    this.lastUpdate = -1
    this.update(w, g)
  }
  private update(w: World, g: Drive) {
    if (w.time - this.lastUpdate < 0.15) return
    this.lastUpdate = w.time
    const route = this.route(w)
    this.path = route.path
    g.fares.remaining = route.meters
  }
  tick(w: World, g: Drive, dt: number) {
    const f = g.fares
    this.update(w, g)
    if (f.onboard) {
      if (g.speed * 3.6 > 65) {
        f.roughness += dt * 0.05
        if (!this.prompted) {
          this.prompted = true
          f.slowDown(g)
        }
      }
      if (g.crashes > this.hits) {
        this.hits = g.crashes
        f.roughness += 0.7
        f.react(g, 'Aiyo! Careful!')
      }
    }
    if (g.speed > 0.55 || w.range(this.target) > 8 || g.chase) return
    if (!f.onboard) {
      f.onboard = f.accepted = true
      f.roughness = 0
      this.hits = g.crashes
      this.prompted = false
      const greeting = f.boarding()
      this.setTarget(this.drop, w, g)
      g.announce(greeting + ' · ' + this.drop.name, 2)
      return
    }
    f.lastStars = Math.max(1, 5 - Math.round(f.roughness * 4))
    f.stars += f.lastStars
    f.lastTip = Math.round(f.price * 0.04 * f.lastStars)
    f.tips += f.lastTip
    const amount = f.price + f.lastTip
    f.money += amount
    g.points += amount
    f.completed++
    f.passengers += f.party
    g.announce(f.lastStars + ' ★ · Rs ' + amount, 3)
    this.offer(g, w)
  }
}
