import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Drive } from '../src/game/drive.ts'

function road() {
  const game = new Drive()
  game.start()
  game.fleet.forEach((v) => (v.live = false))
  return game
}
test('a close pass raises the multiplier and three separate impacts end the run', () => {
  const game = road()
  game.x = 1.93
  game.lane = 1
  game.speed = 13
  game.spawn(0, -2.96, 'Car')
  for (let i = 0; i < 10; i++) game.tick(0.01)
  assert.equal(game.multiplier, 2)
  game.lane = game.x = 0
  for (let i = 1; i <= 3; i++) {
    game.grace = 0
    game.spawn(0, 1, 'Car')
    game.tick(0.01)
    assert.equal(game.crashes, i)
    assert.equal(game.multiplier, 1)
    assert.equal(game.mode, i === 3 ? 'over' : 'driving')
  }
  game.start()
  assert.equal(game.score + game.crashes + game.fares.money, 0)
})
test('pickup requires a stop and pausing freezes timers', () => {
  const g = road()
  g.lane = -1
  g.x = -3.44
  g.fares.remaining = 3
  g.tick(0.01)
  assert.equal(g.fares.onboard, false)
  g.brake = true
  g.tick(0.01)
  assert.equal(g.fares.onboard, true)
  const time = g.fares.seconds
  g.pause()
  g.tick(2)
  assert.equal(g.fares.seconds, time)
  g.pause()
  g.fares.seconds = 0.001
  g.tick(0.01)
  assert.equal(g.fares.money, 0)
  assert.equal(g.fares.onboard, false)
})
test('faster and smoother rides earn more', () => {
  function fare(seconds, roughness) {
    const g = road()
    g.x = -3.44
    g.lane = -1
    Object.assign(g.fares, { remaining: 2, onboard: true, seconds, roughness })
    g.tick(0.01)
    assert.equal(g.fares.completed, 1)
    return g.fares.money
  }
  assert.ok(fare(10, 0) > fare(4, 0))
  assert.ok(fare(10, 0) > fare(10, 0.7))
})
test('free driving coasts without gas and has no timer or crash limit', () => {
  const g = road()
  g.start(true)
  g.tick(0.1)
  assert.equal(g.speed, 0)
  g.gas = true
  for (let i = 0; i < 60; i++) g.tick(1 / 60)
  const speed = g.speed
  g.gas = false
  g.tick(0.1)
  assert.ok(g.speed < speed && g.speed > 0)
  for (let j = 0; j < 4; j++) {
    g.grace = 0
    g.spawn(0, 0, 'Bike')
    g.tick(0.01)
  }
  assert.equal(g.crashes, 4)
  assert.equal(g.mode, 'driving')
  assert.equal(g.fares.seconds, 15)
})
test('a bus stops and resumes while an approaching bike signals and passes', () => {
  const g = road()
  g.spawn(-1, 69, 'Bus')
  g.spawn(-1, 54, 'Bike')
  g.fleet[1].cooldown = 0
  let stopped = false,
    merge = false
  for (let i = 0; i < 600; i++) {
    g.tick(0.01)
    stopped ||= g.fleet[0].speed < 0.15
    merge ||= g.fleet[1].signal > 0
  }
  assert.ok(stopped && g.fleet[0].speed > 1)
  assert.ok(merge && g.fleet[1].lane === 0)
})

import { validRun, rank, leaderboard } from '../server/scores.mjs'
import { createServer } from 'node:http'
const run = {
  id: '1'.repeat(32),
  name: 'Colombo',
  meters: 233,
  score: 456,
  cash: 223,
  fares: 1,
  near: 0,
  seconds: 19,
}
test('standings keep one best per driver and reject implausible runs', () => {
  assert.ok(validRun(run))
  for (const change of [
    { name: '<script>' },
    { cash: 1000 },
    { score: 1e6 },
    { near: -1 },
    { seconds: 1 },
    { id: null },
  ])
    assert.ok(!validRun({ ...run, ...change }))
  const { rows } = rank([], run)
  assert.equal(rank(rows, { ...run, score: 150 }).improved, false)
  assert.deepEqual(rank(rows, { ...run, score: 700 }).rows, [{ name: run.name, id: run.id, score: 700 }])
  let top = []
  for (let i = 0; i < 30; i++) top = rank(top, { ...run, id: String(i), score: i }).rows
  assert.equal(top.length, 25)
  assert.equal(top[0].score, 29)
  assert.equal(top.at(-1).score, 5)
})
test('API retries concurrent writes, hides driver IDs and limits repeat submissions', async (t) => {
  let rows = [],
    attempts = 0
  const server = createServer(
    leaderboard({
      read: async () => ({ rows }),
      write: async (next) => {
        if (!attempts++) return false
        rows = next
        return true
      },
    }),
  )
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const post = (body) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  assert.equal((await post({})).status, 400)
  assert.equal((await (await post(run)).json()).rank, 1)
  assert.equal(attempts, 2)
  assert.equal((await post(run)).status, 429)
  assert.deepEqual(await (await fetch(url)).json(), { rows: [{ name: run.name, score: run.score }] })
})

import { bank, daily, driver, career } from '../src/game/profile.ts'
test('daily reward pays once, rolls over at Colombo midnight and excludes free rides', () => {
  const g = road()
  const now = Date.UTC(2026, 11, 27, 18, 29, 59)
  g.distance = 1200
  g.near = 3
  g.fares.completed = 2
  g.fares.money = 540
  g.fares.tips = 80
  g.free = true
  bank(g, now)
  assert.equal(driver.cash, 300)
  assert.equal(career().xp, 0)
  g.free = false
  assert.match(bank(g, now), /Daily/)
  assert.equal(driver.cash, 1040)
  bank(g, now)
  assert.equal(driver.cash, 1580)
  assert.equal(driver.today.earnings, 1080)
  assert.equal(career().level, 2)
  assert.ok(career().badges[0][1])
  assert.equal(daily(now + 1000).progress, 0)
  assert.equal(driver.today.paid, false)
  assert.equal(driver.challenges, 1)
})
test('reserve caps speed and a completed delivery refills the tank', () => {
  const g = road()
  g.fuel = 0
  g.speed = 16
  g.gas = true
  for (let i = 0; i < 220; i++) g.tick(0.01)
  assert.equal(g.speed, 9)
  Object.assign(g.fares, { onboard: true, side: 0, remaining: 1 })
  g.tick(0.01)
  assert.equal(g.fuel, 400)
  g.tick(0.01)
  assert.ok(g.speed > 9)
})

test('crossing a marking signals twice and reversing across it updates the signal', () => {
  const g = road()
  g.aimAt(-2)
  advanceRoad(g, 35)
  assert.equal(g.indicator, -1)
  advanceRoad(g, 35)
  assert.equal(g.indicator, 0)
  advanceRoad(g, 20)
  assert.equal(g.indicator, -1)
  g.aimAt(0)
  advanceRoad(g, 10)
  assert.equal(g.indicator, 1)
  g.pause()
  g.tick(2)
  assert.equal(g.indicator, 1)
  g.pause()
  g.tick(1.3)
  assert.equal(g.indicator, 0)
  g.aimAt(2)
  g.start()
  assert.equal(g.indicator, 0)
})

import { rides, vehicles } from '../src/game/vehicles.ts'
test('bookings respect capacity and count each delivered passenger exactly once', () => {
  for (const kind of rides) {
    const g = new Drive()
    g.start(false, false, 1, kind)
    const party = g.fares.party
    assert.equal(party, kind === 'Tuk-tuk' ? 1 : vehicles[kind].seats)
    g.fares.remaining = 1
    g.x = -3.44
    g.lane = -1
    g.brake = true
    g.tick(0.01)
    assert.equal(g.fares.onboard, true)
    assert.equal(g.fares.passengers, 0)
    assert.equal(g.fares.party, party)
    g.lane = 1
    g.x = 3.44
    g.fares.remaining = 2
    g.tick(0.01)
    g.tick(0.01)
    assert.equal(g.fares.completed, 1)
    assert.equal(g.fares.passengers, party)
    for (let i = 0; i < 100; i++) {
      g.fares.next(g)
      assert.ok(g.fares.party >= 1 && g.fares.party <= vehicles[kind].seats)
      assert.ok(
        g.fares.price <=
          (330 +
            (g.fares.category === 'VIP'
              ? 60
              : g.fares.category === 'Airport transfer'
                ? 50
                : g.fares.category === 'Tourist'
                  ? 30
                  : 0)) *
            g.fares.surge,
      )
    }
    g.start(true)
    assert.equal(g.vehicle, kind)
    assert.equal(g.fares.passengers, 0)
  }
})
test('a narrow gap fits a bike but clips a van', () => {
  for (const kind of ['Bike', 'Van']) {
    const g = new Drive()
    g.start(false, false, 1, kind)
    g.fleet.forEach((v) => (v.live = false))
    g.spawn(0, 0, 'Car')
    g.x = 1.57
    g.lane = 1
    g.tick(0.005)
    assert.equal(g.crashes, kind === 'Bike' ? 0 : 1)
  }
})

test('each vehicle reaches its own limit with gas or late in auto cruise', () => {
  for (const kind of rides) {
    for (const manual of [false, true]) {
      const g = new Drive()
      g.start(true, manual, 1, kind)
      g.distance = 1400
      g.crossAt = 3000
      g.gas = manual
      for (let i = 0; i < 720; i++) {
        g.fleet.forEach((v) => (v.live = false))
        g.tick(1 / 90)
      }
      assert.equal(Math.round(g.speed * 3.6), vehicles[kind].topKmh)
    }
  }
  assert.equal(new Set(rides.map((k) => vehicles[k].topKmh)).size, 4)
  assert.ok(validRun({ ...run, meters: 440, score: 440, cash: 0, fares: 0, seconds: 10 }))
  assert.ok(!validRun({ ...run, meters: 460, score: 460, cash: 0, fares: 0, seconds: 10 }))
})

test('a honk gets the nearest driver to signal and move despite cooldown', () => {
  for (const kind of ['Bus', 'Car', 'Bike']) {
    const g = road()
    g.spawn(0, 15, kind)
    g.spawn(0, 40, 'Car')
    g.spawn(1, 15, 'Bike')
    g.honk()
    g.tick(0.01)
    assert.equal(g.fleet[0].target, -1)
    assert.ok(g.fleet[0].signal > 0)
    assert.equal(g.fleet[1].target, 0)
    for (let i = 0; i < 130; i++) g.tick(0.01)
    assert.equal(g.fleet[0].lane, -1)
    assert.equal(g.crashes, 0)
  }
})
test('a boxed-in driver waits for a gap, and stops take priority over a horn', () => {
  const g = road()
  g.spawn(-1, 24, 'Car')
  g.spawn(0, 24, 'Car')
  g.lane = -1
  g.x = -3.44
  g.honk()
  g.tick(0.01)
  assert.equal(g.fleet[0].target, -1)
  g.fleet[1].live = false
  g.tick(0.01)
  assert.equal(g.fleet[0].target, 0)
  const stop = road()
  stop.lane = -1
  stop.x = -3.44
  stop.spawn(-1, 73.9, 'Bus')
  stop.honk()
  stop.tick(0.01)
  assert.equal(stop.fleet[0].target, -1)
  const cross = road()
  cross.crossing = 3
  cross.spawn(0, 49, 'Car')
  cross.honk()
  cross.tick(0.01)
  assert.equal(cross.fleet[0].target, 0)
})

import { Route, districts, districtLength } from '../src/game/route.ts'
test('each tour visits every area once and avoids repeats across laps', () => {
  for (let start = 0; start < districts.length; start++) {
    const route = new Route(start)
    assert.equal(route.at(0), start)
    let last = -1
    for (let lap = 0; lap < 5; lap++) {
      const seen = new Set()
      for (let i = 0; i < districts.length; i++) {
        const index = lap * districts.length + i
        const id = route.at(index)
        assert.notEqual(id, last)
        seen.add(id)
        last = id
        assert.equal(route.district((index + 0.5) * districtLength), districts[id])
      }
      assert.equal(seen.size, districts.length)
    }
  }
})
test('the advertised fare destination belongs to the area at drop-off', () => {
  const g = road()
  for (let i = 0; i < 36; i++) {
    g.fares.next(g)
    g.distance += g.fares.remaining
    g.fares.remaining = 0
    g.lane = g.fares.side
    g.x = g.lane * 3.44
    g.speed = 0
    g.brake = true
    g.fares.tick(g, 0.01)
    assert.ok(g.fares.onboard)
    const area = g.route.district(g.distance + g.fares.remaining)
    assert.ok(area.stops.includes(g.fares.name))
    g.distance += g.fares.remaining
  }
})

import { firstLine, lineAt, nextLight, phaseAt, chaseSeconds } from '../src/game/lights.ts'
test('signals cycle, stagger between blocks and advance only after the stop line', () => {
  assert.deepEqual(
    [0, 6, 9, 15].map((t) => phaseAt(0, t)),
    ['green', 'amber', 'red', 'green'],
  )
  assert.notEqual(phaseAt(0, 5), phaseAt(1, 5))
  for (let i = 0; i < 100; i++) {
    assert.equal(nextLight(lineAt(i) - 0.001), i)
    assert.equal(nextLight(lineAt(i)), i + 1)
  }
})
test('only entering on red starts a pursuit, using the front of each vehicle', () => {
  for (const vehicle of rides) {
    for (const [elapsed, expected] of [
      [2, false],
      [7, false],
      [8.994, false],
      [8.998, true],
      [11, true],
      [14.998, false],
    ]) {
      const g = road()
      g.vehicle = vehicle
      g.distance = firstLine - g.spec.length - 0.05
      g.elapsed = elapsed
      g.speed = 10
      g.tick(0.01)
      assert.equal(g.chase, expected ? chaseSeconds : 0)
      g.tick(0.01)
      assert.equal(g.chase, expected ? chaseSeconds - 0.01 : 0)
    }
  }
})
test('braking before red preserves the passenger timer and permits a green departure', () => {
  const g = road()
  g.distance = firstLine - 8
  g.elapsed = 9
  g.speed = 12
  g.brake = true
  g.fares.onboard = true
  for (let i = 0; i < 590; i++) g.tick(0.01)
  assert.equal(g.speed, 0)
  assert.equal(g.fares.seconds, 15)
  assert.equal(g.fares.roughness, 0)
  assert.ok(g.front < firstLine)
  assert.equal(g.chase, 0)
  while (g.light === 'red') g.tick(0.01)
  g.brake = false
  for (let i = 0; i < 150; i++) g.tick(0.01)
  assert.ok(g.front > firstLine)
  assert.ok(g.fares.seconds < 15)
  assert.equal(g.chase, 0)
})
test('police chase lasts 12 driving seconds, resets on reoffending and clears on replay', () => {
  const g = road()
  g.start(true)
  g.fleet.forEach((v) => (v.live = false))
  function runRed(index) {
    g.distance = lineAt(index) - g.spec.length - 0.02
    g.elapsed = 10 + index * 9.5
    g.speed = 11
    g.manual = false
    g.tick(0.01)
    assert.equal(g.chase, 12)
  }
  runRed(0)
  for (let i = 0; i < 500; i++) g.tick(0.01)
  g.pause()
  const left = g.chase
  g.tick(8)
  assert.equal(g.chase, left)
  g.pause()
  runRed(1)
  // Maintain 40 km/h so that the next signal is beyond this chase.
  for (let i = 0; i < 1199; i++) {
    g.speed = 11
    g.fleet.forEach((v) => (v.live = false))
    g.tick(0.01)
  }
  assert.ok(g.chase > 0 && g.chase < 0.02)
  g.tick(0.02)
  assert.equal(g.chase, 0)
  assert.equal(g.mode, 'driving')
  assert.equal(g.policeResult, null)
  runRed(2)
  g.start()
  assert.equal(g.chase, 0)
})
test('a horn cannot push traffic across red and traffic moves off on green', () => {
  for (const [kind, radius] of [
    ['Car', 2],
    ['Bus', 3.8],
    ['Bike', 1],
  ]) {
    const g = road()
    g.manual = true
    g.distance = firstLine - 22
    g.elapsed = 8
    g.spawn(0, 10, kind)
    const v = g.fleet[0]
    for (let i = 0; i < 650; i++) g.tick(0.01)
    assert.equal(v.speed, 0)
    assert.ok(g.distance + v.ahead + radius < firstLine)
    g.honk()
    g.tick(0.01)
    assert.equal(v.target, 0)
    for (let i = 0; i < 200; i++) g.tick(0.01)
    assert.ok(g.distance + v.ahead + radius > firstLine)
  }
})

test('police catch a stopped driver, even with one second left, and a held brake surrenders', () => {
  for (const brake of [false, true]) {
    const g = road()
    g.manual = true
    g.chase = 1
    g.brake = brake
    for (let i = 0; i < 150; i++) g.tick(0.01)
    assert.ok(Math.abs(g.capture - 0.5) < 0.001)
    g.pause()
    const risk = g.capture
    g.tick(5)
    assert.equal(g.capture, risk)
    g.pause()
    g.brake = brake
    for (let i = 0; i < 150; i++) g.tick(0.01)
    assert.equal(g.mode, 'over')
    assert.equal(g.policeResult, brake ? 'Surrendered' : 'Arrested')
    assert.equal(g.speed, 0)
    assert.equal(g.chase, 0)
    g.start()
    assert.equal(g.capture, 0)
    assert.equal(g.policeResult, null)
  }
})
test('a collision brings police closer and accelerating recovers the gap', () => {
  const g = road()
  g.chase = 12
  g.speed = 12
  g.spawn(0, 1, 'Car')
  g.tick(0.01)
  assert.ok(g.capture >= 0.3)
  g.gas = true
  for (let i = 0; i < 390; i++) {
    g.fleet.forEach((v) => (v.live = false))
    g.tick(0.01)
  }
  assert.equal(g.capture, 0)
  assert.equal(g.mode, 'driving')
})
test('the player keeps throttle control at crossings with or without police', () => {
  for (const chase of [0, 12]) {
    const g = road()
    g.distance = 175
    g.speed = 20
    g.gas = true
    g.chase = chase
    for (let i = 0; i < 150; i++) {
      g.tick(0.01)
      assert.ok(g.speed >= 20)
      assert.equal(g.crossing, 0)
    }
    assert.ok(g.distance > 204.2)
    assert.equal(g.capture, 0)
  }
  const g = road()
  g.manual = true
  g.distance = 181
  for (let i = 0; i < 100; i++) g.tick(0.01)
  assert.ok(g.crossing > 0)
  g.gas = true
  for (let i = 0; i < 110; i++) g.tick(0.01)
  assert.equal(g.crossing, 0)
  assert.ok(g.speed > 7)
})
test('passenger pickup releases immediately with the brake during pursuit', () => {
  const g = road()
  g.chase = 12
  g.x = -3.44
  g.lane = -1
  g.fares.remaining = 2
  g.brake = true
  g.tick(0.01)
  assert.ok(g.fares.onboard)
  g.brake = false
  g.tick(0.01)
  assert.ok(g.speed > 0)
})

test('a collision that fills the arrest meter ends a free ride immediately', () => {
  const g = road()
  g.start(true)
  g.chase = 6
  g.capture = 0.85
  g.speed = 20
  g.spawn(0, 1, 'Car')
  g.tick(0.01)
  assert.equal(g.mode, 'over')
  assert.equal(g.policeResult, 'Arrested')
  assert.equal(g.chase, 0)
})

import { junction, forkStart, exitWidth, contour } from '../src/game/route.ts'
test('fork previews, straight reset and turns agree with the next neighbourhood for many laps', () => {
  for (const turn of [-1, 0, 1]) {
    const route = new Route()
    for (let n = 0; n < 80; n++) {
      const exits = route.exits(n)
      assert.equal(new Set(exits).size, 3)
      assert.ok(!exits.includes(route.at(n)))
      route.choose(n, 1)
      route.choose(n, -1)
      route.choose(n, 0)
      assert.equal(route.at(n + 1), exits[1])
      route.choose(n, turn)
      assert.equal(route.at(n + 1), exits[turn + 1])
      const start = route.point(n * districtLength + junction)
      const end = route.point((n + 1) * districtLength)
      assert.ok(Math.abs(end.x - start.x - turn * exitWidth) < 0.01)
      assert.ok(Math.abs(end.y - start.y) < 0.01)
    }
  }
  assert.ok(contour(9, 50).y > 5)
})
test('a detour preserves the promised drop and adjusts the distance and time', () => {
  const g = road()
  g.distance = 39
  g.fares.remaining = 0
  g.x = -3.44
  g.lane = -1
  g.brake = true
  g.fares.tick(g, 0.01)
  const { name, budget, destinationAt } = g.fares
  g.steer(-1)
  g.distance = forkStart - 0.02
  g.speed = 10
  g.tick(0.01)
  assert.equal(g.route.at(1), g.route.exits(0)[0])
  assert.equal(g.fares.name, name)
  assert.ok(g.fares.budget > budget)
  assert.ok(Math.abs(g.fares.destinationAt - destinationAt - districtLength) < 0.001)
  assert.ok(g.route.district(g.fares.destinationAt).stops.includes(name))
})

test('rush hour slows city traffic, and a parked car stays put during a honk', () => {
  const g = road()
  g.manual = true
  g.elapsed = 41
  assert.ok(g.congested)
  g.spawn(1, 34, 'Car', true)
  g.spawn(0, 40, 'Car')
  g.lane = 1
  g.honk()
  for (let i = 0; i < 90; i++) g.tick(0.01)
  assert.equal(g.fleet[0].ahead, 34)
  assert.equal(g.fleet[0].target, 1)
  assert.ok(g.fleet[1].speed < g.fleet[1].cruise)
  g.elapsed = 80
  assert.equal(g.congested, false)
})

test('speed cameras enforce the displayed limit once and repeated offences call a roadblock', () => {
  const g = road()
  g.start(true, true, 1, 'Car')
  g.fleet.forEach((v) => (v.live = false))
  g.distance = districtLength + 78 - g.spec.length - 0.02
  g.speed = 19
  g.tick(0.01)
  assert.equal(g.wanted, 1)
  g.tick(0.01)
  assert.equal(g.wanted, 1)
  for (const i of [1, 2]) {
    g.distance = lineAt(i) - g.spec.length - 0.01
    g.elapsed = 10 + 9.5 * i
    g.tick(0.01)
    assert.equal(g.wanted, i + 1)
  }
  assert.ok(g.blockade)
  const v = g.blockade
  g.x = v.track * 3.44
  g.lane = v.lane
  v.ahead = 1
  g.tick(0.01)
  assert.equal(g.policeResult, 'Arrested')
  g.start()
  g.distance = districtLength + 78 - g.spec.length - 0.02
  g.speed = 12
  g.tick(0.01)
  assert.equal(g.wanted, 0)
})

test('service requires a voluntary stop in the correct lane and restores full performance', () => {
  const g = road()
  const top = g.topSpeed
  g.crashes = 2
  g.fuel = 45
  g.distance = 22
  g.brake = true
  assert.ok(g.topSpeed < top)
  g.service()
  assert.equal(g.crashes, 2)
  g.x = 3.44
  g.chase = 4
  g.service()
  assert.equal(g.fuel, 45)
  g.chase = 0
  g.service()
  assert.equal(g.fuel, 1200)
  assert.equal(g.crashes, 0)
  assert.equal(g.topSpeed, top)
})

test('rain extends stopping distance and emergency braking shortens it', () => {
  function stop(wet, emergency) {
    const g = road()
    g.speed = 22
    g.wet = wet
    g.brake = true
    g.emergency = emergency
    const expected = g.stoppingDistance
    for (let i = 0; i < 200; i++) g.tick(0.01)
    assert.ok(Math.abs(g.distance - expected) < 0.2)
    assert.equal(g.speed, 0)
    return g.distance
  }
  assert.ok(stop(1, false) > stop(0, false))
  assert.ok(stop(1, true) < stop(1, false))
})
test('a handbrake slide settles back into the selected lane', () => {
  const g = road()
  g.speed = 24
  g.wet = 1
  g.aimAt(3.44)
  g.emergency = true
  for (let i = 0; i < 20; i++) g.tick(0.01)
  assert.ok(g.drift > 0.5 && g.pitch < 0)
  g.emergency = false
  for (let i = 0; i < 155; i++) g.tick(0.01)
  assert.ok(Math.abs(g.x - 3.44) < 0.02)
  assert.ok(Math.abs(g.drift) < 0.01)
})

test('demand locks at quote time and passengers rate driving and reply', () => {
  const g = road()
  g.wet = 1
  g.elapsed = 45
  g.fares.first(g.vehicle, g)
  assert.equal(g.fares.surge, 1.5)
  assert.equal(g.fares.price, 270)
  g.fares.next(g)
  assert.ok(['VIP', 'Group', 'Airport transfer'].includes(g.fares.category))
  g.fares.onboard = true
  g.fares.roughness = 0.9
  g.fares.reply(g)
  assert.match(g.fares.message, /Thanks/)
  g.fares.remaining = 0
  g.x = g.fares.side * 3.44
  g.fares.tick(g, 0.01)
  assert.ok(g.fares.lastStars >= 1 && g.fares.lastStars < 5)
  assert.equal(g.fares.completed, 1)
})

import { World } from '../src/game/world.ts'
test('island services, reversing and closed railway crossing', () => {
  const g = road(),
    w = (g.world = new World())
  g.free = true
  g.fuel = 4
  w.z = 130
  g.service()
  assert.equal(g.fuel, 1200)
  g.brake = true
  g.tick(0.01)
  assert.ok(w.z > 130)
  g.brake = false
  w.z = -43.95
  w.velocity = 12
  w.time = 12
  g.tick(0.01)
  assert.equal(w.z, -43.95)
  assert.equal(g.crashes, 1)
  w.time = 25
  w.velocity = 12
  g.tick(0.01)
  assert.ok(w.z < -44)
})

import { suspension } from '../src/game/profile.ts'
test('tickets cap at available funds and six points suspend paid rides for one minute', () => {
  const saved = structuredClone(driver)
  try {
    const g = road()
    g.policeResult = 'Surrendered'
    driver.cash = 90
    driver.penalties = 3
    bank(g, 1000)
    assert.equal(driver.cash, 15)
    assert.equal(driver.penalties, 4)
    g.policeResult = 'Arrested'
    bank(g, 2000)
    assert.equal(driver.cash, 0)
    assert.equal(suspension(2000), 60)
    assert.equal(suspension(62000), 0)
  } finally {
    Object.assign(driver, saved)
  }
})
test('rivals take late pickups and every vehicle can use a shortcut', () => {
  const g = road()
  g.fares.rival = 0.005
  g.tick(0.01)
  assert.match(g.notice, /Rival/)
  g.free = true
  const w = (g.world = new World())
  w.x = 50
  w.z = 107
  w.velocity = -6
  g.vehicle = 'Van'
  g.tick(0.01)
  assert.ok(w.z > 107)
  g.chase = 10
  g.vehicle = 'Bike'
  w.velocity = -6
  g.tick(0.01)
  assert.ok(w.z > 107)
  assert.ok(g.chase < 9.98)
})
test('island radar detects speeding across the checkpoint', () => {
  const g = road()
  const w = (g.world = new World())
  w.z = 100.1
  w.velocity = 21
  g.tick(0.01)
  assert.ok(g.chase > 0)
})

import { manage, income, collect } from '../src/game/company.ts'
test('fleet purchases, paid hire, paused shifts, capped idle income and one-time collection', () => {
  const saved = structuredClone(driver)
  try {
    driver.cash = 300
    manage('Van', 10)
    assert.equal(driver.fleet.Van, undefined)
    manage('Bike', 10)
    manage('Bike', 100)
    assert.equal(driver.cash, 20)
    manage('Bike', 60100)
    assert.equal(income('Bike', 120100), 2)
    manage('Bike', 120100)
    collect(180100)
    collect(180100)
    assert.equal(driver.cash, 24)
    assert.equal(income('Bike', 86400000), 960)
  } finally {
    Object.assign(driver, saved)
  }
})

import { IslandJobs } from '../src/game/island-jobs.ts'
import { directions, stops } from '../src/game/island-routes.ts'
test('island passengers require stopped arrivals and pay only once', () => {
  const g = road(),
    w = (g.world = new World()),
    j = (w.jobs = new IslandJobs())
  j.offer(g, w)
  w.z = 125
  w.velocity = 4
  g.tick(0.01)
  assert.equal(g.fares.onboard, false)
  w.velocity = 0
  g.tick(0.01)
  assert.ok(g.fares.onboard)
  assert.equal(j.target.name, 'Lotus Tower')
  w.z = 25
  g.tick(0.01)
  g.tick(0.01)
  assert.equal(g.fares.completed, 1)
  assert.ok(g.fares.money > 0)
})
test('island routes connect all stops and never cut diagonally through a city block', () => {
  for (const stop of stops) {
    const route = directions(stop)
    for (const start of stops) {
      const { path, meters } = route(start)
      assert.ok(Number.isFinite(meters))
      assert.equal(path.at(-1).x, stop.x)
      assert.equal(path.at(-1).z, stop.z)
      for (let i = 1; i < path.length; i++)
        assert.ok(
          Math.hypot(path[i].x - 100, path[i].z) < 7 ||
            Math.hypot(path[i - 1].x - 100, path[i - 1].z) < 7 ||
            path[i].x > 200 ||
            path[i].x === path[i - 1].x ||
            path[i].z === path[i - 1].z,
        )
    }
  }
})
import { pass, surface } from '../src/game/island-routes.ts'
test('hill road joins two city streets, climbs and stays continuous through every bend', () => {
  assert.equal(surface(200, 100), 0)
  assert.equal(surface(200, -100), 0)
  assert.equal(surface(300, 0), 42)
  assert.equal(surface(300, 25), null)
  for (const p of pass) assert.ok(Math.abs(surface(p.x, p.z) - p.y) < 1e-6)
})

test('island traffic passes, merges, uses the hill road and avoids the central island and closed tracks', () => {
  const g = road(),
    w = (g.world = new World())
  g.free = true
  let merged = false,
    peak = false
  const passing = new Set()
  for (let i = 0; i < 1800; i++) {
    g.tick(0.05)
    for (const car of w.traffic.cars) {
      if (car.offset > 2) passing.add(car.id)
      if (passing.has(car.id) && car.offset < 0.1) merged = true
      if (car.x > 310) peak = true
      assert.ok(Math.hypot(car.x - 100, car.z) > 3)
      if (w.gate === 1 && car.x < 210) assert.ok(Math.abs(car.z + 50) > 5)
    }
  }
  assert.ok(merged && peak)
  assert.ok(w.traffic.cars.some((v) => v.speed > 2))
})
test('island GPS keeps the roundabout centre clear', () => {
  const { path, meters } = directions({ x: 100, z: -150 })({ x: 100, z: 100 })
  assert.ok(path.every((p) => Math.hypot(p.x - 100, p.z) > 5))
  assert.ok(meters > 250)
})

function advanceRoad(g, steps) {
  for (let i = 0; i < steps; i++) g.tick(0.01)
}
test('held steering crosses a stripe, signals, then holds the line without snapping', () => {
  const g = road()
  g.steer(1)
  advanceRoad(g, 40)
  assert.equal(g.indicator, 0)
  advanceRoad(g, 14)
  assert.equal(g.indicator, 1)
  g.steer(0)
  advanceRoad(g, 15)
  const position = g.x
  assert.ok(position > 1.72 && position < 2)
  advanceRoad(g, 60)
  assert.ok(Math.abs(g.x - position) < 0.001 && Math.abs(g.steeringAngle) < 0.001)
  g.steer(-1)
  advanceRoad(g, 17)
  assert.equal(g.indicator, -1)
  g.pause()
  g.pause()
  advanceRoad(g, 30)
  assert.ok(g.x > 1.2 && g.x < 1.5)
  g.aimAt(0)
  advanceRoad(g, 70)
  assert.ok(Math.abs(g.x) < 0.01)
})
test('partial analog steering is proportional and vehicle edges stay inside the road', () => {
  for (const vehicle of rides) {
    const g = road()
    g.vehicle = vehicle
    g.steerAnalog(0.25)
    advanceRoad(g, 50)
    g.steerAnalog(0)
    advanceRoad(g, 30)
    assert.ok(g.x > 0.3 && g.x < 0.6)
    g.steerAnalog(-1)
    advanceRoad(g, 200)
    assert.ok(Math.abs(g.x + 1.5 * 3.44 - g.spec.width) < 0.001)
  }
})
test('short presses accumulate from any position and cancellation adds no nudge', () => {
  const g = road()
  for (let i = 1; i <= 6; i++) {
    g.steer(1)
    advanceRoad(g, 4)
    g.steer(0)
    assert.ok(Math.abs(g.intendedX - i * 0.43) < 0.001)
  }
  advanceRoad(g, 90)
  assert.ok(Math.abs(g.x - 2.58) < 0.01)
  g.steer(-1)
  g.steer(0, false)
  advanceRoad(g, 30)
  assert.ok(Math.abs(g.x - 2.58) < 0.01)
})
test('two adjacent cars admit a bike and tuk-tuk, and block wider vehicles', () => {
  for (const vehicle of rides) {
    const g = road()
    g.vehicle = vehicle
    g.manual = true
    g.steer(1)
    advanceRoad(g, Math.round(1.72 / (0.036 * g.spec.steering)) + 2)
    g.steer(0)
    advanceRoad(g, 20)
    assert.ok(Math.abs(g.x - 1.72) < 0.04)
    for (const lane of [0, 1]) {
      const v = g.spawn(lane, 6, 'Car')
      v.speed = v.cruise = 4
    }
    const fits = vehicle === 'Bike' || vehicle === 'Tuk-tuk'
    assert.match(g.gapHint, fits ? /Clearance/ : /too narrow/)
    g.speed = 17
    advanceRoad(g, 100)
    if (fits) {
      assert.equal(g.crashes, 0)
      assert.equal(g.near, 2)
      assert.equal(g.multiplier, 4)
      assert.match(g.notice, /Clean gap/)
      advanceRoad(g, 10)
      assert.equal(g.near, 2)
    } else {
      assert.equal(g.crashes, 1)
      assert.equal(g.near, 0)
      assert.equal(g.multiplier, 1)
    }
  }
})

test('gap guidance uses moving body edges and distinguishes a car from a van', () => {
  const g = road()
  g.spawn(0, 15, 'Car')
  const right = g.spawn(1, 15, 'Bike')
  right.track = 3.16 / 3.44
  g.x = (0.91 + 3.16 - 0.39) / 2
  g.vehicle = 'Car'
  assert.match(g.gapHint, /Clearance/)
  g.vehicle = 'Van'
  assert.equal(g.gapHint, 'Gap too narrow')
  right.track = 2.5 / 3.44
  g.vehicle = 'Tuk-tuk'
  assert.equal(g.gapHint, 'Gap too narrow')
  g.vehicle = 'Bike'
  assert.match(g.gapHint, /Centre gap/)
  right.track = 1
  assert.match(g.gapHint, /Clearance/)
})

test('rider dialogue follows the destination and responds to speed and replies', () => {
  const g = road()
  const f = g.fares
  f.onboard = true
  f.rider = 'Meera'
  f.name = 'Negombo'
  assert.equal(f.boarding(), 'Vanakkam!')
  assert.match(f.message, /Negombo/)
  f.slowDown(g)
  assert.match(g.notice, /methuva/)
  f.reply(g)
  assert.match(f.message, /Nandri/)
  f.rider = 'Nila'
  f.slowDown(g)
  assert.match(g.notice, /poddak slow/)
})

import { trafficKind } from '../src/game/road-fleet.ts'
test('coastal fish trucks and hill tractors are selected by district', () => {
  assert.equal(trafficKind('coast', 0.69), 'Fish')
  assert.equal(trafficKind('tea', 0.69), 'Tractor')
  assert.equal(trafficKind('port', 0.69), 'Lorry')
})
test('a bike filters between two slow queues and returns to its lane when clear', () => {
  const g = road()
  g.manual = true
  g.elapsed = 40
  const bike = g.spawn(0, 28, 'Bike')
  const left = g.spawn(-1, 39, 'Car'),
    right = g.spawn(0, 39, 'Car')
  left.speed = right.speed = 1
  left.cruise = right.cruise = 1
  advanceRoad(g, 75)
  assert.equal(bike.track, -0.5)
  left.live = right.live = false
  advanceRoad(g, 80)
  assert.equal(bike.track, 0)
})
test('only the first island bus takes the waiting queue', () => {
  const g = road(),
    w = (g.world = new World())
  g.free = true
  advanceRoad(g, 1200)
  assert.equal(
    w.traffic.cars.reduce((total, v) => total + v.boarded, 0),
    6,
  )
  assert.equal(w.traffic.waiting, 0)
})

test('city turns and all clockwise exits follow the pedals and clear the planted centre', () => {
  for (const ring of [false, true])
    for (const t of [-1, 0, 1]) {
      const g = road(),
        w = (g.world = new World())
      w.traffic.cars = []
      w.x = ring ? 97 : -3
      w.z = ring ? 24 : 124
      w.steer = t
      advanceRoad(g, 10)
      assert.equal(w.z, ring ? 24 : 124)
      w.steer = 0
      for (let i = 0; i < 980; i++) {
        w.velocity = 7
        g.tick(0.01)
        assert.ok(Math.hypot(w.x - 100, w.z) > 5)
      }
      assert.equal(w.assisted, undefined)
      assert.equal(g.crashes, 0)
      assert.ok(Math.abs(w.yaw + (t * Math.PI) / 2) < 0.01)
    }
})
test('opposite steering cancels a turn and crossing a red starts a pursuit', () => {
  const g = road(),
    w = (g.world = new World())
  w.traffic.cars = []
  Object.assign(w, { x: -3, z: 116, time: 13, velocity: 8 })
  w.steer = 1
  g.tick(0.01)
  assert.equal(w.assisted?.turn, 1)
  w.steer = -1
  g.tick(0.01)
  assert.equal(w.assisted, undefined)
  w.steer = 0
  advanceRoad(g, 90)
  assert.ok(g.chase > 0)
  assert.equal(g.wanted, 1)
})
test('village roads connect to GPS, with stronger drag on mud and longer wet braking', () => {
  const route = directions({ x: 0, z: 300 })({ x: 100, z: 200 })
  assert.equal(route.meters, 200)
  function run(x, z, wet) {
    const g = road(),
      w = (g.world = new World())
    w.traffic.cars = []
    Object.assign(w, { x, z, velocity: 10 })
    g.wet = wet
    g.brake = true
    advanceRoad(g, 20)
    return w.velocity
  }
  assert.ok(run(-3, 170, 1) > run(-3, 170, 0))
  assert.ok(run(100, 224, 0) < run(100, 257, 0))
})
test('two-way traffic and both responders operate without penalising a parked driver', () => {
  const g = road(),
    w = (g.world = new World())
  w.x = -3
  advanceRoad(g, 20)
  assert.ok(w.traffic.cars.some((a) => Math.abs(a.x - 5) < 0.1 && Math.cos(a.yaw) < -0.9))
  assert.deepEqual(
    w.traffic.cars.filter((a) => a.rescue).map((a) => a.rescue),
    ['Ambulance', 'Fire engine'],
  )
  advanceRoad(g, 1000)
  assert.equal(g.wanted, 0)
})

test('only sustained obstruction of a responder starts a pursuit', () => {
  const g = road(),
    w = (g.world = new World())
  const ambulance = w.traffic.cars.find((c) => c.rescue === 'Ambulance')
  w.traffic.cars = [ambulance]
  // Hold a slow line in front of the ambulance on an unobstructed stretch.
  ambulance.s = 49
  w.x = -3.5
  w.z = 143
  for (let i = 0; i < 440; i++) {
    w.velocity = 3
    g.tick(0.01)
    if (i === 200) assert.equal(g.wanted, 0)
  }
  assert.equal(g.wanted, 1)
  w.x = 3
  g.tick(0.01)
  assert.equal(w.traffic.siren, '')
  assert.equal(w.traffic.blocked, 0)
})
test('a driver entering an occupied roundabout must give way', () => {
  const g = road(),
    w = (g.world = new World())
  Object.assign(w, { x: 97, z: 11.02, velocity: 6 })
  const car = w.traffic.cars[0]
  w.traffic.cars = [car]
  car.route = { length: 100, at: (s) => ({ x: 106, z: s - car.s }) }
  g.tick(0.01)
  assert.equal(g.wanted, 1)
  assert.ok(g.chase > 0)
})
test('pedestrians stay on marked crossings and wildlife stays on the village loop', () => {
  const g = road(),
    w = (g.world = new World())
  w.traffic.cars = []
  for (let i = 0; i < 800; i++) {
    g.tick(0.05)
    for (const a of w.walkers) {
      if (a.name === 'Pedestrian') {
        assert.ok((a.z === 39 && Math.abs(a.x + 100) <= 12) || (a.z === 43 && Math.abs(a.x) <= 12))
      } else assert.ok(a.z > 208)
    }
  }
})

test('patrol waits behind a bus, cannot arrest through it and resumes after it clears', () => {
  const g = road(),
    w = (g.world = new World())
  w.x = -5
  const bus = w.traffic.cars[1]
  bus.route = { length: 100, at: (s) => ({ x: -5, z: 181 - (s - bus.s) }) }
  bus.s = 0
  bus.dwellUntil = 20
  w.traffic.cars = [bus]
  g.chase = 12
  advanceRoad(g, 350)
  const bike = g.patrol.bikes[0]
  assert.ok(bike.z > bus.z + bus.half + 1)
  assert.equal(g.policeResult, null)
  assert.ok(g.capture < 0.01)
  w.traffic.cars = []
  advanceRoad(g, 165)
  assert.ok(bike.z < 180)
  assert.ok(g.capture > 0)
})
test('the patrol takes the driven clockwise arc and keeps backup clear of the van', () => {
  const g = road(),
    w = (g.world = new World())
  Object.assign(w, { x: 97, z: 24 })
  w.traffic.cars = []
  g.vehicle = 'Van'
  g.wanted = 2
  g.chase = 12
  w.steer = 1
  g.tick(0.01)
  w.steer = 0
  let turned = false
  for (let i = 0; i < 880; i++) {
    w.velocity = 8
    g.tick(0.01)
    const [bike, backup] = g.patrol.bikes
    assert.ok(bike && backup)
    assert.ok(Math.hypot(bike.x - 100, bike.z) > 5)
    assert.ok(Math.hypot(bike.x - backup.x, bike.z - backup.z) > 2.3)
    assert.ok(!g.patrol.occupied(w, g.spec.length, g.spec.width))
    if (bike.x > 110 && Math.sin(bike.yaw) < -0.95) turned = true
  }
  assert.ok(turned)
})
test('a police bike samples its own tyre height and grade on a climbing road', () => {
  const g = road(),
    w = (g.world = new World())
  w.traffic.cars = []
  Object.assign(w, { x: 265, z: 100, yaw: -Math.PI / 2, height: surface(265, 100) })
  g.chase = 12
  for (let i = 0; i < 120; i++) {
    w.velocity = 10
    g.tick(0.01)
    const bike = g.patrol.bikes[0]
    assert.equal(bike.height, surface(bike.x, bike.z))
    assert.ok(bike.height < w.height && bike.pitch > 0)
  }
})
test('classic patrol respects the player and other traffic through a lane change', () => {
  const g = road()
  g.manual = true
  g.vehicle = 'Van'
  g.speed = 15
  g.chase = 12
  g.wanted = 2
  g.spawn(0, -6, 'Car')
  g.steer(1)
  for (let i = 0; i < 120; i++) {
    g.tick(0.01)
    assert.ok(!g.patrol.occupied({ x: g.x, z: -g.distance, yaw: 0 }, g.spec.length, g.spec.width))
    for (const v of g.fleet)
      if (v.live && v.kind === 'Car')
        assert.ok(!g.patrol.occupied({ x: v.track * 3.44, z: -g.distance - v.ahead, yaw: 0 }, 2, 0.91))
  }
  assert.equal(g.patrol.bikes.length, 2)
  g.start()
  assert.equal(g.patrol.bikes.length, 0)
})

test('city taxi keeps untimed street fares and waits for a stop at both markers', () => {
  const g = road()
  g.start(false, true, 1, 'Van', true)
  assert.equal(g.ranked, false)
  assert.equal(g.world, null)
  const f = g.fares
  const initial = f.seconds
  f.tick(g, 30)
  assert.equal(f.seconds, initial)
  f.remaining = 0
  g.x = f.side * 3.44
  g.speed = 5
  f.tick(g, 0.01)
  assert.equal(f.onboard, false)
  g.speed = 0
  f.tick(g, 0.01)
  assert.equal(f.onboard, true)
  g.x = f.side * 3.44
  f.remaining = 0
  g.speed = 7
  f.tick(g, 0.01)
  assert.equal(f.completed, 0)
  g.speed = 0
  f.tick(g, 0.01)
  assert.equal(f.completed, 1)
  assert.ok(f.money > 0)
  assert.equal(f.rival, 0)
  g.start()
  assert.equal(g.ranked, true)
  assert.equal(g.city, false)
})

test('all street branches respond to steering without a route menu', () => {
  for (const side of [-1, 0, 1]) {
    for (const input of ['button', 'wheel', 'drag', 'position']) {
      const g = road()
      g.distance = forkStart - 0.03
      g.speed = 10
      const target = g.route.exits(0)[side + 1]
      if (input === 'button') g.steer(side)
      if (input === 'wheel') g.steerAnalog(side * 0.75)
      if (input === 'drag') g.aimAt(3 * side)
      if (input === 'position') g.x = side * 2.1
      g.tick(0.01)
      assert.equal(g.route.turn(0), side)
      assert.equal(g.route.at(1), target)
    }
  }
})
test('signals are spaced across two districts and give earlier warnings', () => {
  const g = road()
  assert.equal(lineAt(1) - lineAt(0), 2 * districtLength)
  g.distance = lineAt(1) - 120 - g.spec.length
  assert.equal(g.lightVisible, true)
  assert.equal(g.lightAhead, 120)
  g.distance = lineAt(0) + districtLength - g.spec.length - 0.01
  g.elapsed = 11
  g.speed = 10
  g.tick(0.01)
  assert.equal(g.chase, 0)
})

test('steering into an island shortcut keeps a van inside its road bounds', () => {
  const g = road(),
    w = (g.world = new World())
  g.vehicle = 'Van'
  w.traffic.cars = []
  Object.assign(w, { x: 27, z: 97, yaw: -Math.PI / 2, steer: 1 })
  g.tick(0.01)
  assert.equal(w.assisted?.turn, 1)
  w.steer = 0
  for (let i = 0; i < 580; i++) {
    w.velocity = 8
    g.tick(0.01)
  }
  assert.ok(w.alley)
  assert.equal(g.crashes, 0)
})

test('the split preserves the approach tangent and vehicles already on the straight road', () => {
  for (const side of [-1, 1]) {
    const g = road()
    g.distance = forkStart - 0.02
    const prior = g.route.point(g.distance + 34)
    const car = g.spawn(0, 34, 'Car')
    g.steer(side)
    g.speed = 12
    g.tick(0.01)
    assert.ok(g.departing.includes(car))
    const same = g.route.straightPoint(0, g.distance + car.ahead)
    assert.ok(Math.abs(same.x - prior.x) < 0.1)
    assert.ok(Math.abs(g.route.point(forkStart + 0.5).x) < 0.002)
    assert.ok(Math.abs(g.route.point(districtLength - 0.5).x - side * exitWidth) < 0.002)
    const distance = g.distance,
      remaining = g.fares.remaining
    let arc = 0,
      z = distance,
      p = g.route.point(distance)
    for (let i = 0; i < 100; i++) {
      g.speed = 15
      g.tick(0.01)
      const q = g.route.point(g.distance)
      arc += Math.hypot(q.x - p.x, g.distance - z)
      z = g.distance
      p = q
    }
    assert.ok(Math.abs(arc - 15) < 0.25)
    assert.ok(Math.abs(remaining - g.fares.remaining - (g.distance - distance)) < 0.01)
  }
})

test('Classic pays once after three deliveries and a replay resets the shift', () => {
  const g = road()
  g.manual = true
  g.elapsed = 30
  for (let i = 1; i <= 3; i++) {
    const f = g.fares
    f.onboard = true
    f.remaining = 0
    g.lane = f.side
    g.x = f.side * 3.44
    const money = f.money,
      price = f.price,
      points = g.points
    g.tick(0.01)
    assert.equal(f.completed, i)
    assert.equal(g.mode, i === 3 ? 'over' : 'driving')
    assert.equal(f.money - money, price + f.lastTip + (i === 3 ? 300 : 0))
    assert.equal(g.points - points, price + f.lastTip + (i === 3 ? 1490 : 0))
  }
  const total = g.fares.money
  g.tick(0.1)
  assert.equal(g.fares.money, total)
  g.start()
  assert.equal(g.shiftRemaining, 180)
  assert.equal(g.fares.completed, 0)
  assert.equal(g.classicWin, false)
  assert.equal(g.score, 0)
})
test('Classic freezes on pause and expires without a bonus, other modes have no shift deadline', () => {
  const g = road()
  g.elapsed = 179.99
  g.pause()
  g.tick(0.02)
  assert.equal(g.elapsed, 179.99)
  g.pause()
  g.tick(0.02)
  assert.equal(g.mode, 'over')
  assert.equal(g.shiftRemaining, 0)
  assert.equal(g.fares.money, 0)
  for (const free of [true, false]) {
    g.start(free, true, 1, 'Car', !free)
    g.elapsed = 181
    g.fares.completed = 3
    g.tick(0.01)
    assert.equal(g.mode, 'driving')
    assert.equal(g.fares.money, 0)
  }
})

test('City and Classic guide the fare through a fork independently of steering', () => {
  for (const city of [true, false]) {
    const g = road()
    g.city = city
    g.distance = forkStart - 0.05
    assert.equal(g.fareExit, undefined)
    g.fares.onboard = true
    g.fares.remaining = g.fares.destinationAt - g.distance
    g.steer(1)
    assert.equal(g.exitDirection, 1)
    assert.equal(g.fareExit, 0)
    g.speed = 10
    g.tick(0.01)
    assert.equal(g.fareExit, undefined)
    assert.match(g.notice, /Detour/)
    g.distance += districtLength - 10
    assert.equal(g.fareExit, 0)
    g.free = true
    assert.equal(g.fareExit, undefined)
  }
})

test('Free ride keeps oncoming traffic separate and makes room at service stops', () => {
  const g = new Drive()
  g.start(true)
  const bike = g.fleet[0]
  assert.ok(g.incoming(bike))
  g.tick(0.01)
  assert.ok(bike.ahead < 43)
  g.x = 3.44
  g.lane = 1
  g.honk()
  assert.equal(bike.yieldUntil, 0)
  for (let i = 0; i < 620; i++) g.tick(0.01)
  assert.equal(g.crashes, 0)
  assert.ok(bike.ahead > 2 && bike.ahead < 6)
  g.x = g.lane = 0
  for (let i = 0; i < 180; i++) g.tick(0.01)
  assert.ok(bike.ahead < 0)
  g.start()
  assert.equal(g.twoWay, false)
  assert.ok(g.fleet[0].speed > 0)
})

test('drivers hold a clear lane and never pass into oncoming traffic', () => {
  const g = road()
  g.twoWay = true
  g.free = true
  g.manual = true
  g.distance = 165
  const car = g.spawn(0, 44, 'Car')
  car.cooldown = 0
  g.tick(0.01)
  assert.equal(car.target, 0)
  g.spawn(0, 55, 'Car', true)
  g.tick(0.01)
  assert.equal(car.target, -1)
  assert.ok(car.signal > 0)
})

import { AdaptiveResolution } from '../src/render/resolution.ts'
test('automatic graphics ignores stalls, reduces sustained load and recovers gradually', () => {
  const r = new AdaptiveResolution()
  function run(frames, fps) {
    for (let n = 0; n < frames; n++) r.sample(1 / fps)
  }
  r.sample(2)
  run(125, 60)
  assert.equal(r.scale, 1)
  run(200, 20)
  assert.equal(r.scale, 0.7)
  run(200, 45)
  assert.equal(r.scale, 0.7)
  run(250, 60)
  assert.equal(r.scale, 0.7)
  run(200, 60)
  assert.equal(r.scale, 0.8)
  r.reset()
  assert.equal(r.scale, 1)
})
