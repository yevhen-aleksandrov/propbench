import { page } from './ui'

const TERMS: [string, string][] = [
  ['What Propbench does', 'Propbench compares prop firm accounts: fees, targets, drawdown and payout rules. It does not sell accounts, open them for you or handle payments.'],
  ['Not financial advice', 'Matches and scores come from your quiz answers and the listed rules. They are information, not a recommendation to trade. Trading carries risk, and most evaluation accounts do not reach a payout.'],
  ['Check before you pay', 'Firms change their fees and rules. Always read the terms on the firm’s own site before you buy an evaluation.'],
  ['Fair use', 'You can use the comparisons for your own decisions. Do not copy the catalog in bulk or present it as your own.'],
  ['Changes', 'If these terms change, the new version appears on this page with a new date.'],
]
const PRIVACY: [string, string][] = [
  ['What we keep', 'Your quiz answers and your compare list. They are saved in your own browser, so your matches are still there when you come back.'],
  ['What we do not collect', 'There is no account, no analytics and no advertising tracking. We do not ask for your name, your email or your trading history.'],
  ['Who can see it', 'Your answers are not sent to us or to the firms you compare. The hosting provider may keep standard server logs, such as IP addresses, to run the site.'],
  ['How to delete it', 'Retake the quiz to replace your answers, or clear the site data in your browser to remove everything.'],
  ['Changes', 'If this policy changes, the new version appears on this page with a new date.'],
]

const legal = (title: string, sections: [string, string][]) => page('home', `<main class="legal">
  <div><h1 tabindex="-1">${title}</h1><p class="muted">Last updated December 23, 2026</p></div>
  ${sections.map(([h, p]) => `<section><h2>${h}</h2><p>${p}</p></section>`).join('')}</main>`)

export const terms = () => legal('Terms of Use', TERMS)
export const privacy = () => legal('Privacy Policy', PRIVACY)
