import { MARKETS, SIZES, type Account, type Firm, type Market } from './data'
import { money } from './match'
import { DRAWDOWN, FACTS, factsById, feeText, terms, trueCost, type FirmFacts } from './rules'
import { myMatch, state, topMatches } from './state'
import { select } from './select'
import { accountRow, arrow, chevron, crumbs, drawdownText, firmCard, page, scale, svg, tile } from './ui'

/* ---------- All firms ---------- */

export const search = svg(20, '<circle cx="9" cy="9" r="5.5"/><path d="m13.2 13.2 3.3 3.3"/>', 'currentColor', 1.75)
const SORTS = {
  accounts: ['Most accounts', (x: FirmFacts, y: FirmFacts) => y.accounts.length - x.accounts.length],
  fee: ['Lowest fee', (x: FirmFacts, y: FirmFacts) => x.from - y.from],
  payout: ['Fastest payout', (x: FirmFacts, y: FirmFacts) => x.payoutDays - y.payoutDays],
  split: ['Highest split', (x: FirmFacts, y: FirmFacts) => y.splitMax - x.splitMax],
} as const
export const firmsView = { q: '', market: '' as Market | '', sort: 'accounts' as keyof typeof SORTS }

export function firmGrid() {
  const mine = new Set(topMatches().map(m => m.account.firm))
  const { q, market, sort } = firmsView
  const list = FACTS.filter(f => f.firm.name.toLowerCase().includes(q.trim().toLowerCase()) && (!market || f.accounts.some(a => a.market === market)))
    .sort((x, y) => Number(mine.has(y.firm.id)) - Number(mine.has(x.firm.id)) || SORTS[sort][1](x, y))
  return `<p class="found" role="status">${list.length} ${list.length === 1 ? 'firm' : 'firms'}</p>` + (list.length
    ? `<ul class="cards">${list.map(f => firmCard(f, mine.has(f.firm.id))).join('')}</ul>`
    : `<div class="empty"><h3>No firm matches that</h3><p class="muted">Try another name or market.</p><button class="btn" data-firms-reset>Show all 31 firms</button></div>`)
}

export function firms() {
  return page('firms', `<main class="listing wrap">
    <div class="list-head"><div><h1 tabindex="-1">Firms</h1><p>31 prop firms, 142 accounts. Rules checked this week.</p></div></div>
    <div class="bar"><label class="search">${search}<span class="sr">Search firms</span><input type="search" id="firms-q" placeholder="Search firm" value="" autocomplete="off"></label>
      ${select('firms-market', 'Market', [['', 'Any market'], ...MARKETS.map(m => [m, m] as const)], firmsView.market)}
      ${select('firms-sort', 'Sort', Object.entries(SORTS).map(([k, [label]]) => [k, label] as const), firmsView.sort)}</div>
    <div id="firm-grid">${firmGrid()}</div></main>`)
}

/* ---------- One firm ---------- */

export const firmView = { id: '', market: '' as Market | '' }

function numbers(f: FirmFacts) {
  const place = (value: (x: FirmFacts) => number, low: boolean, words: [string, string]) => {
    const all = FACTS.map(value)
    const v = value(f)
    const beats = all.filter(x => (low ? x > v : x < v)).length
    const loses = all.filter(x => (low ? x < v : x > v)).length
    const lo = Math.min(...all)
    return { at: (v - lo) / (Math.max(...all) - lo), text: beats >= loses ? `${words[0]} ${beats} of 31 firms` : `${words[1]} ${loses} of 31 firms` }
  }
  const items: [string, string, { at: number; text: string }][] = [
    ['Accounts', String(f.accounts.length), place(x => x.accounts.length, false, ['More than', 'Fewer than'])],
    ['Lowest fee', money(f.from), place(x => x.from, true, ['Lower than', 'Higher than'])],
    ['Profit split', f.split, place(x => x.splitMax, false, ['Higher than', 'Lower than'])],
    ['First payout', `${f.payoutDays} days`, place(x => x.payoutDays, true, ['Faster than', 'Slower than'])],
  ]
  return `<dl class="keys keys-4">${items.map(([label, value, s]) => `<div><dt>${label}</dt><dd>${value}</dd>${scale(s.at)}<p>${s.text}</p></div>`).join('')}</dl>`
}

/** What the firm's accounts have in common, and where they differ. */
function houseRules(accounts: Account[]) {
  const n = accounts.length
  const count = (test: (a: Account) => boolean, yes: string, no: string) => {
    const k = accounts.filter(test).length
    return k === n ? yes : k === 0 ? no : `${k} of ${n} accounts`
  }
  const types = [...new Set(accounts.map(a => DRAWDOWN[a.drawdown]))]
  const t = terms(accounts[0])
  const rows: [string, string][] = [
    ['Drawdown', types.join(', ')],
    ['No consistency rule', count(a => !a.consistency, 'All accounts', 'None')],
    ['No daily loss limit', count(a => !terms(a).dailyLoss, 'All accounts', 'None')],
    ['News trading', count(a => a.allows.includes('news'), 'Allowed', 'Not allowed')],
    ['Trading bots', count(a => a.allows.includes('bots'), 'Allowed', 'Not allowed')],
    ['Copy trading', count(a => a.allows.includes('copy'), 'Allowed', 'Not allowed')],
    ['Overnight holding', count(a => a.holds.includes('overnight'), 'Allowed', 'Not allowed')],
    ['Activation fee', t.activation ? money(t.activation) : 'None'],
    ['Payouts', `Every ${t.every} days`],
    ['Minimum payout', money(t.minPayout)],
  ]
  return `<section class="side"><h2>House rules</h2><p class="muted">What holds across this firm's accounts.</p><dl class="house">${rows.map(([k, v]) => `<div class="cost"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>`
}

export function firmAccounts() {
  const { accounts } = factsById.get(firmView.id)!
  const top = new Set(topMatches().map(m => m.account.id))
  const list = accounts.filter(a => !firmView.market || a.market === firmView.market)
    .sort((x, y) => (myMatch(y)?.score ?? -1) - (myMatch(x)?.score ?? -1) || MARKETS.indexOf(x.market) - MARKETS.indexOf(y.market) || x.size - y.size)
  return list.map(a => accountRow(a, myMatch(a), top.has(a.id),
    `${drawdownText(a)} drawdown. ${a.consistency ? 'Consistency rule applies' : 'No consistency rule'}. True cost ${money(trueCost(a))}.`, true)).join('')
}

function fit(f: FirmFacts) {
  if (!state.done) return `<section class="side"><h2>Not sure which one?</h2><p class="muted">Three questions, and we mark the accounts that suit you.</p><a class="btn" href="#quiz-market">Take the quiz</a></section>`
  const best = f.accounts.map(a => ({ a, m: myMatch(a) })).filter(x => x.m).sort((x, y) => Number(y.m!.fits) - Number(x.m!.fits) || y.m!.score - x.m!.score)[0]
  if (!best) return `<section class="side"><h2>Nothing in your size</h2><p class="muted">This firm has no ${[state.answers.size && `${state.answers.size}K`, state.answers.market?.toLowerCase()].filter(Boolean).join(' ')} account.</p><a class="more-link" href="#matches">See my matches${chevron}</a></section>`
  return `<section class="side glow-card"><div class="between"><h2>Best here for you</h2><b class="big-pct">${best.m!.score}%</b></div>
    <p>${best.a.size}K ${best.a.plan}, ${feeText(best.a)}</p><p class="muted">${best.m!.reasons[0]}. ${best.m!.tradeoff}.</p>
    <a class="btn btn-main" href="#account-${best.a.id}">View account${arrow}</a></section>`
}

export function firmPage(firm: Firm) {
  if (firmView.id !== firm.id) Object.assign(firmView, { id: firm.id, market: '' })
  const f = factsById.get(firm.id)!
  const markets = MARKETS.filter(m => f.accounts.some(a => a.market === m))
  const sizes = SIZES.filter(s => f.accounts.some(a => a.size === s)).map(s => `$${s}K`)
  const similar = FACTS.filter(x => x !== f && markets.some(m => x.accounts.some(a => a.market === m)))
    .sort((x, y) => Math.abs(x.from - f.from) + Math.abs(x.payoutDays - f.payoutDays) * 8 - Math.abs(y.from - f.from) - Math.abs(y.payoutDays - f.payoutDays) * 8).slice(0, 3)
  return page('firms', `<main class="detail wrap">
    ${crumbs([['Firms', 'firms'], [firm.name]])}
    <div class="hero-row">${tile(firm, 72)}<div class="hero-text"><h1 tabindex="-1">${firm.name}</h1><p>${firm.place}, since ${firm.since}. ${markets.join(', ').replace(/, ([^,]*)$/, ' and $1')}. Rules checked this week.</p></div></div>
    ${numbers(f)}
    <div class="columns"><div>
      <div class="sub-head"><h2>Accounts</h2><span class="muted">${sizes.length > 1 ? `${sizes[0]} to ${sizes.at(-1)}` : sizes[0]}</span></div>
      ${markets.length > 1 ? `<div class="opts filter-chips" role="group" aria-label="Market">${['', ...markets].map(m => `<button class="chip" data-firm-market="${m}" aria-pressed="${firmView.market === m}">${m || 'All'}<span class="mono">${m ? f.accounts.filter(a => a.market === m).length : f.accounts.length}</span></button>`).join('')}</div>` : ''}
      <ul class="rows compact" id="firm-accounts">${firmAccounts()}</ul>
    </div><aside>${fit(f)}${houseRules(f.accounts)}
      <section class="side"><h2>Similar firms</h2><ul class="alt-list">${similar.map(x => `<li><a href="#firm-${x.firm.id}">${tile(x.firm, 40)}<span><strong>${x.firm.name}</strong><small>From ${money(x.from)}, payout in ${x.payoutDays} days</small></span>${chevron}</a></li>`).join('')}</ul></section>
    </aside></div></main>`)
}
