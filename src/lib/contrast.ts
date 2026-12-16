/** Relative luminance and contrast helpers for WCAG 2. */

function channel(hexPair: string): number {
  const n = parseInt(hexPair, 16) / 255
  return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4
}

/** Parse `#rrggbb` (optionally with alpha ignored) into relative luminance. */
export function relativeLuminance(hex: string): number {
  const raw = hex.replace('#', '').trim()
  if (raw.length !== 6) throw new Error(`Expected #rrggbb, got ${hex}`)
  const r = channel(raw.slice(0, 2))
  const g = channel(raw.slice(2, 4))
  const b = channel(raw.slice(4, 6))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2 contrast ratio between two `#rrggbb` colors (1–21). */
export function contrastRatio(foreground: string, background: string): number {
  const l1 = relativeLuminance(foreground)
  const l2 = relativeLuminance(background)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

/** WCAG 2.2 AA minimum for normal text (and UI text under 18pt). */
export const WCAG_AA_NORMAL = 4.5

/** WCAG 2.2 AA minimum for large text and non-text UI components. */
export const WCAG_AA_LARGE = 3

/**
 * Locked Bento palette. Shu red is primary, lacquer black is secondary,
 * wood brown is tertiary. Pairings meet WCAG 2 AA on lacquer and panels.
 */
export const THEME = {
  shu: '#FF8A7A',
  cyan: '#FF8A7A',
  brown: '#C4A484',
  black: '#120C0A',
  panel: '#241812',
  grey: '#CDBFB0',
  ink: '#F7F0E8',
  danger: '#FF9A8C',
} as const
