import { existsSync, readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '..')

function read(rel: string): string {
  return readFileSync(resolve(root, rel), 'utf8')
}

describe('Bento logo and app icons', () => {
  it('draws an original compartmented bento in the theme colors', () => {
    const svg = read('src/favicon.svg')
    expect(svg).toContain('#120C0A')
    expect(svg).toContain('#8B5A3C')
    expect(svg).toContain('#C4A484')
    expect(svg).toContain('#C44536')
    expect(svg).toContain('#FF8A7A')
    expect(svg).toContain('aria-label="Japanese bento box"')
    expect(svg).toMatch(/Chopsticks/)
    expect(svg).toMatch(/rice compartment/i)
    expect(svg).not.toMatch(/#00E5FF|#ff2bd6|#7CFF6B/i)
  })

  it('uses the bento mark in the in-app header', () => {
    const mark = read('src/components/atoms/BrandMark.tsx')
    expect(mark).toContain('../../favicon.svg')
    expect(mark).toContain('Bento')
    const readme = read('README.md')
    expect(readme).toContain('public/icon-512.png')
    expect(readme).toContain('align="center"')
    expect(readme).toContain('width="256"')
  })

  it('ships PNG app icons for install and Apple home screen', () => {
    const files = [
      'public/icon-192.png',
      'public/icon-512.png',
      'public/apple-touch-icon-180x180.png',
      'public/icons/icon-192-maskable.png',
      'public/icons/icon-512-maskable.png',
      'public/icons/icon-180.png',
    ]
    for (const file of files) {
      const path = resolve(root, file)
      expect(existsSync(path), file).toBe(true)
      expect(statSync(path).size).toBeGreaterThan(800)
    }
  })
})
