import { ACCOUNTS, firmById, type Account } from './data'
import { money } from './match'
import { COMPARED, SECTIONS, feeText, planText, type Rule } from './rules'
import { COMPARE_MAX, compared, myMatch, topMatches } from './state'
import { arrow, cross, figure, page, plus, shortName, svg, tile } from './ui'

const best = svg(20, '<path d="m5 10.5 3.5 3.500L15 6.5"/>', '#fd3')
export const compareView = { diff: false }

const same = (r: Rule, list: Account[]) => list.every(a => r.text(a) === r.text(list[0]))
/** Which accounts hold the best value in a row. Empty when they are all equal. */
function winners(r: Rule, list: Account[]): boolean[] {
  const values = list.map(r.value!)
  const top = Math.max(...values)
  return values.every(v => Math.abs(v - top) < 1e-9) ? list.map(() => false) : values.map(v => Math.abs(v - top) < 1e-9)
}

/** Labels keep the plan when one firm is compared with itself. */
const names = (list: Account[]) => list.map(a => (list.filter(b => b.firm === a.firm).length > 1 ? planText(a) : shortName(a)))

const COLORS = ['var(--accent)', '#fff', '#a8a29c']

function benchBlock(list: Account[], tone: number[]) {
  const scales: [string, string, (a: Account) => number, (n: number) => string][] = [
    ['Evaluation fee', 'per month or one-time', a => a.fee, money],
    ['Max drawdown', 'more is roomier', a => a.maxLoss, money],
    ['First payout', 'fewer is faster', a => a.payoutDays, n => `${n} days`],
  ]
  return `<section class="bench-card"><div class="rule-head"><h2>On the bench</h2><span>Where each account sits among all 142</span></div><div class="bench-grid">${scales.map(([label, hint, value, text]) => {
    const all = ACCOUNTS.map(value)
    const lo = Math.min(...all)
    const hi = Math.max(...all)
    const placed: { at: number; level: number }[] = []
    // Tags that would touch move up a level.
    const marks = list.map((a, i) => ({ a, i, at: ((value(a) - lo) / (hi - lo)) * 100 })).sort((x, y) => x.at - y.at).map(m => {
      let level = 0
      while (placed.some(p => p.level === level && Math.abs(p.at - m.at) < 24)) level++
      placed.push({ at: m.at, level })
      return `<i class="mk" style="left:${m.at}%;background:${COLORS[tone[m.i]]}"></i><span class="tag${tone[m.i] ? '' : ' lead'}" style="left:clamp(28px, ${m.at}%, calc(100% - 28px));bottom:${26 + level * 24}px">${text(value(m.a))}</span>`
    })
    return `<div><div class="between"><strong>${label}</strong><small>${hint}</small></div><div class="scale multi" style="margin-top:${12 + 24 * (1 + Math.max(...placed.map(p => p.level)))}px">${marks.join('')}</div><div class="ends-line mono muted"><span>${text(lo)}</span><span>${text(hi)}</span></div></div>`
  }).join('')}</div><ul class="legend">${list.map((a, i) => `<li><i style="background:${COLORS[tone[i]]}"></i>${shortName(a)} ${planText(a)}</li>`).join('')}</ul></section>`
}

export function compare() {
  const list = compared()
  const n = list.length
  if (!n) {
    const top = topMatches()
    return page('compare', `<main class="listing wrap"><div class="list-head"><div><h1 tabindex="-1">Compare accounts</h1><p>Account against account, rule by rule. Up to 3 at a time.</p></div></div>
      <div class="empty"><h3>Nothing to compare yet</h3><p class="muted">${top.length ? 'Start with your matches, or pick accounts in the catalog.' : 'Pick two or three accounts in the catalog.'}</p>
      <div class="empty-acts">${top.length ? `<button class="btn btn-main" data-compare-set="${top.map(m => m.account.id).join()}">Compare my top 3${arrow}</button>` : ''}<a class="btn ${top.length ? 'btn-l' : 'btn-main'}" href="#accounts">Browse accounts${top.length ? '' : arrow}</a></div></div></main>`)
  }
  const wins = list.map(() => 0)
  if (n > 1) COMPARED.forEach(r => winners(r, list).forEach((w, i) => w && wins[i]++))
  const lead = Math.max(...wins)
  const leaders = wins.filter(w => w === lead).length
  const first = wins.indexOf(lead)
  let next = 1
  const tone = list.map((_, i) => (i === first ? 0 : next++))
  const label = names(list)
  const equal = COMPARED.filter(r => same(r, list)).length

  const verdict = n === 1
    ? `<div class="verdict"><h2>Add another account</h2><p>You need at least two for a comparison.</p></div>`
    : `<div class="verdict"><div><h2>${leaders > 1 ? 'Too close to call' : `${label[first]} is ahead`}</h2><p>Best${n > 2 ? ' or tied' : ''} on ${lead} of ${COMPARED.length} rules</p></div>
      <ul>${[...list.keys()].sort((x, y) => wins[y] - wins[x]).map(i => `<li><span>${label[i]}</span><i><b style="width:${(wins[i] / COMPARED.length) * 100}%;background:${COLORS[tone[i]]}"></b></i><em>${wins[i]}</em></li>`).join('')}${n === 2 ? `<li><span>Same</span><i><b style="width:${(equal / COMPARED.length) * 100}%;background:#6b655f"></b></i><em>${equal}</em></li>` : ''}</ul></div>`

  const cards = list.map((a, i) => {
    const firm = firmById.get(a.firm)!
    const m = myMatch(a)
    const on = i === first && n > 1
    return `<div class="vs${on ? ' lead' : ''}"><div class="firm">${tile(firm, 48)}<div><h3><span class="full">${firm.name}</span><span class="short">${shortName(a)}</span></h3><p>${planText(a)}</p></div><button class="round show" data-remove="${a.id}" aria-label="Remove ${firm.name} ${planText(a)}">${cross}</button></div>
      <div class="between"><b>${m ? `${m.score}% match` : `${a.market}`}</b><span class="mono muted">${feeText(a)}</span></div>
      <a class="btn${on ? ' btn-main' : ''}" href="#account-${a.id}"><span>View<span class="full"> account</span></span>${on ? arrow : ''}</a></div>`
  }).join('')
  const slot = n === 1 ? `<a class="vs slot" href="#accounts">${plus}Add account</a>` : ''

  const table = SECTIONS.slice(0, 3).map(([s]) => {
    const rules = COMPARED.filter(r => r.section === s)
    const differ = rules.filter(r => !same(r, list)).length
    const shown = compareView.diff && n > 1 ? rules.filter(r => !same(r, list)) : rules
    if (!shown.length) return ''
    return `<section class="vs-card"><div class="rule-head"><h2>${s}</h2>${n > 1 ? `<span class="mono">${differ} ${differ === 1 ? 'difference' : 'differences'}</span>` : ''}</div>
      <table><caption class="sr">${s}</caption><thead class="sr"><tr><th>Rule</th>${list.map(a => `<th>${shortName(a)} ${planText(a)}</th>`).join('')}</tr></thead><tbody>${shown.map(r => {
        const w = winners(r, list)
        return `<tr><th scope="row">${r.label}</th>${list.map((a, i) => `<td class="${i === first && n > 1 ? 'lead ' : ''}${w[i] ? 'win ' : ''}${same(r, list) && n > 1 ? 'eq ' : ''}${figure(r.text(a))}">${w[i] ? best + '<span class="sr">Best: </span>' : ''}<span>${r.text(a)}</span></td>`).join('')}${n === 1 ? '<td class="void"></td>' : ''}</tr>`
      }).join('')}</tbody></table></section>`
  }).join('')

  return page('compare', `<main class="listing wrap" style="--n:${Math.max(2, n)}">
    <div class="list-head"><div><h1 tabindex="-1">Compare<span class="full"> accounts</span></h1><p>Account against account, rule by rule. Up to 3 at a time.</p></div>
      <div class="list-acts">${n > 1 ? `<label class="toggle"><span>Differences only</span><input type="checkbox" role="switch" id="diff"${compareView.diff ? ' checked' : ''}><i></i></label>` : ''}${n < COMPARE_MAX ? `<a class="btn btn-s btn-add" href="#accounts">${plus}Add account</a>` : '<span class="mono muted">3 of 3 added</span>'}</div></div>
    <div class="vs-top">${verdict}${cards}${slot}</div>
    ${benchBlock(list, tone)}${table}
    <p class="note-row">${n > 1 ? 'A check marks the best value in each row. ' : ''}Profit target, drawdown and position are judged relative to account size. Listed fees before promo codes.</p></main>`)
}
