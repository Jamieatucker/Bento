import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { THEME } from '../src/lib/contrast'

const root = resolve(__dirname, '..')

describe('Bento theme tokens', () => {
  it('locks brown, lacquer black, and shu red', () => {
    expect(THEME.black).toBe('#120C0A')
    expect(THEME.brown).toBe('#C4A484')
    expect(THEME.shu).toBe('#FF8A7A')
    expect(THEME.panel).toBe('#241812')
  })

  it('does not keep Toonami cyan or Orbitron in the live stylesheet', () => {
    const css = readFileSync(resolve(root, 'src/index.css'), 'utf8')
    const tokens = readFileSync(resolve(root, 'src/theme/tokens.css'), 'utf8')
    expect(css).not.toMatch(/orbitron|rajdhani|00e5ff|toonami/i)
    expect(tokens).toContain('--bento-shu')
    expect(tokens).toContain('--bento-wood')
    expect(tokens).toContain('--bento-lacquer')
  })
})
