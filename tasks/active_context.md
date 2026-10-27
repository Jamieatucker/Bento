# Active Context — FinanceTracker

## Current focus

Settings tab, trip-match toast, and wrapping tab/timeline labels are shipped. Next: commit when requested.

## Active decisions (locked)

| Decision | Choice |
|----------|--------|
| IndexedDB wrapper | Dexie.js |
| Offline | vite-plugin-pwa + local fonts (@fontsource) |
| Import | CSV/TSV sync; SheetJS lazy for `.xlsx`; target = txn \| sub \| budget |
| Column mapping | Normalized header match → substring → content inference; user overrides win; missing dates = today |
| Categories on import | Match by lowercased name, create when unknown (`ensureMany`) |
| Bulk writes | 500 rows per Dexie transaction with progress + quota-aware errors |
| E2E | Playwright Chromium against the built PWA (`e2e/`) |
| Backup | Local JSON v1 (`buildBackup` / `restoreBackup`) |
| Forms | `useFormFields` + `useCrudSubmit` |
| Tests | Vitest under `tests/` |
| Theme | Cyan / black / grey, WCAG 2 AA type and contrast |
| Router | Hash tabs (`#subscriptions`, etc.) |

## Recent changes (2026-10-17) — Settings + trip toast

- Tab label **Settings** (hash `#import` / `#settings`). JSON snapshot copy calls out taking a backup on a trip.
- Transactions toast for 4s when the date is inside a Budget Timeline.
- Nav wraps; trip names `break-words`. Page `px-4` / tab `p-1` unchanged.
- `./finance-tracker` and `Finance Tracker.app` still launch this web app.

## Recent changes (2026-10-17) — Trip Budgets

- Tab label **Trip Budgets**. Planner: cash vs planned trip line items, D3 pie + plan-vs-cash `ProgressBar`. Saved rows are **Budget Timeline**s with Start Date / End Date (no Category or Period).
- Logging an expense whose date is inside a timeline updates that timeline’s spent-vs-limit bar.
- Schema v2 + `normalizeBudget`. Cash planner subtracts overlapping timelines. Command / Import say “Trip budgets”.
- `todayIsoDate` is local YYYY-MM-DD (UTC `toISOString` was shifting dates after ~5pm Pacific).
- `./finance-tracker` and `Finance Tracker.app` still launch this web app.

## Recent changes (2026-10-17) — charts, edit-scroll, icon

- Subscriptions: pie of active prices (monthly equivalent) above the **Edit details** box. Clicking Edit `scrollIntoView`s `#subscription-edit-details`.
- Command: subscription pie, budget bar graph (spent vs limit), formatted transactions table.
- D3 used for layout only (`pie` / `arc` / scales); React draws SVG. Helpers in `subscriptionBurn`, `budgetSpend`, `chartColors`.
- Favicon and `Finance Tracker.app` `AppIcon.icns` recolored to cyan / black / grey.
- `./finance-tracker` and the Mac app still launch this web app.

## Recent changes (2026-10-17)

- `finance-tracker` and `Finance Tracker.app` in the project root start Vite and open the browser. The command selects Node 18+ itself.
- Launcher covered by `tests/launcher.test.ts`.

## Recent changes (2026-09-08)

- Fixed "no rows mapped": loose header matching + content inference + date fallback.
- `InlineDateField` + repo `update()` for editing dates in Subscriptions / Budgets / Transactions.
- Override dropdowns per role (`TARGET_ROLES`), two-phase planning so labelled columns win over inferred ones.
- Single memoized mapping reused on commit; `bulkAddChunked` with progress and quota-aware errors.
- `categoriesRepo.ensureMany` links/creates categories from the sheet.
- Playwright `e2e/import-offline.spec.ts`; 39 unit + 2 E2E tests green, build clean.

## Next steps

1. Commit when the user requests.
2. Optional: persist a saved column mapping per target for repeat imports.
3. Optional: extend E2E to subscriptions/budgets targets and an XLSX fixture.

## Open questions

None blocking. Auto-created categories are always `kind: 'expense'`. Transactions store a date only (no time-of-day) — inline editing is date-granular.
