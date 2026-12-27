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
