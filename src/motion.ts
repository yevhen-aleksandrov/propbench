const calm = matchMedia('(prefers-reduced-motion: reduce)')
export const isCalm = () => calm.matches
const EASE = 'cubic-bezier(.2, .8, .2, 1)'

/* ---------- Entrances ---------- */

const BLOCKS = [
  '.copy > *', '.block-head', '.firms-head', '.row', '.card', '.list-head', '.bar', '.found-row', '.table tbody tr', '.pager',
  '.crumbs', '.hero-row', '.keys > div', '.keys-note', '.tabs-s', '.sub-head', '.filter-chips', '.rule-card', '.side',
  '.vs-top > *', '.bench-card', '.vs-card', '.res-head', '.answers', '.best', '.also', '.alt', '.more', '.empty', '.legal > *',
].join()

/** Runs a dollar amount or a percentage up to its value. */
function countUp(el: HTMLElement) {
  const text = el.textContent!
  const end = Number(text.replace(/[^\d]/g, ''))
  const start = performance.now()
  const step = (now: number) => {
    if (!el.isConnected) return
    const p = Math.min(1, (now - start) / 800)
    const n = Math.round(end * (1 - (1 - p) ** 3))
    el.textContent = p < 1 ? text.replace(/[\d,]+/, n.toLocaleString('en-US')) : text
    if (p < 1) requestAnimationFrame(step)
  }
  step(start)
}

function show(el: HTMLElement, order: number, from: string) {
  const delay = Math.min(order, 9) * 45
  el.animate([{ opacity: 0, translate: from }, { opacity: 1, translate: '0 0' }], { duration: 520, delay, easing: EASE, fill: 'backwards' })
  el.querySelectorAll<HTMLElement>('.scale:not(.multi)').forEach(s => { s.style.setProperty('--wait', `${delay + 120}ms`); s.classList.add('move') })
  el.querySelectorAll<HTMLElement>('.cost-sum, .score b, .big-pct, .pct b').forEach(countUp)
}

let watcher: IntersectionObserver | undefined
/** Blocks on screen come in one after another, the rest as they are scrolled to. */
export function reveal(root: ParentNode, from = '0 20px', selector = BLOCKS) {
  if (isCalm()) return
  const items = [...root.querySelectorAll<HTMLElement>(selector)]
  const later = items.filter(el => el.getBoundingClientRect().top >= innerHeight)
  items.filter(el => !later.includes(el)).forEach((el, i) => show(el, i, from))
  watcher?.disconnect()
  watcher = new IntersectionObserver((entries, self) => {
    entries.filter(e => e.isIntersecting).forEach((e, i) => { self.unobserve(e.target); show(e.target as HTMLElement, i, from) })
  })
  later.forEach(el => watcher!.observe(el))
}

/** A short pop for something that has just changed. */
export function pop(el: Element | null | undefined) {
  if (el && !isCalm()) el.animate([{ scale: 0.6 }, { scale: 1.15 }, { scale: 1 }], { duration: 320, easing: 'ease-out' })
}
export function slideUp(el: HTMLElement) {
  if (!isCalm()) el.animate([{ opacity: 0, translate: '0 32px' }, { opacity: 1, translate: '0 0' }], { duration: 420, easing: EASE })
}

/** Moves the white pill of a tab bar from the old tab to the new one. */
export function glide(bar: HTMLElement, change: () => void) {
  const active = () => bar.querySelector<HTMLElement>('[aria-selected=true], [aria-current=true]')
  const old = active()
  const was = old && { x: old.offsetLeft, w: old.offsetWidth }
  change()
  const now = active()
  if (!was || !now || now === old || isCalm()) return
  now.animate([{ left: `${was.x - now.offsetLeft}px`, width: `${was.w}px` }, { left: '0px', width: `${now.offsetWidth}px` }], { duration: 360, easing: EASE, pseudoElement: '::before' })
}

/* ---------- Home: the bench follows the mouse ---------- */

const bell = (d: number) => Math.exp(-((d * 1344) ** 2) / 143000)

export function liveBench(hero: HTMLElement) {
  if (isCalm()) return
  const bench = hero.querySelector<HTMLElement>('.bench')!
  const glow = hero.querySelector<HTMLElement>('.g2')!
  const ticks = [...bench.querySelectorAll<HTMLElement>('i:not(.lit)')].map((el, i, all) => ({ el, at: i / (all.length - 1), rest: parseFloat(el.style.height), major: i % 10 === 0 ? 10 : 0 }))
  const stems = [...hero.querySelectorAll<HTMLElement>('.stem')].map(el => {
    const box = el.firstElementChild as HTMLElement
    return { el, box, at: parseFloat(el.style.left) / 100, dim: Number(box.style.opacity) }
  })

  let target: number | null = null
  let height = 1
  const wave = { x: 0.5, v: 0 }
  let lift = 1
  hero.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return
    const r = bench.getBoundingClientRect()
    target = Math.min(0.94, Math.max(0.06, (e.clientX - r.left) / r.width))
    height = 1.1 + 0.2 * Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))
  })
  hero.addEventListener('pointerleave', () => { target = null; height = 1 })

  let last = 0
  let running = false
  function frame(now: number) {
    if (!running || !hero.isConnected) return void (running = false)
    const dt = Math.min(0.032, (now - last) / 1000)
    last = now
    const t = now / 1000
    // A soft spring, so the wave trails the mouse a little.
    wave.v += (((target ?? 0.5 + 0.035 * Math.sin(t * 0.7)) - wave.x) * 70 - wave.v * 12) * dt
    wave.x += wave.v * dt
    lift += (height - lift) * Math.min(1, dt * 6)
    for (const k of ticks) {
      const b = bell(k.at - wave.x)
      const h = 7 + 33 * b * lift + k.major + 2.5 * b * Math.sin(k.at * 48 - t * 2.4)
      k.el.style.transform = `scaleY(${(h / k.rest).toFixed(3)})`
      k.el.style.opacity = (0.14 + 0.53 * b + k.major * 0.008).toFixed(3)
    }
    glow.style.transform = `translateX(${((wave.x - 0.5) * 220).toFixed(1)}px)`
    for (const s of stems) {
      const b = bell((s.at - wave.x) * 1.6)
      s.el.style.setProperty('--up', `${(18 * b + 3 * Math.sin(t * 1.1 + s.at * 20)).toFixed(1)}px`)
      s.box.style.opacity = (s.dim + (1 - s.dim) * b).toFixed(3)
    }
    requestAnimationFrame(frame)
  }
  new IntersectionObserver(([e], self) => {
    if (!hero.isConnected) return self.disconnect()
    if (e.isIntersecting && !running) { running = true; last = performance.now(); requestAnimationFrame(frame) }
    else if (!e.isIntersecting) running = false
  }).observe(hero)
}
