export type Market = 'Futures' | 'Forex' | 'Crypto' | 'Stocks'
export type Size = 25 | 50 | 100 | 150
export type Drawdown = 'eod' | 'static' | 'intraday'
export type Need = 'news' | 'micro' | 'bots' | 'copy'
export type Hold = 'scalping' | 'intraday' | 'overnight' | 'swing'

export const MARKETS: Market[] = ['Futures', 'Forex', 'Crypto', 'Stocks']
export const SIZES: Size[] = [25, 50, 100, 150]

export interface Firm {
  id: string
  name: string
  color: string
  place: string
  since: number
}

export interface Account {
  id: string
  firm: string
  plan: string
  market: Market
  size: Size
  fee: number
  monthly: boolean
  target: number
  maxLoss: number
  drawdown: Drawdown
  /** Winning days before the first payout. */
  payoutDays: number
  consistency: boolean
  split: number
  resetFee: number
  holds: Hold[]
  allows: Need[]
  /** Points lost to small print the quiz does not ask about. */
  friction: number
  summary?: string
  tradeoff?: string
}

const known: Firm[] = [
  { id: 'ostrand', name: 'Ostrand Futures', color: '#0b5c4f', place: 'US', since: 2021 },
  { id: 'kestrel', name: 'Kestrel Prop', color: '#1f3fbf', place: 'UK', since: 2022 },
  { id: 'brightmere', name: 'Brightmere Funding', color: '#f26a3d', place: 'Cyprus', since: 2020 },
  { id: 'velmor', name: 'Velmor Capital', color: '#2a1e5c', place: 'US', since: 2023 },
  { id: 'northfold', name: 'Northfold Traders', color: '#f4efe6', place: 'Canada', since: 2021 },
  { id: 'quillon', name: 'Quillon Markets', color: '#111111', place: 'UAE', since: 2019 },
  { id: 'tessera', name: 'Tessera Funding', color: '#c7e36b', place: 'Portugal', since: 2022 },
  { id: 'alder', name: 'Alder Peak', color: '#3b2a1e', place: 'US', since: 2020 },
]

const others: Firm[] = [
  'Pellandine', 'Corvane', 'Hexley Row', 'Marrowgate', 'Tidemark Desk', 'Ossington', 'Farrowmere', 'Lunden Vale',
  'Greyholt', 'Saltmarch', 'Verrin Hall', 'Ironquay', 'Bellowick', 'Caskwell', 'Dunmarrow', 'Eastlock', 'Fennimore Pit',
  'Holloway Ninth', 'Junomark', 'Larkspire', 'Mossbridge', 'Ravensett', 'Umberlane',
].map((name, i) => ({
  id: name.toLowerCase().replace(/ /g, '-'),
  name,
  color: ['#37474f', '#5a3d2b', '#24485e', '#5b2f45', '#3d4a24', '#443a66'][i % 6],
  place: ['UK', 'US', 'Czechia', 'Australia', 'UAE', 'Canada', 'Cyprus'][(i * 3) % 7],
  since: 2018 + ((i * 5) % 7),
}))

export const FIRMS: Firm[] = [...known, ...others]
export const firmById = new Map(FIRMS.map(f => [f.id, f]))

const DAY: Hold[] = ['scalping', 'intraday']
const ALL: Hold[] = ['scalping', 'intraday', 'overnight', 'swing']
const core = { market: 'Futures', size: 50, target: 3000 } as const

/** The nine 50K futures accounts, as they appear in the catalog. */
const authored: Account[] = [
  { ...core, id: 'ostrand-core-50', firm: 'ostrand', plan: 'Core', fee: 135, monthly: true, maxLoss: 2000, drawdown: 'eod', payoutDays: 5, consistency: false, split: 90, resetFee: 85, holds: DAY, allows: ['news', 'micro', 'copy'], friction: 4, summary: 'End-of-day drawdown. No consistency rule. First payout after 5 winning days.' },
  { ...core, id: 'kestrel-flex-50', firm: 'kestrel', plan: 'Flex', fee: 129, monthly: true, maxLoss: 2500, drawdown: 'eod', payoutDays: 10, consistency: false, split: 80, resetFee: 99, holds: [...DAY, 'overnight'], allows: ['news', 'micro', 'bots'], friction: 2, summary: 'Largest drawdown room at $2,500. News trading allowed.', tradeoff: 'Lower split until your third payout' },
  { ...core, id: 'brightmere-static-50', firm: 'brightmere', plan: 'Static', fee: 149, monthly: false, maxLoss: 2000, drawdown: 'static', payoutDays: 10, consistency: false, split: 90, resetFee: 0, holds: ALL, allows: ['news', 'micro'], friction: 5, summary: 'One-time fee. Static drawdown. No activation fee.' },
  { ...core, id: 'velmor-rapid-50', firm: 'velmor', plan: 'Rapid', fee: 119, monthly: true, maxLoss: 2500, drawdown: 'intraday', payoutDays: 7, consistency: false, split: 85, resetFee: 60, holds: DAY, allows: ['news', 'micro', 'bots', 'copy'], friction: 3.2, summary: 'Lowest monthly fee, with intraday trailing drawdown.' },
  { ...core, id: 'northfold-launch-50', firm: 'northfold', plan: 'Launch', fee: 99, monthly: true, target: 2500, maxLoss: 2000, drawdown: 'eod', payoutDays: 8, consistency: true, split: 80, resetFee: 45, holds: DAY, allows: ['news', 'micro'], friction: 6.8, summary: 'Smallest profit target at $2,500. Daily loss limit applies.' },
  { ...core, id: 'tessera-direct-50', firm: 'tessera', plan: 'Direct', fee: 145, monthly: false, maxLoss: 2000, drawdown: 'static', payoutDays: 12, consistency: true, split: 85, resetFee: 85, holds: ALL, allows: ['news', 'micro', 'copy'], friction: 5.2 },
  { ...core, id: 'alder-pro-50', firm: 'alder', plan: 'Pro', fee: 150, monthly: true, maxLoss: 2500, drawdown: 'intraday', payoutDays: 9, consistency: true, split: 90, resetFee: 75, holds: [...DAY, 'overnight'], allows: ['news', 'micro', 'bots'], friction: 4.4 },
  { ...core, id: 'quillon-one-50', firm: 'quillon', plan: 'One', fee: 139, monthly: false, target: 4000, maxLoss: 2500, drawdown: 'eod', payoutDays: 6, consistency: true, split: 85, resetFee: 100, holds: DAY, allows: ['news', 'micro'], friction: 14.6 },
  { ...core, id: 'ostrand-core-plus-50', firm: 'ostrand', plan: 'Core Plus', fee: 148, monthly: true, maxLoss: 2500, drawdown: 'eod', payoutDays: 14, consistency: true, split: 90, resetFee: 90, holds: DAY, allows: ['news', 'micro', 'copy'], friction: 15.4 },
]

/** What each firm's remaining plans look like: 50K fee, plan names, rules. */
const profiles: Record<string, { count: number; fee: number; floor: number; monthly: boolean; plans: string[]; drawdown: Drawdown; days: number; consistency: boolean; split: number }> = {
  ostrand: { count: 10, fee: 140, floor: 135, monthly: true, plans: ['Core', 'Core Plus'], drawdown: 'eod', days: 5, consistency: false, split: 90 },
  kestrel: { count: 8, fee: 132, floor: 129, monthly: true, plans: ['Flex', 'Glide'], drawdown: 'eod', days: 10, consistency: false, split: 80 },
  brightmere: { count: 6, fee: 155, floor: 149, monthly: false, plans: ['Static', 'Steady'], drawdown: 'static', days: 10, consistency: false, split: 90 },
  velmor: { count: 5, fee: 124, floor: 119, monthly: true, plans: ['Rapid', 'Sprint'], drawdown: 'intraday', days: 7, consistency: false, split: 85 },
  northfold: { count: 7, fee: 105, floor: 99, monthly: true, plans: ['Launch', 'Trail'], drawdown: 'eod', days: 8, consistency: true, split: 80 },
  tessera: { count: 6, fee: 150, floor: 119, monthly: false, plans: ['Direct', 'Mosaic'], drawdown: 'static', days: 12, consistency: true, split: 85 },
  alder: { count: 5, fee: 152, floor: 109, monthly: true, plans: ['Pro', 'Summit'], drawdown: 'intraday', days: 9, consistency: true, split: 90 },
  quillon: { count: 4, fee: 145, floor: 139, monthly: false, plans: ['One', 'Prime'], drawdown: 'eod', days: 6, consistency: true, split: 85 },
}

/** Small seeded generator, so the data set is the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FEE_BY_SIZE: Record<Size, number> = { 25: 0.72, 50: 1, 100: 1.55, 150: 2.05 }

function build(): Account[] {
  const rnd = seeded(142)
  const pick = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)]
  const combos = MARKETS.flatMap(market => SIZES.map(size => ({ market, size })))
  const isCore = (c: { market: Market; size: Size }) => c.market === 'Futures' && c.size === 50
  const list = [...authored]

  const make = (firm: string, plan: string, c: { market: Market; size: Size }, p: Omit<(typeof profiles)[string], 'count' | 'plans'>, strong: boolean) => {
    const fee = Math.max(p.floor, Math.round((p.fee * FEE_BY_SIZE[c.size] + rnd() * 8) / 5) * 5 - 1)
    const holds = p.drawdown === 'static' || rnd() > 0.45 ? ALL : rnd() > 0.5 ? [...DAY, 'overnight' as const] : DAY
    const allows = (['news', 'micro', 'bots', 'copy'] as Need[]).filter(n => rnd() < (strong ? 0.8 : 0.55) || (strong && n === 'news'))
    list.push({
      id: `${firm}-${plan}-${c.market}-${c.size}-${list.length}`.toLowerCase().replace(/ /g, '-'),
      firm, plan, ...c, fee, monthly: p.monthly,
      target: c.size * pick([60, 60, 70, 80]),
      maxLoss: c.size * pick([40, 40, 50]),
      drawdown: p.drawdown, payoutDays: p.days, consistency: p.consistency, split: p.split,
      resetFee: Math.round(fee * (0.45 + rnd() * 0.3)),
      holds,
      // The 50K futures shelf is the authored list above: keep the rest out of a news trader's way.
      allows: isCore(c) ? allows.filter(n => n !== 'news') : allows,
      friction: strong ? 3 + rnd() * 5 : 8 + rnd() * 10,
    })
  }

  // Firms take turns, so every market and size gets several different firms.
  const queue: string[] = []
  for (let round = 0; round < 10; round++) for (const id in profiles) if (profiles[id].count > round) queue.push(id)
  const shelves = combos.filter(c => !isCore(c))
  queue.forEach((id, i) => make(id, profiles[id].plans[i % 2], shelves[(i * 4) % shelves.length], profiles[id], true))

  const total = 142 - list.length
  for (let i = 0; i < total; i++) {
    make(others[i % others.length].id, pick(['Starter', 'Standard', 'Classic', 'Select']), combos[(i * 5) % combos.length], {
      fee: 110 + rnd() * 70, floor: 79, monthly: rnd() > 0.4, drawdown: pick(['eod', 'static', 'intraday'] as Drawdown[]),
      days: 8 + Math.floor(rnd() * 8), consistency: rnd() > 0.35, split: pick([75, 80, 80, 85]),
    }, false)
  }
  return list
}

export const ACCOUNTS: Account[] = build()
export const FEATURED = authored.slice(0, 5)
export const accountById = new Map(ACCOUNTS.map(a => [a.id, a]))
export const accountsOf = (firm: string) => ACCOUNTS.filter(a => a.firm === firm)
/** The firms with a home page card, in the order they appear there. */
export const HOME_FIRMS = known.slice(0, 6)
