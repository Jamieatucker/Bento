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
  Script --> Open{Pinned browser installed?}
  Open -->|yes| Pinned["open -na Brave --profile-directory=Default"]
  Open -->|no| Default[open URL in system default]
  Pinned --> IDB[(One IndexedDB per profile)]
```

## 2. Trip lifecycle

```mermaid
flowchart LR
  Save[Save trip] --> Store[(budgets store)]
  Boot[App start / tab visible] --> Persist["navigator.storage.persist()"]
  Boot --> Purge[budgetsRepo.purgeExpired]
  Purge --> Check{"today > endDate + 2 days?"}
  Check -->|no| Keep[Keep: shows 'Kept until …']
  Check -->|yes| Delete[bulkDelete]
  User[User clicks Delete] --> Delete
```

## 3. Trip progress bar and Your Money

```mermaid
flowchart TB
  Planned[Planned Expenses] --> Spend[tripSpend]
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
2. Browser data is per profile. Pinning the profile keeps every launch on the same IndexedDB.
3. Trips are removed only by the user or by the retention check. Persistent storage keeps the browser from evicting them.
4. One `tripSpend` number drives both the Trip Budgets bar and the Command chart, so the tabs never disagree.
5. Your Money is on Command and reads the same trips and subscriptions it did before.
