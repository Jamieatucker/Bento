# Feature Overview — FinanceTracker Core

Offline PWA for **subscriptions**, **trip budgets** (date-range timelines + vacation planner), and **transactions**, plus spreadsheet import and **JSON backup**. All data stays in Dexie/IndexedDB—no servers.

## What it does

- Track recurring subscriptions (cadence, next due, category FK). A D3 pie of monthly-equivalent prices sits above **Edit details**; Edit scrolls the viewport to that form. Default categories include Housing, Transport, Food, Insurance, and Other.
- Command tab: **Your Money** (current cash + weeks / months / years → Allowance Breakdown and one Spendable box, with an overcommitted warning when needed), subscription pie (distinct WCAG-safe hues), trip-budget spent-vs-limit bars, and a formatted transactions table.
- **Trip Budgets:** plan cash vs **Planned Expenses** (D3 pie + plan-vs-cash bar), then save a **Budget Timeline** with Start Date and End Date. Planned Expenses plus expense transactions inside that window fill the spent-vs-limit bar. Trips stay until deleted or two days after they end.
- Maintain a transaction ledger with optional category and subscription foreign keys.
- **Settings** tab: import `.csv` / `.tsv` / `.xlsx` into transactions, subscriptions, or trip budgets, and download or restore a JSON snapshot (useful before a trip). A matching name or date+description **updates** the existing row.
- Logging a transaction whose date is inside a trip timeline shows a 4-second popup naming that trip. Tab and timeline names wrap so they stay readable on a phone.
- Columns are matched loosely and inferred from cell content when headers are odd or absent; **per-role dropdowns** let you correct any guess before committing. Missing dates default to today and are editable inline in each tab.
- A Category column becomes a real category (matched case-insensitively, created when new) instead of everything landing in Uncategorized.
- Export/restore a local JSON backup of all stores.
- Install as a PWA. Cyan / black / grey UI sized for [WCAG 2](https://www.w3.org/WAI/standards-guidelines/wcag/) AA contrast.

## How it was implemented

| Piece | Where |
|-------|--------|
| Schema + idempotent seed + repos | `src/db/` |
| Parsers, FK, backup, trip/timeline math | `src/lib/` (`tripPlan`, `budgetSpend`, `cashPlan`, `tripRetention`, `storagePersist`) |
| Column plan, overrides, row mappers | `planColumns` / `mapSheetForTarget` in `spreadsheetParse.ts` |
| Category resolution + chunked writes | `categoriesRepo.ensureMany`, `bulkAddChunked` |
| Inline date editing | `InlineDateField` + repo `update()` |
| Your Money cash planner | `src/lib/cashPlan.ts` + `src/features/dashboard/CashPlanPanel.tsx` |
| D3 pie / bar / progress | `src/components/charts/`, `subscriptionBurn`, `budgetSpend`, `tripPlan` |
| Shared form/live hooks | `src/hooks/useCrudForm.ts`, `useFinanceLive.ts` |
| Feature UIs | `src/features/*` |
| PWA + lazy `xlsx` chunk | `vite.config.ts`, `parseXlsxArrayBuffer` |

IndexedDB has no SQL FKs; repositories validate IDs and cascade on delete. Category seed uses stable IDs + an in-flight lock so React StrictMode cannot double-`bulkAdd`.

**SheetJS:** Excel uses the official 0.20.3 build (the npm 0.18.5 package had prototype-pollution and ReDoS advisories). Files over 15 MB are rejected. Parsing stays on this device; only open files you trust.

## How to edit

1. New feature: folder under `src/features/`, tab in `NavTabs`, branch in `App.tsx`; reuse `useFormFields` / `useCrudSubmit`.
2. Schema: bump Dexie version carefully for offline users (trip timelines are v2; the 30-day restore bin is v3 `removedTrips`).
3. Import aliases: extend the `*_KEYS` header lists or `TARGET_ROLES` (which drives the override dropdowns) in `spreadsheetParse.ts`.
4. Backup shape: `src/lib/backup.ts` (`version: 1`).
5. Tests: unit in `tests/` (`npm test`); offline import smoke in `e2e/` (`npm run test:e2e`).

```mermaid
flowchart LR
  UI[Feature Pages] --> Hooks[CRUD hooks]
  Hooks --> Repo[Repositories]
  Repo --> IDB[(IndexedDB)]
  File[CSV/TSV/XLSX] --> Parse[spreadsheetParse]
  Parse --> Plan[column plan: header match → inference]
  Plan --> Override[user overrides]
  Override --> Target{target}
  Target --> Cats[ensureMany categories]
  Cats --> Repo
  Backup[JSON backup] --> Repo
```

See `diagrams/system-overview.md` and Memory Files in `docs/` + `tasks/`. The 2026-10-27 launcher / trip / Your Money fixes are in `docs/trip-money-fixes-overview.md` and `diagrams/trip-money-fixes.md`.
