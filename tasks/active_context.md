# Active Context — FinanceTracker

## Current focus

Follow-ups shipped on `main`: Already logged checkbox, 30-day removed-trip bin, retention days in Settings, endDate-index cleanup, launcher profile detection, SheetJS 0.20.3.

## Recent changes (2026-10-27) — follow-ups

- `PlannedItem.logged` is optional. `tripSpend` leaves checked items out of the bar and reports them as `alreadyLogged`.
- Dexie v3 `removedTrips`. `purgeExpired` archives, then prunes rows older than `REMOVED_TRIP_KEEP_DAYS` (30). Settings restores them. User delete does not archive.
- Retention days: `ft.tripRetention.v1` in localStorage, Settings control, default 2.
- Launcher scans Chromium profiles unless browser/profile is set or `FINANCE_TRACKER_DETECT=0`.
- `xlsx` dependency is the official 0.20.3 tarball. Parse cap is 15 MB.

## Current focus (previous)

2026-10-27 batch shipped and merged to `main`: single-window Mac app, profile-pinned launcher, trip retention (end + 2 days) + persistent storage, Planned Expenses in the trip bar, Your Money on Command with Allowance Breakdown + combined Spendable box.

## Recent changes (2026-10-27) — launcher, trips, Your Money

- Mac app → `open-terminal.applescript`: cold launch reuses Terminal's startup window, warm launch opens one window. Live-verified both paths.
- "Trips cleared" root cause: per-profile IndexedDB in Brave (trips in "Content"/`Profile 4`, launcher landing in "Browsing"/`Default`). User chose to pin **Browsing** (`Default`) and move trips with a JSON snapshot.
- Retention: user chose "keep through end + 2, remove on end + 3". `TRIP_RETENTION_DAYS = 2`.
- Trip bar: user chose **Planned Expenses + in-window transactions**; blank limit → **Money I have**, then planned total.
- Your Money moved to `src/features/dashboard/CashPlanPanel.tsx`; `describeCashPlanStatus` replaced by `overcommitMessage`; `allowanceBreakdown` + `perYear` added.
- Git initialized: baseline `26f5e4d` + four sibling branches merged.

## Active decisions (2026-10-27)

| Decision | Choice |
|----------|--------|
| Browser profile | Brave `Default` ("Browsing"); override via `.finance-tracker.local` / env |
| Trip retention | Remove when `today > endDate + 2` (local dates); never in-progress/future |
| Trip spend | `plannedTotal(plannedItems) + spentInTimeline` |
| Blank trip limit | typed → trip cash → planned total |
| Allowance order | selected unit, then day + other everyday units (year only when selected) |
| Commits | Sibling branches off one base, merged into `main` |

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

1. Optional: persist a saved column mapping per target for repeat imports.
2. Optional: extend E2E to subscriptions/budgets targets and an XLSX fixture.
3. If `./finance-tracker --check` opens the wrong profile, set `FINANCE_TRACKER_PROFILE` in `.finance-tracker.local`. Detection prefers the database with the most trip-record markers, then the larger file.

## Open questions

None blocking. Restoring an old JSON backup with past trips will auto-remove those trips on next load (they are past retention). Auto-created categories are always `kind: 'expense'`. Transactions store a date only (no time-of-day) — inline editing is date-granular.
