import './style.css'
import { account } from './account'
import { bar, catalog, clearFilters, drawer, dropFilter, filters, onFilter, paintDrawer, results as catalogResults, setSort, view } from './catalog'
import { compare, compareView } from './compare'
import { accountById, firmById, type Market } from './data'
import { firmAccounts, firmGrid, firmPage, firmView, firms, firmsView } from './firms'
import { home, rows, setTab, tab } from './home'
import { results } from './matches'
import { STEPS, complete, onAnswer, paintPriorities, paintProgress, quiz } from './quiz'
import { privacy, terms } from './legal'
import { glide, isCalm, liveBench, pop, reveal, slideUp } from './motion'
import { wireSelects } from './select'
import { COMPARE_MAX, restartQuiz, save, state } from './state'
import { compareButton, tray } from './ui'

const app = document.getElementById('app')!
const toast = document.getElementById('toast')!
const trayBox = document.getElementById('tray')!
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T | null

/* ---------- Routing ---------- */

/** The hash that is actually shown: guards send people to the step they can answer. */
function route(): string {
  const hash = location.hash.slice(1)
  if (hash === 'matches') return state.done ? 'matches' : STEPS[state.reached].route
  const step = STEPS.findIndex(s => s.route === hash)
  if (step >= 0) return STEPS[Math.min(step, state.reached)].route
  if (['accounts', 'firms', 'compare', 'terms', 'privacy'].includes(hash)) return hash
  if (accountById.has(hash.replace('account-', '')) || firmById.has(hash.replace('firm-', ''))) return hash
  return 'home'
}
const stepNow = () => STEPS.findIndex(s => s.route === route())

function go(to: string) {
  if (location.hash === '#' + to) render()
  else location.hash = to
}

function screen(r: string): [html: string, title: string] {
  const step = STEPS.findIndex(s => s.route === r)
  if (step >= 0) return [quiz(step), STEPS[step].label]
  if (r === 'matches') return [results(), 'Your top matches']
  if (r === 'accounts') return [catalog(), 'Accounts']
  if (r === 'firms') return [firms(), 'Firms']
  if (r === 'compare') return [compare(), 'Compare accounts']
  if (r === 'terms') return [terms(), 'Terms of Use']
  if (r === 'privacy') return [privacy(), 'Privacy Policy']
  const a = r.startsWith('account-') && accountById.get(r.slice(8))
  if (a) return [account(a), `${firmById.get(a.firm)!.name} ${a.size}K ${a.plan}`]
  const f = r.startsWith('firm-') && firmById.get(r.slice(5))
  if (f) return [firmPage(f), f.name]
  return [home(), '']
}

let first = true
let lastStep = -1
/** `quiet` redraws the same page without the entrance animation. */
function render(quiet = false) {
  const r = route()
  const [html, title] = screen(r)
  app.innerHTML = html
  document.title = title ? `${title}, Propbench` : 'Propbench'
  const step = stepNow()
  if (step === 2) paintPriorities()
  if (step >= 0) paintProgress(step)
  if (r === 'accounts') $<HTMLInputElement>('cat-q')!.value = filters.q
  if (r === 'firms') $<HTMLInputElement>('firms-q')!.value = firmsView.q
  paintTray()
  if (!first) {
    scrollTo(0, 0)
    app.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true })
  }
  first = false
  if (step >= 0) reveal(app, step < lastStep ? '-32px 0' : '32px 0', 'form > :not(.quiz-acts)')
  else if (!quiet) reveal(app)
  lastStep = step
  const hero = app.querySelector<HTMLElement>('.hero')
  if (hero) liveBench(hero)
}

/* ---------- Partial updates ---------- */

function paintTray() {
  const r = route()
  const before = trayBox.querySelectorAll('.tile').length
  trayBox.innerHTML = r === 'compare' || stepNow() >= 0 ? '' : tray()
  document.body.classList.toggle('has-tray', !!trayBox.innerHTML)
  const logos = trayBox.querySelectorAll('.tile')
  if (!before && logos.length) slideUp(trayBox)
  else if (logos.length > before) pop([...logos].at(-1))
}
function paintCompare(changed = '') {
  app.querySelectorAll<HTMLElement>('[data-compare]').forEach(el => {
    const a = accountById.get(el.dataset.compare!)!
    const focused = el === document.activeElement
    const box = document.createElement('template')
    box.innerHTML = compareButton(a, el.dataset.look as Parameters<typeof compareButton>[1])
    const fresh = box.content.firstElementChild as HTMLElement
    el.replaceWith(fresh)
    fresh.closest('tr')?.classList.toggle('picked', state.compare.includes(a.id))
    if (a.id === changed) pop(fresh.querySelector('svg, i'))
    if (focused) fresh.focus({ preventScroll: true })
  })
  app.querySelectorAll<HTMLElement>('[data-count]').forEach(el => {
    el.textContent = String(state.compare.length)
    el.hidden = !state.compare.length
    pop(el)
  })
  paintTray()
}
function paintCatalog() {
  const id = document.activeElement?.id
  $('cat-bar')!.innerHTML = bar()
  $('cat-results')!.innerHTML = catalogResults()
  paintDrawer()
  if (id) $(id)?.focus({ preventScroll: true })
  appear('cat-results')
}

let toastTimer = 0
function say(text: string) {
  toast.textContent = text
  toast.classList.add('on')
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => toast.classList.remove('on'), 2400)
}

function selectTab(id: typeof tab, focus = false) {
  setTab(id)
  glide(app.querySelector('.tabs')!, () => app.querySelectorAll<HTMLElement>('[data-tab]').forEach(b => {
    const on = b.dataset.tab === id
    b.setAttribute('aria-selected', String(on))
    b.tabIndex = on ? 0 : -1
    if (on && focus) b.focus()
  }))
  $('rows')!.setAttribute('aria-labelledby', `tab-${id}`)
  $('rows')!.innerHTML = rows()
  appear('rows')
}

/** New rows after a tab, a filter or a page change. */
const appear = (id: string) => { if (!$<HTMLDialogElement>('drawer')?.open) reveal($(id)!, '0 10px') }

function setCompare(ids: string[]) {
  state.compare = ids
  save()
}

/** Leaves a quiz step only when it is complete, or when the first one is skipped. */
function advance(step: number, skip = false) {
  if (skip) Object.assign(state.answers, { market: null, size: null, fee: null })
  else {
    if (step === 0) state.answers.fee ??= 150
    if (!complete(step)) return
  }
  if (step === 2) state.done = true
  state.reached = Math.max(state.reached, Math.min(2, step + 1))
  save()
  go(step === 2 ? 'matches' : STEPS[step + 1].route)
}

/* ---------- Events ---------- */

/** One entry per data attribute. */
const actions: Record<string, (value: string, el: HTMLElement) => void> = {
  tab: v => selectTab(v as typeof tab),
  go: v => {
    const to = STEPS.findIndex(s => s.route === v)
    if (to > state.reached) advance(stepNow())
    else go(v)
  },
  exit: () => go('home'),
  skip: () => advance(0, true),
  retake: () => { restartQuiz(); go('quiz-market') },
  menu: (_, el) => el.setAttribute('aria-expanded', String(app.querySelector('.menu')!.classList.toggle('open'))),
  compare: id => {
    const on = state.compare.includes(id)
    if (!on && state.compare.length === COMPARE_MAX) return say('You can compare up to 3 accounts')
    setCompare(on ? state.compare.filter(x => x !== id) : [...state.compare, id])
    paintCompare(id)
  },
  compareSet: ids => { setCompare(ids.split(',')); go('compare') },
  remove: id => { setCompare(state.compare.filter(x => x !== id)); render(true) },
  clear: () => { setCompare([]); paintCompare() },
  fits: () => { clearFilters(); filters.fits = true; view.sort = ''; go('accounts') },
  sort: v => { setSort(v as Parameters<typeof setSort>[0]); paintCatalog(); app.querySelector<HTMLElement>(`[data-sort="${v}"]`)?.focus() },
  page: v => { view.page = Number(v); paintCatalog(); $('cat-results')!.scrollIntoView({ block: 'start' }) },
  drop: v => { dropFilter(v); paintCatalog(); $('open-filters')!.focus() },
  clearFilters: () => { clearFilters(); $<HTMLInputElement>('cat-q')!.value = ''; if ($<HTMLDialogElement>('drawer')!.open) $('drawer')!.innerHTML = drawer(); paintCatalog() },
  filters: () => { const d = $<HTMLDialogElement>('drawer')!; d.innerHTML = drawer(); paintDrawer(); d.showModal() },
  close: () => $<HTMLDialogElement>('drawer')!.close(),
  firmsReset: () => { Object.assign(firmsView, { q: '', market: '' }); render(true) },
  firmMarket: v => {
    firmView.market = v as Market | ''
    app.querySelectorAll<HTMLElement>('[data-firm-market]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.firmMarket === v)))
    $('firm-accounts')!.innerHTML = firmAccounts()
    appear('firm-accounts')
  },
  scroll: v => $(`sec-${v}`)!.scrollIntoView({ block: 'start', behavior: isCalm() ? 'auto' : 'smooth' }),
}
document.addEventListener('click', e => {
  const target = e.target as HTMLElement
  if (target.id === 'drawer') return (target as HTMLDialogElement).close()
  const el = target.closest('button')
  if (!el) return
  for (const [key, value] of Object.entries(el.dataset)) if (actions[key]) return actions[key](value!, el)
})
app.addEventListener('keydown', e => {
  if ((e.target as HTMLElement).dataset.tab && ['ArrowLeft', 'ArrowRight'].includes(e.key)) selectTab(tab === 'all' ? 'mine' : 'all', true)
})
app.addEventListener('input', e => {
  const el = e.target as HTMLInputElement
  if (stepNow() >= 0) return onAnswer(el, stepNow())
  if (el.name.startsWith('d-')) { onFilter(el); return paintCatalog() }
  const byId: Record<string, () => void> = {
    'cat-q': () => { filters.q = el.value; view.page = 1; $('cat-results')!.innerHTML = catalogResults() },
    'firms-q': () => { firmsView.q = el.value; $('firm-grid')!.innerHTML = firmGrid() },
    diff: () => { compareView.diff = el.checked; const y = scrollY; render(true); scrollTo(0, y); $('diff')!.focus({ preventScroll: true }) },
  }
  byId[el.id]?.()
})
/** What each dropdown does with its new value. */
const picks: Record<string, (value: string) => void> = {
  'f-market': v => { filters.market = v; view.page = 1; paintCatalog() },
  'f-size': v => { filters.size = v; view.page = 1; paintCatalog() },
  'f-drawdown': v => { filters.drawdown = v; view.page = 1; paintCatalog() },
  'f-sort': v => { setSort(v as Parameters<typeof setSort>[0]); paintCatalog() },
  'firms-market': v => { firmsView.market = v as Market | ''; $('firm-grid')!.innerHTML = firmGrid(); appear('firm-grid') },
  'firms-sort': v => { firmsView.sort = v as typeof firmsView.sort; $('firm-grid')!.innerHTML = firmGrid(); appear('firm-grid') },
}
wireSelects(app, (id, value) => picks[id](value))
app.addEventListener('submit', e => { e.preventDefault(); advance(stepNow()) })

/** Marks the rules section in view on the account page. */
addEventListener('scroll', () => {
  const links = app.querySelectorAll<HTMLElement>('[data-scroll]')
  if (!links.length) return
  const cards = [...app.querySelectorAll<HTMLElement>('.rule-card')]
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4
  const current = atEnd ? cards.at(-1)! : cards.filter(c => c.getBoundingClientRect().top < 160).at(-1) ?? cards[0]
  if (app.querySelector<HTMLElement>('[data-scroll][aria-current=true]')?.dataset.scroll === current.id.slice(4)) return
  glide(links[0].parentElement!, () => links.forEach(l => l.setAttribute('aria-current', String(l.dataset.scroll === current.id.slice(4)))))
}, { passive: true })

addEventListener('hashchange', () => render())
render()
