import type { ReactNode } from 'react'

interface HudPanelProps {
  id?: string
  title: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
}

export function HudPanel({ id, title, subtitle, actions, children }: HudPanelProps) {
  return (
    <section
      id={id}
      className="relative scroll-mt-4 overflow-hidden rounded-sm border-2 border-cyan/50 bg-panel shadow-hud"
    >
      <div className="pointer-events-none absolute inset-0 bg-grid bg-grid opacity-30" />
      <header className="relative flex flex-wrap items-end justify-between gap-3 border-b-2 border-cyan/25 px-4 py-4 sm:px-5">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-wide text-ink">{title}</h2>
          {subtitle ? (
            <p className="mt-1 max-w-3xl font-body text-lg leading-relaxed text-mute">{subtitle}</p>
          ) : null}
        </div>
        {actions ? <div className="relative flex flex-wrap gap-2">{actions}</div> : null}
      </header>
      <div className="relative px-4 py-5 sm:px-5 sm:py-6">{children}</div>
    </section>
  )
}
