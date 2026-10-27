# Launcher, Trip Persistence, Planned Expenses, Your Money (2026-10-27)

High-level picture of the six October 27 fixes. Overview: `docs/trip-money-fixes-overview.md`.

## 1. Launch: one Terminal window, one browser profile

```mermaid
flowchart TD
  App[Double-click Finance Tracker.app] --> Launcher[Contents/MacOS/launcher]
  Launcher --> OSA[open-terminal.applescript]
  OSA --> Running{Terminal already running?}
  Running -->|yes| NewWin[do script: one new window]
  Running -->|no| Cold[activate: Terminal opens its own window]
  Cold --> Reuse[do script in window 1]
  NewWin --> Script[./finance-tracker]
  Reuse --> Script
  Shell[Typed in Terminal] --> Script
  Script --> Vite[Vite dev server :5173]
  Script --> Detect{Config or env sets a profile?}
  Detect -->|yes| Chosen[Open that browser and profile]
  Detect -->|no| Scan[Scan Brave Chrome Edge for trip data]
  Scan --> Chosen
  Chosen --> IDB[(One IndexedDB per profile)]
```

## 2. Trip lifecycle

```mermaid
flowchart LR
  Save[Save trip] --> Store[(budgets store)]
  Boot[App start / tab visible] --> Persist["navigator.storage.persist()"]
  Boot --> Purge["purgeExpired: endDate index"]
  Purge --> Check{"today > endDate + retention days?"}
  Check -->|no| Keep[Keep: shows 'Kept until …']
  Check -->|yes| Bin[(removedTrips, 30 days)]
  Bin --> Restore[Settings: Restore]
  Restore --> Store
  User[User clicks Delete] --> Gone[Removed, not archived]
  Bin --> Forget[Dropped after 30 days]
```

## 3. Trip progress bar and Your Money

```mermaid
flowchart TB
  Planned[Planned Expenses not already logged] --> Spend[tripSpend]
  Txns[Expense transactions in start..end] --> Spend
  Spend --> TripBar[Trip Budgets: timeline bar]
  Spend --> CmdBars[Command: trip bars]
  Limit[resolveTripLimit: typed → Money I have → planned] --> TripBar

  Cash[Current money total + period] --> PlanCash[planCash]
  Trips[Overlapping trip limits] --> PlanCash
  Subs[Subscription burn] --> PlanCash
  PlanCash --> Allowance["Allowance Breakdown: selected unit first, then per day …"]
  PlanCash --> Spendable[Spendable over X]
  PlanCash --> Over{overcommitted?}
  Over -->|yes| Warn[Warning under the Spendable total]
  Over -->|no| Spendable
```

## Reading the diagram

1. The bundled AppleScript checks whether Terminal is running before talking to it, so a cold launch reuses Terminal's startup window.
2. Browser data is per profile. The launcher opens the profile that already has trip data, unless config or the environment names one.
3. Finished trips move to a 30-day restore list. A trip you delete yourself does not. Persistent storage keeps the browser from evicting them.
4. One `tripSpend` number drives both the Trip Budgets bar and the Command chart, so the tabs never disagree.
5. Your Money is on Command and reads the same trips and subscriptions it did before.
