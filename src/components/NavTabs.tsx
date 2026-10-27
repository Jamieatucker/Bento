export type FeatureId =
  | 'dashboard'
  | 'subscriptions'
  | 'budgets'
  | 'transactions'
  | 'import'

export const FEATURES: { id: FeatureId; label: string }[] = [
  { id: 'dashboard', label: 'Command' },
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
      className="flex flex-wrap gap-1 border-2 border-cyan/40 bg-void p-1 shadow-hud"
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
            className={`min-h-11 min-w-0 flex-1 px-2 py-2 text-center font-body text-base font-semibold leading-tight sm:px-3 sm:text-lg ${
              isActive
                ? 'bg-cyan/15 text-cyan shadow-[inset_0_-3px_0_0_var(--ft-cyan)]'
                : 'text-mute hover:bg-white/5 hover:text-ink'
            }`}
          >
            <span className="block whitespace-normal break-words">{f.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
