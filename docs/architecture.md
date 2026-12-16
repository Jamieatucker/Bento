# Architecture — Bento

## Overview

Bento is a **client-only** React SPA. Vite builds a static shell; a service worker caches assets for offline use; **Dexie (IndexedDB)** is the system of record. Feature modules own UI + domain services. The shell owns the bento tray, navigation, theme tokens, and PWA install chrome.

```mermaid
flowchart TB
  subgraph Client["Browser / PWA"]
    UI["React UI<br/>Bento tray + Feature Modules"]
    SW["Service Worker<br/>sw.js"]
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
| Tokens | Brown / black / red CSS variables | `src/theme/tokens.css` |
| Atoms | Button styles, skip link, brand mark | `src/components/atoms/` |
| Molecules | Bento cell (compartment panel) | `src/components/molecules/` |
| Organisms | Tray grid, nav, header, install banner | `src/components/organisms/` |
| Features | Digest, Subscriptions, Trip Budgets, Transactions, Settings | `src/features/*` |
| Charts | D3 layout + React SVG | `src/components/charts/` |
| Data | Schema, FK enforcement, repositories | `src/db/` |
| Lib | Parsers, money/date helpers, burn/spend series | `src/lib/` |
| PWA | Manifest, icons, Workbox `sw.js` | `public/`, `vite.config.ts` |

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

**FK policy:** unchanged from Finance-Tracker. Trip budgets remain date-range timelines. Automatic removal archives into `removedTrips` for 30 days.

**Storage scope:** IndexedDB database name remains `FinanceTrackerDB` so a visual rebrand does not drop existing records.

## Code flow

1. `index.html` links `./manifest.json`. `main.tsx` registers the service worker and mounts `<App />`.
2. `App` runs `bootstrapDb`, then shows the bento tray and hash tabs.
3. Feature hooks call Dexie repositories; React state mirrors live queries.
4. Import mapping, chunked writes, and backup restore are unchanged.

## UI composition

```mermaid
flowchart TD
  App[App shell] --> Header[Brand + OfflineBadge]
  App --> Nav[NavTabs]
  App --> Tray[BentoGrid]
  Tray --> Digest[Digest compartments]
  Tray --> Subs[Subscriptions]
  Tray --> Trips[Trip Budgets]
  Tray --> Ledger[Transactions]
  Tray --> Settings[Settings]
  Digest --> Money[Your Money]
  Digest --> Charts[Pie details + phone name chips / bars / table]
  App --> BackTop[Back to top]
```

## Current workflow

**Shipped toward Bento:** relative-path PWA files, brown/black/red tokens, modular compartments, Japanese typography, safe-area padding. Finance CRUD, import, retention, and Your Money math stay as they were. Digest is the home tray. JSON backups download as `bento-backup-[date].json`. After the user grants notification permission, the client warns when a subscription bill is overdue or due within three days. Reminder snapshots live in `BentoNotifyDB`; the service worker can also read subscription rows from `FinanceTrackerDB`. The Digest subscription pie shows slice details on hover, tap, or focus. Phones and coarse-pointer screens also get 44px name chips so users can browse every subscription without tapping a thin wedge. Chip rows move with arrow keys. The selected slice is remembered for the browser session when switching tabs. Pie slices, chips, and the details pane share `sliceCaption`. A Back to top control appears after the page scrolls. The SVG favicon is imported from `src/favicon.svg`. GitHub Pages publishes the Vite `dist/` build from `.github/workflows/pages.yml` at `https://jamieatucker.github.io/Bento/`. Desktop keyboard users still get a skip-to-content link; phone and coarse-pointer PWAs hide it so it cannot sit in the iOS island or status-bar band.

## Extension points

- New feature = folder under `src/features/<name>` + nav entry + optional Dexie version bump.
- New compartment = wrap the feature block in `BentoCell` inside `BentoGrid`.
- Theme retune = edit hex values in `src/theme/tokens.css` and `THEME` in `src/lib/contrast.ts`.
