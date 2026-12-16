# Feature Overview — Bento

Offline PWA for **subscriptions**, **trip budgets**, and **transactions**, plus spreadsheet import and JSON backup. Data stays in Dexie/IndexedDB. The product name is **Bento**; the on-device database name stays `FinanceTrackerDB` so existing records remain.

## What it does

- Track subscriptions, trip timelines, and the ledger as before.
- Digest tray: Your Money, subscription pie with hover details on web and swipeable 44px name chips on phones, trip bars, transactions table, and a Back to top button. The selected pie slice is remembered for the session.
- Settings: CSV/TSV/XLSX import and JSON snapshot (`bento-backup-[date].json`).
- Optional phone notifications when a subscription bill is soon due.
- Installable PWA with relative paths for GitHub Pages subfolders. The live site is `https://jamieatucker.github.io/Bento/`.
- Brown / black / red bento compartments, WCAG 2.0 contrast, 44px targets, safe-area padding.

## How it was implemented

| Piece | Where |
|-------|--------|
| Schema + repos | `src/db/` |
| Parsers, trip math, backup | `src/lib/` |
| Bento cells / tray | `src/components/molecules/`, `organisms/` |
| Tokens | `src/theme/tokens.css` |
| PWA | `public/manifest.json`, `vite.config.ts`, `sw.js` |
| Features | `src/features/*` |

## How to edit

1. New feature: folder under `src/features/`, tab in `NavTabs`, branch in `App.tsx`.
2. Theme: edit tokens, then rerun `tests/contrast.test.ts`.
3. PWA icons: replace `public/icon-192.png` and `public/icon-512.png`.
4. Tests: `npm test` and `npm run test:e2e`.

See `docs/features/bento-pwa.md`, `docs/features/bento-ui.md`, and `diagrams/`.
