import type { Drive } from '../game/drive'
export function dispatch(g: Drive) {
  const el = (id: string) => document.getElementById(id)!
  const panel = el('dispatch') as HTMLDialogElement
  const card = el('job')
  function show() {
    if (g.mode !== 'driving' || g.free) return
    const f = g.fares
    g.pause()
    el('trip-type').textContent = f.category + ' · ' + f.party + ' seat' + (f.party === 1 ? '' : 's')
    el('trip-title').textContent = f.name
    el('trip-route').textContent =
      (f.onboard ? 'On board' : Math.max(0, Math.round(f.remaining)) + ' m to pickup') +
      ' · ' +
      Math.round(f.destinationAt - g.distance) +
      ' m to destination'
    const jobs = g.world?.jobs
    if (jobs)
      el('trip-route').textContent =
        jobs.pickup.name +
        ' → ' +
        jobs.drop.name +
        ' · ' +
        Math.round(f.remaining) +
        ' m to ' +
        (f.onboard ? 'drop-off' : 'pickup')
    if (f.rival) el('trip-route').textContent += ' · Beat the rival taxi in ' + Math.ceil(f.rival) + 's'
    el('trip-cost').textContent = 'Rs ' + f.price + (f.surge > 1 ? ' · ' + f.surge + '× demand' : '')
    el('trip-message').textContent = f.rider + ' · “' + f.message + '”'
    el('accept').textContent = f.onboard
      ? 'Reply · I’ll drive carefully'
      : f.accepted
        ? 'Continue'
        : 'Accept trip'
    el('skip').hidden = f.onboard || f.accepted
    panel.showModal()
  }
  card.onclick = show
  card.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      show()
    }
  }
  el('accept').onclick = () => {
    if (g.fares.onboard) g.fares.reply(g)
    else g.fares.accepted = true
    panel.close()
  }
  el('skip').onclick = () => {
    if (g.world?.jobs) g.world.jobs.offer(g, g.world)
    else g.fares.next(g)
    panel.close()
  }
  el('dispatch-close').onclick = () => panel.close()
  panel.onclose = () => {
    if (g.mode === 'paused' && !document.hidden) g.pause()
  }
}
