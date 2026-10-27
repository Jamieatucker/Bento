# Tasks Plan — FinanceTracker

## Status legend

- `[x]` done · `[~]` in progress · `[ ]` todo

## Milestone 0 — Memory & scaffolding

- [x] Initialize Memory Files (PRD, architecture, technical, active context, changelog)
- [x] Scaffold Vite + React + TS + Tailwind + Dexie + PWA
- [x] Reset project intelligence files for FinanceTracker (lessons / errors)

## Milestone 1 — Data layer

- [x] Dexie schema: categories, subscriptions, budgets, transactions
- [x] Repository FK validation + cascade deletes
- [x] Seed default categories (idempotent / StrictMode-safe)

## Milestone 2 — Features

- [x] Subscription tracking UI + CRUD
- [x] Budget tracking (biweekly / monthly / annually) + spent vs limit
- [x] Trip Budgets: vacation planner (cash vs planned spend, D3 pie + progress) + Budget Timeline (start/end, in-range txs fill the bar)
- [x] Transaction tracking UI + CRUD + optional subscription link
- [x] Spreadsheet import (CSV / TSV / XLSX) with header & number parse
- [x] Import commit target: transactions **or** subscriptions **or** budgets
- [x] Local JSON export / restore backup

## Milestone 3 — UX & offline

- [x] Toonami / cyberpunk theme (responsive mobile + web)
- [x] PWA offline shell + offline indicator
- [x] Modular feature registration in shell
- [x] Shared CRUD hooks to reduce form duplication

## Milestone 4 — Quality gates

- [x] Unit tests in `tests/` (29 tests)
- [x] Feature overview doc ≤500 words (`docs/feature-overview.md`)
- [x] Mermaid diagram in `diagrams/system-overview.md`
- [x] Update `tasks/changelog.md`, `active_context.md`, Memory Files

## Milestone 5 — Hardening (2026-09-08)

- [x] Fix seed `ConstraintError` on load
- [x] Lazy-load `xlsx` (main chunk ~324 kB)
- [x] Document SheetJS advisory; trust-local imports only
- [x] Verify `.csv` / `.tsv` / `.xlsx` import paths (ext + MIME + File tests)

## Milestone 6 — Import mapping fix (2026-09-08)

- [x] Loose header matching (normalize → exact → substring, per-role claiming)
- [x] Content-based column inference for odd or unlabeled headers
- [x] Date coercion for ISO / `MM/DD/YYYY` / textual dates; blanks default to today
- [x] Sheet-level mappers returning `{ drafts, skipped, plan }` + mapping preview in the UI
- [x] Inline date editing in Subscriptions / Budgets / Transactions (repo `update()`)
- [x] End-to-end `fake-indexeddb` pipeline test

## Milestone 7 — Import stability / performance / maintainability (2026-09-08)

- [x] S1: per-role override dropdowns with auto/none options + reset
- [x] S2: map once per (sheet, target, overrides) and reuse the drafts on commit
- [x] S2: chunked `bulkAdd` (500/transaction) with progress + quota-aware errors
- [x] S3: Category column → real `categoryId` (match case-insensitively, create when new)
- [x] S3: Playwright offline import smoke (`npm run test:e2e`)

## Milestone 9b — Distinct pie colors (2026-10-17)

- [x] Categorical `CHART_PALETTE` (WCAG 3:1 on panel / 4.5:1 on black)
- [x] Pie `padAngle` + thicker stroke so neighbors do not melt together

## Milestone 9 — Visualizations + edit-scroll (2026-10-17)

- [x] Subscriptions Edit scrolls to `#subscription-edit-details`
- [x] D3 pie of subscription prices above Edit details (`PieChart`, `subscriptionPieSlices`)
- [x] Command tab: pie + budget bars + transactions table
- [x] Mac app / favicon recolored cyan / black / grey
- [x] `./finance-tracker` and `Finance Tracker.app` serve the updated web app

## Milestone 13 — Follow-ups (2026-10-27)

- [x] S1: per-item Already logged checkbox (`tripSpend` excludes it; pie keeps it)
- [x] S1: auto-removed trips restorable for 30 days (`removedTrips`, Settings, JSON snapshot)
- [x] S2: purge queries the `endDate` index
- [x] S2: SheetJS 0.20.3 official build + 15 MB cap; dev-omitted audit clean
- [x] S3: retention days setting in Settings (default 2)
- [x] S3: launcher detects the Chromium profile that already holds trip data

## Milestone 12 — Launcher, trip persistence, Planned Expenses, Your Money (2026-10-27)

- [x] R1: Mac app opens one Terminal window (`open-terminal.applescript`, cold + warm verified)
- [x] R2: root-cause "trips cleared" (per-profile IndexedDB); pin Brave `Default` profile in `./finance-tracker`
- [x] R2: `navigator.storage.persist()` at bootstrap
- [x] R2: auto-remove trips after end + 2 days (`tripRetention`, `budgetsRepo.purgeExpired`), "Kept until" label
- [x] R3: Planned Expenses + in-window expenses fill the timeline and Command bars (`tripSpend`); blank limit → cash → planned
- [x] R4: rename "Planned trip spend" → "Planned Expenses"
- [x] R5: move Your Money to Command
- [x] R6: Allowance Breakdown (selected unit first) + combined Spendable box with overcommitted warning
- [x] Unit tests (107) + Playwright (5); overview doc + Mermaid diagram; Memory Files
- [x] `./finance-tracker` and `Finance Tracker.app` serve the updated app
- [x] git init; sibling branch commits merged into `main`

## Milestone 11 — Settings tab + trip toast (2026-10-17)

- [x] Rename Import tab to Settings; keep `#import` and accept `#settings`
- [x] 4-second toast when a transaction date is inside a trip timeline
- [x] Tab and timeline names wrap on small screens without changing page padding
- [x] `./finance-tracker` and `Finance Tracker.app` serve the updated web app

## Milestone 10 — Trip Budgets (2026-10-17)

- [x] Rename tab to Trip Budgets; Budget Envelope → Budget Timeline
- [x] Start Date + End Date (remove Category and Period from the timeline form)
- [x] Trip planner: cash on hand vs planned rideshare/food/events (D3 pie + progress bar)
- [x] Expense transactions inside the window fill the timeline progress bar
- [x] Dexie v2 + `normalizeBudget` for old rows/backups
- [x] Command / Import / cash planner copy and tests (`tripPlan`, `budgetSpend`, e2e)
- [x] `./finance-tracker` and `Finance Tracker.app` serve the updated web app

## Milestone 8 — WCAG 2 + cash planner (2026-10-17)

- [x] Cyan / black / grey palette with 4.5:1 AA contrast (`THEME`, `tests/contrast.test.ts`)
- [x] Larger type (18px root), 44px targets, skip link, visible focus
- [x] Cash planner: current total + weeks/months/years horizon (`planCash`, Budgets tab)
- [x] Mac app / `./finance-tracker` serve the updated web app

## What works

- Full offline PWA: subscriptions, trip budgets (planner + timeline), transactions, import, JSON backup.
- Dexie FK enforcement; shared form/live hooks; lazy XLSX parsing.
- Import maps messy real-world sheets (`Amount (USD)`, `Monthly Limit`, `Item`/`Cost`, `Col1/Col2/Col3`) into any target, with user-correctable column mapping and category creation.
- Command visualizes subscriptions (pie), budgets (bars), and transactions (table). Subscriptions Edit jumps to the form.
- Command holds Your Money (Allowance Breakdown + Spendable). Trip bars count Planned Expenses that are not marked already logged, plus in-window transactions. Trips persist until deleted or past the retention setting (default end + 2 days), then sit in Removed trips for 30 days.
- `Finance Tracker.app` opens one Terminal window; `./finance-tracker` opens the profile that already has trip data.
- `npm test` (121), `npm run test:e2e` (5), and `npm run build` succeed on Node 24 (`~/.local/n`).

## What’s left (extensions)

- [ ] Optional LocalForage prefs (theme intensity)
- [ ] Chunk further (fonts subset) if needed
- [ ] Persist a per-target column mapping so repeat imports of the same export skip the dropdowns
- [ ] Category *kind* inference on import (income vs expense) instead of always `expense`
- [ ] E2E coverage for subscriptions/budgets targets and XLSX (currently transactions + CSV)

## Known issues

- Host system Node may still be v16; use `export PATH="$HOME/.local/n/bin:$PATH"`.
- Trips saved in a different browser profile stay there until that profile is the one the launcher detects, or you move them with a JSON snapshot. `./finance-tracker --check` prints the profile it will open.
- A Planned Expense counts twice only if it is also a transaction and Already logged is left unchecked.
- A stale `vite preview` from the old "Websites by Cursor" path holds `127.0.0.1:4173`; use `E2E_PORT` or stop it.
