import { islandHUD } from './island'
import { gps } from './gps'
import { districts, districtLength } from '../game/route'
import { Drive, classicGoal, classicBonus, laneWidth, escapeSpeed, captureSeconds } from '../game/drive'
export function instruments(game: Drive) {
  const get = (id: string) => document.getElementById(id)!
  const set = (id: string, value: string) => {
    const node = get(id)
    if (node.textContent !== value) node.textContent = value
  }
  const touch = matchMedia('(pointer:coarse)').matches
  const map = gps(game)
  const job = get('job')
  return () => {
    if (game.mode === 'home') return
    const clock = Math.ceil(game.shiftRemaining)
    const progress = game.fares.completed + '/' + classicGoal
    set(
      'score-label',
      game.ranked
        ? progress + ' · ' + Math.floor(clock / 60) + ':' + String(clock % 60).padStart(2, '0')
        : 'Score',
    )
    get('score-label').classList.toggle('shift', game.ranked)
    get('score-label').classList.toggle('last-seconds', game.ranked && clock <= 30)
    if (game.world) return islandHUD(game, set)
    map()
    const service = get('service') as HTMLButtonElement
    service.hidden =
      !!game.chase ||
      game.serviceAhead > 62 ||
      game.serviceAhead < -6 ||
      (!game.canService && !game.crashes && (game.free || game.fuel > 1080))
    service.disabled = !game.canService
    if (!service.hidden)
      set(
        'service',
        game.canService
          ? touch
            ? 'Tap to repair + refuel'
            : 'F · Repair + refuel'
          : 'Service · Stop right · ' + Math.max(0, Math.round(game.serviceAhead)) + ' m',
      )
    set('limit', String(game.speedLimit))
    get('limit').classList.toggle('fast', Math.round(game.speed * 3.6) > game.speedLimit)
    set(
      'camera-info',
      game.cameraAhead > 0 && game.cameraAhead <= 80 ? 'Cam ' + Math.ceil(game.cameraAhead) + ' m' : '',
    )
    const f = game.fares
    const inLane = Math.abs(game.x - f.side * laneWidth) < 1.13
    const stop = Math.abs(f.remaining) <= 6
    const brake = f.remaining <= game.stoppingDistance + 6
    const side = f.side === -1 ? 'Left' : 'Right'
    const action = f.onboard ? 'Drop off' : stop ? 'Stop here' : 'Pick up'
    set('guide', inLane ? '↑' : f.side < 0 ? '←' : '→')
    set('direction', action + ' ×' + f.party + ' · ' + Math.max(0, Math.round(f.remaining)) + ' m')
    set('destination', f.name)
    set('time', game.city ? '' : Math.ceil(f.seconds) + 's')
    job.classList.toggle('aboard', f.onboard)
    job.classList.toggle('urgent', f.seconds < 5)
    set('score', game.score.toLocaleString('en-US'))
    set('combo', '×' + game.multiplier)
    set(
      'lives',
      game.city ? 'City taxi' : game.free ? 'Free ride' : '♥ '.repeat(3 - game.crashes).trim(),
    )
    get('lives').setAttribute(
      'aria-label',
      game.city ? 'City taxi' : game.free ? 'Unlimited' : 3 - game.crashes + ' crashes remaining',
    )
    set('money', 'Rs ' + f.money.toLocaleString('en-US'))
    set('fare', (f.surge > 1 ? f.surge + '× · ' : '') + 'Rs ' + f.price)
    set(
      'booking',
      f.rival
        ? 'Rival taxi · ' + Math.ceil(f.rival) + 's'
        : f.onboard
          ? f.rider + ' · Chat'
          : f.accepted
            ? 'Accepted'
            : f.category + ' · Review',
    )
    set('speed', Math.round(game.speed * 3.6).toString())
    set('area', game.route.district(game.distance).name)
    set('meters', Math.floor(game.distance) + ' m')
    set('tank', game.free ? '' : game.fuel ? 'Fuel ' + Math.ceil(game.fuel / 12) + '%' : 'Reserve')
    get('tank').classList.toggle('low', game.fuel < 240)
    set(
      'notice',
      game.mode === 'paused'
        ? 'Paused'
        : game.noticeTime
          ? game.notice
          : game.horn
            ? 'Beep!'
            : game.gapHint,
    )
    set(
      'advice',
      !inLane
        ? (touch ? 'Drag ' + side : side + ' lane') +
            (f.onboard
              ? ' · Cross the zone'
              : f.party > 1
                ? ' · Stop by the group'
                : ' · Stop by the passenger')
        : f.onboard
          ? 'Drive through the green zone'
          : brake
            ? touch
              ? 'Hold to brake'
              : 'Hold ↓ or S to brake'
            : game.brake
              ? 'Release to move'
              : 'Brake in the yellow zone',
    )
    if (game.city && f.onboard)
      set('advice', inLane ? 'Brake in the green zone' : side + ' lane · Stop in green')
    // Give the turn instruction before the drop-off lane hint to avoid accidental detours.
    if (
      game.ranked &&
      f.onboard &&
      game.junctionAhead > 0 &&
      game.junctionAhead <= 50 &&
      f.destinationAt >= (game.section + 1) * districtLength
    ) {
      const exits = game.route.exits(game.section)
      const branch = exits.findIndex((id) => districts[id].stops.some((stop) => stop === f.name))
      const next = branch < 0 ? 1 : branch
      const instruction = ['Turn left', 'Stay centre', 'Turn right'][next]
      set('guide', ['↰', '↑', '↱'][next])
      set('advice', instruction + ' · ' + districts[exits[next]].name)
    }
    const idle = game.manual && game.speed < 0.3 && !game.gas
    if (game.free || idle)
      set(
        'advice',
        idle
          ? touch
            ? 'Hold GAS to accelerate'
            : 'Hold W or ↑ to accelerate'
          : game.free
            ? 'Free ride · ' + game.passes + ' passed'
            : '',
      )
    const signal = get('light')
    signal.hidden = !game.lightVisible
    if (game.lightVisible) {
      const color = game.light
      const distance = Math.ceil(game.lightAhead)
      const word = color === 'red' ? 'Stop' : color === 'green' ? 'Go' : 'Amber'
      if (signal.dataset.color !== color) signal.dataset.color = color
      set('light-info', word + ' · ' + distance + ' m')
      if (color !== 'green' && game.lightAhead < game.stoppingDistance + game.speed * 1.5 + 32) {
        if (game.speed < 0.5) set('advice', 'Wait for green')
        else if (color === 'amber') set('advice', 'Amber · Stop if safe')
        else set('advice', touch ? 'Red light · Hold to brake' : 'Red light · Hold ↓ or S')
      }
    }
    get('pursuit').hidden = !game.chase
    if (game.crossing > 0) set('advice', 'Pedestrian on crossing')
    if (game.chase) {
      set('wanted', 'Police ' + '★'.repeat(game.wanted))
      set('chase-time', Math.ceil(game.chase) + 's')
      const risk = Math.floor(game.capture * 100)
      const meter = get('capture')
      if (meter.getAttribute('aria-valuenow') !== String(risk)) {
        meter.setAttribute('aria-valuenow', String(risk))
        meter.style.setProperty('--risk', risk + '%')
      }
      if (game.speed < 0.5) {
        const outcome = game.brake ? 'Surrender' : 'Arrest'
        const go = game.manual ? (touch ? 'Hold Gas' : 'Hold W') : 'Release brake'
        set(
          'advice',
          outcome + ' in ' + Math.ceil((1 - game.capture) * captureSeconds) + 's · ' + go + ' to escape',
        )
      } else if (game.speed <= escapeSpeed) {
        set('advice', 'Arrest risk ' + risk + '% · Get above ' + Math.round(escapeSpeed * 3.6) + ' km/h')
      } else if (risk > 0) {
        set('advice', 'Pulling away · Arrest risk ' + risk + '%')
      } else if (!game.lightVisible || game.light === 'green') {
        set('advice', 'Keep moving · Hold brake to surrender')
      }
    }
    const block = game.blockade
    if (block)
      set(
        'advice',
        'Roadblock · ' +
          ['Left', 'Centre', 'Right'][block.lane + 1] +
          ' lane · ' +
          Math.ceil(block.ahead) +
          ' m',
      )
    get('handbrake').classList.toggle('pressed', game.emergency)
    if (Math.abs(game.drift) > 0.35) set('advice', 'Drifting · Release to grip')
    get('gas').hidden = !game.manual
    get('advice').classList.toggle('brake', !game.free && !idle && brake && !f.onboard && inLane)
    if (game.mode === 'over') {
      const totals = game.score + ' points · Rs ' + f.money
      const bonus = game.classicWin
        ? ' (includes Rs ' + classicBonus + ' bonus and ' + game.timeBonus + ' time points)'
        : ''
      set('result', (game.ranked ? progress + ' fares · ' : '') + totals + bonus)
    }
  }
}
