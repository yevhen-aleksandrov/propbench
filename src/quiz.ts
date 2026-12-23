import { MARKETS, SIZES, type Hold, type Need } from './data'
import { FEE_MAX, type Answers, type Frequency, type Priority } from './match'
import { isCalm } from './motion'
import { save, state } from './state'
import { arrow, cross, logo, smallCheck, warn } from './ui'

export const STEPS = [
  { route: 'quiz-market', label: 'Market & size' },
  { route: 'quiz-style', label: 'Trading style' },
  { route: 'quiz-priorities', label: 'Priorities' },
] as const

export const HOLDS: [Hold, string, string][] = [['scalping', 'Scalping', 'Seconds to minutes'], ['intraday', 'Intraday', 'Flat by the close'], ['overnight', 'Overnight', 'Hold past the close'], ['swing', 'Swing', 'Days to weeks']]
export const NEEDS: [Need, string][] = [['news', 'News trading'], ['micro', 'Micro contracts'], ['bots', 'Trading bots'], ['copy', 'Copy trading']]
const FREQS: [Frequency, string][] = [['low', '1 to 2 days a week'], ['mid', '3 to 4 days a week'], ['daily', 'Every trading day']]
export const PRIORITIES: [Priority, string, string, string][] = [
  ['payout', 'Fast first payout', 'Withdraw within days, not weeks', 'Fast payout'],
  ['eod', 'End-of-day drawdown', 'No intraday trailing stop-outs', 'EOD drawdown'],
  ['onetime', 'One-time fee', 'No monthly subscription', 'One-time fee'],
  ['consistency', 'No consistency rule', 'One big day cannot void a payout', 'No consistency rule'],
  ['split', 'High profit split', 'Keep 90% or more', 'High split'],
  ['resets', 'Cheap resets', 'Low cost to restart after a breach', 'Cheap resets'],
]
const SIZE_NOTE = { 25: 'Lowest entry fee', 50: 'Most chosen', 100: 'Room to scale', 150: 'Max buying power' }

const input = (type: 'radio' | 'checkbox', name: string, value: string | number, on: boolean) => `<input type="${type}" name="${name}" value="${value}" id="${name}-${value}"${on ? ' checked' : ''}>`
const chips = (type: 'radio' | 'checkbox', name: string, items: (readonly [string, string])[], on: (v: string) => boolean, cls = '') =>
  `<div class="opts ${cls}">${items.map(([v, label]) => `<label class="opt chip">${input(type, name, v, on(v))}${label}</label>`).join('')}</div>`
/** `error` is what the block says when it is left empty; blocks without it are optional. */
const question = (id: string, title: string, body: string, side = '', error = '') =>
  `<fieldset class="q" id="q-${id}"${error ? ` aria-describedby="err-${id}"` : ''}><legend class="sr">${title}</legend>
    <div class="q-head"><span aria-hidden="true">${title}</span>${side}</div>${body}
    ${error ? `<p class="q-error" id="err-${id}" hidden>${warn}${error}</p>` : ''}</fieldset>`
const feeLabel = (fee: number) => (fee >= FEE_MAX ? 'Any fee' : `Up to $${fee}`)

function quizBody(step: number): [title: string, short: string, lead: string, shortLead: string, body: string] {
  const q = state.answers
  if (step === 0) {
    const fee = q.fee ?? 150
    return ['What do you trade, and how big should the account be?', 'What do you trade, and how big?',
      'Account size sets the fee, the profit target and how much room you get before a breach.', 'Account size sets the fee and your drawdown room.',
      question('market', 'Market', chips('radio', 'market', MARKETS.map(m => [m, m] as const), v => q.market === v, 'even'), '', 'Choose the market you trade') +
      question('size', 'Account size', `<div class="tiles">${SIZES.map(s => `<label class="opt choice">${input('radio', 'size', s, q.size === s)}<span class="num">$${s}K</span><small>${SIZE_NOTE[s]}</small></label>`).join('')}</div>`, '', 'Choose an account size') +
      question('fee', 'Evaluation fee you are OK with', `<div class="slider" style="--p:${(fee - 50) / 250}"><output for="fee">${feeLabel(fee)}</output><input type="range" id="fee" name="fee" min="50" max="${FEE_MAX}" step="10" value="${fee}" aria-label="Highest evaluation fee" aria-valuetext="${feeLabel(fee)}"><div class="ends mono"><span>$50</span><span>$300+</span></div></div>`)]
  }
  if (step === 1) {
    return ['How do you trade day to day?', 'How do you trade day to day?', 'Holding and news rules are where most funded accounts get lost.', 'Holding and news rules are where most funded accounts get lost.',
      question('hold', 'How long do you hold a position?', `<div class="tiles">${HOLDS.map(([v, label, note]) => `<label class="opt choice">${input('radio', 'hold', v, q.hold === v)}<span>${label}</span><small>${note}</small></label>`).join('')}</div>`, '', 'Choose how long you hold a position') +
      question('needs', 'What do you need to be allowed?', chips('checkbox', 'needs', NEEDS, v => q.needs.includes(v as Need)), '<span>Optional, pick any</span>') +
      question('freq', 'How often do you trade?', chips('radio', 'freq', FREQS, v => q.freq === v), '', 'Choose how often you trade')]
  }
  return ['What matters most once funded?', 'What matters most once funded?', 'Your priorities decide how we rank the accounts that fit. Pick up to three, in order.', 'They decide how we rank the accounts that fit. Pick up to three, in order.',
    question('priorities', 'Your priorities', `<div class="prios">${PRIORITIES.map(([v, title, note]) => `<label class="opt prio"><span><strong>${title}</strong><small>${note}</small></span>${input('checkbox', 'priorities', v, q.priorities.includes(v))}<b aria-hidden="true"></b></label>`).join('')}</div>`, '<span class="mono" id="picked"></span>', 'Pick at least one priority, so we know how to rank your matches')]
}

export function quiz(step: number) {
  const [title, short, lead, shortLead, body] = quizBody(step)
  const back = step ? `<a class="btn btn-l" href="#${STEPS[step - 1].route}">Back</a>` : '<button type="button" class="link" data-skip><span class="full">Not sure yet, skip</span><span class="short">Skip</span></button>'
  return `<div class="page ticked is-quiz"><header class="head quiz"><div class="wrap">${logo}
      <nav class="steps" aria-label="Quiz steps">${STEPS.map((s, i) => `<button data-go="${s.route}"${i === step ? ' aria-current="step"' : ''}${i < step ? ' class="past"' : ''}><b>${i < step ? smallCheck : i + 1}</b>${s.label}</button>`).join('')}</nav>
      <button class="btn btn-s" data-exit>Save &amp; exit</button><button class="round" data-exit aria-label="Save and exit">${cross}</button>
    </div></header><div class="rule"></div>
    <main class="quiz-main"><form novalidate>
      <div class="progress" aria-hidden="true"><div class="between"><strong>${STEPS[step].label}</strong><span class="muted">Step ${step + 1} of 3</span></div><div class="segs">${STEPS.map((_, i) => `<i${i <= step ? ' class="on"' : ''}></i>`).join('')}</div></div>
      <h1 tabindex="-1"><span class="full">${title}</span><span class="short">${short}</span></h1>
      <p class="lead"><span class="full">${lead}</span><span class="short">${shortLead}</span></p>
      ${body}
      <div class="quiz-acts"><p class="quiz-error" id="quiz-error" role="alert"></p>${back}<button class="btn btn-main" type="submit">${step === 2 ? '<span><span class="full">Show my matches</span><span class="short">Show matches</span></span>' : 'Continue'}${arrow}</button></div>
    </form></main></div>`
}

/** Order numbers on the priority cards, and the limit of three. */
export function paintPriorities() {
  const picked = state.answers.priorities
  document.querySelectorAll<HTMLInputElement>('[name=priorities]').forEach(el => {
    const at = picked.indexOf(el.value as Priority)
    el.nextElementSibling!.textContent = at < 0 ? '' : String(at + 1)
    el.disabled = at < 0 && picked.length === 3
  })
  const out = document.getElementById('picked')
  if (out) out.textContent = `${picked.length} of 3 picked`
}

export function onAnswer(el: HTMLInputElement, step: number) {
  const q = state.answers
  const v = el.value
  if (el.name === 'market') q.market = v as Answers['market']
  if (el.name === 'size') q.size = Number(v) as Answers['size']
  if (el.name === 'hold') q.hold = v as Hold
  if (el.name === 'freq') q.freq = v as Frequency
  if (el.name === 'needs') q.needs = NEEDS.map(([n]) => n).filter(n => (n === v ? el.checked : q.needs.includes(n)))
  if (el.name === 'priorities') {
    q.priorities = el.checked ? [...q.priorities, v as Priority] : q.priorities.filter(p => p !== v)
    paintPriorities()
  }
  if (el.name === 'fee') {
    q.fee = Number(v)
    const slider = el.parentElement!
    slider.style.setProperty('--p', String((q.fee - 50) / 250))
    slider.querySelector('output')!.textContent = feeLabel(q.fee)
    el.setAttribute('aria-valuetext', feeLabel(q.fee))
  }
  save()
  paintProgress(step)
}

const REQUIRED: [id: string, name: string, empty: () => boolean][][] = [
  [['market', 'market', () => !state.answers.market], ['size', 'account size', () => !state.answers.size]],
  [['hold', 'holding time', () => !state.answers.hold], ['freq', 'trading days', () => !state.answers.freq]],
  [['priorities', 'at least one priority', () => !state.answers.priorities.length]],
]
const missing = (step: number) => REQUIRED[step].filter(([, , empty]) => empty())
const list = (names: string[]) => names.join(' and ')

/** The main button lights up once the step is complete; errors leave as soon as they are fixed. */
export function paintProgress(step: number) {
  const left = missing(step).map(([id]) => id)
  document.querySelector('.quiz-acts .btn-main')!.classList.toggle('waiting', left.length > 0)
  document.querySelectorAll<HTMLElement>('.q.missing').forEach(el => { if (!left.includes(el.id.slice(2))) markBlock(el, false) })
  const summary = document.getElementById('quiz-error')!
  if (summary.textContent) showSummary(step)
}
function markBlock(el: HTMLElement, on: boolean) {
  el.classList.toggle('missing', on)
  el.querySelector<HTMLElement>('.q-error')!.hidden = !on
  el.querySelectorAll('input').forEach(i => (on ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid')))
}
function showSummary(step: number) {
  const names = missing(step).map(([, name]) => name)
  document.getElementById('quiz-error')!.innerHTML = names.length ? `${warn}<span>Still missing: ${list(names)}</span>` : ''
}

/** Checks the step. If something is empty, shows where and returns false. */
export function complete(step: number): boolean {
  const left = missing(step)
  if (!left.length) return true
  document.querySelectorAll<HTMLElement>('.q.missing').forEach(el => markBlock(el, false))
  const blocks = left.map(([id]) => document.getElementById(`q-${id}`)!)
  void blocks[0].offsetWidth // Replays the error animation when the button is pressed again.
  blocks.forEach(el => markBlock(el, true))
  showSummary(step)
  blocks[0].scrollIntoView({ block: 'center', behavior: isCalm() ? 'auto' : 'smooth' })
  blocks[0].querySelector('input')!.focus({ preventScroll: true })
  return false
}
