# Propbench

Vite + TypeScript, no framework. Screens: home, three-step quiz, matches, account catalog, account page, firm list, firm page, compare.

- `npm install`, then `npm run dev`
- `npm run build` puts a static site in `dist/`. Paths are relative, so it works in any folder, GitHub Pages included.
- `npm run build:single` packs the site into one HTML file in `dist-single/`.

`src/data.ts` holds the 31 firms and 142 accounts, `src/rules.ts` the rules, true cost and firm facts, `src/match.ts` the filtering and scoring.
`src/motion.ts` holds the entrance animations, the tab pill and the hero bench that follows the mouse; all of it is off when the system asks for reduced motion.
`src/state.ts` keeps answers and the compare list in localStorage. `src/ui.ts` has shared parts, `src/select.ts` the dropdowns, `src/main.ts` the routes and actions, and each screen has its own file.
`index.html` has a `noindex` robots tag: remove it if search engines should list the site.
