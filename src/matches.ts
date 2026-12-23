import { firmById } from './data'
import { FEE_MAX, money, rank } from './match'
import { HOLDS, NEEDS, PRIORITIES } from './quiz'
import { feeText, planText } from './rules'
import { state } from './state'
import { arrow, compareButton, con, drawdownText, page, pro, stat, tile } from './ui'

function answerChips() {
  const q = state.answers
  const label = <T extends string>(list: readonly (readonly [T, string, ...string[]])[], v: T | null) => list.find(([id]) => id === v)?.[1]
  return [
    q.market, q.size && `<span class="mono">$${q.size}K</span>`, q.fee !== null && (q.fee >= FEE_MAX ? 'Any fee' : `Fee up to $${q.fee}`),
    label(HOLDS, q.hold), ...q.needs.map(n => label(NEEDS, n)), ...q.priorities.map(p => PRIORITIES.find(([id]) => id === p)![3]),
  ].filter(Boolean).map(t => `<li>${t}</li>`).join('')
}

export function results() {
  const { matches, fits } = rank(state.answers)
  const [best, ...alts] = matches.slice(0, 3)
  const a = best.account
  const firm = firmById.get(a.firm)!
  const n = state.answers.priorities.length
  const ranked = n < 2 ? 'top priority' : n === 2 ? 'two priorities' : 'three priorities'
  const verb = fits === 1 ? 'account fits' : 'accounts fit'
  const lead = !fits ? `No account passes every answer. These three come closest.`
    : fits < 3 ? `${fits} of 142 ${verb} all your answers. We added the closest ${fits === 2 ? 'one' : 'two'} after ${fits === 1 ? 'it' : 'them'}.`
    : `${fits} of 142 ${verb} all your answers<span class="full">, ranked by your ${ranked}</span>.`
  const rest = fits - 3

  return page('matches', `<div class="top-glow"></div><main class="results wrap">
    <div class="res-head"><div><h1 tabindex="-1">Your top matches</h1><p>${lead}</p></div><button class="btn btn-s" data-retake>Retake quiz</button></div>
    <div class="answers"><span class="lab">Your answers</span><ul>${answerChips()}</ul><a class="edit" href="#quiz-market">Edit</a></div>
    <section class="best">
      <div class="ident"><span class="badge">${best.fits ? 'Best match' : 'Closest match'}</span>
        <div class="firm" style="--s:56px">${tile(firm)}<div><h2>${firm.name}</h2><p>${planText(a)} account</p></div></div>
        <div class="score"><b>${best.score}%</b><span>match<span class="full"> with your answers</span></span></div>
        <div><div class="scale move" style="--v:${best.score}%"></div><div class="ends-line"><span class="mono muted">0%</span><span>Top 3 of 142</span></div></div>
      </div>
      <div class="why"><h3>Why it fits you</h3><ul>${best.reasons.map(r => `<li>${pro}${r}</li>`).join('')}<li class="con">${con}${best.tradeoff}</li></ul></div>
      <div class="nums"><dl class="stats">${stat('Eval fee', feeText(a))}${stat('Profit target', money(a.target))}${stat('Max drawdown', drawdownText(a))}${stat('Profit split', a.split + '%')}</dl>
        <div class="acts"><a class="btn btn-main" href="#account-${a.id}">View account${arrow}</a><button class="btn btn-l" data-compare-set="${matches.slice(0, 2).map(m => m.account.id).join()}">Compare top 2</button></div></div>
    </section>
    <h2 class="also">${alts.every(m => m.fits) ? 'Also a strong fit' : 'Also close'}</h2>
    <div class="alts">${alts.map((m, i) => {
      const f = firmById.get(m.account.firm)!
      return `<section class="alt"><div class="firm"><span class="mono no">${i + 2}</span>${tile(f)}<div class="who"><h3>${f.name}</h3><p>${planText(m.account)}<span class="full"> account</span></p></div><div class="pct"><b>${m.score}%</b><span> match</span></div></div>
        <dl class="stats">${stat('Eval fee', feeText(m.account))}${stat('Max drawdown', drawdownText(m.account))}${stat('Profit split', m.account.split + '%')}</dl>
        <p class="but con">${con}${m.tradeoff}</p>
        <div class="acts"><a class="btn btn-white" href="#account-${m.account.id}"><span>View<span class="full"> account</span></span></a>${compareButton(m.account, 'wide')}</div></section>`
    }).join('')}</div>
    ${rest > 0 ? `<div class="more"><span>${rest} more ${rest === 1 ? 'account fits' : 'accounts fit'} your answers</span><button class="btn" data-fits>See all ${fits} in the catalog</button></div>` : ''}
  </main>`)
}
