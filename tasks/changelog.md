# Changelog — FinanceTracker

## 2026-10-27

### Follow-ups: already logged, 30-day restore, retention setting, profile detection, SheetJS

- **Already logged.** Each Planned Expense has a checkbox. Checked amounts stay in the plan pie and are left out of the trip progress bar, so a purchase that is also a transaction is not counted twice. The bar notes the amount that was skipped.
- **30-day restore bin.** Automatic cleanup moves a finished trip into `removedTrips` (Dexie v3) instead of dropping it. Settings lists those trips with Restore and Delete now, plus a JSON download. Rows older than 30 days are deleted on the next cleanup. Deleting a trip yourself does not archive it. Full JSON snapshots include the bin when it exists; older backups leave the bin alone.
- **Retention is a setting.** Settings → Finished trips, whole days 0–3650, default 2, stored in `localStorage`. Saving it runs cleanup immediately. The "Kept until" line uses the same value.
- **Cleanup uses the endDate index** (`where('endDate').below(cutoff)`) instead of reading every trip. Blank end dates still fall through that range and are checked against the start date.
- **Launcher picks the profile that already has data.** Brave, Chrome, and Edge are scanned for a `localhost:5173` database with trip records. A profile or browser set in `.finance-tracker.local` or the environment still wins. `FINANCE_TRACKER_DETECT=0` keeps the Brave Default fallback. `./finance-tracker --check` prints the choice.
- **SheetJS 0.20.3.** Replaced the abandoned npm `xlsx@0.18.5` (prototype pollution and ReDoS advisories) with the official patched build. The parser skips styles and macros, and files over 15 MB are rejected. `npm audit --omit=dev` reports no vulnerabilities.
- Tests: 121 unit, 5 Playwright.

## 2026-10-27

### Launcher, trip persistence, Planned Expenses, Your Money on Command

- **One Terminal window.** `Finance Tracker.app` now runs `Contents/Resources/open-terminal.applescript`. When Terminal was not running, a cold launch opened Terminal's own default window *and* a second `do script` window (the blank one). The script now reuses that startup window, and opens one new window when Terminal is already running. Verified live: cold launch → 1 window running the server.
- **Trips no longer vanish.** Root cause: Brave keeps a separate IndexedDB per profile; trips were saved in the "Content" profile but the launcher opened whichever profile was in front ("Browsing"). `./finance-tracker` now always opens Brave's `Default` ("Browsing") profile (`open -na … --profile-directory=Default`), configurable in `.finance-tracker.local` or env. Bootstrap also requests `navigator.storage.persist()` so the data is not evicted as best-effort storage.
- **Trip retention.** Trips stay until the user deletes them or two days after the end date (`TRIP_RETENTION_DAYS`; a trip ending Oct 20 is removed on Oct 23). Runs at startup and when the tab becomes visible. Each timeline shows "Kept until …".
- **Planned Expenses fill the trip bar.** The timeline and Command bars use `tripSpend` = Planned Expenses + in-window expense transactions, so editing a trip's amounts no longer leaves the bar at $0. A breakdown line shows both parts. A blank Trip limit now falls back to the trip's cash, then the planned total (`resolveTripLimit`).
- **Rename:** "Planned trip spend" → **Planned Expenses** (pie titles and the add button too).
- **Your Money moved to Command**, right under the summary tiles; removed from Trip Budgets.
- **Your Money summary:** "Weekly allowance" → **Allowance Breakdown**, leading with the selected unit (each week / month / year), then per day and the other units. "Spendable over X" and "Status" are one box; the overcommitted warning appears under the total only when overcommitted (`overcommitMessage`).
- Tests: 107 unit (new `launcherTerminal`, `launcherProfile`, `tripRetention`, `tripExpenses`, `yourMoney`) + 5 Playwright (new `your-money`, extended `trip-budgets`).
- Docs: `docs/trip-money-fixes-overview.md`, `diagrams/trip-money-fixes.md`; Memory Files, README.
- Repo initialized with git: baseline commit, four sibling feature branches (`fix/launcher-single-terminal`, `fix/trip-persistence`, `feat/trip-planned-expenses`, `feat/your-money-command`) merged into `main`.

## 2026-10-17

### Settings tab, trip-match toast, wrapping labels

- Renamed the **Import** tab to **Settings**. Spreadsheet import and JSON snapshot download/restore stay on that page (`#import` and `#settings`).
- Transactions: a fixed popup appears for four seconds when a saved or re-dated transaction falls inside a trip timeline (`timelinesForDate`, `Toast`).
- Tab labels and Budget Timeline names wrap (`flex-wrap` / `break-words`) so they stay visible on phone-width screens without changing page padding.
- Launchers unchanged: `./finance-tracker` and `Finance Tracker.app` serve this web app.

## 2026-10-17

### Trip Budgets (vacation planner + Budget Timeline)

- Tab renamed from Budgets to **Trip Budgets**. **Budget Envelope** is now **Budget Timeline**: a named limit between Start Date and End Date (Category and Period removed).
- Trip planner: cash on hand vs planned spend (Rideshare, Food, Events, Lodging, Other). D3 pie of the plan; D3 progress bar of plan vs cash. Saving writes a timeline.
- Expense transactions dated inside a timeline window fill that timeline’s spent-vs-limit bar (`spentInTimeline`).
- Dexie schema v2 (`startDate`, `endDate`, `cashOnHand`, `plannedItems`); `normalizeBudget` upgrades old envelopes and backups.
- `todayIsoDate` uses the local calendar date so evening US sessions do not store the next UTC day.
- Launchers unchanged: `./finance-tracker` and `Finance Tracker.app` serve this web app.

## 2026-10-17

### Cash planner leftover in Status

- Status now prints how much is left over after the chosen weeks / months / years (or that nothing is left when overcommitted).

## 2026-10-17

### Cash planner layout

- Budgets “Your money” summary: **Spendable over X** is a full-width top row; **Status** is a full-width bottom row. Weekly allowance and Already planned stay side by side in the middle.

## 2026-10-17

### Distinct pie colors (WCAG 2)

- Replaced the cyan→grey interpolation with a 10-hue categorical palette (`CHART_PALETTE`) so neighboring subscription slices are easy to tell apart.
- Each fill is ≥4.5:1 on black and ≥3:1 on the panel. Slices are separated by a 3px black stroke and a small `padAngle`. Legend labels remain, so color is not the only cue.

## 2026-10-17

### Command charts, subscription pie, edit-scroll, icon

- Clicking **Edit** on Subscriptions scrolls the viewport to `#subscription-edit-details` (the Edit details form sits under the pie, so the list row is no longer the focus).
- D3 pie of active subscription prices (monthly equivalent) at the top of Subscriptions, above Edit details. Same pie on Command. See [D3 getting started](https://d3js.org/getting-started).
- Command tab: subscription pie, budget spent-vs-limit bar graph, formatted transactions table.
- Mac app icon and `public/favicon.svg` use the cyan / black / grey palette (magenta and lime removed).
- Launchers unchanged: `./finance-tracker` and `Finance Tracker.app` serve this web app.

## 2026-10-17

### Subscription categories, import upsert, subscription edit

- Seeded **Insurance** and **Other** (Housing / Transport / Food already existed). Subscriptions dropdown lists those five first.
- Import `bulkAdd` now upserts by match key: subscription/budget name (case/space-insensitive), transaction date + description. Re-importing the same CSV updates the existing row.
- Subscriptions tab: Edit loads name, amount, cadence, category, next due, and notes into the form; Save changes writes the same record.

## 2026-10-17

### WCAG 2 UI, cyan/black/grey, cash planner

- Type and targets sized for WCAG 2 AA: 18px root, 4.5:1 contrast on black, 44px controls, skip link, visible focus, `role="alert"` on errors. Palette is cyan primary, black secondary, grey tertiary (magenta/lime removed).
- Budgets tab: "Your money" planner takes current cash plus a weeks/months/years horizon and shows remaining spend, weekly/daily/monthly allowance, and envelope + subscription commitments (`planCash`).
- `Finance Tracker.app` and `./finance-tracker` are unchanged launchers; they serve this updated web app.

## 2026-10-17

### Click-to-run Mac app

- Added `finance-tracker` in the project root: finds Node 18+ (so the system Node 16 is skipped), installs dependencies on first launch, starts Vite on port 5173, and opens the browser. If the app is already running, it only opens the browser.
- Added `Finance Tracker.app` next to that command. Double-clicking it opens Terminal and runs `./finance-tracker`. The app has to stay in the project folder.
- README "Running the app locally" now leads with the double-click path.

## 2026-09-08

### README: "Running the app locally"

- Step-by-step run guide aimed at picking the project back up months later: the Node 18+/`~/.local/n` PATH requirement (a fresh shell still resolves Node 16), install, `npm run dev` at `:5173`, and `build` + `preview` at `:4173` for offline/PWA testing.
- Added a command table (dev / build / preview / test / test:e2e / lint) and a troubleshooting table (wrong Node, port in use, stale service worker, resetting `FinanceTrackerDB`, unmapped import rows).
- Noted that IndexedDB data is per-origin, so `:5173` and `:4173` hold separate data — export a JSON backup before wiping.

## 2026-09-08

### Import hardening: overrides, single-pass mapping, categories, E2E

- **Column overrides (S1):** every role in `TARGET_ROLES` gets a dropdown (`Auto → <column>`, `— none —`, or any header). Overrides may reuse one column for two roles (e.g. Category as both budget name and category); auto-detection still enforces uniqueness. A wrong guess is now a two-click fix instead of a re-upload.
- **Two-phase planning:** all roles attempt a header match before any role falls back to content inference, so a labelled `Category` column is no longer swallowed by inferred `Description`.
- **Map once (S2):** the Import page memoizes `mapSheetForTarget` per (sheet, target, overrides) and commits that exact result — large workbooks are no longer mapped twice.
- **Chunked writes (S2):** `bulkAddChunked` commits `BULK_CHUNK_SIZE` (500) rows per transaction with a progress callback, keeps earlier chunks on failure, and rewrites quota errors as "wrote N rows". Closes error doc F3.
- **Category mapping (S3):** `categoriesRepo.ensureMany` resolves sheet category names case-insensitively and creates unknown ones (first spelling wins); imported rows link to real categories instead of Uncategorized.
- **Playwright smoke (S3):** `e2e/import-offline.spec.ts` drives the built PWA — import with an override + reset, category linkage, inline date edit surviving reload, then `setOffline(true)` + reload to prove the service worker shell and IndexedDB data hold up.
- Tests: 39 unit (Vitest) + 2 E2E (Chromium). `npm run test:e2e` added.

## 2026-09-08

### Import mapping rewrite (fixes "no rows mapped")

- **Root cause:** header lookup used exact lowercase equality, so `Amount (USD)`, `Monthly Cost`, `Monthly Limit`, `Item`, `Cost`, `Debit`, and `Category` matched nothing and every row was dropped. Transactions additionally hard-required a date column. See error doc F6.
- **Loose header matching:** headers normalized (lowercase, punctuation/space stripped) → exact match first, then substring, with each role claiming a distinct column.
- **Content inference:** when a role has no header match, the column is inferred from cell content (numeric / date-like / text ratios ≥ 0.6), so unlabeled sheets (`Col1,Col2,Col3`) still import.
- **Date fallback:** `normalizeIsoDate` accepts ISO, `MM/DD/YYYY`, `M/D/YY`, and textual dates using local time (no UTC day shift); blank or junk dates fall back to today instead of dropping the row.
- **Sheet-level mappers:** `mapSheetToTransactions` / `mapSheetToSubscriptions` / `mapSheetToBudgets` return `{ drafts, skipped, plan }`; `rowTo*Draft` are thin wrappers.
- **Import UI:** live mapping preview (`describePlan`) shows the chosen column per role and how many rows will import; failures name the missing role instead of a fixed header list.
- **Inline date editing:** `InlineDateField` + `subscriptionsRepo.update` / `budgetsRepo.update` / `transactionsRepo.update` let users fix due / start / transaction dates in their own tabs.
- Tests: header/inference/date-coercion cases plus a `fake-indexeddb` end-to-end pipeline test (sheet → IndexedDB → date edit).

### Import targets: subscriptions & budgets

- Spreadsheet ingest can commit rows to **transactions**, **subscriptions**, or **budgets** (UI target selector).
- Added `rowToSubscriptionDraft` / `rowToBudgetDraft` + `subscriptionsRepo.bulkAdd` / `budgetsRepo.bulkAdd`.
- Tests cover subscription/budget header mapping; docs + diagram updated.

### Hardening & extensions

- **Seed ConstraintError fix:** idempotent category seed with stable IDs (`cat_*`) + shared `bootstrapDb` / seed in-flight promise (React StrictMode-safe). See error doc F4.
- **Lazy-load SheetJS:** `parseXlsxArrayBuffer` uses `import('xlsx')`; main JS ~324 kB, `xlsx` chunk ~424 kB (was ~650 kB monolith).
- **JSON backup:** `src/lib/backup.ts` + Import page export/restore UI; replace-all restore in one Dexie transaction.
- **Shared CRUD hooks:** `useFormFields` / `useCrudSubmit` + `useFinanceLive`; feature forms refactored.
- **Import reliability:** detect `.csv` / `.tsv` / `.xlsx` by extension **or** MIME; drag-drop; File round-trip tests; SheetJS advisory called out in UI + docs.
- Docs/diagrams/tasks updated for the above.

### Memory & inception

- Initialized core Memory Files: PRD, architecture, technical, tasks plan, active context.
- Scoped v1: offline PWA; subscriptions; biweekly/monthly/annual budgets; transactions; CSV/TSV/XLSX import; Dexie IndexedDB; Toonami/cyberpunk UI; React + TS + Tailwind + Vite.
- Documented stack decisions (Dexie for domain data; app-level FK integrity; no server).
- Noted Node tooling: prefer `~/.local/n` Node 24 over system Node 16 for Vite 6+.

### Implementation (v1 ship)

- Scaffolded Vite React-TS app; added Dexie, Tailwind 3, vite-plugin-pwa, Vitest, SheetJS, self-hosted Orbitron/Rajdhani/Share Tech Mono fonts.
- Data layer: `FinanceTrackerDB` stores for categories, subscriptions, budgets, transactions; seed categories; repository FK validation and cascades.
- Features: Subscriptions, Budgets, Transactions, Import, Dashboard; hash navigation; offline badge.
- Toonami-inspired HUD UI (responsive).
- Docs: `docs/feature-overview.md`; `diagrams/system-overview.md`; Memory Files.
