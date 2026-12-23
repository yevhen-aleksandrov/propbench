import { ACCOUNTS, FEATURED, HOME_FIRMS, firmById, type Account } from './data'
import { type Match } from './match'
import { factsById } from './rules'
import { state, topMatches } from './state'
import { accountRow, arrow, chevron, firmCard, page, svg, tile } from './ui'

/** One tick per account: 142 of them, tallest in the middle, three lit. `liveBench` moves them after the mouse. */
function bench() {
  const n = ACCOUNTS.length
  const ticks = Array.from({ length: n }, (_, i) => {
    const bell = Math.exp(-(((i / (n - 1) - 0.5) * 1344) ** 2) / 143000)
    const major = i % 10 === 0 ? 10 : 0
    const left = `left:${((i / (n - 1)) * 100).toFixed(2)}%`
    const delay = `animation-delay:${Math.round(Math.abs(i - n / 2) * 5)}ms`
    return `<i style="${left};height:${Math.round(7 + 33 * bell + major)}px;opacity:${(0.14 + 0.53 * bell + major * 0.008).toFixed(2)};${delay}"></i>`
  }).join('')
  const lit = [66, 72, 79].map((i, at) => `<i class="lit" style="left:${((i / (n - 1)) * 100).toFixed(2)}%;height:64px;animation-delay:${500 + at * 120}ms"></i>`).join('')
  return `${ticks}${lit}<span class="top3">YOUR TOP 3</span>`
}
const STEMS: [string, number, number, number, number][] = [
  // firm, left %, stem height, tile size, opacity
  ['velmor', 13.9, 100, 36, 0.55], ['northfold', 27, 150, 40, 0.8], ['tessera', 38.1, 108, 40, 0.95],
  ['alder', 65.3, 130, 40, 0.9], ['quillon', 75.9, 162, 40, 0.75], ['ostrand', 88.1, 94, 36, 0.5],
]

const summaryOf = (a: Account, match?: Match) => a.summary ?? (match ? [...match.reasons.slice(0, 2), match.tradeoff].join('. ') + '.' : '')
const row = (a: Account, match?: Match) => accountRow(a, match ?? null, !!match, summaryOf(a, match))

export let tab: 'all' | 'mine' = 'all'
export const setTab = (id: typeof tab) => (tab = id)

export function rows() {
  const top = topMatches()
  if (tab === 'mine') {
    return top.length ? top.map(m => row(m.account, m)).join('')
      : `<li class="empty"><h3>No matches yet</h3><p class="muted">Answer three questions and your best accounts show up here.</p><a class="btn btn-main" href="#quiz-market">Get my matches${arrow}</a></li>`
  }
  const rest = FEATURED.filter(a => !top.some(m => m.account.id === a.id)).slice(0, 5 - top.length)
  return top.map(m => row(m.account, m)).join('') + rest.map(a => row(a)).join('')
}

export function home() {
  const top = topMatches()
  const tabButton = (id: typeof tab, label: string) => `<button role="tab" id="tab-${id}" aria-controls="rows" aria-selected="${tab === id}" tabindex="${tab === id ? 0 : -1}" data-tab="${id}">${label}</button>`
  const cards = HOME_FIRMS.map(f => firmCard(factsById.get(f.id)!, top.some(m => m.account.firm === f.id))).join('')

  return page('home', `<main>
    <section class="hero">
      <div class="scene" aria-hidden="true"><div class="glow g1"></div><div class="glow g2"></div><div class="glow g3"></div><div class="base"></div>
        ${STEMS.map(([id, x, h, s, o]) => `<div class="stem" style="left:${x}%;--h:${h}px"><div style="opacity:${o}">${tile(firmById.get(id)!, s)}</div></div>`).join('')}
        <div class="bench">${bench()}</div></div>
      <div class="wrap copy">
        <span class="eyebrow">${svg(16, '<path d="m3.6 8.3 3 2.9 5.8-6.8"/>', '#fd3', 1.8)}3 questions, about 2 minutes</span>
        <h1 tabindex="-1"><span>Find your prop firm account.</span> <span>Skip the fine print.</span></h1>
        <p>142 accounts from 31 firms, with every rule in plain words.</p>
        <a class="btn btn-main btn-hero" href="${state.done ? '#matches' : '#quiz-market'}">${state.done ? 'See my matches' : 'Get my matches'}${arrow}</a>
      </div>
    </section>
    <div class="rule"></div>
    <section class="block wrap" aria-label="Accounts">
      <div class="block-head"><div class="tabs" role="tablist" aria-label="Accounts">${tabButton('all', 'All accounts')}${tabButton('mine', `My matches${top.length ? `<span class="count">${top.length}</span>` : ''}`)}</div>
      <div class="block-right">${top.length ? '<span class="muted">Marked rows fit your quiz answers</span>' : ''}<a class="btn" href="#accounts">See all 142${chevron}</a></div></div>
      <ul class="rows" id="rows" role="tabpanel" aria-labelledby="tab-${tab}">${rows()}</ul>
    </section>
    <div class="rule"></div>
    <section class="firms wrap">
      <div class="firms-head"><div><h2>The firms behind these accounts</h2><p class="muted">31 prop firms. Rules, fees and payout terms checked every week.</p></div><a class="btn" href="#firms">See all 31 firms${chevron}</a></div>
      <ul class="cards">${cards}</ul>
    </section></main>`, 'ticked')
}
