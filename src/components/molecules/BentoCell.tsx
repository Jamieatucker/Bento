import type { ReactNode } from 'react'

export interface BentoCellProps {
  id?: string
  title: string
  subtitle?: string
  actions?: ReactNode
  children: ReactNode
}

/** One bento compartment: titled tray cell used by every feature block. */
export function BentoCell({ id, title, subtitle, actions, children }: BentoCellProps) {
  return (
    <section
      id={id}
      className="bento-lift relative scroll-mt-4 overflow-hidden rounded-2xl border-2 border-wood/40 bg-panel shadow-bento motion-reduce:transform-none"
    >
      <header className="relative flex flex-wrap items-end justify-between gap-3 border-b-2 border-wood/25 px-4 py-4 sm:px-5">
        <div className="min-w-0">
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
