import { FIRMS, firmById, type Account, type Firm } from './data'
import { money, type Match } from './match'
import { planText, type FirmFacts } from './rules'
import { compared, state } from './state'

const logos = import.meta.glob<string>('./logos/*.webp', { eager: true, query: '?inline', import: 'default' })

export const svg = (size: number, path: string, stroke = 'currentColor', width = 2) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`
export const arrow = svg(20, '<path d="M4 10h12M11 5l5 5-5 5"/>')
export const chevron = svg(16, '<path d="m6.4 4 4 4-4 4"/>', 'currentColor', 1.6)
export const plus = svg(20, '<path d="M10 4v12M4 10h12"/>', 'currentColor', 1.75)
export const tick = svg(20, '<path d="m5 10.5 3.5 3.5L15 6.5"/>')
export const smallCheck = svg(12, '<path d="M2.5 6.5 5 9l4.5-5.5"/>', '#141210')
export const pro = `<svg width="24" height="24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fff"/><path d="m8 12.4 2.8 2.8L16 9.4" stroke="#141210" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
export const con = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#a8a29c" aria-hidden="true"><circle cx="12" cy="12" r="9.25" stroke-width="1.5"/><path d="M8 12h8" stroke-width="2" stroke-linecap="round"/></svg>`
const mark = `<svg width="28" height="28" fill="none" aria-hidden="true"><path d="M11.4 8.75h4.35a5.25 5.25 0 0 1 0 10.5H11.4" stroke="#fd3" stroke-width="3.5"/><rect x="7" y="2.6" width="3.94" height="22.75" rx="1.97" fill="#fff"/></svg>`
export const logo = `<a class="logo" href="#home" aria-label="Propbench, home">${mark}<span>Propbench</span></a>`

/** Simple shapes for the firms that have no drawn logo. */
const shapes = [
  '<circle cx="12" cy="12" r="6"/>',
  '<path d="M12 5l7 12H5z"/>',
  '<path d="M6 18V6h6v6h6v6z"/>',
  '<path d="M5 12a7 7 0 0 1 14 0z"/><path d="M5 14h14v3H5z"/>',
  '<path d="M12 4l8 8-8 8-8-8z"/>',
]
export function tile(firm: Firm, size?: number) {
  const src = logos[`./logos/${firm.id}.webp`]
  const inner = src ? `<img src="${src}" alt="" width="48" height="48">` : `<svg width="60%" height="60%" viewBox="0 0 24 24" fill="#e9e5e1" aria-hidden="true">${shapes[FIRMS.indexOf(firm) % shapes.length]}</svg>`
  return `<span class="tile${['velmor', 'quillon', 'alder'].includes(firm.id) ? ' dark' : ''}" style="--c:${firm.color}${size ? `;--s:${size}px` : ''}">${inner}</span>`
}
/** Plain figures are set in mono; figures inside a phrase stay in the text face. */
export const figure = (text: string) => (/^\$?[\d,.]+%?( days| once| \/ mo)?$/.test(text) ? 'mono' : '')
export const stat = (label: string, value: string) => `<div class="stat"><dt>${label}</dt><dd>${value}</dd></div>`
export const back = svg(16, '<path d="m9.6 4-4 4 4 4"/>', 'currentColor', 1.6)
export const cross = svg(20, '<path d="m5 5 10 10M15 5 5 15"/>')
export const warn = `<svg width="20" height="20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="8" fill="currentColor"/><path d="M10 6v4.5M10 13.6v.1" stroke="#141210" stroke-width="2" stroke-linecap="round"/></svg>`
export const drawdownText = (a: Account) => `${money(a.maxLoss)} ${{ eod: 'EOD', static: 'static', intraday: 'trail' }[a.drawdown]}`
export const fullName = (a: Account) => `${firmById.get(a.firm)!.name} ${planText(a)}`
/** "Ostrand" for Ostrand Futures; names that need both words keep them. */
export const shortName = (a: Account) => {
  const name = firmById.get(a.firm)!.name
  return name.replace(/ (Futures|Prop|Funding|Capital|Traders|Markets)$/, '')
}

/** A ruler with a marker. The position goes from 0 to 1. */
export const scale = (at: number, cls = '') => `<div class="scale ${cls}" style="--v:${(Math.min(1, Math.max(0, at)) * 100).toFixed(1)}%"></div>`

type CompareLook = 'row' | 'wide' | 'icon' | 'check'
export function compareButton(a: Account, look: CompareLook = 'row') {
  const on = state.compare.includes(a.id)
  const label = look === 'wide' ? (on ? 'Added' : '<span class="full">Add to compare</span><span class="short">Compare</span>') : on ? 'Added' : 'Compare'
  const inner = look === 'check' ? '<i></i>' : look === 'icon' ? (on ? tick : plus) : (on ? tick : plus) + `<span>${label}</span>`
  const cls = look === 'check' ? 'check' : look === 'icon' ? 'btn btn-icon' : 'btn btn-add'
  return `<button class="${cls}" data-compare="${a.id}" data-look="${look}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${fullName(a)} ${on ? 'from' : 'to'} compare">${inner}</button>`
}

export type Tab = 'matches' | 'accounts' | 'firms' | 'compare' | 'home'
export function header(current: Tab) {
  const link = (to: Tab, label: string) => `<a href="#${to}"${current === to ? ' aria-current="page"' : ''}>${label}</a>`
  const n = state.compare.length
  const links = (state.done ? link('matches', 'My matches') : '') + link('accounts', 'Accounts') + link('firms', 'Firms') +
    link('compare', `Compare<span class="count" data-count${n ? '' : ' hidden'}>${n}</span>`)
  const action = state.done ? '<a class="btn btn-s" href="#quiz-market">Edit my answers</a>' : '<a class="btn btn-s btn-white" href="#quiz-market">Get my matches</a>'
  return `<header class="head"><div class="wrap">
    <div class="head-left">${logo}<nav class="nav" aria-label="Main">${links}</nav></div>
    <div class="head-right">${action}</div>
    <button class="round" data-menu aria-expanded="false" aria-label="Menu">${svg(20, '<path d="M3 6h14M3 10h14M3 14h14"/>')}</button>
  </div><div class="menu"><nav class="nav" aria-label="Mobile">${links}</nav>${action}</div></header><div class="rule"></div>`
}
export const footer = `<div class="rule"></div><footer class="foot"><div class="wrap">${logo}<nav class="nav" aria-label="Footer"><a href="#quiz-market">Quiz</a><a href="#accounts">Accounts</a><a href="#firms">Firms</a><a href="#compare">Compare</a></nav></div>
  <div class="wrap legal-line"><span>© 2026 Propbench</span><nav class="nav" aria-label="Legal"><a href="#terms">Terms of Use</a><a href="#privacy">Privacy Policy</a></nav></div></footer>`

export const page = (current: Tab, body: string, cls = '') => `<div class="page ${cls}">${header(current)}${body}${footer}</div>`
export const crumbs = (items: [string, string?][]) =>
  `<nav class="crumbs" aria-label="Breadcrumb">${back}${items.map(([label, to]) => (to ? `<a href="#${to}">${label}</a>` : `<span aria-current="page">${label}</span>`)).join('<i>/</i>')}</nav>`

export function firmCard({ firm, accounts, from, split, payoutDays }: FirmFacts, mine: boolean) {
  return `<li class="card${mine ? ' mine' : ''}">
    <div class="firm">${tile(firm)}<div><h3>${firm.name}</h3><p>${firm.place}, since ${firm.since}</p></div>${mine ? '<span class="fits">Fits your answers</span>' : ''}</div>
    <dl class="stats">${stat('Accounts', String(accounts.length))}${stat('From', money(from))}${stat('Split', split)}</dl>
    <div><div class="between"><span class="muted">First payout</span><span class="mono">${payoutDays} days</span></div>${scale(payoutDays / 15)}</div>
    <a class="btn" href="#firm-${firm.id}">View ${accounts.length} accounts</a></li>`
}

/** One account as a wide row: home, matches tab and firm pages. */
export function accountRow(a: Account, match: Match | null, highlight: boolean, summary: string, byPlan = false) {
  const firm = firmById.get(a.firm)!
  return `<li class="row${highlight ? ' mine' : ''}">
    <div class="fee"><b>${money(a.fee)}</b><span>${a.monthly ? 'per month' : 'one-time'}</span></div>
    <div><div class="firm">${tile(firm, 44)}<div><div class="name-line"><h3>${byPlan ? planText(a) : firm.name}</h3>${match && highlight ? `<span class="pill">${match.score}% match</span>` : ''}</div><p>${byPlan ? a.market : `${planText(a)}, ${a.market.toLowerCase()}`}<span class="full"> evaluation</span></p></div></div>
    <p class="sum">${summary}</p></div>
    <div class="acts">${compareButton(a)}<a class="btn${highlight ? ' btn-white' : ''}" href="#account-${a.id}" aria-label="View ${fullName(a)}">View</a></div></li>`
}

export function tray() {
  const list = compared()
  if (!list.length) return ''
  return `<div class="tray-logos">${list.map(a => tile(firmById.get(a.firm)!, 32)).join('')}</div>
    <div class="tray-text"><strong>${list.length} ${list.length === 1 ? 'account' : 'accounts'} selected</strong><span>${list.length === 1 ? 'Add one more to compare' : list.map(a => `${shortName(a)} ${planText(a)}`).join(', ')}</span></div>
    <button class="link" data-clear>Clear</button><a class="btn ${list.length > 1 ? 'btn-main' : 'btn-l'}" href="#compare">Compare${list.length > 1 ? arrow : ''}</a>`
}
