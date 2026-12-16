import { scaleBand, scaleLinear } from 'd3'
import type { BudgetBar } from '../../lib/budgetSpend'
import { THEME } from '../../lib/contrast'
import { formatMoney } from '../../lib/money'

interface BarChartProps {
  bars: BudgetBar[]
}

const WIDTH = 640
const ROW = 64
const MARGIN = { top: 8, right: 20, bottom: 8, left: 148 }

/**
 * Budget spent-vs-limit bars. D3 supplies the scales; React draws the SVG.
 * https://d3js.org/getting-started
 */
export function BarChart({ bars }: BarChartProps) {
  if (bars.length === 0) {
    return (
      <p className="font-body text-lg text-mute">
        No trip timelines yet. Add one on the Trip Budgets tab to see this chart.
      </p>
    )
  }

  const height = MARGIN.top + MARGIN.bottom + bars.length * ROW
  const innerWidth = WIDTH - MARGIN.left - MARGIN.right
  const y = scaleBand()
    .domain(bars.map((b) => b.id))
    .range([MARGIN.top, height - MARGIN.bottom])
    .padding(0.35)
  const max = Math.max(...bars.map((b) => Math.max(b.limit, b.spent)), 1)
  const x = scaleLinear().domain([0, max]).range([0, innerWidth])

  return (
    <div className="overflow-x-auto">
      <svg
        role="img"
        aria-label={`Budget spend versus limit: ${bars
          .map((b) => `${b.name} spent ${formatMoney(b.spent)} of ${formatMoney(b.limit)}`)
          .join(', ')}`}
        viewBox={`0 0 ${WIDTH} ${height}`}
        className="w-full min-w-[20rem]"
      >
        {bars.map((b) => {
          const top = y(b.id) ?? 0
          const h = y.bandwidth()
          return (
            <g key={b.id}>
              <text
                x={MARGIN.left - 12}
                y={top + h / 2 - 8}
                textAnchor="end"
                fill={THEME.ink}
                fontSize={16}
                fontFamily="Zen Kaku Gothic New, sans-serif"
              >
                {b.name}
              </text>
              <text
                x={MARGIN.left - 12}
                y={top + h / 2 + 12}
                textAnchor="end"
                fill={THEME.grey}
                fontSize={14}
                fontFamily="Zen Kaku Gothic New, sans-serif"
              >
                {formatMoney(b.spent)} / {formatMoney(b.limit)}
              </text>
              <rect
                x={MARGIN.left}
                y={top}
                width={Math.max(1, x(b.limit))}
                height={h}
                fill={THEME.panel}
                stroke={THEME.grey}
                strokeWidth={2}
              />
              <rect
                x={MARGIN.left}
                y={top}
                width={Math.max(b.spent > 0 ? 2 : 0, x(Math.min(b.spent, max)))}
                height={h}
                fill={b.over ? THEME.danger : THEME.shu}
              />
            </g>
          )
        })}
      </svg>
    </div>
  )
}
