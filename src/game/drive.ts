import { Fares } from './fares.ts'
export const laneWidth = 3.44
export const types = ['Car', 'Bus', 'Bike'] as const
export type Kind = (typeof types)[number]
export const half = { Car: 2, Bus: 3.8, Bike: 1 }
export const width = { Car: 0.91, Bus: 1.2, Bike: 0.39 }
export type Vehicle = {
  kind: Kind
  lane: number
  ahead: number
  speed: number
  live: boolean
  closest: number
  passed: boolean
}
export type Mode = 'home' | 'driving' | 'paused' | 'over'
export class Drive {
  mode: Mode = 'home'
  x = 0
  lane = 0
  speed = 0
  distance = 0
  elapsed = 0
  brake = false
  crashes = 0
  fares = new Fares()
  points = 0
  multiplier = 1
  near = 0
  passes = 0
  get score() {
    return Math.floor(this.points)
  }

  grace = 0
  horn = 0
  notice = ''
  noticeTime = 0
  fleet: Vehicle[] = Array.from({ length: 14 }, () => ({
    kind: 'Car',
    lane: 0,
    ahead: 0,
    speed: 0,
    live: false,
    closest: 99,
    passed: false,
  }))
  get difficulty() {
    return Math.min(1, this.distance / 2400)
  }
  get cruise() {
    return 13 + this.difficulty * 11
  }
  announce(text: string, duration = 1.4) {
    this.notice = text
    this.noticeTime = duration
  }
  start() {
    Object.assign(this, new Drive())
    this.mode = 'driving'
    this.spawn(1, 22, 'Bike')
    this.spawn(0, 38, 'Car')
    this.spawn(-1, 63, 'Bus')
    this.spawn(1, 84, 'Car')
  }
  spawn(lane: number, ahead: number, kind: Kind) {
    const free = this.fleet.find((v) => !v.live)
    if (free)
      Object.assign(free, {
        kind,
        lane,
        ahead,
        speed: 4.5 + lane * 0.6,
        live: true,
        closest: 99,
        passed: false,
      })
  }
  change(direction: number) {
    if (this.fares.onboard && Math.abs(this.x - this.lane * laneWidth) > 1) this.fares.roughness += 0.08
    this.lane = Math.max(-1, Math.min(1, this.lane + direction))
  }
  pause() {
    this.brake = false
    if (this.mode === 'paused') this.mode = 'driving'
    else if (this.mode === 'driving') this.mode = 'paused'
  }
  honk() {
    if (this.horn <= 0) this.horn = 0.55
  }
  tick(dt: number) {
    if (this.mode !== 'driving') return
    this.elapsed += dt
    this.grace = Math.max(0, this.grace - dt)
    this.horn = Math.max(0, this.horn - dt)
    this.noticeTime = Math.max(0, this.noticeTime - dt)
    this.speed = Math.min(this.cruise, Math.max(0, this.speed + dt * (this.brake ? -19 : 6)))
    if (this.fares.hold > 0) this.speed = 0
    this.distance += this.speed * dt
    this.points += this.speed * dt * this.multiplier

    const delta = this.lane * laneWidth - this.x
    this.x += Math.sign(delta) * Math.min(Math.abs(delta) * (1 - Math.exp(-11 * dt)), dt * 10)
    let farthest = 0
    for (const v of this.fleet) {
      if (!v.live) continue
      v.ahead += dt * (v.speed - this.speed)
      // Remove passed vehicles before they can rear-end a braking player.
      if ((v.passed && this.speed < v.speed) || v.ahead < -9 || v.ahead > 116) {
        v.live = false
        continue
      }
      farthest = Math.max(farthest, v.ahead)
      const end = half[v.kind] + 1.19
      const gap = Math.abs(this.x - v.lane * laneWidth) - width[v.kind] - 0.655
      if (Math.abs(v.ahead) < end) {
        v.closest = Math.min(v.closest, gap)
        if (gap < 0 && !this.grace) {
          v.live = false
          this.crashes++
          this.multiplier = 1
          this.fares.roughness += 0.68
          this.speed *= 0.25
          this.grace = 2
          this.announce('Crash!')
          if (this.crashes >= 3) {
            this.mode = 'over'
            this.speed = 0
            this.grace = 0
            this.brake = false
            return
          }
        }
      }
      if (!v.passed && v.ahead < -end) {
        v.passed = true
        this.passes++
        if (!this.grace && v.closest >= 0 && v.closest < 0.87) {
          this.near++
          this.multiplier = Math.min(8, this.multiplier + 1)
          this.points += 40 * this.multiplier
          this.announce('Near miss · ×' + this.multiplier)
        }
      }
    }
    this.fares.tick(this, dt)
    const spacing = 27 - 12 * this.difficulty
    if (farthest < 94 - spacing) {
      const lane = Math.floor(Math.random() * 3) - 1
      if (!this.fleet.some((v) => v.live && v.lane === lane && v.ahead > 75))
        this.spawn(lane, 94, types[Math.floor(Math.random() * 3)])
    }
  }
}
