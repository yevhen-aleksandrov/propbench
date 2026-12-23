import { FIRMS, accountsOf, type Account, type Firm } from './data'
import { money, type Priority } from './match'

/** Small print that the quiz does not ask about. Mostly set per firm, as real firms do. */
interface Terms {
  dailyLoss: number | null
  minDays: number
  activation: number
  contracts: number
  scaling: boolean
  inactivity: number
  /** Days between payouts. */
  every: number
  minPayout: number
  liveAfter: number
  checked: number
}

const FIRM_TERMS: Record<string, Partial<Terms>> = {
  ostrand: { activation: 0, minDays: 2, inactivity: 7, every: 5, minPayout: 250, scaling: true, liveAfter: 5, checked: 3 },
  kestrel: { activation: 130, minDays: 5, inactivity: 14, every: 14, minPayout: 500, scaling: true, liveAfter: 6 },
  brightmere: { activation: 0, minDays: 3, inactivity: 30, every: 14, minPayout: 100, scaling: false, liveAfter: 4 },
  velmor: { activation: 79 }, northfold: { activation: 50 }, tessera: { activation: 85 }, alder: { activation: 0 }, quillon: { activation: 0 },
}
const ACCOUNT_TERMS: Record<string, Partial<Terms>> = {
  'ostrand-core-50': { dailyLoss: null, contracts: 5 }, 'kestrel-flex-50': { dailyLoss: 1100, contracts: 4 },
  'brightmere-static-50': { dailyLoss: 1000, contracts: 3 }, 'velmor-rapid-50': { dailyLoss: null }, 'northfold-launch-50': { dailyLoss: 1250 },
  'tessera-direct-50': { dailyLoss: null }, 'alder-pro-50': { dailyLoss: 1200 }, 'quillon-one-50': { dailyLoss: null }, 'ostrand-core-plus-50': { dailyLoss: 1100 },
}

function hash(text: string) {
  let h = 7
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}

const cache = new Map<string, Terms>()
export function terms(a: Account): Terms {
  const known = cache.get(a.id)
  if (known) return known
  const f = hash(a.firm)
  const own = hash(a.id)
  const made: Terms = {
    dailyLoss: own % 5 < 2 ? null : a.size * [20, 22, 25][own % 3],
    minDays: f % 6, activation: [0, 49, 99, 0, 129][f % 5],
    contracts: { 25: 3, 50: 5, 100: 10, 150: 15 }[a.size],
    scaling: f % 3 > 0, inactivity: [7, 14, 30][f % 3], every: [7, 14, 30][(f >>> 3) % 3],
    minPayout: [100, 250, 500][(f >>> 2) % 3], liveAfter: 3 + (f % 4), checked: 1 + (f % 6),
    ...FIRM_TERMS[a.firm], ...ACCOUNT_TERMS[a.id],
  }
  cache.set(a.id, made)
  return made
}

/** Two months is the typical time to pass, so a monthly fee counts twice. */
export const feeTotal = (a: Account) => a.fee * (a.monthly ? 2 : 1)
export const trueCost = (a: Account) => feeTotal(a) + terms(a).activation
export const feeText = (a: Account) => `${money(a.fee)} ${a.monthly ? '/ mo' : 'once'}`
export const DRAWDOWN = { eod: 'EOD trailing', static: 'Static', intraday: 'Intraday trailing' }
export const planText = (a: Account) => `${a.size}K ${a.plan}`
const dayKind = (a: Account) => (a.payoutDays <= 7 ? 'winning' : 'trading')

function position(a: Account) {
  const n = terms(a).contracts
  if (a.market === 'Futures') return `${n} minis or ${n * 10} micros`
  if (a.market === 'Forex') return `${n} lots`
  return a.market === 'Crypto' ? '1:5 leverage' : `$${a.size * 4}K buying power`
}

export type Section = 'Evaluation' | 'Funded account' | 'Payouts' | 'Going live'
export const SECTIONS: [Section, string][] = [
  ['Evaluation', 'What you must do to pass'], ['Funded account', 'Rules after you pass'],
  ['Payouts', 'How and when you get paid'], ['Going live', 'Moving from simulated to live capital'],
]

export interface Rule {
  label: string
  section: Section
  help: string
  text: (a: Account) => string
  /** Higher is better for the trader. Rules without it are not compared. */
  value?: (a: Account) => number
  priority?: Priority
}

export const RULES: Rule[] = [
  { section: 'Evaluation', label: 'Evaluation fee', priority: 'onetime', text: feeText, value: a => -feeTotal(a), help: 'What you pay to take the test. A monthly fee repeats until you pass or cancel.' },
  { section: 'Evaluation', label: 'Profit target', text: a => money(a.target), value: a => -a.target / a.size, help: 'Profit you need to reach to pass the evaluation.' },
  { section: 'Evaluation', label: 'Max drawdown', text: a => money(a.maxLoss), value: a => a.maxLoss / a.size, help: 'How far the balance can fall before the account closes.' },
  { section: 'Evaluation', label: 'Drawdown type', priority: 'eod', text: a => DRAWDOWN[a.drawdown], value: a => ({ static: 2, eod: 1, intraday: 0 })[a.drawdown], help: 'Static never moves. EOD trails your closing balance. Intraday trails open profit, so it is the strictest.' },
  { section: 'Evaluation', label: 'Daily loss limit', text: a => { const d = terms(a).dailyLoss; return d ? money(d) : 'None' }, value: a => (terms(a).dailyLoss ?? 1e6) / a.size, help: 'The most you can lose in one day before trading stops.' },
  { section: 'Evaluation', label: 'Consistency rule', priority: 'consistency', text: a => (a.consistency ? '50% from one day' : 'None'), value: a => (a.consistency ? 0 : 1), help: 'Caps how much of your total profit can come from a single day. None means one big day will not block your payout.' },
  { section: 'Evaluation', label: 'Minimum trading days', text: a => { const d = terms(a).minDays; return d ? `${d} ${d === 1 ? 'day' : 'days'}` : 'None' }, value: a => -terms(a).minDays, help: 'Days you must trade before you can pass, even if you hit the target sooner.' },
  { section: 'Evaluation', label: 'News trading', text: a => (a.allows.includes('news') ? 'Allowed' : 'Not allowed'), value: a => Number(a.allows.includes('news')), help: 'Whether you can hold or open trades around major economic releases.' },
  { section: 'Evaluation', label: 'Reset fee', priority: 'resets', text: a => (a.resetFee ? money(a.resetFee) : 'Free, once'), value: a => -a.resetFee, help: 'Cost to start again after you break a rule.' },
  { section: 'Funded account', label: 'Activation fee', text: a => { const f = terms(a).activation; return f ? money(f) : 'None' }, value: a => -terms(a).activation, help: 'A one-time charge to open the funded account once you pass.' },
  { section: 'Funded account', label: 'Max drawdown', text: a => `${money(a.maxLoss)} ${DRAWDOWN[a.drawdown]}`, help: 'The same limit carries over to the funded account.' },
  { section: 'Funded account', label: 'Max position', text: position, value: a => terms(a).contracts / a.size, help: 'The largest position you can hold at once.' },
  { section: 'Funded account', label: 'Scaling plan', text: a => (terms(a).scaling ? 'Yes' : 'No'), value: a => Number(terms(a).scaling), help: 'Whether the account size grows as you stay profitable.' },
  { section: 'Funded account', label: 'Inactivity rule', text: a => `${terms(a).inactivity} days`, value: a => terms(a).inactivity, help: 'How long you can go without a trade before the account closes.' },
  { section: 'Payouts', label: 'Profit split', priority: 'split', text: a => (a.firm === 'kestrel' ? '80%, then 90%' : `${a.split}%`), value: a => a.split, help: 'Your share of the profit. Some firms raise it after the first payouts.' },
  { section: 'Payouts', label: 'First payout', priority: 'payout', text: a => `After ${a.payoutDays} ${dayKind(a)} days`, value: a => -a.payoutDays, help: 'How soon you can withdraw for the first time after you are funded.' },
  { section: 'Payouts', label: 'Payout frequency', text: a => `Every ${terms(a).every} ${terms(a).every < 7 ? 'winning days' : 'days'}`, value: a => -terms(a).every, help: 'How often you can withdraw after the first payout.' },
  { section: 'Payouts', label: 'Minimum payout', text: a => money(terms(a).minPayout), value: a => -terms(a).minPayout, help: 'The smallest amount you can withdraw.' },
  { section: 'Going live', label: 'Move to live', text: a => `After ${terms(a).liveAfter} payouts`, help: 'When the firm can move you from simulated to live capital.' },
  { section: 'Going live', label: 'Live profit split', text: a => `${Math.max(a.split, a.firm === 'kestrel' ? 90 : 0)}%`, help: 'Your share of the profit on a live account.' },
]
export const COMPARED = RULES.filter(r => r.value)

/** Numbers that describe a firm, all taken from its accounts. */
export interface FirmFacts { firm: Firm; accounts: Account[]; from: number; splitMax: number; split: string; payoutDays: number }
function factsOf(firm: Firm): FirmFacts {
  const accounts = accountsOf(firm.id)
  const splits = accounts.map(a => a.split)
  const lo = Math.min(...splits)
  const hi = firm.id === 'kestrel' ? 90 : Math.max(...splits)
  return { firm, accounts, from: Math.min(...accounts.map(a => a.fee)), splitMax: hi, split: lo === hi ? `${hi}%` : `${lo} to ${hi}%`, payoutDays: Math.min(...accounts.map(a => a.payoutDays)) }
}
export const FACTS = FIRMS.map(factsOf)
export const factsById = new Map(FACTS.map(f => [f.firm.id, f]))
