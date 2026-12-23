import { ACCOUNTS, MARKETS, SIZES, firmById, type Account, type Drawdown } from './data'
import { money } from './match'
import { DRAWDOWN, feeText, planText, terms, trueCost } from './rules'
import { search } from './firms'
import { select } from './select'
import { myMatch, state } from './state'
import { arrow, compareButton, cross, page, svg, tile } from './ui'

export const CAT_FEE_MAX = 400
const PER_PAGE = 9
const empty = () => ({ q: '', market: '', size: '', drawdown: '', fee: CAT_FEE_MAX, split: '', news: false, consistency: false, daily: false, overnight: false, fits: false })
type Filters = ReturnType<typeof empty>
type SortKey = 'match' | 'fee' | 'cost' | 'target' | 'loss' | 'daily'

export const filters: Filters = empty()
export const view: { sort: SortKey | ''; dir: 1 | -1; page: number } = { sort: '', dir: 1, page: 1 }
export const clearFilters = () => { Object.assign(filters, empty()); view.page = 1 }

const score = (a: Account) => { const m = myMatch(a); return m ? m.score + (m.fits ? 100 : 0) : -1 }
const SORT: Record<SortKey, { label: string; value: (a: Account) => number; first: 1 | -1 }> = {
  match: { label: 'Match', value: score, first: -1 },
  fee: { label: 'Eval fee', value: a => a.fee, first: 1 },
  cost: { label: 'True cost', value: trueCost, first: 1 },
  target: { label: 'Profit target', value: a => a.target, first: 1 },
  loss: { label: 'Max drawdown', value: a => a.maxLoss, first: -1 },
  daily: { label: 'Daily loss limit', value: a => terms(a).dailyLoss ?? 1e9, first: -1 },
}

export function setSort(key: SortKey) {
  const current = sortNow()
  view.dir = current.key === key ? (view.sort ? (-view.dir as 1 | -1) : (-SORT[key].first as 1 | -1)) : SORT[key].first
  view.sort = key
  view.page = 1
}
function sortNow(): { key: SortKey; dir: 1 | -1 } {
  if (view.sort && !(view.sort === 'match' && !state.done)) return { key: view.sort, dir: view.dir }
  return state.done ? { key: 'match', dir: -1 } : { key: 'fee', dir: 1 }
}

export function found(): Account[] {
  const f = filters
  const q = f.q.trim().toLowerCase()
  const { key, dir } = sortNow()
  return ACCOUNTS.filter(a =>
    (!q || `${firmById.get(a.firm)!.name} ${planText(a)}`.toLowerCase().includes(q)) &&
    (!f.market || a.market === f.market) && (!f.size || a.size === Number(f.size)) && (!f.drawdown || a.drawdown === f.drawdown) &&
    (f.fee >= CAT_FEE_MAX || a.fee <= f.fee) && (!f.split || a.split >= Number(f.split)) &&
    (!f.news || a.allows.includes('news')) && (!f.consistency || !a.consistency) && (!f.daily || !terms(a).dailyLoss) &&
    (!f.overnight || a.holds.includes('overnight')) && (!f.fits || !state.done || !!myMatch(a)?.fits),
  ).sort((x, y) => dir * (SORT[key].value(x) - SORT[key].value(y)) || x.fee - y.fee)
}

/** Active filters as removable chips: key, label. */
function active(): [keyof Filters, string][] {
  const f = filters
  const all: [keyof Filters, unknown, string][] = [
    ['fits', f.fits && state.done, 'Fits my answers'], ['market', f.market, f.market], ['size', f.size, `$${f.size}K`],
    ['drawdown', f.drawdown, DRAWDOWN[f.drawdown as Drawdown]], ['fee', f.fee < CAT_FEE_MAX, `Fee up to $${f.fee}`], ['split', f.split, `Split ${f.split}% or more`],
    ['news', f.news, 'News trading allowed'], ['consistency', f.consistency, 'No consistency rule'], ['daily', f.daily, 'No daily loss limit'], ['overnight', f.overnight, 'Overnight holding'],
  ]
  return all.filter(([, on]) => on).map(([k, , label]) => [k, label])
}
export const dropFilter = (key: string) => { Object.assign(filters, { [key]: empty()[key as keyof Filters] }); view.page = 1 }

const MARKET_OPTIONS = [['', 'Any market'], ...MARKETS.map(m => [m, m] as const)] as const
const SIZE_OPTIONS = [['', 'Any size'], ...SIZES.map(s => [String(s), `$${s}K`] as const)] as const
const DRAWDOWN_OPTIONS = [['', 'Any drawdown'], ...Object.entries(DRAWDOWN)] as [string, string][]

export function bar() {
  const n = active().length
  return `${select('f-market', 'Market', [...MARKET_OPTIONS], filters.market)}${select('f-size', 'Account size', [...SIZE_OPTIONS], filters.size)}${select('f-drawdown', 'Drawdown type', DRAWDOWN_OPTIONS, filters.drawdown)}
    <button class="btn btn-filter" id="open-filters" data-filters>${svg(20, '<path d="M3 5.5h14M5.5 10h9M8 14.5h4"/>', 'currentColor', 1.75)}All filters${n ? `<span class="count">${n}</span>` : ''}</button>`
}

function row(a: Account) {
  const firm = firmById.get(a.firm)!
  const m = myMatch(a)
  const on = state.compare.includes(a.id)
  const cell = (label: string, value: string, cls = '') => `<td data-l="${label}" class="${cls}">${value}</td>`
  const daily = terms(a).dailyLoss
  return `<tr${on ? ' class="picked"' : ''} data-row="${a.id}"><td class="c-check">${compareButton(a, 'check')}</td>
    <th scope="row"><a href="#account-${a.id}" class="firm">${tile(firm, 40)}<span><strong>${firm.name}</strong><small>${planText(a)}, ${a.market.toLowerCase()}</small></span></a></th>
    ${state.done ? cell('Match', m ? `${m.score}%` : '<span aria-label="Outside your answers">–</span>', `c-match${m?.fits ? ' fits-you' : ''}`) : ''}
    ${cell('Eval fee', feeText(a))}${cell('True cost', money(trueCost(a)), 'c-cost')}${cell('Profit target', money(a.target))}${cell('Max drawdown', money(a.maxLoss))}
    ${cell('Drawdown type', DRAWDOWN[a.drawdown], 'c-type')}${cell('Daily loss limit', daily ? money(daily) : 'None', 'c-daily')}
    <td class="c-view"><a class="btn btn-s" href="#account-${a.id}" aria-label="View ${firm.name} ${planText(a)}">View</a></td></tr>`
}

export function results() {
  const list = found()
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE))
  view.page = Math.min(view.page, pages)
  const start = (view.page - 1) * PER_PAGE
  const shown = list.slice(start, start + PER_PAGE)
  const { key, dir } = sortNow()
  const keys = (Object.keys(SORT) as SortKey[]).filter(k => k !== 'match' || state.done)
  const head = (k: SortKey, cls = '') => `<th scope="col" class="${cls}" aria-sort="${key === k ? (dir > 0 ? 'ascending' : 'descending') : 'none'}"><button data-sort="${k}">${SORT[k].label}${key === k ? svg(16, dir > 0 ? '<path d="m4.5 9.5 3.5-3.5 3.5 3.5"/>' : '<path d="m4.5 6.5 3.5 3.5 3.5-3.5"/>', 'currentColor', 1.6) : svg(16, '<path d="m5.5 6.2 2.5-2.5 2.5 2.500M5.5 9.800l2.5 2.5 2.5-2.5"/>', 'currentColor', 1.4)}</button></th>`
  const chips = active()
  return `<div class="found-row"><div class="chips-on">${chips.map(([k, label]) => `<button class="chip-on" data-drop="${k}" aria-label="Remove filter: ${label}">${label}${svg(16, '<path d="m4.5 4.5 7 7M11.5 4.500l-7 7"/>', 'currentColor', 1.5)}</button>`).join('')}${chips.length ? '<button class="link link-s" data-clear-filters>Clear all</button>' : ''}</div>
      <p class="found" role="status">${list.length} ${list.length === 1 ? 'account' : 'accounts'}</p>
      <div class="sort-m">${select('f-sort', 'Sort by', keys.map(k => [k, SORT[k].label] as const), key, 'Sort: ')}</div></div>
    ${shown.length ? `<table class="table"><caption class="sr">Accounts</caption><thead><tr><th class="c-check"><span class="sr">Compare</span></th><th scope="col">Firm and account</th>
      ${state.done ? head('match') : ''}${head('fee')}${head('cost', 'c-cost')}${head('target')}${head('loss')}<th scope="col" class="c-type">Drawdown type</th>${head('daily', 'c-daily')}<th><span class="sr">Open</span></th></tr></thead><tbody>${shown.map(row).join('')}</tbody></table>
    <div class="pager"><span class="muted">Showing ${start + 1} to ${start + shown.length} of ${list.length}</span>${pages > 1 ? `<nav aria-label="Pages">${pager(pages)}</nav>` : ''}</div>`
    : `<div class="empty"><h3>No account passes all of that</h3><p class="muted">Remove a filter or two to see more.</p><button class="btn" data-clear-filters>Clear all filters</button></div>`}`
}

function pager(pages: number) {
  const p = view.page
  const near = [...new Set([1, p - 1, p, p + 1, pages])].filter(n => n >= 1 && n <= pages)
  const step = (to: number, label: string, path: string) => `<button class="btn btn-icon" data-page="${to}" aria-label="${label}"${to < 1 || to > pages ? ' disabled' : ''}>${svg(16, path, 'currentColor', 1.6)}</button>`
  return step(p - 1, 'Previous page', '<path d="m9.6 4-4 4 4 4"/>') +
    near.map((n, i) => `${i && n - near[i - 1] > 1 ? '<span class="gap">…</span>' : ''}<button class="num" data-page="${n}"${n === p ? ' aria-current="page"' : ''}>${n}</button>`).join('') +
    step(p + 1, 'Next page', '<path d="m6.4 4 4 4-4 4"/>')
}

/* ---------- Filters drawer ---------- */

const pickOne = (key: keyof Filters, title: string, options: (readonly [string, string])[]) =>
  `<fieldset class="d-block"><legend>${title}</legend><div class="opts">${options.map(([v, label]) => `<label class="opt chip"><input type="radio" name="d-${key}" id="d-${key}-${v || 'any'}" value="${v}"${filters[key] === v ? ' checked' : ''}>${label.replace(/^Any .*/, 'Any')}</label>`).join('')}</div></fieldset>`
const toggle = (key: keyof Filters, label: string) => `<label class="toggle"><span>${label}</span><input type="checkbox" role="switch" name="d-${key}" id="d-${key}"${filters[key] ? ' checked' : ''}><i></i></label>`
export const catFee = (n: number) => (n >= CAT_FEE_MAX ? 'Any fee' : `Up to $${n}`)

export function drawer() {
  return `<div class="d-head"><div><h2>All filters</h2><p class="mono muted" id="d-active"></p></div><button class="round show" data-close aria-label="Close filters">${cross}</button></div>
    <div class="d-body">${state.done ? toggle('fits', 'Only accounts that fit my answers') : ''}
      ${pickOne('market', 'Market', [...MARKET_OPTIONS])}${pickOne('size', 'Account size', [...SIZE_OPTIONS])}
      <div class="d-block"><h3>Evaluation fee</h3><div class="slider" style="--p:${(filters.fee - 50) / (CAT_FEE_MAX - 50)}"><output>${catFee(filters.fee)}</output><input type="range" name="d-fee" id="d-fee" min="50" max="${CAT_FEE_MAX}" step="10" value="${filters.fee}" aria-label="Highest evaluation fee" aria-valuetext="${catFee(filters.fee)}"><div class="ends mono"><span>$50</span><span>$400+</span></div></div></div>
      ${pickOne('drawdown', 'Drawdown type', DRAWDOWN_OPTIONS)}
      <div class="d-block"><h3>Rules</h3>${toggle('news', 'News trading allowed')}${toggle('consistency', 'No consistency rule')}${toggle('daily', 'No daily loss limit')}${toggle('overnight', 'Overnight holding')}</div>
      ${pickOne('split', 'Profit split', [['', 'Any'], ['80', '80% or more'], ['85', '85% or more'], ['90', '90% or more']])}</div>
    <div class="d-foot"><button class="link" data-clear-filters>Clear all</button><button class="btn btn-main" data-close id="d-show"></button></div>`
}
export function paintDrawer() {
  const n = found().length
  const show = document.getElementById('d-show')
  if (!show) return
  show.innerHTML = `${n ? `Show ${n} ${n === 1 ? 'account' : 'accounts'}` : 'No accounts'}${arrow}`
  document.getElementById('d-active')!.textContent = `${active().length} active`
}
export function onFilter(el: HTMLInputElement) {
  const key = el.name.slice(2) as keyof Filters
  Object.assign(filters, { [key]: el.type === 'checkbox' ? el.checked : key === 'fee' ? Number(el.value) : el.value })
  view.page = 1
  if (key === 'fee') {
    const box = el.parentElement!
    box.style.setProperty('--p', String((filters.fee - 50) / (CAT_FEE_MAX - 50)))
    box.querySelector('output')!.textContent = catFee(filters.fee)
    el.setAttribute('aria-valuetext', catFee(filters.fee))
  }
}

export function catalog() {
  return page('accounts', `<main class="listing wrap">
    <div class="list-head"><div><h1 tabindex="-1">Accounts</h1><p>142 accounts from 31 firms. Rules checked this week.</p></div></div>
    <div class="bar"><label class="search">${search}<span class="sr">Search accounts</span><input type="search" id="cat-q" placeholder="Search firm or account" value="" autocomplete="off"></label><div class="bar-in" id="cat-bar">${bar()}</div></div>
    <div id="cat-results">${results()}</div></main><dialog class="drawer" id="drawer" aria-label="All filters"></dialog>`)
}
