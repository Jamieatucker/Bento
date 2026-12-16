/**
 * Rasterize public/favicon.svg into PWA / Apple home-screen PNG icons.
 * Maskable copies keep artwork inside the central 80% safe zone.
 */
import { mkdirSync, readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const svg = readFileSync(resolve(root, 'public/favicon.svg'), 'utf8')

const jobs = [
  { file: 'public/icon-192.png', size: 192, pad: 0 },
  { file: 'public/icon-512.png', size: 512, pad: 0 },
  { file: 'public/apple-touch-icon-180x180.png', size: 180, pad: 0 },
  { file: 'public/icons/icon-180.png', size: 180, pad: 0 },
  { file: 'public/icons/icon-192.png', size: 192, pad: 0 },
  { file: 'public/icons/icon-512.png', size: 512, pad: 0 },
  { file: 'public/icons/icon-192-maskable.png', size: 192, pad: 0.1 },
  { file: 'public/icons/icon-512-maskable.png', size: 512, pad: 0.1 },
]

const browser = await chromium.launch()
const page = await browser.newPage()

for (const job of jobs) {
  const inset = Math.round(job.size * job.pad)
  const inner = job.size - inset * 2
  await page.setViewportSize({ width: job.size, height: job.size })
  await page.setContent(
    `<!doctype html><html><body style="margin:0;background:#120C0A;width:${job.size}px;height:${job.size}px;display:flex;align-items:center;justify-content:center;">
      <div style="width:${inner}px;height:${inner}px;">${svg}</div>
      <style>svg{width:100%;height:100%;display:block}</style>
    </body></html>`,
    { waitUntil: 'load' },
  )
  const out = resolve(root, job.file)
  mkdirSync(dirname(out), { recursive: true })
  await page.screenshot({ path: out, type: 'png' })
}

await browser.close()
console.log(`Wrote ${jobs.length} Bento icons`)
