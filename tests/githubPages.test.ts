import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '..')

describe('GitHub Pages publish', () => {
  it('keeps a .nojekyll file so Pages serves Vite assets', () => {
    expect(existsSync(resolve(root, 'public/.nojekyll'))).toBe(true)
  })

  it('builds dist in CI and deploys that artifact to Pages', () => {
    const workflow = readFileSync(resolve(root, '.github/workflows/pages.yml'), 'utf8')

    expect(workflow).toContain('npm run build')
    expect(workflow).toContain('path: dist')
    expect(workflow).toContain('actions/deploy-pages')
    expect(workflow).toContain('branches: [main]')
  })
})
