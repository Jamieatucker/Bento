import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('..', import.meta.url))
const command = path.join(root, 'finance-tracker')
const appLauncher = path.join(root, 'Finance Tracker.app', 'Contents', 'MacOS', 'launcher')

describe('local launchers', () => {
  it('finance-tracker --check reports Node 18+ and does not start a server', () => {
    const out = execFileSync(command, ['--check'], { encoding: 'utf8' })
    expect(out).toContain(root.replace(/\/$/, ''))
    expect(out).toMatch(/Node: v(?:1[8-9]|[2-9]\d)/)
    expect(out).toContain('http://localhost:5173/')
  })

  it('rejects unknown flags', () => {
    expect(() => execFileSync(command, ['--nope'], { encoding: 'utf8' })).toThrow()
  })

  it('the Mac app is a bundle whose launcher points at the terminal command', () => {
    const plist = readFileSync(
      path.join(root, 'Finance Tracker.app', 'Contents', 'Info.plist'),
      'utf8',
    )
    expect(plist).toContain('<string>launcher</string>')
    expect(plist).toContain('<string>Finance Tracker</string>')
    expect(existsSync(path.join(root, 'Finance Tracker.app', 'Contents', 'Resources', 'AppIcon.icns'))).toBe(
      true,
    )
    const favicon = readFileSync(path.join(root, 'public', 'favicon.svg'), 'utf8')
    expect(favicon).toContain('#120C0A')
    expect(favicon).toContain('#8B5A3C')
    expect(favicon).toContain('#FF8A7A')
    expect(favicon).not.toMatch(/#00E5FF|#ff2bd6|#7CFF6B|#050814/i)
    expect(statSync(appLauncher).mode & 0o111).not.toBe(0)
    expect(statSync(command).mode & 0o111).not.toBe(0)

    const resolved = execFileSync(appLauncher, {
      encoding: 'utf8',
      env: { ...process.env, FINANCE_TRACKER_DRY_RUN: '1' },
    }).trim()
    expect(resolved).toBe(command)
  })
})
