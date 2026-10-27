# Feature Overview — Launcher, Trip Persistence, Planned Expenses, Your Money (2026-10-27)

Six fixes shipped together. Diagram: `diagrams/trip-money-fixes.md`.

## What it does

1. **One Terminal window.** Double-clicking `Finance Tracker.app` opens exactly one Terminal window running the server, whether or not Terminal was already open.
2. **Trips stay through the retention window.** Default is two days after the end date (Settings can change it). A finished trip then sits in Removed trips for 30 days. The launcher opens the profile that already has the data.
3. **Planned Expenses fill the trip bar.** Trip spend = planned amounts not marked Already logged, plus expense transactions inside the trip. A blank Trip limit uses the trip's "Money I have", then the planned total.
4. **"Planned trip spend" is now "Planned Expenses".**
5. **Your Money lives on Command**, right under the summary tiles.
6. **Simpler Your Money summary.** "Allowance Breakdown" leads with the selected period unit (each week / month / year), then per day and the other units. "Spendable" and "Status" are one box; the overcommitted warning appears under the total only when spending exceeds cash.

## How it was implemented

| Fix | Code |
|-----|------|
| Single window | `Finance Tracker.app/Contents/Resources/open-terminal.applescript`. A cold launch of Terminal opens its own window, so the script runs the command in `window 1` instead of letting `do script` open a second. |
| Profile | `finance-tracker` scans Brave, Chrome, and Edge for a `localhost:5173` database with trip records. A profile set in config or the environment wins. |
| Retention | Settings stores the day count (default 2). `purgeExpired` uses the `endDate` index and moves finished trips into `removedTrips` for 30 days. |
| Durable storage | `src/lib/storagePersist.ts` calls `navigator.storage.persist()` at bootstrap. |
| Trip spend | `tripSpend` in `src/lib/budgetSpend.ts`, used by Trip Budgets and the Command bar chart. `resolveTripLimit` in `src/lib/tripPlan.ts`. |
| Your Money | `src/features/dashboard/CashPlanPanel.tsx`; `allowanceBreakdown`, `overcommitMessage`, `perYear` in `src/lib/cashPlan.ts`. |

## How to edit

- **Retention length:** Settings → Finished trips. Default is 2. `0` removes a trip the day after it ends.
- **Browser or profile:** create `.finance-tracker.local` in the project root (gitignored) to override detection:
  ```
  FINANCE_TRACKER_BROWSER=Brave Browser
  FINANCE_TRACKER_PROFILE=Default
  ```
  Profile is a Chromium profile *directory* (`brave://version` → Profile Path). Leave it empty for Safari/Firefox; leave the browser empty for the system default. Environment variables of the same name also work. `./finance-tracker --check` prints the exact open command.
- **What counts as trip spend:** edit `tripSpend`. Both tabs follow.
- **Allowance order:** edit the unit list in `allowanceBreakdown`.
- **Overcommitted copy:** `overcommitMessage`.

## Moving trips between browser profiles

Open the old profile → Settings → **Download backup .json**. Then open the app via `./finance-tracker` → Settings → restore that file. Restore replaces all data, so back up the target first if it has anything.

## Tests

- Unit: `tests/launcherTerminal`, `launcherProfile`, `tripRetention`, `tripExpenses`, `removedTrips`, `yourMoney`, `cashPlan`.
- E2E: `e2e/trip-budgets.spec.ts` (edit trip → bar keeps Planned Expenses) and `e2e/your-money.spec.ts`.
