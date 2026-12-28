import { laneWidth, half, width, trafficKind, type Kind } from './road-fleet.ts'
import type { World } from './world.ts'
import { Route, districtLength, forkStart, type Turn } from './route.ts'
import { vehicles, type Ride } from './vehicles.ts'
import { traffic } from './traffic.ts'
import { firstCrossing, chaseSeconds, lineAt, nextLight, phaseAt } from './lights.ts'
import { Patrol } from './patrol.ts'
import { Fares } from './fares.ts'
export { laneWidth } from './road-fleet.ts'
export const crossingSpacing = districtLength
export const classicGoal = 3
export const classicSeconds = 180
export const classicBonus = 300
export const walkingSeconds = 5.5
export const escapeSpeed = 10 // metres per second
export const captureSeconds = 3
export { half, width, types, type Kind } from './road-fleet.ts'
export type Vehicle = {
  target: number
  track: number
  signal: number
  yieldUntil: number
  mergingForHorn: boolean
  cooldown: number
  stop: number
  dwell: number
  cruise: number
  braking: boolean
  kind: Kind
  lane: number
  ahead: number
  speed: number
  blockade: boolean
  parked: boolean
  live: boolean
  filterSide?: number
  pair?: { cleared: number }
  closest: number
  passed: boolean
}
export type Mode = 'home' | 'driving' | 'paused' | 'over'
export class Drive {
  world: World | null = null
  mode: Mode = 'home'
  route = new Route()
  get section() {
    return Math.floor(this.distance / districtLength)
  }
  get junctionAhead() {
    return this.section * districtLength + forkStart - this.distance
  }
  // Recommend an exit only when the passenger needs the next district or beyond.
  // The steering preview stays independent so the driver can still take a detour.
  get fareExit(): Turn | undefined {
    if (
      this.world ||
      this.free ||
      !this.fares.onboard ||
      this.junctionAhead <= 0 ||
      this.junctionAhead > 60
    )
      return
    const target = Math.floor(this.fares.destinationAt / districtLength)
    if (target <= this.section) return
    const exits = this.route.exits(this.section)
    const district = this.route.at(target)
    return exits[0] === district ? -1 : exits[2] === district ? 1 : 0
  }
  // At the split, active steering wins. A released wheel follows the part of
  // the road the vehicle occupies, including a touch drag still settling.
  get exitDirection(): Turn {
    const steering = this.digital || this.analog
    if (Math.abs(steering) > 0.35) return steering < 0 ? -1 : 1
    const position = this.intendedX
    return Math.abs(position) < laneWidth / 2 ? 0 : position < 0 ? -1 : 1
  }
  vehicle: Ride = 'Tuk-tuk'
  get spec() {
    return vehicles[this.vehicle]
  }
  x = 0
  lane = 0
  private signalStart = -2
  private signalSide = 0
  get indicator() {
    const age = this.elapsed - this.signalStart
    if (this.world?.assisted) return age % 0.56 < 0.33 ? this.world.assisted.turn : 0
    // Flash immediately and repeat once, even for a quick lane change.
    return age < 1.12 && age % 0.56 < 0.33 ? this.signalSide : 0
  }
  speed = 0
  distance = 0
  elapsed = 0
  brake = false
  emergency = false
  wet = 0
  lateral = 0
  // A lane index describes our position for traffic AI. It never steers the vehicle.
  private aim: number | null = null
  private digital = 0
  private analog = 0
  private pressTime = 0
  private pressOrigin = 0
  get intendedX() {
    return this.aim ?? this.x
  }
  get roadEdge() {
    return 1.5 * laneWidth - this.spec.width
  }
  aimAt(x: number) {
    if (this.mode !== 'driving' || this.world) return
    this.aim = Math.max(-this.roadEdge, Math.min(this.roadEdge, x))
  }
  nudge(side: number) {
    if (this.world) this.world.pulse = side * 0.22
    else this.aimAt(this.intendedX + side * 0.43)
  }
  // Measure the opening between the current body edges, including partial merges.
  get gapHint() {
    let nearest = Infinity,
      hint = ''
    for (const a of this.fleet) {
      if (!a.live || a.passed || a.ahead > 32 || a.track * laneWidth >= this.x) continue
      for (const b of this.fleet) {
        if (!b.live || b.passed || b.track * laneWidth <= this.x) continue
        const ahead = Math.max(a.ahead, b.ahead)
        if (ahead >= nearest || ahead > 32 || Math.abs(a.ahead - b.ahead) > half[a.kind] + half[b.kind])
          continue
        const left = a.track * laneWidth + width[a.kind],
          right = b.track * laneWidth - width[b.kind]
        const offset = (left + right) / 2 - this.x
        if (Math.abs(offset) > 1.25 || right - left > 3.2) continue
        nearest = ahead
        const spare = right - left - 2 * this.spec.width
        hint =
          spare <= 0
            ? 'Gap too narrow'
            : Math.abs(offset) > spare / 2
              ? 'Centre gap ' + (offset > 0 ? '→' : '←')
              : 'Clearance · ' + Math.floor((spare / 2 - Math.abs(offset)) * 100) + ' cm'
      }
    }
    return hint
  }
  get steeringAngle() {
    return -this.lateral * 0.32
  }
  steer(value: number, allowTap = true) {
    if (this.mode !== 'driving' || this.world || value === this.digital) return
    const old = this.digital
    this.digital = value
    if (value) {
      this.pressTime = this.elapsed
      this.pressOrigin = this.intendedX
    } else if (allowTap && this.elapsed - this.pressTime < 0.12) {
      // A tap can start and finish between frames. Accumulate successive taps.
      this.aimAt(this.pressOrigin + old * 0.43)
    }
  }
  steerAnalog(value: number) {
    this.analog = this.mode === 'driving' ? Math.max(-1, Math.min(1, value)) : 0
  }
  drift = 0
  suspension = 0
  private springVelocity = 0
  pitch = 0
  get brakeForce() {
    return (this.emergency ? 30 : 19) * (1 - this.wet * 0.21)
  }
  private handle(dt: number, previous: number) {
    const speed = this.speed
    const steering = this.response * this.spec.steering
    const grip = 1 - this.wet * Math.min(0.36, speed / 85)
    const input = this.digital || this.analog
    if (input) this.aim = null
    const delta = this.aim === null ? input : this.aim - this.x
    const desired =
      (this.aim === null ? input * 3.6 : Math.max(-10, Math.min(10, 11 * delta))) * steering
    // The rear tyres regain grip progressively after a handbrake turn.
    const sliding = this.emergency && speed > 10 && Math.abs(delta) > 0.15
    this.drift +=
      ((sliding ? Math.sign(delta) : 0) - this.drift) * (1 - Math.exp(-dt * (sliding ? 14 : 4)))
    const response = ((this.aim === null && !input ? 90 : 30) * grip) / (1 + Math.abs(this.drift) * 3)
    this.lateral += (desired - this.lateral) * (1 - Math.exp(-dt * response))
    const edge = this.roadEdge
    this.x = Math.max(-edge, Math.min(edge, this.x + this.lateral * dt))
    if (Math.abs(this.x) === edge) this.lateral = 0
    const lane = Math.round(this.x / laneWidth) || 0
    if (lane !== this.lane) {
      this.signalStart = this.elapsed
      this.signalSide = Math.sign(lane - this.lane)
      this.lane = lane
    }
    // Damped suspension absorbs road seams and the weight shift under braking.
    const surface = Math.sin(this.distance * 1.5) * 0.013 * Math.min(1, speed / 12)
    this.springVelocity += ((surface - this.suspension) * 610 - 22 * this.springVelocity) * dt
    this.suspension += this.springVelocity * dt
    const load = Math.max(-0.066, Math.min(0.034, ((speed - previous) * 0.003) / Math.max(0.001, dt)))
    this.pitch += (load - this.pitch) * (1 - Math.exp(-8 * dt))
  }
  city = false
  get ranked() {
    return !this.city && !this.free && !this.world
  }
  get classicWin() {
    return this.ranked && this.fares.completed >= classicGoal
  }
  get shiftRemaining() {
    return Math.max(0, classicSeconds - this.elapsed)
  }
  get timeBonus() {
    return this.classicWin ? Math.floor(this.shiftRemaining) * 10 : 0
  }
  twoWay = false
  incoming(v: Vehicle) {
    return this.twoWay && v.lane === 1 && !v.blockade && !v.parked
  }
  free = false
  manual = false
  gas = false
  engine = 0
  fuel = 1200
  response = 1
  crashes = 0
  get serviceAhead() {
    const gap = 22 - (this.distance % districtLength)
    return gap < -10 ? gap + districtLength : gap
  }
  get canService() {
    return (
      this.mode === 'driving' &&
      !this.chase &&
      Math.abs(this.serviceAhead) <= 6 &&
      Math.abs(this.x - laneWidth) < 1.1 &&
      this.speed < 0.6 &&
      this.brake
    )
  }
  service() {
    if (this.world) return this.world.interact(this)
    if (!this.canService) return
    this.crashes = 0
    this.fuel = 1200
    this.announce('Repaired · Tank full')
  }
  fares = new Fares()
  points = 0
  multiplier = 1
  near = 0
  passes = 0
  get score() {
    return Math.floor(this.points)
  }

  chase = 0
  wanted = 0
  get speedLimit() {
    const scene = this.route.district(this.distance).scene
    return scene === 'air' || scene === 'city'
      ? 100
      : scene === 'pass' || scene === 'tea'
        ? 40
        : scene === 'river' || scene === 'coast'
          ? 80
          : 60
  }
  get radarAhead() {
    return this.section >= 2 && this.section % 2 === 0
      ? this.section * districtLength + 46 - this.front
      : Infinity
  }
  get cameraAhead() {
    return this.section % 2 === 1 ? this.section * districtLength + 78 - this.front : Infinity
  }
  get blockade() {
    return this.fleet.find((v) => v.live && v.blockade && v.ahead > 0)
  }
  private violation(reason: string) {
    this.wanted = Math.min(3, this.wanted + 1)
    this.chase = chaseSeconds
    this.announce(reason + ' · Police chase!', 2)
    if (this.fares.onboard) this.fares.react(this, 'Police! Please pull over!')
    if (this.world || this.wanted < 3 || this.blockade) return
    // Block one lane with advance warning and leave two escape routes.
    const ahead = Math.max(65, this.speed * 2)
    const lane = (this.twoWay ? [0, -1] : [0, -1, 1]).find(
      (side) =>
        !this.fleet.some((v) => v.live && v.lane === side && Math.abs(v.ahead - ahead) < 10) &&
        (this.free || side !== this.fares.side),
    )
    if (lane === undefined) return
    const car = this.spawn(lane, ahead, 'Car', true)
    if (car) {
      car.blockade = true
      car.track = lane
    }
  }
  patrol = new Patrol()
  capture = 0
  policeResult: 'Arrested' | 'Surrendered' | null = null
  get front() {
    return this.distance + this.spec.length
  }
  get lightAhead() {
    return lineAt(nextLight(this.front)) - this.front
  }
  get light() {
    return phaseAt(nextLight(this.front), this.elapsed)
  }
  get stoppingDistance() {
    return this.speed ** 2 / (2 * this.brakeForce)
  }
  get lightVisible() {
    return this.lightAhead <= Math.max(120, this.stoppingDistance + this.speed * 1.8 + 10)
  }
  crossAt = firstCrossing
  crossed = -1
  crossing = 0
  get crossingAhead() {
    return this.crossAt - this.distance
  }
  private returning = false
  private pedestrians(dt: number) {
    if (this.crossingAhead < -10) {
      this.crossAt += crossingSpacing
      this.crossing = 0
    }
    const ahead = this.crossingAhead
    // The walker waits at the curb for a slow approach. The driver keeps full control.
    if (
      !this.chase &&
      this.distance > 100 &&
      this.crossed !== this.crossAt &&
      ahead > (this.speed < 0.5 ? 9 : 21) &&
      ahead < 34 &&
      this.speed < 3 &&
      !this.fleet.some((v) => v.live && Math.abs(v.ahead - ahead) < 10)
    ) {
      this.crossing = walkingSeconds
      this.crossed = this.crossAt
      this.returning = false
    }
    if (!this.crossing) return
    // If the driver accelerates again, hurry to the nearer sidewalk along the stripes.
    const hurry = this.speed >= 3 || (this.speed > 0.5 && ahead < 18) || this.chase > 0
    if (hurry && this.crossing > walkingSeconds / 2) this.returning = true
    if (this.returning) {
      this.crossing += dt * 3
      if (this.crossing >= walkingSeconds) {
        this.crossing = 0
        this.crossed = -1
      }
    } else this.crossing = Math.max(0, this.crossing - dt * (hurry ? 3 : 1))
  }
  private caught(surrender: boolean) {
    this.wanted = 0
    this.policeResult = surrender ? 'Surrendered' : 'Arrested'
    this.mode = 'over'
    this.speed = this.grace = this.chase = 0
    this.emergency = this.brake = this.gas = false
  }
  private pursue(dt: number) {
    if (!this.chase) return
    // At rest the bike closes the full gap in three seconds. Speed opens it back up.
    // A patrol held up in traffic must catch up before it can make an arrest.
    const closing = Math.max(-1, Math.min(this.patrol.delayed ? 0 : 1, 1 - this.speed / escapeSpeed))
    // A stopped driver cannot run out the escape timer, even in its final second.
    const stopped = this.speed < 0.5
    const active = stopped ? dt : Math.min(this.chase, dt)
    this.capture = Math.max(0, this.capture + (closing * active) / captureSeconds)
    if (!stopped) this.chase = Math.max(0, this.chase - dt)
    if (this.capture >= 1 - 1e-9) {
      this.caught(this.brake && stopped)
    } else if (!this.chase) {
      this.capture = 0
      if (this.blockade) this.blockade.live = false
      this.wanted = 0
      this.announce('Escaped the police!')
    }
  }
  grace = 0
  horn = 0
  notice = ''
  noticeTime = 0
  departing: Vehicle[] = []
  departureSection = 0
  fleet: Vehicle[] = Array.from({ length: 14 }, () => ({
    target: 0,
    track: 0,
    signal: 0,
    yieldUntil: 0,
    mergingForHorn: false,
    cooldown: 0,
    stop: 0,
    dwell: 0,
    cruise: 0,
    braking: false,
    kind: 'Car',
    lane: 0,
    ahead: 0,
    speed: 0,
    blockade: false,
    parked: false,
    live: false,
    closest: 99,
    passed: false,
  }))
  private parkedSection = -1
  get rushHour() {
    const t = this.elapsed % 168
    return (t >= 32 && t < 60) || (t >= 108 && t < 136)
  }
  get congested() {
    const scene = this.route.district(this.distance).scene
    return this.rushHour && ['market', 'rail', 'city', 'air', 'port', 'lake'].includes(scene)
  }
  private roadside() {
    const index = this.section + 1
    const ahead = index * districtLength + 36 - this.distance
    if (ahead > 82 || this.parkedSection === index) return
    this.parkedSection = index
    const side = !this.twoWay && index % 2 ? 1 : -1
    if (
      !this.free &&
      (Math.abs(this.fares.remaining - ahead) < 15 ||
        Math.abs(this.fares.destinationAt - this.distance - ahead) < 15)
    )
      return
    if (
      this.fleet.some(
        (v) => v.live && (v.lane === side || v.target === side) && Math.abs(v.ahead - ahead) < 14,
      )
    )
      return
    this.spawn(side, ahead, 'Car', true)
  }
  get difficulty() {
    return Math.min(1, this.distance / 2400)
  }
  get topSpeed() {
    return (this.spec.topKmh / 3.6) * (1 - Math.min(2, this.crashes) * 0.14)
  }
  get cruise() {
    if (!this.free && !this.fuel) return 9
    if (this.manual) return this.topSpeed
    // Keep the opening pickup approachable, then accelerate toward the vehicle limit.
    const start = 13 + (this.topSpeed - 25) * 0.23
    return Math.min(this.topSpeed, start + (this.topSpeed - start) * Math.min(1, this.distance / 1200))
  }
  announce(text: string, duration = 1.4) {
    this.notice = text
    this.noticeTime = duration
  }
  start(
    free = false,
    manual = free,
    response = 1,
    vehicle: Ride = this.vehicle,
    city = false,
    twoWay = free,
  ) {
    const start = this.route.start
    Object.assign(this, new Drive(), { wet: this.wet })
    if (start) this.route = new Route(start)
    this.vehicle = vehicle
    this.city = city
    this.fares.first(vehicle, this)
    this.free = free
    this.twoWay = twoWay && free
    this.manual = manual
    this.response = response
    this.mode = 'driving'
    this.spawn(1, this.twoWay ? 43 : 22, 'Bike')
    this.spawn(0, 38, 'Car')
    this.spawn(-1, 63, 'Bus')
    this.spawn(1, 84, 'Car')
  }
  spawn(lane: number, ahead: number, kind: Kind, parked = false) {
    const free = this.fleet.find((v) => !v.live)
    if (free)
      Object.assign(free, {
        kind,
        lane,
        ahead,
        blockade: false,
        parked,
        track: parked ? lane * 1.21 : lane,
        target: lane,
        cooldown: 2.2,
        signal: 0,
        yieldUntil: 0,
        mergingForHorn: false,
        dwell: 0,
        braking: false,
        stop: Math.ceil((this.distance + ahead - 74) / 148.8) * 148.8 + 74,
        speed: parked ? 0 : this.twoWay && lane === 1 ? -9 : 4.5 + lane * 0.6,
        cruise:
          kind === 'Bike'
            ? 7.35
            : kind === 'Bus'
              ? lane === -1
                ? 3.9
                : 6.6
              : kind === 'Tractor'
                ? 2.8
                : 4.5 + lane * 0.6,
        live: true,
        filterSide: 0,
        pair: undefined,
        closest: 99,
        passed: false,
      })
    return free
  }
  pause() {
    this.digital = this.analog = 0
    this.aim = null
    this.emergency = this.brake = this.gas = false
    if (this.mode === 'paused') this.mode = 'driving'
    else if (this.mode === 'driving') this.mode = 'paused'
  }
  honk() {
    if (this.mode !== 'driving' || this.horn > 0) return
    this.horn = 0.55
    // Address one driver per honk, even if several are waiting in the same lane.
    let lead: Vehicle | undefined
    for (const v of this.fleet) {
      if (
        !v.live ||
        v.parked ||
        this.incoming(v) ||
        v.ahead <= 0 ||
        v.ahead > 76 ||
        v.passed ||
        Math.abs(v.track - this.lane) > 0.5
      )
        continue
      if (!lead || v.ahead - half[v.kind] < lead.ahead - half[lead.kind]) lead = v
    }
    if (lead && lead.lane === lead.target) lead.yieldUntil = this.elapsed + 2.5
  }
  tick(dt: number) {
    if (this.mode !== 'driving') return
    // Only driving time counts. Resolve the deadline before accepting another drop-off.
    if (this.ranked && dt >= this.shiftRemaining) {
      this.elapsed = classicSeconds
      this.endShift()
      return
    }
    this.simulate(dt)
    this.patrol.tick(this, dt)
  }
  private endShift() {
    this.mode = 'over'
    this.speed = 0
    this.gas = this.brake = this.emergency = false
  }
  private simulate(dt: number) {
    this.elapsed += dt
    this.grace = Math.max(0, this.grace - dt)
    this.horn = Math.max(0, this.horn - dt)
    this.noticeTime = Math.max(0, this.noticeTime - dt)
    if (this.world) {
      const x = this.world.x,
        w = this.world,
        z = w.z
      w.tick(this, dt)
      if (w.offence) this.violation(w.offence)
      const crosses = (a: number, b: number, line: number) => (a - line) * (b - line) <= 0 && a !== line
      if (
        this.speed * 3.6 > 60 &&
        ((w.x < 210 && (crosses(z, w.z, 100) || crosses(z, w.z, -125))) ||
          crosses(x, w.x, -45) ||
          crosses(x, w.x, 145) ||
          crosses(x, w.x, 270))
      )
        this.violation('Radar')
      if (w.alley && this.chase) this.chase = Math.max(0.001, this.chase - 3 * dt)
      this.pursue(dt)
      if (!this.policeResult) w.jobs?.tick(w, this, dt)
      return
    }
    const previousSpeed = this.speed
    const grade = this.route.point(this.distance + 1).y - this.route.point(this.distance).y
    const acceleration =
      this.brake || this.emergency
        ? -this.brakeForce
        : (this.gas ? 7.4 : this.manual ? -3.6 : 6) - grade * 6
    this.speed = Math.min(
      this.manual || this.gas ? this.topSpeed : Math.max(this.cruise, this.speed - 3.6 * dt),
      Math.max(
        0,
        this.speed +
          dt * acceleration * (acceleration > 0 ? this.spec.acceleration * (1 + this.engine * 0.15) : 1),
      ),
    )
    // Reserve power keeps the next pickup reachable on an empty tank.
    if (!this.free && !this.fuel) this.speed = Math.min(this.speed, Math.max(9, this.speed - 12 * dt))
    this.pursue(dt)
    if (this.policeResult) return
    this.pedestrians(dt)
    // Speed measures metres along the bend, not just along the forward axis.
    const slope = this.route.point(this.distance + 0.5).x - this.route.point(this.distance - 0.5).x
    const travel = (this.speed * dt) / Math.hypot(1, slope)
    if (
      this.cameraAhead > 0 &&
      this.cameraAhead <= travel &&
      Math.round(this.speed * 3.6) > this.speedLimit
    )
      this.violation('Speed camera')
    if (
      this.radarAhead > 0 &&
      this.radarAhead <= travel &&
      Math.round(this.speed * 3.6) > this.speedLimit
    )
      this.violation('Police radar')
    const lightIndex = nextLight(this.front)
    // Judge the nose at the instant it crosses, even if the light changes mid-step.
    if (travel > 0 && this.front + travel >= lineAt(lightIndex)) {
      const atLine = this.elapsed - dt + (dt * this.lightAhead) / travel
      if (phaseAt(lightIndex, atLine) === 'red') {
        this.violation('Red light')
      }
    }
    if (this.junctionAhead > 0 && travel >= this.junctionAhead) {
      const turn = this.exitDirection
      this.route.choose(this.section, turn)
      if (turn) {
        this.departureSection = this.section
        for (const [i, v] of this.fleet.entries()) {
          if (!v.live || v.blockade || v.ahead < this.junctionAhead + 7) continue
          this.departing.push(v)
          this.fleet[i] = { ...v, live: false }
        }
        this.signalStart = this.elapsed
        this.signalSide = turn
      }
      if (!this.free) this.fares.reroute(this)
    }
    this.distance += travel
    this.points += travel * this.multiplier

    if (this.departing.length) {
      for (const v of this.departing) v.ahead += v.speed * dt - travel
      this.departing = this.departing.filter(
        (v) =>
          v.ahead > -9 &&
          v.ahead < 90 &&
          this.distance < (this.departureSection + 1) * districtLength + 8,
      )
    }
    this.handle(dt, previousSpeed)
    let farthest = 0
    let alongside: Vehicle | undefined
    for (const v of this.fleet) {
      if (!v.live) continue
      const previousTrack = v.track
      traffic(this, v, dt, travel)
      v.ahead += dt * v.speed - travel
      if (
        this.patrol.occupied(
          { x: v.track * laneWidth, z: -this.distance - v.ahead, yaw: 0 },
          half[v.kind],
          width[v.kind],
        )
      ) {
        v.track = previousTrack
        v.ahead -= dt * v.speed
        v.speed = 0
        v.braking = true
      }
      // Remove passed vehicles before they can rear-end a braking player.
      if ((v.passed && this.speed < v.speed) || v.ahead < -9 || v.ahead > 116) {
        v.live = false
        continue
      }
      if (!this.incoming(v)) farthest = Math.max(farthest, v.ahead)
      const end = half[v.kind] + this.spec.length
      const gap = Math.abs(this.x - v.track * laneWidth) - width[v.kind] - this.spec.width
      if (Math.abs(v.ahead) < end) {
        v.closest = Math.min(v.closest, gap)
        // Link both sides only while simultaneously inside a tight, clear gap.
        if (!this.grace && !v.passed && !v.pair && v.closest >= 0 && gap < 0.87) {
          if (alongside && (this.x - v.track * laneWidth) * (this.x - alongside.track * laneWidth) < 0) {
            alongside.pair = v.pair = { cleared: 0 }
            alongside = undefined
          } else alongside = v
        }
        if (gap < 0 && !this.grace) {
          v.live = false
          this.crashes++
          this.multiplier = 1
          this.fares.roughness += 0.68
          this.speed *= 0.25
          this.springVelocity = -1.25
          if (v.blockade && this.chase) return this.caught(false)
          if (this.chase) {
            this.capture = Math.min(1, this.capture + 0.3)
            if (this.capture === 1) return this.caught(false)
          }
          this.grace = 2
          this.announce('Crash!')
          this.fares.react(this, 'Aiyo! Watch the road!')
          if (this.ranked && this.crashes >= 3) {
            this.mode = 'over'
            this.speed = 0
            this.grace = 0
            this.brake = false
            return
          }
        }
      }
      if (!this.incoming(v) && !v.passed && v.ahead < -end) {
        v.passed = true
        this.passes++
        if (!this.grace && v.closest >= 0 && v.closest < 0.87) {
          this.near++
          const filtered = v.pair && ++v.pair.cleared === 2
          this.multiplier = Math.min(8, this.multiplier + (filtered ? 2 : 1))
          this.points += 40 * this.multiplier
          this.announce((filtered ? 'Clean gap · ×' : 'Near miss · ×') + this.multiplier)
        }
      }
    }
    if (!this.free) {
      const previous = this.fares.completed
      const fuel = this.fuel
      this.fuel = Math.max(0, this.fuel - this.speed * dt)
      if (fuel > 0 && !this.fuel) this.announce('Reserve · Finish a fare to refuel', 2.5)
      this.fares.tick(this, dt, travel)
      if (this.fares.completed > previous) this.fuel = Math.min(1200, this.fuel + 400)
      if (this.classicWin) {
        this.fares.money += classicBonus
        this.points += this.timeBonus
        this.endShift()
        return
      }
    }
    this.roadside()
    const crowded = this.congested
    const spacing = crowded ? 12 : 27 - 12 * this.difficulty
    if (this.twoWay && !this.fleet.some((v) => v.live && v.lane === 1 && v.ahead > 46)) {
      this.spawn(1, 94, Math.random() < 0.5 ? 'Car' : 'Van')
    }
    if (farthest < 94 - spacing) {
      const lane = Math.floor(Math.random() * (this.twoWay ? 2 : 3)) - 1
      const open = (side: number) =>
        !this.fleet.some((v) => v.live && (v.lane === side || v.target === side) && v.ahead > 79)
      if (open(lane)) {
        this.spawn(lane, 94, trafficKind(this.route.district(this.distance + 94).scene, Math.random()))
        // A second queue leaves a lane for overtaking during the commute.
        const other = this.twoWay ? -1 - lane : lane === 1 ? 0 : 1
        if (crowded && open(other) && Math.random() < 0.6) this.spawn(other, 91, 'Car')
      }
    }
  }
}
