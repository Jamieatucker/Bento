import { scaleLinear } from 'd3'
import { THEME } from '../../lib/contrast'
import { formatMoney } from '../../lib/money'

interface ProgressBarProps {
  spent: number
  limit: number
  label: string
  testId?: string
}

/**
 * Spent-versus-limit bar. D3 supplies the scale; React draws the SVG.
 * https://d3js.org/getting-started
 */
export function ProgressBar({ spent, limit, label, testId }: ProgressBarProps) {
  const width = 640
  const height = 36
  const max = Math.max(spent, limit, 1)
  const x = scaleLinear().domain([0, max]).range([0, width])
  const over = spent > limit && limit > 0
  const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : spent > 0 ? 100 : 0

  return (
    <div data-testid={testId}>
      <div className="mb-2 flex flex-wrap items-end justify-between gap-2 font-body text-lg">
        <span className={over ? 'text-danger' : 'text-cyan'}>
          {formatMoney(spent)} / {formatMoney(limit)}
          {over ? ' — over limit' : ''}
        </span>
        <span className="text-mute">{pct} percent used</span>
      </div>
      <svg
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={label}
        viewBox={`0 0 ${width} ${height}`}
        className="h-9 w-full"
      >
        <rect x={0} y={0} width={width} height={height} fill={THEME.panel} stroke={THEME.grey} strokeWidth={2} />
        <rect
          x={0}
          y={0}
          width={Math.max(spent > 0 ? 4 : 0, x(Math.min(spent, max)))}
          height={height}
          fill={over ? THEME.danger : THEME.cyan}
        />
      </svg>
    </div>
  )
}
