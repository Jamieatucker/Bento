# Technical Notes — FinanceTracker

## Stack

| Concern | Choice | Why |
|---------|--------|-----|
| UI | React 19 + TypeScript | Typed components, ecosystem |
| Charts | D3 7 (`d3-shape`, `d3-scale`, `d3-interpolate`) | Layout math only; React owns the SVG ([getting started](https://d3js.org/getting-started)) |
| Build | Vite 6 | Fast DX, static output for PWA |
| CSS | Tailwind CSS 3 + CSS variables | Utility speed + Toonami tokens |
| DB | Dexie.js on IndexedDB | Async, large quota, indexes; relational modeling | 
| Offline shell | `vite-plugin-pwa` (Workbox) | Precache app shell; works without network |
| Spreadsheets | `xlsx` (SheetJS) **lazy-loaded** + custom CSV/TSV | Parse `.xlsx` without bloating the main chunk |
| Backup | Local JSON (`src/lib/backup.ts`) | Export/restore all Dexie stores on-device |
| Tests | Vitest + `fake-indexeddb` | Unit + DB pipeline tests in `tests/` |
| E2E | Playwright (Chromium) | Offline import smoke in `e2e/`, runs against the built PWA |
| Routing | Lightweight tab/hash router | No server routes; offline-safe |
| Forms | `useFormFields` + `useCrudSubmit` | Shared CRUD submit/error/busy across features |

**LocalForage:** allowed for simple prefs if needed; **domain data uses Dexie** so we get indexes, compound queries, and explicit FK-style fields across stores.

## Dev setup

```bash
./finance-tracker          # finds Node 18+, starts Vite, opens the profile that already has trip data
./finance-tracker --check  # prints Node, URL, and the exact browser open command
# or double-click "Finance Tracker.app" in this folder (one Terminal window, same command)

export PATH="$HOME/.local/n/bin:$PATH"   # only needed for the npm scripts below
npm install
npm run dev      # Vite dev server
npm test         # Vitest
npm run test:e2e # Playwright (builds + previews, needs `npx playwright install chromium` once)
npm run build    # Production + PWA assets (xlsx is a separate chunk)
```

Node on this machine: system may still be v16; use `~/.local/n/bin/node` (LTS) for install/build.

## Key decisions

1. **No backend** — eliminates cost and keeps data private; trade-off: no cross-device sync in v1.
2. **App-level foreign keys** — IndexedDB cannot declare SQL FKs; repositories validate IDs and cascade in transactions ([LocalStorage vs IndexedDB](https://shiftasia.com/community/localstorage-vs-indexeddb-choosing-the-right-solution-for-your-web-application/)).
3. **Feature folders** — each domain exports pages; shared hooks live in `src/hooks/`.
4. **USD display** — amounts are `number`; formatting is UI-only.
5. **PWA `display: standalone`** — installable on mobile/desktop for app-like offline use.
6. **Lazy SheetJS** — `import('xlsx')` only when parsing `.xlsx`; CSV/TSV never pull that chunk.
7. **Trusted imports only** — Excel is parsed with SheetJS **0.20.3** from the official tarball (`https://cdn.sheetjs.com/xlsx-0.20.3/xlsx-0.20.3.tgz`), not the abandoned npm `0.18.5` release (prototype pollution and ReDoS). `XLSX.read` skips styles, number formats, and VBA. Files over 15 MB (`MAX_SPREADSHEET_BYTES`) are rejected before parse. Still only open files you trust; nothing is uploaded.
8. **Lenient column mapping** — headers are normalized and matched loosely, then inferred from cell content; a row is only skipped when a required *value* (amount, or name+limit) is missing, never for an odd header or a blank date. Trade-off: occasional wrong-column guesses, mitigated by per-role override dropdowns (`TARGET_ROLES`) that re-map without re-uploading.
9. **Chunked writes** — imports commit `BULK_CHUNK_SIZE` (500) rows per transaction. A single huge `bulkAdd` can hit the storage quota and lose everything; chunks keep earlier rows, drive a progress readout, and turn quota failures into "wrote N rows" messages.
10. **Import creates categories** — a Category column resolves by case-insensitive name and is created when unknown (`categoriesRepo.ensureMany`), so imported rows keep their grouping instead of collapsing into Uncategorized. First spelling seen wins the display name.
11. **WCAG 2 AA UI** — 18px root type, 4.5:1 contrast on black (`THEME` in `src/lib/contrast.ts`), 44px targets, visible `:focus-visible`, skip link. Chrome is cyan / black / grey (danger red is reserved for errors). Pie slices use a separate categorical palette (`CHART_PALETTE`) so neighboring entries stay distinct; each fill is ≥3:1 on the panel (WCAG 1.4.11) and the legend names the slice (1.4.1).
12. **Your Money (cash planner)** — lives on the Command tab (`src/features/dashboard/CashPlanPanel.tsx`). Stores current cash + horizon (weeks / months / years) in `localStorage` and subtracts overlapping trip timelines + subscription burn via `planCash`. Under the three inputs: Allowance Breakdown + Already planned (pair), then one full-width Spendable box. `allowanceBreakdown` leads with the selected unit, then per day and the other everyday units (per year only when years is selected). `overcommitMessage` adds the warning under the Spendable total only when overcommitted.
13. **Import upserts** — a re-import of the same subscription/budget name or the same transaction date+description updates the existing row (`importMatch` keys) instead of creating a duplicate.
14. **D3 charts without fighting React** — `pie` / `arc` / `scaleBand` / `scaleLinear` compute geometry; JSX renders `<path>` / `<rect>`. Subscription slices use monthly equivalent so weekly and annual charges share one pie. Command shows that pie, trip-budget bars (spent vs limit), and a read-only transactions table. Trip Budgets adds a planned-spend pie and a D3 `ProgressBar` for plan-vs-cash and spent-vs-limit.
15. **Edit-scroll** — Subscriptions `Edit` sets the form and `scrollIntoView`s `#subscription-edit-details` so the viewport follows the form, not the list row.
16. **Trip Budgets** — Dexie v2 stores each budget as a date-range timeline (`startDate`/`endDate`, `limitAmount`, `cashOnHand`, `plannedItems`). Old period/category envelopes normalize via `normalizeBudget`. The planner pie uses `plannedSlices`; the timeline progress bar uses `spentInTimeline` (expense transactions whose date is inside the window). `todayIsoDate` is the local calendar day so evening US dates do not jump to the next UTC day.
17. **Settings tab** — the last nav item is labeled Settings (`#import` and `#settings` both open it). Spreadsheet import and JSON snapshot download/restore live there so a trip copy of the ledger is one tap.
18. **Trip-match toast** — committing or re-dating a transaction whose date falls in a timeline shows a fixed `Toast` for `TRIP_TOAST_MS` (4000). Matching is `timelinesForDate` / `describeTripMatch`. The popup is `position: fixed` and does not change tab or page padding.
19. **Responsive labels** — primary tabs `flex-wrap` with `break-words` so Command / Subscriptions / Trip Budgets / Transactions / Settings stay visible on a 375px phone. Timeline names on Trip Budgets use `min-w-0 break-words`.
20. **Single Terminal window** — `Finance Tracker.app/Contents/Resources/open-terminal.applescript` checks `application "Terminal" is running` before any `tell`. Cold launch: `activate` (Terminal opens its own window) → `do script … in window 1`. Warm: plain `do script` (one new window). The old inline `activate` + `do script` left a blank second window.
21. **Browser profile** — `./finance-tracker` scans Brave, Chrome, and Edge profile directories for a `localhost:5173` IndexedDB that contains trip records (`plannedItems` / `limitAmount`) and opens the one with the most of those records (`detect_data_profile`). A tiny empty database is ignored. An explicit `FINANCE_TRACKER_BROWSER` / `FINANCE_TRACKER_PROFILE` in the environment or `.finance-tracker.local` wins. `FINANCE_TRACKER_DETECT=0` skips the scan and uses Brave `Default`. Missing browser → `open URL`. `--check` prints which profile and why.
22. **Trip retention + durable storage** — default is 2 days (`TRIP_RETENTION_DAYS`); Settings stores a whole number 0–3650 in `localStorage` (`loadTripRetentionDays`). `isTripExpired` is `today > endDate + days`. `budgetsRepo.purgeExpired` queries the `endDate` index (`below` the cutoff) instead of reading every trip, archives matches into `removedTrips` (Dexie v3), and drops archive rows after 30 days. A trip the user deletes is not archived. Runs at bootstrap, on tab focus, and when the Settings value is saved. `requestPersistentStorage` asks for `navigator.storage.persist()` and never throws.
23. **Trip spend** — `tripSpend` = Planned Expenses not marked `logged` + `spentInTimeline`. Items with `logged: true` stay in the plan pie and in `alreadyLogged`, and are left out of the bar. Shared by the timeline `ProgressBar` and Command `budgetBars`. Blank Trip limit → `resolveTripLimit` (typed → trip cash → planned total).

## Design patterns

- **Repository** per store (`categoriesRepo`, `subscriptionsRepo`, …).
- **Idempotent seed** — stable category IDs + shared bootstrap promise (StrictMode-safe).
- **Live query** hooks (`useFinanceLive`) for reactive UI.
- **CRUD form hooks** — `useFormFields` / `useCrudSubmit` for create forms.
- **Column plan** — roles resolved once per sheet (`planColumns`), overridden by the UI, then applied per row; the Import page maps once (`useMemo`) and commits that same result.
- **Pure parsers** in `src/lib/` — unit-tested without IndexedDB; `fake-indexeddb` covers the end-to-end import path.
- **D3-in-JSX** — chart helpers (`subscriptionBurn`, `budgetSpend`, `chartColors`) stay pure; components only draw.
- **CSS variables** for theme: `--ft-void` (black), `--ft-cyan`, `--ft-mute` (grey).

## Constraints

- Must run with network disabled after first load/install.
- Accept `.csv`, `.tsv`, `.xlsx` for spreadsheet import (extension **or** MIME).
- Import commit target: transactions, subscriptions, or budgets (`mapSheetTo*` in `spreadsheetParse.ts`).
- Dates are stored as `YYYY-MM-DD` (no time-of-day); imported blanks default to today and are editable inline.
- JSON backup replace-restores all stores; export before restore.
- Modular components: avoid cross-feature deep imports.
- Feature overview docs ≤500 words in `docs/`.
- Diagrams in `diagrams/`; progress in `tasks/changelog.md`.

## Testing strategy

- Pure logic (parse, FK helpers, trip/timeline math, backup JSON, seed IDs) → Vitest (`tripPlan`, `budgetSpend`, `cashPlan`, `id`, `tripRetention`, `tripExpenses`, `yourMoney`).
- Launchers → `launcher`, `launcherTerminal` (AppleScript structure + `osacompile`), `launcherProfile` (`--check` open command, env + `.finance-tracker.local`).
- Playwright: `trip-budgets` (edit trip keeps Planned Expenses in the bar), `your-money` (Command placement, breakdown order, overcommitted copy). Run with `E2E_PORT=<free port>` if `:4173` is taken.
- File routing tests cover `.csv` / `.tsv` / `.xlsx` via `parseSpreadsheetFile`.
- Playwright (`e2e/`): Settings import + offline shell, Trip Budgets planner → in-range transaction fills the bar and shows the toast, phone-width tab labels.
