# Technical Notes — Bento

## Stack

| Concern | Choice | Why |
|---------|--------|-----|
| UI | React 19 + TypeScript | Typed components |
| Layout | Atomic bento compartments | Modular tray; Master Prompt atomic design |
| Charts | D3 7 | Layout math only; React owns SVG |
| Build | Vite | Static output; `base: './'` for GitHub Pages |
| CSS | Tailwind CSS 3 + `src/theme/tokens.css` | Utility speed + brown/black/red tokens |
| Type | Shippori Mincho + Zen Kaku Gothic New | Japanese display + readable UI |
| DB | Dexie.js on IndexedDB | Unchanged system of record |
| Offline | `vite-plugin-pwa` + `public/manifest.json` + `sw.js` | Precache + relative paths |
| Spreadsheets | SheetJS 0.20.3 lazy + CSV/TSV | Unchanged import pipeline |
| Tests | Vitest in `tests/` | Unit + DB |
| E2E | Playwright | Built PWA |
| Stories | Storybook | Isolated UI states |
| Fluid layout | Fluid spacing / clamp / container rhythm | Reusable compartments without a second component kit |

**Fluid Design UI:** the published `@fluid-design/fluid-ui` kit expects a sky-blue Tailwind primary and would fight the brown/black/red bento system. Bento uses the same *fluid* ideas (mobile-first, fluid type, reusable primitives) in first-party atoms instead of importing that kit.

## Dev setup

```bash
export PATH="$HOME/.local/n/bin:$PATH"
npm install
npm run dev
npm test
npm run build
npm run preview
npm run storybook
```

## Key decisions

1. **No backend** — data stays private.
2. **Keep `FinanceTrackerDB`** — rebranding the UI must not hide existing IndexedDB data.
3. **Relative PWA paths** — `./manifest.json`, `./sw.js`, `./icon-192.png` work in a GitHub Pages subfolder. The SVG favicon lives in `src/favicon.svg` so Vite can import it; production HTML points at the hashed `./assets/favicon-*.svg`.
4. **Pages deploy** — `.github/workflows/pages.yml` builds `dist/` and publishes that artifact. Serving `main` `/` would ship uncompiled `src/main.tsx`. `public/.nojekyll` keeps Vite files visible to Pages. Live URL: `https://jamieatucker.github.io/Bento/` (case-sensitive).
5. **WCAG 2.0 AA** — tokens in `THEME`; body and accent text ≥ 4.5:1 on lacquer black and brown panels.
6. **registerType `prompt`** — a new service worker waits for the user instead of reloading mid-edit.
7. **Core logic freeze** — repositories, trip spend, cash plan, and import mapping are not part of the visual conversion.
8. **Safe areas** — `viewport-fit=cover` plus `env(safe-area-inset-*)` so the iPhone island does not cover the tray. The skip link stays clipped until `:focus-visible` on desktop, and `display: none` on viewports under 768px or coarse-pointer touch screens.
9. **No push server** — bill reminders ask for Notification permission, then show local / service-worker notifications. Due-bill snapshots and last-sent days live in `BentoNotifyDB` so a Cache Storage clear cannot hide them. The worker also reads live rows from `FinanceTrackerDB` during Periodic Background Sync or Background Sync. iOS requires Add to Home Screen first. Closed-app iOS delivery still needs a push sender; the worker already handles a `push` event if one arrives.

## Design patterns

- Repository per store.
- Live query hooks.
- CRUD form hooks.
- D3-in-JSX charts.
- CSS variables for theme (`--bento-lacquer`, `--bento-shu`, `--bento-wood`).
- Atomic UI: atoms → molecules → organisms → feature pages.

## Constraints

- Must run offline after first load.
- Dates stored as `YYYY-MM-DD`.
- Feature overview docs ≤500 words.
- Diagrams in `diagrams/`.
- Input font size ≥ 16px; touch targets ≥ 44px.

## Testing strategy

- Pure finance logic stays in existing Vitest files.
- New coverage: `tests/bentoTheme.test.ts`, `tests/pwaManifest.test.ts`, `tests/dueBillStore.test.ts`, `tests/subscriptionBurn.test.ts`, `tests/compactChartPicker.test.ts`, `tests/chartSlice.test.ts`, `tests/pieSelection.test.ts`, `tests/githubPages.test.ts`, `tests/skipLink.test.ts`, `e2e/digest-chart.spec.ts`, `e2e/skip-link.spec.ts`.
- Contrast still locked by `tests/contrast.test.ts` and `tests/chartColors.test.ts`.
- Storybook stories live beside UI components; screenshots go in each component’s `visual_tests/` folder.
