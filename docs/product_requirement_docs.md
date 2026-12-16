# Product Requirements — Bento

## Why this project exists

People need a personal finance system that stays private, works without Wi‑Fi, and covers the three loops that actually matter day to day: **subscriptions**, **trip budgets**, and **transactions**. Bento (formerly Finance-Tracker) presents those loops as neat compartments, the way a Japanese bento box keeps food organized in one tray. Data stays on the device. Spreadsheets can still be imported. The product is a **local-first, modular PWA**.

Inspiration: modular trackers such as [Fina Money](https://www.fina.money/blog/build-your-own-finance-tracker), plus the compartment metaphor of a [bento](https://www.britannica.com/topic/bento) and [bento-grid](https://pixso.net/articles/bento-grids/) layouts.

## Problems it solves

| Pain | Solution |
|------|----------|
| Data lives on someone else’s cloud | IndexedDB (Dexie) — on-device only |
| Offline / travel / airplane mode | PWA shell + local DB |
| Spreadsheet dump → nowhere to go | Import `.csv`, `.tsv`, `.xlsx` |
| Recurring charges surprise you | Subscription tracking with next-due and cost rollups |
| Trip spend is hard to forecast | Trip planner + Budget Timeline |
| Trips vanish before the trip is over | Retention days + 30-day removed-trip bin |
| Checking spendable cash takes too many clicks | Your Money on the Digest tray |
| Subscription bills sneak up | Permission-based due-soon notifications on phone PWAs |
| Device wipe / migration | Local JSON export/restore |
| Cyber / HUD chrome fights money work | Japanese bento UI: brown, black, red compartments |

## Goals

1. **Offline-first**: full CRUD for all three domains with zero external APIs at runtime.
2. **Mobile + web**: tablet and phone viewports, safe-area insets so the iPhone island does not cover controls, WCAG 2.0 AA contrast, installable PWA.
3. **Bento compartments**: Digest, Subscriptions, Trip Budgets, Transactions, and Settings sit in a tray layout. Core finance logic is unchanged.
4. **Settings path**: spreadsheet upload and JSON snapshot stay on Settings.
5. **Relational integrity**: categories, subscriptions, budgets, and transactions keep existing FK-style rules.
6. **Modular UI**: atomic components (atoms → molecules → organisms) so compartments can be restyled without rewriting repositories.
7. **GitHub Pages ready**: `manifest.json`, `sw.js`, and icons use relative `./` paths.

## Requirements — 2026-12-16 Bento conversion

| # | Requirement | Acceptance |
|---|-------------|------------|
| B1 | Rename product to Bento | Document title, PWA name, and header read Bento |
| B2 | Japanese brown / black / red theme | No Toonami, cyan HUD, Orbitron, or space copy |
| B3 | Bento-box layout | Features render in modular compartments |
| B4 | PWA files with relative paths | `manifest.json`, `sw.js`, `icon-192.png`, `icon-512.png`. Pages serves the production `dist/` build at `/Bento/` |
| B5 | Mobile / tablet + island clearance | Safe-area padding; 375px has no horizontal overflow |
| B6 | Core logic unchanged | Add subscriptions, transactions, and holiday/trip timelines as before |
| B7 | Accessibility | WCAG 2.0: labels, contrast, keyboard, skip link on desktop. Phone and touch PWAs hide the skip link so it cannot paint over the island or status bar |
| B8 | Storybook + unit tests | Stories for UI; at least one unit test per new feature; tests in `tests/` |
| B9 | Digest subscription details | Monthly slices do not repeat billed copy; pie details appear on hover, tap, or focus. Phones use 44px name chips to browse every subscription. The selected slice returns after a tab switch; chips move with arrow keys |
| B10 | Back to top | After a long scroll, a 44px control returns to the top on web and phones |
| B11 | Favicon source | SVG favicon lives in `src/` and still loads in the tab and header |

Earlier finance requirements (launcher, trip retention, Planned Expenses, Your Money) remain in force. See the 2026-10-27 batch in git history and `docs/trip-money-fixes-overview.md`.

## Out of scope (v1)

- Bank / Plaid sync, multi-user auth, cloud sync, tax filing, investments.
- Changing Dexie schema or import math as part of the visual conversion.
- Server costs of any kind.

## Personas

- **Solo tracker**: wants privacy and offline use on phone + laptop.
- **Spreadsheet migrator**: has CSV/XLSX exports and wants them in a real app.

## Success criteria

- App loads and mutates data with network disabled.
- All three money features usable end-to-end.
- Installable PWA with relative asset paths.
- Memory Files stay current.

## Design direction

Visual language: **brown** (wood / urushi), **black** (lacquer), **red** (shu). Body text is at least 18px with 4.5:1 contrast on the lacquer ground, following [WCAG 2.0](https://www.w3.org/WAI/standards-guidelines/wcag/). Compartments follow bento-grid rhythm: one job per cell, generous gutters, stacked on phones.

## Assumptions (locked)

- Single profile; USD display.
- Dexie database name stays `FinanceTrackerDB` so existing on-device data is not orphaned.
- Tests live under `tests/` (Vitest).
- Context URLs live in `docs/context-references.md`.
