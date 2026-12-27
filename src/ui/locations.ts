import { districts, Route } from '../game/route'
import type { Drive } from '../game/drive'
import { read, save } from './settings'

export function locations(game: Drive) {
  const panel = document.querySelector<HTMLDialogElement>('#places')!
  const trigger = document.getElementById('location')!
  const list = document.getElementById('districts')!
  function select(id: number) {
    game.route = new Route(id)
    trigger.querySelector('span')!.textContent = districts[id].name
    for (const [index, button] of Array.from(list.children).entries())
      button.setAttribute('aria-pressed', String(index === id))
  }
  districts.forEach((area, i) => {
    const b = document.createElement('button')
    b.textContent = area.name
    const detail = document.createElement('small')
    detail.textContent = area.stops[0]
    b.append(detail)
    b.onclick = () => {
      select(i)
      save('startArea', i)
      panel.close()
    }
    list.append(b)
  })
  const stored = Number(read('startArea'))
  select(districts[stored] ? stored : 0)
  trigger.onclick = () => panel.showModal()
  document.getElementById('close-places')!.onclick = () => panel.close()
}
