import { driver, persist } from '../game/profile'
import { rides } from '../game/vehicles'
import { deals, manage, income, collect } from '../game/company'
export function company() {
  const el = (id: string) => document.getElementById(id)!
  const panel = el('company') as HTMLDialogElement
  const trim = el('trim') as HTMLSelectElement
  trim.selectedIndex = driver.trim
  trim.onchange = () => {
    driver.trim = trim.selectedIndex
    persist()
  }
  const claim = el('collect') as HTMLButtonElement
  function total() {
    const now = Date.now()
    const sum = rides.reduce((n, r) => n + Math.floor(income(r, now)), 0)
    claim.textContent = 'Collect Rs ' + sum
    claim.disabled = !sum
  }
  function show() {
    el('funds').textContent = 'Wallet · Rs ' + driver.cash
    el('contracts').replaceChildren(
      ...rides.map((ride) => {
        const [price, rate, name] = deals[ride],
          unit = driver.fleet[ride]
        const row = document.createElement('div'),
          button = document.createElement('button')
        button.className = 'secondary'
        button.textContent = !unit
          ? 'Buy · ' + price
          : !unit.hired
            ? 'Hire · 100'
            : unit.since
              ? 'Pause'
              : 'Resume'
        button.disabled = driver.cash < (!unit ? price : unit.hired ? 0 : 100)
        button.onclick = () => {
          manage(ride)
          show()
        }
        const text = document.createElement('span')
        text.textContent = ride + ' · Rs ' + rate + '/min' + (unit ? ' · ' + name : '')
        row.append(text, button)
        return row
      }),
    )
    total()
  }
  claim.onclick = () => {
    collect()
    show()
  }
  el('dealer').onclick = () => {
    show()
    panel.showModal()
    const timer = setInterval(total, 1000)
    panel.onclose = () => {
      clearInterval(timer)
      el('career').click()
    }
  }
  el('close-company').onclick = () => panel.close()
}
