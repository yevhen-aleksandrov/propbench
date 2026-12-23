import { ACCOUNTS, firmById, type Account } from './data'
import { money, rank, type Match } from './match'
import { RULES, SECTIONS, feeText, feeTotal, planText, terms, trueCost, type Rule } from './rules'
import { myMatch, state } from './state'
import { arrow, chevron, compareButton, con, crumbs, figure, page, pro, scale, svg, tile } from './ui'

const info = svg(20, '<circle cx="10" cy="10" r="7.25"/><path d="M10 9.5v4M10 6.6v.1"/>', 'currentColor', 1.5)
export const slug = (text: string) => text.toLowerCase().replace(/ /g, '-')

/** Where a value sits among accounts of the same size, with a plain-word caption. */
function standing(a: Account, value: (x: Account) => number, better: 'low' | 'high', words: [good: string, bad: string, middle: string]) {
  const all = ACCOUNTS.filter(x => x.size === a.size).map(value)
  const v = value(a)
  const lo = Math.min(...all)
  const hi = Math.max(...all)
  const share = (test: (x: number) => boolean) => Math.round((all.filter(test).length / all.length) * 100)
  const beats = share(x => (better === 'low' ? x > v : x < v))
  const loses = share(x => (better === 'low' ? x < v : x > v))
  const caption = beats >= 50 ? `${words[0]} ${beats}%` : loses >= 50 ? `${words[1]} ${loses}%` : words[2]
  return { at: hi === lo ? 0.5 : (v - lo) / (hi - lo), caption }
}

function numbers(a: Account) {
  const items: [string, string, ReturnType<typeof standing>][] = [
    ['Evaluation fee', feeText(a), standing(a, x => x.fee, 'low', ['Lower than', 'Higher than', 'Mid-range fee'])],
    ['Profit target', money(a.target), standing(a, x => x.target, 'low', ['Easier than', 'Harder than', 'Typical target'])],
    ['Max drawdown', money(a.maxLoss), standing(a, x => x.maxLoss, 'high', ['Roomier than', 'Tighter than', 'Typical room'])],
    ['Profit split', `${a.split}%`, standing(a, x => x.split, 'high', ['Higher than', 'Lower than', 'Typical split'])],
    ['First payout', `${a.payoutDays} days`, standing(a, x => x.payoutDays, 'low', ['Faster than', 'Slower than', 'Typical speed'])],
  ]
  return `<dl class="keys">${items.map(([label, value, s]) => `<div><dt>${label}</dt><dd>${value}</dd>${scale(s.at)}<p>${s.caption}</p></div>`).join('')}</dl>
    <p class="keys-note">Compared with every ${a.size}K account on the bench.</p>`
}

function ruleRow(r: Rule, a: Account, i: number) {
  const mine = state.done && r.priority && state.answers.priorities.includes(r.priority)
  return `<div class="rule-row"><dt><span>${r.label}</span><button class="info" aria-label="What is ${r.label.toLowerCase()}?" aria-describedby="tip-${i}">${info}</button><span class="tip" role="tooltip" id="tip-${i}">${r.help}</span>${mine ? '<span class="fits">Your priority</span>' : ''}</dt><dd class="${figure(r.text(a))}">${r.text(a)}</dd></div>`
}

function fitCard(a: Account, match: Match | null) {
  if (!state.done) {
    return `<section class="side"><h2>Does it fit you?</h2><p class="muted">Answer three questions to see how this account matches the way you trade.</p><a class="btn" href="#quiz-market">Take the quiz</a></section>`
  }
  const q = state.answers
  if (!match) {
    return `<section class="side"><h2>Outside your answers</h2><p class="muted">You asked for ${q.size ? `a ${q.size}K` : 'any size'} ${q.market ? q.market.toLowerCase() : ''} account. This one is ${a.size}K ${a.market.toLowerCase()}.</p><a class="more-link" href="#matches">See my matches${chevron}</a></section>`
  }
  return `<section class="side glow-card"><div class="between"><h2>Fit with your answers</h2><b class="big-pct">${match.score}%</b></div>
    <ul>${match.reasons.map(r => `<li>${pro}${r}</li>`).join('')}<li class="con">${con}${match.tradeoff}</li></ul>
    <a class="more-link" href="#quiz-market">Edit my answers${chevron}</a></section>`
}

/** Same market and size, other firms: by match after the quiz, by true cost before it. */
export function alternatives(a: Account): Account[] {
  const pool = ACCOUNTS.filter(x => x.market === a.market && x.size === a.size && x.firm !== a.firm)
  const order = state.done && myMatch(a) ? new Map(rank(state.answers).matches.map((m, i) => [m.account.id, i])) : null
  const seen = new Set<string>()
  return pool.sort((x, y) => (order ? order.get(x.id)! - order.get(y.id)! : trueCost(x) - trueCost(y)))
    .filter(x => !seen.has(x.firm) && seen.add(x.firm)).slice(0, 3)
}

export function account(a: Account) {
  const firm = firmById.get(a.firm)!
  const match = myMatch(a)
  const t = terms(a)
  const others = alternatives(a)
  const line = (label: string, value: string, cls = '') => `<div class="cost ${cls}"><dt>${label}</dt><dd>${value}</dd></div>`
  return page('accounts', `<main class="detail wrap">
    ${crumbs([['Accounts', 'accounts'], [firm.name, `firm-${firm.id}`], [planText(a)]])}
    <div class="hero-row"><a href="#firm-${firm.id}" aria-label="${firm.name}">${tile(firm, 72)}</a>
      <div class="hero-text"><div class="name-line"><h1 tabindex="-1">${planText(a)}</h1>${match ? `<span class="pill pill-l">${match.score}% match</span>` : ''}</div>
      <p><a class="under" href="#firm-${firm.id}">${firm.name}</a>, ${a.market.toLowerCase()} evaluation account. Rules checked ${t.checked === 1 ? 'yesterday' : `${t.checked} days ago`}.</p></div>
      ${compareButton(a, 'wide')}</div>
    ${numbers(a)}
    <div class="columns"><div class="rules">
      <div class="tabs tabs-s" role="group" aria-label="Jump to rules">${SECTIONS.map(([s], i) => `<button data-scroll="${slug(s)}"${i ? '' : ' aria-current="true"'}>${s}</button>`).join('')}</div>
      ${SECTIONS.map(([s, note]) => `<section class="rule-card" id="sec-${slug(s)}"><div class="rule-head"><h2>${s}</h2><span>${note}</span></div><dl>${RULES.map((r, i) => (r.section === s ? ruleRow(r, a, i) : '')).join('')}</dl></section>`).join('')}
    </div><aside>
      <section class="side cost-card"><h2>True cost to funding</h2><b class="cost-sum">${money(trueCost(a))}</b>
        <dl>${line(a.monthly ? 'Evaluation fee, 2 months typical' : 'Evaluation fee, paid once', money(feeTotal(a)))}${line('Activation fee', money(t.activation))}${line('Reset, only if you breach', a.resetFee ? money(a.resetFee) : 'Free, once', 'muted')}</dl>
        <button class="btn btn-main" data-compare-set="${[a, ...others.slice(0, 2)].map(x => x.id).join()}">Compare with similar${arrow}</button>
        <p class="note">Listed fees before promo codes.</p></section>
      ${fitCard(a, match)}
      <section class="side"><h2>Close alternatives</h2><ul class="alt-list">${others.map(x => {
        const f = firmById.get(x.firm)!
        const m = myMatch(x)
        return `<li><a href="#account-${x.id}">${tile(f, 40)}<span><strong>${f.name}</strong><small>${planText(x)}, ${m ? `${m.score}% match` : feeText(x)}</small></span></a>${compareButton(x, 'icon')}</li>`
      }).join('')}</ul></section>
    </aside></div></main>`)
}
