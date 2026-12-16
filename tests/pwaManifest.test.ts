import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(__dirname, '..')

function read(rel: string): string {
  return readFileSync(resolve(root, rel), 'utf8')
}

describe('Bento PWA files', () => {
  it('ships a relative-path manifest named Bento with 192 and 512 icons', () => {
    const manifest = JSON.parse(read('public/manifest.json')) as {
      name: string
      short_name: string
      start_url: string
      scope: string
      display: string
      icons: { src: string; sizes: string }[]
    }

    expect(manifest.name).toBe('Bento')
    expect(manifest.short_name).toBe('Bento')
    expect(manifest.start_url.startsWith('./')).toBe(true)
    expect(manifest.scope).toBe('./')
    expect(manifest.display).toBe('standalone')
    expect(manifest.icons.some((icon) => icon.src === './icon-192.png' && icon.sizes === '192x192')).toBe(
      true,
    )
    expect(manifest.icons.some((icon) => icon.src === './icon-512.png' && icon.sizes === '512x512')).toBe(
      true,
    )
    for (const icon of manifest.icons) {
      expect(icon.src.startsWith('./')).toBe(true)
    }
  })

  it('keeps index.html and sw.js on relative paths for GitHub Pages subfolders', () => {
    const html = read('index.html')
    const sw = read('public/sw.js')

    expect(html).toContain('href="./manifest.json"')
    expect(html).toContain('href="./icon-192.png"')
    expect(html).toContain('href="./src/favicon.svg"')
    expect(html).toContain('src="./src/main.tsx"')
    expect(html).not.toMatch(/(href|src)="\/[^./]/)
    expect(html).toContain('viewport-fit=cover')
    expect(sw).toContain("'./index.html'")
    expect(sw).toContain("'./manifest.json'")
    expect(sw).toContain("importScripts('./notification-sw.js')")
    expect(sw).not.toContain("'/index.html'")

    const notifySw = read('public/notification-sw.js')
    expect(notifySw).toContain('BentoNotifyDB')
    expect(notifySw).toContain('FinanceTrackerDB')
    expect(notifySw).toContain("addEventListener('push'")
    expect(notifySw).toContain("addEventListener('periodicsync'")
  })
})
