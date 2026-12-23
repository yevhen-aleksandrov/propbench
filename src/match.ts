import { ACCOUNTS, type Account, type Hold, type Market, type Need, type Size } from './data'

export type Priority = 'payout' | 'eod' | 'onetime' | 'consistency' | 'split' | 'resets'
export type Frequency = 'low' | 'mid' | 'daily'

export interface Answers {
  market: Market | null
  size: Size | null
  /** 300 means "no limit"; null means the step was skipped. */
  fee: number | null
  hold: Hold | null
  needs: Need[]
  freq: Frequency | null
  /** In the order they were picked: the first one weighs most. */
  priorities: Priority[]
}

export interface Match {
  account: Account
  score: number
  fits: boolean
  reasons: string[]
  tradeoff: string
}

export const FEE_MAX = 300
export const money = (n: number) => '$' + n.toLocaleString('en-US')

const WEIGHTS = [14, 10, 8]
const MISS = 12
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const upper = (s: string) => s[0].toUpperCase() + s.slice(1)
const NEED_LABEL: Record<Need, string> = { news: 'news trading', micro: 'micros', bots: 'trading bots', copy: 'copy trading' }

/** How well an account serves one priority, from 0 to 1. */
const serves: Record<Priority, (a: Account) => number> = {
  payout: a => clamp(1 - (a.payoutDays - 5) * 0.1),
  eod: a => (a.drawdown === 'intraday' ? 0 : 1),
  onetime: a => (a.monthly ? 0 : 1),
  consistency: a => (a.consistency ? 0 : 1),
  split: a => clamp((a.split - 70) / 20),
  resets: a => clamp(1 - (a.resetFee - 50) / 100),
}

const praise: Record<Priority, (a: Account) => string> = {
  payout: a => `First payout after ${a.payoutDays} winning days`,
  eod: a => (a.drawdown === 'static' ? `Static drawdown of ${money(a.maxLoss)}, never trails` : `End-of-day drawdown of ${money(a.maxLoss)}`),
  onetime: () => 'One-time fee, no subscription',
  consistency: () => 'No consistency rule once funded',
  split: a => `You keep ${a.split}% of profits`,
  resets: a => (a.resetFee ? `A reset costs ${money(a.resetFee)}` : 'Your first reset is free'),
}

const caveat: Record<Priority, (a: Account) => string> = {
  payout: a => `First payout takes ${a.payoutDays} trading days`,
  eod: () => 'Drawdown trails during the trading day',
  onetime: () => 'Monthly fee, not a one-time payment',
  consistency: () => 'A consistency rule applies to payouts',
  split: a => `Profit split is ${a.split}%`,
  resets: a => `A reset costs ${money(a.resetFee)}`,
}

const isGood = (p: Priority, a: Account) => serves[p](a) >= 0.75

function misses(a: Account, q: Answers): string[] {
  const out: string[] = []
  if (q.fee !== null && q.fee < FEE_MAX && a.fee > q.fee) out.push(`Fee is ${money(a.fee)}, above your ${money(q.fee)} limit`)
  if (q.hold && !a.holds.includes(q.hold)) out.push(q.hold === 'swing' ? 'Multi-day holding is not allowed' : 'Positions close before the session ends')
  for (const n of q.needs) if (!a.allows.includes(n)) out.push(`${upper(NEED_LABEL[n])} not allowed`)
  return out
}

function evaluate(a: Account, q: Answers): Match {
  const missed = misses(a, q)
  let score = 100 - a.friction - missed.length * MISS
  q.priorities.forEach((p, i) => (score -= WEIGHTS[i] * (1 - serves[p](a))))
  score -= Math.max(0, a.target / (a.size * 1000) - 0.06) * 400
  // Payouts count winning days, so they arrive later for people who trade less often.
  score -= (a.payoutDays / 20) * (q.freq === 'low' ? 10 : q.freq === 'mid' ? 4 : 0)

  const reasons = q.priorities.filter(p => isGood(p, a)).map(p => praise[p](a))
  const allowed = q.needs.filter(n => a.allows.includes(n)).map(n => NEED_LABEL[n])
  if (allowed.length) reasons.push(upper(allowed.length > 1 ? `${allowed.slice(0, -1).join(', ')} and ${allowed.at(-1)}` : allowed[0]) + ' allowed')
  if ((q.hold === 'overnight' || q.hold === 'swing') && a.holds.includes(q.hold)) reasons.push(q.hold === 'swing' ? 'Hold positions for days or weeks' : 'Overnight holding allowed')
  const extra: Priority[] = ['consistency', 'payout', 'eod', 'split', 'onetime']
  for (const p of extra) if (reasons.length < 3 && !q.priorities.includes(p) && isGood(p, a)) reasons.push(praise[p](a))

  if (!reasons.length) reasons.push(`${a.size}K ${a.market.toLowerCase()} account, as you asked`)

  const unmet = q.priorities.find(p => !isGood(p, a))
  const tradeoff = missed[0] ?? a.tradeoff ?? (unmet && caveat[unmet](a)) ?? (a.monthly ? caveat.onetime(a) : `Profit target of ${money(a.target)} to pass`)
  return { account: a, score: Math.round(Math.min(98, Math.max(30, score))), fits: !missed.length, reasons: reasons.slice(0, 4), tradeoff }
}

const inScope = (a: Account, q: Answers) => (!q.market || a.market === q.market) && (!q.size || a.size === q.size)

export const matchOf = (a: Account, q: Answers): Match | null => (inScope(a, q) ? evaluate(a, q) : null)

/** Accounts that pass every answer come first; the closest misses follow. */
export function rank(q: Answers): { matches: Match[]; fits: number } {
  const matches = ACCOUNTS
    .filter(a => inScope(a, q))
    .map(a => evaluate(a, q))
    .sort((x, y) => Number(y.fits) - Number(x.fits) || y.score - x.score || x.account.fee - y.account.fee)
  return { matches, fits: matches.filter(m => m.fits).length }
}
