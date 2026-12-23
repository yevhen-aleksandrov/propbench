import { svg } from './ui'

const caret = svg(16, '<path d="m4 6.4 4 4 4-4"/>', 'currentColor', 1.6)
const mark = svg(16, '<path d="m3.5 8.5 3 3 6-7"/>', 'currentColor', 1.8)

type Option = readonly [value: string, text: string]

/** A dropdown. An empty first value means "no filter"; any other choice is then outlined. */
export const select = (id: string, label: string, options: readonly Option[], value: string, prefix = '') => {
  const text = options.find(([v]) => v === value)?.[1] ?? options[0][1]
  return `<div class="select${isFilter(options[0][0], value) ? ' on' : ''}">
    <button type="button" id="${id}" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-list" aria-label="${label}: ${text}" data-label="${label}" data-prefix="${prefix}" data-select><span>${prefix}${text}</span>${caret}</button>
    <ul id="${id}-list" role="listbox" aria-label="${label}">${options.map(([v, t], i) => `<li role="option" id="${id}-${i}" data-value="${v}" aria-selected="${v === value}"><span>${t}</span>${mark}</li>`).join('')}</ul></div>`
}
const isFilter = (first: string, value: string) => first === '' && value !== ''

let open: HTMLElement | null = null
const optionsOf = (button: HTMLElement) => [...button.nextElementSibling!.querySelectorAll<HTMLElement>('li')]

function point(button: HTMLElement, at: number) {
  const items = optionsOf(button)
  const i = Math.max(0, Math.min(items.length - 1, at))
  items.forEach((li, k) => li.classList.toggle('at', k === i))
  button.setAttribute('aria-activedescendant', items[i].id)
  items[i].scrollIntoView({ block: 'nearest' })
}
function close() {
  open?.setAttribute('aria-expanded', 'false')
  open?.removeAttribute('aria-activedescendant')
  open = null
}
function show(button: HTMLElement) {
  close()
  open = button
  button.setAttribute('aria-expanded', 'true')
  point(button, optionsOf(button).findIndex(li => li.ariaSelected === 'true'))
}

/** Wires every dropdown inside `root`. `onPick` gets the id of the dropdown and the new value. */
export function wireSelects(root: HTMLElement, onPick: (id: string, value: string) => void) {
  function pick(li: HTMLElement) {
    const button = li.closest('.select')!.querySelector('button')!
    const items = optionsOf(button)
    const value = li.dataset.value!
    const text = li.textContent!
    close()
    if (li.ariaSelected === 'true') return
    items.forEach(x => x.setAttribute('aria-selected', String(x === li)))
    button.firstElementChild!.textContent = button.dataset.prefix + text
    button.setAttribute('aria-label', `${button.dataset.label}: ${text}`)
    button.parentElement!.classList.toggle('on', isFilter(items[0].dataset.value!, value))
    onPick(button.id, value)
  }

  // Focus stays on the button, so a press inside the list must not take it.
  root.addEventListener('mousedown', e => { if ((e.target as HTMLElement).closest('[role=listbox]')) e.preventDefault() })
  document.addEventListener('click', e => {
    const target = e.target as HTMLElement
    const li = target.closest<HTMLElement>('.select [role=option]')
    if (li) return pick(li)
    const button = target.closest<HTMLElement>('[data-select]')
    if (button && button !== open) show(button)
    else close()
  })
  root.addEventListener('mouseover', e => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('.select [role=option]')
    if (li && open) point(open, optionsOf(open).indexOf(li))
  })
  root.addEventListener('focusout', e => { if (e.target === open) close() })

  root.addEventListener('keydown', e => {
    const button = (e.target as HTMLElement).closest<HTMLElement>('[data-select]')
    if (!button) return
    const items = optionsOf(button)
    const at = items.findIndex(li => li.classList.contains('at'))
    if (open !== button) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show(button) }
      return
    }
    const moves: Record<string, number> = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: items.length - 1 }
    if (e.key in moves) { e.preventDefault(); point(button, moves[e.key]) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(items[at]) }
    else if (e.key === 'Escape') close()
    else if (e.key.length === 1) {
      const next = [...items.slice(at + 1), ...items.slice(0, at + 1)].find(li => li.textContent!.toLowerCase().startsWith(e.key.toLowerCase()))
      if (next) point(button, items.indexOf(next))
    }
  })
}
