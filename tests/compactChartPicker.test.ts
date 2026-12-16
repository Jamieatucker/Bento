import { describe, expect, it } from 'vitest'
import { COMPACT_CHART_PICKER_QUERY } from '../src/hooks/useCompactChartPicker'

describe('COMPACT_CHART_PICKER_QUERY', () => {
  it('matches phones by width and any coarse pointer', () => {
    expect(COMPACT_CHART_PICKER_QUERY).toContain('max-width: 767px')
    expect(COMPACT_CHART_PICKER_QUERY).toContain('pointer: coarse')
  })
})
