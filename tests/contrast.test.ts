import { describe, expect, it } from 'vitest'
import { contrastRatio, THEME, WCAG_AA_LARGE, WCAG_AA_NORMAL } from '../src/lib/contrast'

describe('WCAG 2 contrast of the locked palette', () => {
  it('body and mute text meet AA on black and on panels', () => {
    expect(contrastRatio(THEME.ink, THEME.black)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL)
    expect(contrastRatio(THEME.grey, THEME.black)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL)
    expect(contrastRatio(THEME.cyan, THEME.black)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL)
    expect(contrastRatio(THEME.danger, THEME.black)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL)

    expect(contrastRatio(THEME.ink, THEME.panel)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL)
    expect(contrastRatio(THEME.grey, THEME.panel)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL)
    expect(contrastRatio(THEME.cyan, THEME.panel)).toBeGreaterThanOrEqual(WCAG_AA_NORMAL)
  })

  it('cyan chrome against black meets the 3:1 non-text minimum', () => {
    expect(contrastRatio(THEME.cyan, THEME.black)).toBeGreaterThanOrEqual(WCAG_AA_LARGE)
  })
})
