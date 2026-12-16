export type FeatureId =
  | 'dashboard'
  | 'subscriptions'
  | 'budgets'
  | 'transactions'
  | 'import'

export const FEATURES: { id: FeatureId; label: string }[] = [
  { id: 'dashboard', label: 'Digest' },
  { id: 'subscriptions', label: 'Subscriptions' },
  { id: 'budgets', label: 'Trip Budgets' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'import', label: 'Settings' },
]

interface NavTabsProps {
  active: FeatureId
  onChange: (id: FeatureId) => void
}

export function NavTabs({ active, onChange }: NavTabsProps) {
  return (
    <nav
      className="flex flex-wrap gap-2 rounded-2xl border-2 border-wood/40 bg-void p-2 shadow-bento"
      aria-label="Primary"
    >
      {FEATURES.map((f) => {
        const isActive = f.id === active
        return (
          <button
            key={f.id}
            type="button"
            onClick={() => onChange(f.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`min-h-11 min-w-[7.25rem] flex-1 rounded-xl px-2 py-2 text-center font-body text-base font-semibold leading-tight sm:min-w-0 sm:px-3 sm:text-lg ${
              isActive
                ? 'bg-shu/15 text-shu shadow-[inset_0_-3px_0_0_var(--bento-shu)]'
                : 'text-mute hover:bg-white/5 hover:text-ink'
            }`}
          >
            <span className="block whitespace-nowrap">{f.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
