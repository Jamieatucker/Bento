# System Overview Diagram

High-level picture of FinanceTracker for visual learners.

```mermaid
flowchart TB
  subgraph Shell["App Shell (React + Tailwind)"]
    Nav[NavTabs]
    Theme[Cyan / black / grey HUD]
    Offline[OfflineBadge + PWA SW]
  end

  subgraph Features["Modular Features"]
    Sub[Subscriptions]
    Bud[Trip Budgets]
    Txn[Transactions]
    Imp[Settings: import + JSON snapshot]
    Dash[Command: Your Money + pie / bars / table]
  end

  subgraph Hooks["Shared Hooks"]
    Crud[useFormFields / useCrudSubmit]
    Live[useFinanceLive]
  end

  subgraph Data["Local Data Layer"]
    Repo[Repositories + idempotent seed]
    Dexie[Dexie.js]
    IDB[(IndexedDB)]
  end

  subgraph Lib["Pure Libs"]
    Period[budgetPeriod / tripPlan]
    Money[money]
    Sheet[spreadsheetParse]
    XlsxChunk["xlsx dynamic import"]
    Backup[backup JSON]
    Charts[subscriptionBurn / budgetSpend / ProgressBar]
  end

  User((User)) --> Shell
  Shell --> Features
  Features --> Hooks
  Features --> Repo
  Repo --> Dexie --> IDB
  Bud --> Period
  Imp --> Sheet
  Sheet -. lazy .-> XlsxChunk
  Sheet --> Repo
  Imp --> Backup
  Backup --> Repo
  Features --> Money
  Dash --> Charts
  Sub --> Charts
```

```mermaid
flowchart LR
  Cat[categories] -->|categoryId| Sub[subscriptions]
  Cat -->|categoryId| Txn[transactions]
  Sub -->|subscriptionId| Txn
  Txn -->|date in start..end| Bud[trip timelines]
  Bud -->|removed after endDate + 2 days| Purge[purgeExpired]
```

Launcher, trip retention, Planned Expenses, and Your Money flows: `diagrams/trip-money-fixes.md`.

```mermaid
flowchart LR
  File[.csv / .tsv / .xlsx] --> Detect[detectSpreadsheetKind]
  Detect -->|csv/tsv| Delim[parseDelimitedText]
  Detect -->|xlsx| Lazy[import('xlsx')]
  Lazy --> XParse[parseXlsxArrayBuffer]
  Delim --> Preview[Import preview]
  XParse --> Preview
  Preview --> Plan[Column plan]
  Plan -->|normalized header match| Roles[role → column]
  Plan -->|no match: content ratios| Roles
  Roles --> Override[User override dropdowns]
  Override -->|missing date| Today[default = today]
  Override --> Cats[ensureMany: category names → IDs]
  Cats --> Target{Commit target}
  Target -->|chunks of 500| TxnStore[(transactions)]
  Target -->|chunks of 500| SubStore[(subscriptions)]
  Target -->|chunks of 500| BudStore[(budgets)]
  JSON[.json backup] --> Restore[restoreBackup]
  Export[buildBackup] --> JSONOut[.json download]
  IDB[(IndexedDB)] --> Export
  Restore --> IDB
```

## Reading the diagram

1. The shell never owns domain logic—features are swappable folders.
2. Shared CRUD hooks cut duplicated form state across subscription/budget/transaction pages.
3. SheetJS loads only for `.xlsx`; CSV/TSV stay in the main bundle.
4. Spreadsheet ingest can commit to **transactions, subscriptions, or budgets** via row mappers.
5. Columns are resolved by normalized header match, then substring, then cell-content inference; the user can override any role before committing, and unresolved dates default to today and stay editable in each feature tab.
6. A Category column is resolved to an existing category or creates a new one, so imports keep their grouping.
7. Writes are chunked (500 rows/transaction) so a quota failure can't discard the whole import.
8. FK edges are application-enforced inside repository transactions.
9. JSON backup is a full local snapshot (export / replace-restore).
