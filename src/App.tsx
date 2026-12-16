import { useEffect, useState } from 'react'
import { BrandMark } from './components/atoms/BrandMark'
import { NavTabs, type FeatureId } from './components/NavTabs'
import { OfflineBadge } from './components/OfflineBadge'
import { NotificationPermissionBanner } from './components/organisms/NotificationPermissionBanner'
import { BackToTopButton } from './components/organisms/BackToTopButton'
import { PwaInstallBanner } from './components/organisms/PwaInstallBanner'
import { PwaUpdateToast } from './components/organisms/PwaUpdateToast'
import { bootstrapDb, purgeExpiredTripsSafely } from './db/repositories'
import { Dashboard } from './features/dashboard/Dashboard'
import { BudgetsPage } from './features/budgets'
import { ImportPage } from './features/import'
import { SubscriptionsPage } from './features/subscriptions'
import { TransactionsPage } from './features/transactions'
import { useBillDueNotifications } from './hooks/useBillDueNotifications'
import { useSubscriptions } from './hooks/useFinanceLive'
import { notifyDueBills } from './lib/billNotifications'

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
  const subscriptions = useSubscriptions()
  useBillDueNotifications(ready && !bootError)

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
    <div className="bento-app">
      {/* Desktop keyboard users jump past chrome; phones hide this in CSS. */}
      <a href="#main" className="bento-skip">
        Skip to content
      </a>
      <div className="relative z-10 mx-auto flex min-h-dvh max-w-5xl flex-col px-[var(--space-shell)] pb-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.5rem))] pt-[max(1.25rem,env(safe-area-inset-top))]">
        <header className="mb-5 flex flex-col gap-3 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
          <BrandMark />
          <OfflineBadge />
        </header>

        <PwaInstallBanner />
        <NotificationPermissionBanner
          onGranted={() => {
            void notifyDueBills(subscriptions)
          }}
        />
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

        <footer className="mt-8 border-t-2 border-wood/30 pt-4 font-body text-base text-mute">
          Packed on this device · IndexedDB · compartments for subscriptions, trips, and the ledger
        </footer>
      </div>
      <BackToTopButton />
      <PwaUpdateToast />
    </div>
  )
}
