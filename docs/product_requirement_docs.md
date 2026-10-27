# Product Requirements — FinanceTracker

## Why this project exists

People need a personal finance system that stays private, works without Wi‑Fi, and covers the three loops that actually matter day to day: **subscriptions**, **trip budgets** (date-range timelines plus a vacation planner), and **transactions**. Cookie-cutter budget apps lock you into someone else’s dashboard; spreadsheets are flexible but brittle and offline-hostile for mobile. FinanceTracker is a **local-first, modular PWA** that keeps every byte on the user’s device.

Inspiration: modular trackers such as [Fina Money](https://www.fina.money/blog/build-your-own-finance-tracker) — flexibility of sheets + clarity of apps — without requiring a server or bank aggregation.

## Problems it solves

| Pain | Solution |
|------|----------|
| Data lives on someone else’s cloud | IndexedDB (Dexie) — 100% on-device |
| Offline / travel / airplane mode | PWA shell + local DB; no network required after install |
| Spreadsheet dump → nowhere to go | Import `.csv`, `.tsv`, `.xlsx` (extension + MIME); lazy SheetJS for XLSX |
| Recurring charges surprise you | Subscription tracking with next-due and cost rollups |
| Trip spend is hard to forecast | Trip planner (cash vs planned rideshare/food/events) plus a Budget Timeline that fills as in-range transactions land |
| Device wipe / migration | Local JSON export/restore backup |
| Monolithic UIs are hard to extend | Feature modules + shared CRUD hooks (`src/hooks/`) |

## Goals

1. **Offline-first**: full CRUD for all three domains with zero external APIs at runtime.
2. **Mobile + web**: responsive UI with WCAG 2 AA contrast and large type; cyan / black / grey chrome; installable PWA. Command shows a subscription pie (categorical hues, not theme-only), trip-budget bars, and a transactions table; Subscriptions repeats the pie above the edit form. The Trip Budgets tab has a D3 pie of planned trip spend and progress bars for plan-vs-cash and spent-vs-limit.
3. **Settings path**: the Settings tab holds spreadsheet upload (transactions / subscriptions / trip budgets) and JSON snapshot download/restore for taking a copy on a trip. Columns auto-detected (loose header match + content inference, missing dates = today) → override any wrong guess in the mapping dropdowns → preview → categories resolved/created from the sheet → chunked upsert to IndexedDB (same name or date+description replaces the existing row) → fix dates inline in the tab.
4. **Relational integrity**: categories, subscriptions, budgets, and transactions linked via foreign-key-style fields + cascade rules in the data layer (IndexedDB has no native FKs; Dexie + app logic enforce them).
5. **Modular**: add/remove feature folders without rewriting the shell.
6. **Local backup**: JSON snapshot export/restore without a cloud provider.

## Out of scope (v1)

- Bank / Plaid sync, multi-user auth, cloud sync/backup, tax filing, investment portfolios.
- Server costs of any kind (by design).

## Personas

- **Solo tracker**: wants privacy and offline use on phone + laptop.
- **Spreadsheet migrator**: has CSV/XLSX exports and wants them in a real app.

## Success criteria

- App loads and mutates data with network disabled.
- All three features usable end-to-end.
- At least one unit test per new feature domain; docs ≤500 words overview; Mermaid diagram in `diagrams/`.
- Memory Files (`docs/`, `tasks/`) stay current with implementation.

## Design direction

Visual language: cyan primary, black secondary, grey tertiary. Body text is at least 18px with 4.5:1 contrast on black, following [WCAG 2](https://www.w3.org/WAI/standards-guidelines/wcag/). Trip Budgets include a cash-on-hand planner for weeks, months, or years, plus vacation/trip planning against a start and end date.

## Assumptions (locked for v1)

- Single profile, currency display USD (amounts stored as numbers).
- Dexie.js is the IndexedDB wrapper (LocalForage optional later for simple KV prefs only).
- Tests live under `tests/` (Vitest).
- No commit/push unless explicitly requested.
