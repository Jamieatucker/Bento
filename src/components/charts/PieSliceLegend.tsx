import { useRef, type KeyboardEvent } from 'react'
import { chartColor } from '../../lib/chartColors'
import { sliceCaption, type ChartSlice } from '../../lib/chartSlice'

interface PieSliceLegendProps {
  slices: ChartSlice[]
  activeId: string | null
  title: string
  onSelect: (id: string) => void
}

function nextIndex(current: number, delta: number, length: number): number {
  return (current + delta + length) % length
}

/**
 * Horizontal 44px chips so phone users can browse every slice without
 * tapping a thin pie wedge. Arrow keys move selection; color is paired with the name.
 */
export function PieSliceLegend({ slices, activeId, title, onSelect }: PieSliceLegendProps) {
  const buttons = useRef<Array<HTMLButtonElement | null>>([])
  const selectedIndex = Math.max(
    0,
    slices.findIndex((slice) => slice.id === activeId),
  )

  function selectAt(index: number): void {
    const slice = slices[index]
    if (!slice) return
    onSelect(slice.id)
    buttons.current[index]?.focus()
    buttons.current[index]?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }

  function onChipKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number): void {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault()
      selectAt(nextIndex(index, 1, slices.length))
      return
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault()
      selectAt(nextIndex(index, -1, slices.length))
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      selectAt(0)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      selectAt(slices.length - 1)
    }
  }

  return (
    <ul
      aria-label={`${title} legend`}
      data-testid="pie-slice-legend"
      className="flex w-full max-w-full snap-x snap-mandatory gap-2 overflow-x-auto overscroll-x-contain pb-1"
    >
      {slices.map((slice, index) => {
        const selected = slice.id === activeId
        return (
          <li key={slice.id} className="shrink-0 snap-start">
            <button
              ref={(node) => {
                buttons.current[index] = node
              }}
              type="button"
              tabIndex={index === selectedIndex ? 0 : -1}
              aria-pressed={selected}
              aria-label={sliceCaption(slice)}
              onClick={() => onSelect(slice.id)}
              onKeyDown={(event) => onChipKeyDown(event, index)}
              className={`inline-flex min-h-touch min-w-touch touch-manipulation items-center gap-2 rounded-xl border-2 px-3 py-2 font-body text-base ${
                selected
                  ? 'border-shu bg-void text-ink'
                  : 'border-wood/40 bg-void text-mute'
              }`}
            >
              <span
                aria-hidden="true"
                className="size-3 shrink-0 rounded-full"
                style={{ backgroundColor: chartColor(index, slices.length) }}
              />
              <span className="max-w-[12rem] truncate">{slice.label}</span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
