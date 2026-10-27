import { describe, expect, it } from 'vitest'
import { CHART_PALETTE, chartColor } from '../src/lib/chartColors'
import { contrastRatio, THEME, WCAG_AA_LARGE, WCAG_AA_NORMAL } from '../src/lib/contrast'

describe('chartColor', () => {
  it('uses theme cyan for the first slice', () => {
    expect(chartColor(0, 1)).toBe(THEME.cyan)
    expect(chartColor(0, 4)).toBe(CHART_PALETTE[0])
  })

  it('returns distinct hues for consecutive slices instead of a cyan–grey blend', () => {
    const seen = new Set<string>()
    for (let i = 0; i < CHART_PALETTE.length; i += 1) {
      const fill = chartColor(i, CHART_PALETTE.length)
      expect(seen.has(fill)).toBe(false)
      seen.add(fill)
    }
    expect(chartColor(1, 3)).not.toBe(chartColor(0, 3))
    expect(chartColor(2, 3)).not.toBe(chartColor(1, 3))
    expect(chartColor(CHART_PALETTE.length, 12)).toBe(chartColor(0, 12))
  })
})

describe('CHART_PALETTE WCAG 2', () => {
  it('each fill meets 3:1 non-text contrast on black and on the panel', () => {
    for (const fill of CHART_PALETTE) {
      expect(contrastRatio(fill, THEME.black)).toBeGreaterThanOrEqual(WCAG_AA_LARGE)
      expect(contrastRatio(fill, THEME.panel)).toBeGreaterThanOrEqual(WCAG_AA_LARGE)
    }
  })

  it('each fill also meets 4.5:1 so a black stroke and legend swatch stay AA', () => {
    for (const fill of CHART_PALETTE) {
      expect(contrastRatio(fill, THEME.black)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL)
    }
  })
})
