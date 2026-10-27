# Feature module registry

Import feature pages from here when extending the shell. Keep cross-feature imports shallow—prefer going through repositories/`src/lib` for shared logic.

```ts
export { SubscriptionsPage } from './subscriptions'
export { BudgetsPage } from './budgets'
export { TransactionsPage } from './transactions'
export { ImportPage } from './import'
export { Dashboard } from './dashboard/Dashboard'
```

To add a module: create `src/features/<name>/`, export the page, add a `FeatureId` + tab in `NavTabs.tsx`, and a render branch in `App.tsx`.
