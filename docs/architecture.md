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
| Features | Command (dashboard), Subscriptions, Trip Budgets, Transactions, Settings (import + JSON snapshot) | `src/features/*` |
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

## Code flow

1. `main.tsx` → register PWA → mount `<App />`.
2. `App` loads feature routes (hash or simple tab router — no server).
3. Feature hooks call Dexie repositories; React state mirrors live queries (`useLiveQuery`).
4. Import: file → detect type → parse headers/numbers → build a column plan (normalized header match → substring → cell-content inference) → user may override any role via dropdowns → preview the plan and mapped row count → resolve category names to IDs (`categoriesRepo.ensureMany`) → commit the *already-mapped* drafts in `BULK_CHUNK_SIZE` chunks with progress. Rows missing a date get today's date and are edited later in the feature tab via `InlineDateField` + repository `update()`.

## Current workflow (implementation status)

**Shipped:** Vite + React + TS + Tailwind + Dexie + PWA; feature modules + Settings (import + JSON snapshot); WCAG 2 AA cyan/black/grey shell; D3 pie/bar/progress charts; Trip Budgets planner + Budget Timeline; cash planner; trip-match toast on Transactions; wrapping tab labels; shared CRUD hooks; lazy `xlsx` chunk; idempotent category seed; unit tests; docs/diagrams.

**Runtime path:** `bootstrapDb` (once) → idempotent seed categories → hash feature → shared hooks + `useLiveQuery` → repository writes → IndexedDB. Spreadsheet `.xlsx` triggers dynamic `import('xlsx')`; ingest target selects transactions, subscriptions, or budgets.

## Extension points

- New feature = folder under `src/features/<name>` + register in shell nav + optional Dexie store version bump; reuse `useFormFields` / `useCrudSubmit`.
- New chart = D3 for scales/layout in `src/lib/` + a React SVG in `src/components/charts/` ([D3 in React](https://d3js.org/getting-started)).
- Prefs KV can later use LocalForage without touching domain stores.
- Optional future cloud sync would sit behind a sync adapter; v1 has none.
