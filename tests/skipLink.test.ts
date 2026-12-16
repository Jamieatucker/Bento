import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '..')
const css = readFileSync(resolve(root, 'src/index.css'), 'utf8')
const app = readFileSync(resolve(root, 'src/App.tsx'), 'utf8')

describe('Skip to content', () => {
  it('keeps a main-content skip link in the shell for keyboard users', () => {
    expect(app).toContain('href="#main"')
    expect(app).toContain('className="bento-skip"')
    expect(app).toContain('Skip to content')
    expect(app).toContain('id="main"')
  })

  it('hides the skip link until keyboard focus on desktop', () => {
    expect(css).toContain('.bento-skip:focus-visible')
    expect(css).not.toMatch(/\.bento-skip:focus\s*\{/)
    expect(css).toContain('clip-path: inset(50%)')
  })

  it('does not paint the skip link on phones or coarse-pointer PWAs', () => {
    expect(css).toMatch(
      /@media \(max-width: 767px\), \(hover: none\) and \(pointer: coarse\)[\s\S]*?\.bento-skip[\s\S]*?display:\s*none/,
    )
  })

  it('keeps the app shell padded below the iOS status bar and island', () => {
    expect(app).toContain('pt-[max(1.25rem,env(safe-area-inset-top))]')
    expect(app).toContain('pb-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.5rem))]')
  })
})
