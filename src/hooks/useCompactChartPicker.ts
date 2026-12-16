import { useEffect, useState } from 'react'

/** Phones and other coarse-pointer screens need larger targets than pie slices. */
export const COMPACT_CHART_PICKER_QUERY = '(max-width: 767px), (pointer: coarse)'

function readCompactChartPicker(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(COMPACT_CHART_PICKER_QUERY).matches
}

/**
 * True on narrow viewports or coarse pointers so charts can show thumb-sized
 * slice pickers instead of relying on tiny SVG hit targets.
 */
export function useCompactChartPicker(): boolean {
  const [isCompact, setIsCompact] = useState(readCompactChartPicker)

  useEffect(() => {
    const media = window.matchMedia(COMPACT_CHART_PICKER_QUERY)
    const sync = () => setIsCompact(media.matches)
    sync()
    media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])

  return isCompact
}
