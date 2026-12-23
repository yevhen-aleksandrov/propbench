import { ACCOUNTS, accountById, type Account } from './data'
import { rank, matchOf, type Answers, type Match } from './match'

export const COMPARE_MAX = 3
export interface State { answers: Answers; reached: number; done: boolean; compare: string[] }

const KEY = 'propbench.v1'
const blank = (): State => ({
  answers: { market: null, size: null, fee: 150, hold: null, needs: [], freq: null, priorities: [] },
  reached: 0, done: false, compare: [],
})

function load(): State {
  try {
    const saved: State = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
    saved.compare = saved.compare.filter(id => accountById.has(id))
    return saved
  } catch { return blank() }
}
export const state = load()

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* Private mode: everything works, it just is not remembered. */ }
}
export function restartQuiz() {
  Object.assign(state, blank(), { compare: state.compare })
  save()
}

export const compared = (): Account[] => state.compare.map(id => accountById.get(id)!)
export const topMatches = (): Match[] => (state.done ? rank(state.answers).matches.slice(0, 3) : [])
/** The match for one account, or null before the quiz and for other markets and sizes. */
export const myMatch = (a: Account): Match | null => (state.done ? matchOf(a, state.answers) : null)
export const TOTAL = ACCOUNTS.length
