# Feature Overview — Launcher, Trip Persistence, Planned Expenses, Your Money (2026-10-27)

Six fixes shipped together. Diagram: `diagrams/trip-money-fixes.md`.

## What it does

1. **One Terminal window.** Double-clicking `Finance Tracker.app` opens exactly one Terminal window running the server, whether or not Terminal was already open.
2. **Trips stay until two days after they end.** A trip ending Oct 20 is kept through Oct 22 and removed on Oct 23. In-progress and future trips are never removed. Each timeline row shows "Kept until …". The launcher always opens the same browser profile, so trips no longer look "gone".
3. **Planned Expenses fill the trip bar.** Trip spend = Planned Expenses + expense transactions dated inside the trip. Editing a trip's amounts and saving updates the bar instead of leaving $0. A blank Trip limit uses the trip's "Money I have", then the planned total.
4. **"Planned trip spend" is now "Planned Expenses".**
5. **Your Money lives on Command**, right under the summary tiles.
6. **Simpler Your Money summary.** "Allowance Breakdown" leads with the selected period unit (each week / month / year), then per day and the other units. "Spendable" and "Status" are one box; the overcommitted warning appears under the total only when spending exceeds cash.

## How it was implemented

| Fix | Code |
|-----|------|
| Single window | `Finance Tracker.app/Contents/Resources/open-terminal.applescript`. A cold launch of Terminal opens its own window, so the script runs the command in `window 1` instead of letting `do script` open a second. |
| Profile pin | `finance-tracker` → `open_command` / `open_app`. Default: Brave, profile directory `Default` ("Browsing"). |
| Retention | `src/lib/tripRetention.ts` (`TRIP_RETENTION_DAYS`, `tripKeptUntil`, `isTripExpired`) + `budgetsRepo.purgeExpired`. Runs in `bootstrapDb` and whenever the tab becomes visible (`App.tsx`). |
| Durable storage | `src/lib/storagePersist.ts` calls `navigator.storage.persist()` at bootstrap. |
| Trip spend | `tripSpend` in `src/lib/budgetSpend.ts`, used by Trip Budgets and the Command bar chart. `resolveTripLimit` in `src/lib/tripPlan.ts`. |
| Your Money | `src/features/dashboard/CashPlanPanel.tsx`; `allowanceBreakdown`, `overcommitMessage`, `perYear` in `src/lib/cashPlan.ts`. |

## How to edit

- **Retention length:** change `TRIP_RETENTION_DAYS`. Set it very high to effectively disable auto-delete.
- **Browser or profile:** create `.finance-tracker.local` in the project root (gitignored):
  ```
  FINANCE_TRACKER_BROWSER=Brave Browser
  FINANCE_TRACKER_PROFILE=Default
  ```
  Profile is a Chromium profile *directory* (`brave://version` → Profile Path). Leave it empty for Safari/Firefox; leave the browser empty for the system default. Environment variables of the same name also work. `./finance-tracker --check` prints the exact open command.
- **What counts as trip spend:** edit `tripSpend`. Both tabs follow.
- **Allowance order:** edit the unit list in `allowanceBreakdown`.
- **Overcommitted copy:** `overcommitMessage`.

## Moving trips between browser profiles

Open the old profile → Settings → **Download backup .json**. Then open the app via `./finance-tracker` (pinned profile) → Settings → restore that file. Restore replaces all data, so back up the target first if it has anything.

## Tests

- Unit: `tests/launcherTerminal`, `launcherProfile`, `tripRetention`, `tripExpenses`, `yourMoney`, `cashPlan`.
- E2E: `e2e/trip-budgets.spec.ts` (edit trip → bar keeps Planned Expenses) and `e2e/your-money.spec.ts`.
