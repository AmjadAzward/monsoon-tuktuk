import type { Drive } from '../game/drive'
import { career, daily, driver, persist, suspension } from '../game/profile'

const el = (id: string) => document.getElementById(id)!
const number = (n: number) => n.toLocaleString('en-US')
function item(tag: string, text: string) {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}
export function careerMenus(game: Drive) {
  const book = el('logbook') as HTMLDialogElement
  const board = el('standings') as HTMLDialogElement
  const entry = el('entry') as HTMLFormElement
  const input = el('nickname') as HTMLInputElement
  const send = el('submit-run') as HTMLButtonElement
  const status = el('board-status')
  const list = el('ranks')
  el('career').onclick = () => {
    const { goal, target, progress } = daily()
    const { level, title, xp, badges } = career()
    el('title').textContent = 'Level ' + level + ' · ' + title
    el('xp').style.width = (xp % 500) / 5 + '%'
    el('next-level').textContent = number(xp) + ' XP · ' + (500 - (xp % 500)) + ' to next level'
    const figures = [
      ['Licence', suspension() ? suspension() + 's suspended' : driver.penalties + '/6 points'],
      ['Rating', driver.rated ? (driver.stars / driver.rated).toFixed(1) + ' / 5' : 'New'],
      ['Wallet', 'Rs ' + number(driver.cash)],
      ['Today', 'Rs ' + number(driver.today.earnings)],
      ['Lifetime fares', 'Rs ' + number(driver.earnings)],
      ['Tips', 'Rs ' + number(driver.tips)],
      ['Passengers', number(driver.passengers)],
      ['Distance', (driver.distance / 1000).toFixed(2) + ' km'],
    ]
    el('figures').replaceChildren(
      ...figures.map(([label, value]) => {
        const node = item('div', label)
        node.append(item('strong', value))
        return node
      }),
    )
    el('goal').textContent = goal + ' · ' + number(Math.min(progress, target)) + ' / ' + number(target)
    el('goal-bar').style.width = Math.min(100, (progress * 100) / target) + '%'
    el('reward').textContent =
      (driver.today.paid ? 'Earned ' : '') + 'Rs 200 + 100 XP · Resets at midnight in Colombo'
    el('badges').replaceChildren(
      ...badges.map(([label, earned]) => {
        const node = item('div', (earned ? '✓ ' : '○ ') + label)
        node.classList.toggle('earned', earned)
        return node
      }),
    )
    book.showModal()
  }
  el('close-career').onclick = () => book.close()
  el('close-board').onclick = () => board.close()
  let request: AbortController | undefined
  board.onclose = () => request?.abort()
  async function load(post: boolean) {
    request?.abort()
    const controller = (request = new AbortController())
    const timeout = setTimeout(() => controller.abort(), 10000)
    status.textContent = post ? 'Posting score…' : 'Loading scores…'
    list.replaceChildren()
    send.disabled = true
    try {
      const name = input.value.trim()
      if (post && !driver.id)
        driver.id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
          v.toString(16).padStart(2, '0'),
        ).join('')
      const res = await fetch('/api/leaderboard', {
        signal: controller.signal,
        ...(post
          ? {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: driver.id,
                name,
                score: game.score,
                meters: Math.floor(game.distance),
                seconds: Math.ceil(game.elapsed),
                near: game.near,
                cash: game.fares.money,
                fares: game.fares.completed,
              }),
            }
          : {}),
      })
      const data = await res.json()
      if (controller !== request) return
      if (!res.ok) {
        status.textContent = data.error || 'Could not load standings.'
        return
      }
      if (post) {
        driver.alias = name
        persist()
        entry.hidden = true
      }
      status.textContent = post
        ? data.rank
          ? (data.improved ? 'Score posted · #' : 'Your best stays at #') + data.rank
          : 'Outside the top 25 this time.'
        : data.rows.length
          ? 'Best posted score per driver'
          : 'No scores yet. Finish a career ride to post yours.'
      for (const [i, row] of data.rows.entries()) {
        const li = item('li', '')
        li.classList.toggle('mine', i + 1 === data.rank)
        li.append(
          item('b', String(i + 1).padStart(2, '0')),
          item('span', row.name),
          item('strong', number(row.score)),
        )
        list.append(li)
      }
      list.querySelector('.mine')?.scrollIntoView({ block: 'nearest' })
    } catch {
      if (request === controller)
        status.textContent = 'Scores unavailable. Your local progress is safe. Try again later.'
    } finally {
      clearTimeout(timeout)
      if (request === controller) send.disabled = false
    }
  }
  el('scores').onclick = () => {
    entry.hidden = true
    board.showModal()
    void load(false)
  }
  el('post').onclick = () => {
    entry.hidden = false
    input.value = driver.alias
    status.textContent = ''
    list.replaceChildren()
    el('offer').textContent = number(game.score) + ' points · Night shift'
    board.showModal()
    input.focus()
  }
  entry.onsubmit = (e) => {
    e.preventDefault()
    if (!send.disabled && game.mode === 'over' && game.ranked) void load(true)
  }
}
