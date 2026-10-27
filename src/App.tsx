import { useEffect, useState } from 'react'
import { NavTabs, type FeatureId } from './components/NavTabs'
import { OfflineBadge } from './components/OfflineBadge'
import { bootstrapDb, purgeExpiredTripsSafely } from './db/repositories'
import { Dashboard } from './features/dashboard/Dashboard'
import { BudgetsPage } from './features/budgets'
import { ImportPage } from './features/import'
import { SubscriptionsPage } from './features/subscriptions'
import { TransactionsPage } from './features/transactions'

const VALID: FeatureId[] = [
  'dashboard',
  'subscriptions',
  'budgets',
  'transactions',
  'import',
]

function readHash(): FeatureId {
  const raw = window.location.hash.replace(/^#/, '')
  if (raw === 'settings') return 'import'
  return VALID.includes(raw as FeatureId) ? (raw as FeatureId) : 'dashboard'
}

export default function App() {
  const [ready, setReady] = useState(false)
  const [bootError, setBootError] = useState<string | null>(null)
  const [feature, setFeature] = useState<FeatureId>(readHash)

  useEffect(() => {
    void bootstrapDb()
      .then(() => setReady(true))
      .catch((err: unknown) => {
        setBootError(err instanceof Error ? err.message : 'Database bootstrap failed')
        setReady(true)
      })
  }, [])

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void purgeExpiredTripsSafely()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  useEffect(() => {
    const onHash = () => setFeature(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  function navigate(id: FeatureId) {
    window.location.hash = id
    setFeature(id)
  }

  return (
    <div className="ft-app min-h-dvh">
      <a href="#main" className="ft-skip">
        Skip to content
      </a>
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-5xl flex-col px-4 pb-10 pt-5 sm:px-6 sm:pt-7">
        <header className="mb-5 flex flex-col gap-3 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-body text-base font-semibold tracking-wide text-mute">
              Local-first · stays on this device
            </p>
            <h1 className="font-display text-3xl font-bold tracking-wide text-cyan sm:text-4xl">
              FINANCE<span className="text-ink">TRACKER</span>
            </h1>
          </div>
          <OfflineBadge />
        </header>

        <NavTabs active={feature} onChange={navigate} />

        <main id="main" className="mt-5 flex-1 sm:mt-7" tabIndex={-1}>
          {!ready ? (
            <p className="font-body text-lg text-mute">Initializing IndexedDB…</p>
          ) : bootError ? (
            <p className="font-body text-lg text-danger" role="alert">
              Error: {bootError}
            </p>
          ) : (
            <>
              {feature === 'dashboard' ? <Dashboard onNavigate={navigate} /> : null}
              {feature === 'subscriptions' ? <SubscriptionsPage /> : null}
              {feature === 'budgets' ? <BudgetsPage /> : null}
              {feature === 'transactions' ? <TransactionsPage /> : null}
              {feature === 'import' ? <ImportPage /> : null}
            </>
          )}
        </main>

        <footer className="mt-8 border-t-2 border-cyan/20 pt-4 font-body text-base text-mute">
          Zero servers · Dexie / IndexedDB · Modular features under src/features
        </footer>
      </div>
    </div>
  )
}
