import type { Drive } from '../game/drive'
import * as T from 'three/webgpu'
import { catalogue, driver, equip, slots, type Slot } from '../game/profile'
import { glow } from '../render/art'
export function garage(tuk: T.Group, game: Drive) {
  const el = (id: string) => document.getElementById(id)!
  const dialog = el('workshop') as HTMLDialogElement
  const buy = el('buy') as HTMLButtonElement
  const materials: Record<string, T.MeshStandardMaterial[]> = { Paint: [], Rims: [], Lights: [] }
  tuk.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const m = o.material as T.MeshStandardMaterial
    if (m.name === 'Mango enamel') materials.Paint.push(m)
    if (o.name.includes('wheel') && m.name === 'Polished nickel') {
      o.material = m.clone()
      materials.Rims.push(o.material)
    }
    if (m.name === 'Running lamp') materials.Lights.push(m)
  })
  const leds = new T.Group()
  tuk.add(leds)
  for (const x of [-0.6, 0.6]) glow(leds, x, 0.21, 1.07, 0xffffff, 1.58, 0.41, 1.35)
  glow(leds, 0, 0.199, 1.21, 0xffffff, 2.5, 0.163, 1)
  function preview(slot?: Slot, id = 0) {
    const selection = { ...driver.equipped }
    if (slot) selection[slot] = id
    for (const mat of materials.Paint) mat.color.set(catalogue.Paint[selection.Paint][2])
    for (const mat of materials.Rims) {
      mat.color.set(catalogue.Rims[selection.Rims][2])
      mat.emissive.copy(mat.color).multiplyScalar(0.15)
    }
    const hue = catalogue.Lights[selection.Lights][2]
    for (const mat of materials.Lights) mat.emissive.set(hue)
    leds.visible = selection.Lights > 0
    for (const o of leds.children) if (o instanceof T.Sprite) o.material.color.set(hue)
  }
  let tab: Slot = 'Paint',
    selected = 0
  function show(slot: Slot, id: number) {
    tab = slot
    selected = id
    preview(slot, id)
    el('balance').textContent = 'Rs ' + driver.cash.toLocaleString('en-US')
    for (const b of el('tabs').children) b.setAttribute('aria-pressed', String(b.textContent === tab))
    el('parts').replaceChildren()
    catalogue[slot].forEach(([name, price, color], n) => {
      const b = document.createElement('button')
      b.setAttribute('aria-pressed', String(n === id))
      const chip = document.createElement('span')
      if (slot !== 'Engine') chip.style.background = color
      else chip.textContent = ['I', 'II', 'III'][n]
      const cost = document.createElement('small')
      cost.textContent =
        n === driver.equipped[slot]
          ? 'Fitted'
          : driver.owned.includes(slot + n)
            ? 'Owned'
            : 'Rs ' + price
      b.append(chip, name, cost)
      b.onclick = () => show(slot, n)
      el('parts').append(b)
    })
    const [name, price, desc] = catalogue[slot][id]
    const owned = driver.owned.includes(slot + id)
    const fitted = id === driver.equipped[slot]
    el('part-info').textContent = slot === 'Engine' ? desc : name + ' · ' + slot
    buy.disabled = fitted || (!owned && driver.cash < price)
    buy.textContent = fitted
      ? 'Fitted'
      : owned
        ? 'Equip'
        : driver.cash < price
          ? 'Earn Rs ' + (price - driver.cash) + ' more'
          : 'Buy & fit · Rs ' + price
  }
  for (const slot of slots) {
    const b = document.createElement('button')
    b.textContent = slot
    b.onclick = () => show(slot, driver.equipped[slot])
    el('tabs').append(b)
  }
  buy.onclick = () => {
    equip(tab, selected)
    show(tab, selected)
  }
  el('garage').onclick = () => {
    el('tuk-trim').style.display = game.vehicle === 'Tuk-tuk' ? 'flex' : 'none'
    document.body.classList.add('tuning')
    show('Paint', driver.equipped.Paint)
    dialog.showModal()
  }
  el('exit-garage').onclick = () => dialog.close()
  dialog.onclose = () => {
    document.body.classList.remove('tuning')
    preview()
  }
  preview()
  return () => leds.scale.set(game.spec.width / 0.655, 1, game.spec.length / 1.19)
}
