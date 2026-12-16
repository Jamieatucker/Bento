import type { ReactNode } from 'react'

export interface BentoGridProps {
  children: ReactNode
  className?: string
}

/** Stacks compartments on phones and keeps a 12-column tray from tablet up. */
export function BentoGrid({ children, className = '' }: BentoGridProps) {
  return (
    <div className={`grid grid-cols-1 gap-4 md:grid-cols-12 md:gap-5 ${className}`.trim()}>
      {children}
    </div>
  )
}

export interface BentoSpanProps {
  children: ReactNode
  span?: 'full' | 'half' | 'third'
}

export function BentoSpan({ children, span = 'full' }: BentoSpanProps) {
  const spanClass =
    span === 'third' ? 'md:col-span-4' : span === 'half' ? 'md:col-span-6' : 'md:col-span-12'
  return <div className={`min-w-0 ${spanClass}`}>{children}</div>
}
