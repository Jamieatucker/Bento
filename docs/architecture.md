# Architecture — FinanceTracker

## Overview

FinanceTracker is a **client-only** React SPA. Vite builds a static shell; a service worker caches assets for offline use; **Dexie (IndexedDB)** is the system of record. Feature modules own UI + domain services; the shell owns navigation, theme, and feature registration.

```mermaid
flowchart TB
  subgraph Client["Browser / PWA"]
    UI["React UI<br/>Shell + Feature Modules"]
    SW["Service Worker<br/>vite-plugin-pwa"]
    DB["Dexie / IndexedDB"]
    Import["Import Pipeline<br/>CSV · TSV · XLSX"]
  end

  User((User)) --> UI
  UI --> DB
  UI --> Import
  Import --> DB
  SW -. precache shell .-> UI
```

## Component map

| Layer | Responsibility | Location |
|-------|----------------|----------|
| Shell | Layout, nav, offline badge, theme tokens | `src/components/`, `src/App.tsx` |
| Features | Command (dashboard + Your Money cash planner), Subscriptions, Trip Budgets, Transactions, Settings (import + JSON snapshot) | `src/features/*` |
| Launchers | `Finance Tracker.app` → `open-terminal.applescript` (one Terminal window) → `./finance-tracker` (Node 18+, Vite, opens the profile that already has trip data) | project root |
| Charts | D3 layout (`pie` / `arc` / scales) + React SVG; categorical `CHART_PALETTE` | `src/components/charts/` |
| Data | Schema, FK enforcement, repositories | `src/db/` |
| Lib | Parsers, money/date helpers, burn/spend series | `src/lib/` |
| Styles | Tailwind + cyan/black/grey tokens | `src/styles/`, `src/index.css` |

## Data model (relational)

```mermaid
erDiagram
  CATEGORIES ||--o{ TRANSACTIONS : categorizes
  CATEGORIES ||--o{ SUBSCRIPTIONS : labels
  SUBSCRIPTIONS ||--o{ TRANSACTIONS : optional_link

  CATEGORIES {
    string id PK
    string name
    string kind
  }
  SUBSCRIPTIONS {
    string id PK
    string name
    number amount
    string cadence
    string categoryId FK
    string nextDueDate
  }
  BUDGETS {
    string id PK
    string name
    number limitAmount
    string startDate
    string endDate
    number cashOnHand
    json plannedItems
  }
  TRANSACTIONS {
    string id PK
    string date
    string description
    number amount
    string type
    string categoryId FK
    string subscriptionId FK
  }
```

**FK policy (app-enforced):** deleting a category nulls or blocks dependents per repository rules; deleting a subscription clears `transaction.subscriptionId`; subscriptions require a valid `categoryId` when set. Trip budgets are date-range timelines (start/end), not category envelopes.

**Trip lifecycle:** a trip stays until the user deletes it, or until today is past `endDate` plus the retention days from Settings (default 2). Automatic removal copies the trip into `removedTrips` for 30 days (Dexie v3); a user delete does not. Trip spend = Planned Expenses that are not marked already logged, plus expense transactions inside the window (`tripSpend`).

**Storage scope:** IndexedDB is per browser profile and origin. The launcher opens the Chromium profile whose `localhost:5173` database already holds trip records (a browser or profile set in config still wins), and bootstrap calls `navigator.storage.persist()` so the browser does not evict it as best-effort storage.

## Code flow

0. `Finance Tracker.app` → `open-terminal.applescript` runs `./finance-tracker` in one Terminal window (reuses Terminal's own startup window on a cold launch) → Vite on `:5173` → `open -na "<browser>" --args --profile-directory=<profile> URL`.
1. `main.tsx` → register PWA → mount `<App />`.
2. `App` runs `bootstrapDb` (persist request → seed categories → purge finished trips), re-purges when the tab becomes visible, and loads feature routes (hash tab router — no server).
3. Feature hooks call Dexie repositories; React state mirrors live queries (`useLiveQuery`).
4. Import: file → detect type → parse headers/numbers → build a column plan (normalized header match → substring → cell-content inference) → user may override any role via dropdowns → preview the plan and mapped row count → resolve category names to IDs (`categoriesRepo.ensureMany`) → commit the *already-mapped* drafts in `BULK_CHUNK_SIZE` chunks with progress. Rows missing a date get today's date and are edited later in the feature tab via `InlineDateField` + repository `update()`.

## Current workflow (implementation status)

**Shipped:** Vite + React + TS + Tailwind + Dexie + PWA; feature modules + Settings (import, retention days, 30-day removed-trip restore, JSON snapshot); WCAG 2 AA cyan/black/grey shell; D3 pie/bar/progress charts; Trip Budgets planner (Planned Expenses, Already logged) + Budget Timeline; Your Money cash planner on Command; trip retention (Settings, default end + 2 days) + persistent storage; single-window Mac app + launcher that detects the profile with data; SheetJS 0.20.3; trip-match toast on Transactions; wrapping tab labels; shared CRUD hooks; lazy `xlsx` chunk; idempotent category seed; unit + E2E tests; docs/diagrams (`diagrams/trip-money-fixes.md`).

**Runtime path:** `bootstrapDb` (once) → `requestPersistentStorage` → idempotent seed categories → `purgeExpiredTripsSafely` → hash feature → shared hooks + `useLiveQuery` → repository writes → IndexedDB. Spreadsheet `.xlsx` triggers dynamic `import('xlsx')`; ingest target selects transactions, subscriptions, or budgets.

```mermaid
flowchart LR
  App[Finance Tracker.app] --> OSA[open-terminal.applescript]
  OSA --> CLI[./finance-tracker]
  CLI --> Vite[Vite :5173]
  CLI --> Browser[Pinned browser profile]
  Browser --> Boot[bootstrapDb]
  Boot --> Persist[storage.persist]
  Boot --> Seed[seed categories]
  Boot --> Purge[purge trips past end + 2d]
  Boot --> Cmd[Command: Your Money + charts]
  Cmd --> Spend[tripSpend / planCash]
```

## Extension points

- New feature = folder under `src/features/<name>` + register in shell nav + optional Dexie store version bump; reuse `useFormFields` / `useCrudSubmit`.
- New chart = D3 for scales/layout in `src/lib/` + a React SVG in `src/components/charts/` ([D3 in React](https://d3js.org/getting-started)).
- Prefs KV can later use LocalForage without touching domain stores.
- Optional future cloud sync would sit behind a sync adapter; v1 has none.
