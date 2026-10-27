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
 * See https://d3js.org/getting-started
 */
export function PieChart({
  slices,
  title = 'Breakdown',
  emptyMessage = 'Add amounts to see the chart.',
  totalLabel,
}: PieChartProps) {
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

  if (slices.length === 0) {
    return <p className="font-body text-lg text-mute">{emptyMessage}</p>
  }

  return (
    <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-start">
      <svg
        role="img"
        aria-label={`${title}: ${slices.map((s) => `${s.label} ${formatMoney(s.value)}`).join(', ')}`}
        viewBox={`0 0 ${size} ${size}`}
        className="h-64 w-64 shrink-0"
      >
        <g transform={`translate(${size / 2},${size / 2})`}>
          {arcs.map((a, i) => (
            <path
              key={a.data.id}
              d={path(a) ?? undefined}
              fill={chartColor(i, arcs.length)}
              stroke="#000000"
              strokeWidth={3}
            >
              <title>
                {a.data.label}: {formatMoney(a.data.value)}
              </title>
            </path>
          ))}
        </g>
      </svg>
      <ul className="min-w-0 flex-1 space-y-2">
        {slices.map((s, i) => (
          <li key={s.id} className="flex items-start gap-3 font-body text-lg text-ink">
            <span
              className="mt-1.5 inline-block h-4 w-4 shrink-0 border-2 border-black"
              style={{ background: chartColor(i, slices.length) }}
              aria-hidden
            />
            <span>
              <span className="font-semibold">{s.label}</span>
              <span className="block text-base text-mute">
                {s.detail ?? formatMoney(s.value)}
              </span>
            </span>
          </li>
        ))}
        <li className="border-t-2 border-cyan/30 pt-2 font-body text-lg font-semibold text-cyan">
          {totalLabel ?? `Total ${formatMoney(total)}`}
        </li>
      </ul>
    </div>
  )
}
