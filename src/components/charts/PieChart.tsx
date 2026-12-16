import { useState } from 'react'
import { arc, pie, type PieArcDatum } from 'd3'
import { chartColor } from '../../lib/chartColors'
import type { ChartSlice } from '../../lib/chartSlice'
import { formatMoney } from '../../lib/money'

interface PieChartProps {
  slices: ChartSlice[]
  title?: string
  emptyMessage?: string
  totalLabel?: string
}

/**
 * Pie using D3 for layout (`pie` / `arc`) and React for SVG.
 * Slice details appear on hover, tap, or keyboard focus so the legend does not
 * grow into a long list. See https://d3js.org/getting-started
 */
export function PieChart({
  slices,
  title = 'Breakdown',
  emptyMessage = 'Add amounts to see the chart.',
  totalLabel,
}: PieChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const size = 280
  const radius = 110
  const layout = pie<ChartSlice>()
    .value((d) => d.value)
    .sort(null)
    .padAngle(0.03)
  const path = arc<PieArcDatum<ChartSlice>>()
    .innerRadius(0)
    .outerRadius(radius)
  const arcs = layout(slices)
  const total = slices.reduce((sum, s) => sum + s.value, 0)
  const active = slices.find((slice) => slice.id === activeId) ?? null

  if (slices.length === 0) {
    return <p className="font-body text-lg text-mute">{emptyMessage}</p>
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <svg
        role="img"
        aria-label={`${title}: ${slices.map((s) => `${s.label} ${formatMoney(s.value)}`).join(', ')}`}
        viewBox={`0 0 ${size} ${size}`}
        className="h-64 w-64 shrink-0"
      >
        <g transform={`translate(${size / 2},${size / 2})`}>
          {arcs.map((a, i) => {
            const selected = a.data.id === activeId
            return (
              <path
                key={a.data.id}
                d={path(a) ?? undefined}
                fill={chartColor(i, arcs.length)}
                stroke={selected ? '#FF8A7A' : '#120C0A'}
                strokeWidth={selected ? 4 : 3}
                tabIndex={0}
                role="button"
                aria-pressed={selected}
                aria-label={`${a.data.label}: ${a.data.detail ?? formatMoney(a.data.value)}`}
                className="cursor-pointer outline-none focus-visible:stroke-shu"
                onMouseEnter={() => setActiveId(a.data.id)}
                onFocus={() => setActiveId(a.data.id)}
                onClick={() => setActiveId(a.data.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setActiveId(a.data.id)
                  }
                }}
              >
                <title>
                  {a.data.label}: {a.data.detail ?? formatMoney(a.data.value)}
                </title>
              </path>
            )
          })}
        </g>
      </svg>
      <p
        className="min-h-11 w-full rounded-xl border-2 border-wood/40 bg-void px-4 py-3 text-center font-body text-lg text-ink"
        role="status"
        aria-live="polite"
        data-testid="pie-slice-details"
      >
        {active
          ? `${active.label}: ${active.detail ?? formatMoney(active.value)}`
          : 'Hover, tap, or focus a slice to see subscription details.'}
      </p>
      <p className="font-body text-lg font-semibold text-shu">
        {totalLabel ?? `Total ${formatMoney(total)}`}
      </p>
    </div>
  )
}
