import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('..', import.meta.url))
const command = path.join(root, 'finance-tracker')
const configFile = path.join(root, '.finance-tracker.local')
const hasBrave = existsSync('/Applications/Brave Browser.app')

function check(env: Record<string, string | undefined> = {}): string {
  const merged: NodeJS.ProcessEnv = { ...process.env }
  delete merged.FINANCE_TRACKER_BROWSER
  delete merged.FINANCE_TRACKER_PROFILE
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined) delete merged[key]
    else merged[key] = value
  }
  return execFileSync(command, ['--check'], { encoding: 'utf8', env: merged })
}

describe('finance-tracker opens one pinned browser profile', () => {
  let wroteConfig = false

  afterEach(() => {
    if (wroteConfig) rmSync(configFile, { force: true })
    wroteConfig = false
  })

  it.runIf(hasBrave && !existsSync(configFile))(
    'with detection off, falls back to the Brave "Default" (Browsing) profile',
    () => {
      const out = check({ FINANCE_TRACKER_DETECT: '0' })
      expect(out).toContain('Browser: Brave Browser (profile Default)')
      expect(out).toContain('no saved data found, using the default')
      expect(out).toContain(
        'Open command: open -na Brave Browser --args --profile-directory=Default http://localhost:5173/',
      )
    },
  )

  it.runIf(hasBrave)('environment variables override the profile', () => {
    const out = check({ FINANCE_TRACKER_PROFILE: 'Profile 4' })
    expect(out).toContain('--profile-directory=Profile 4')
  })

  it.runIf(hasBrave)('an empty profile opens the browser without a profile flag', () => {
    const out = check({ FINANCE_TRACKER_PROFILE: '' })
    expect(out).toContain('Open command: open -a Brave Browser http://localhost:5173/')
    expect(out).not.toContain('--profile-directory')
  })

  it('falls back to the system default browser when the app is missing or unset', () => {
    expect(check({ FINANCE_TRACKER_BROWSER: 'No Such Browser 123' })).toContain(
      'Open command: open http://localhost:5173/',
    )
    expect(check({ FINANCE_TRACKER_BROWSER: '' })).toContain('Browser: system default')
  })

  it.runIf(hasBrave)('opens the profile whose IndexedDB already holds trip data', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'ft-profiles-'))
    const brave = path.join(dir, 'BraveSoftware', 'Brave-Browser')
    const idb = (profile: string) =>
      path.join(brave, profile, 'IndexedDB', 'http_localhost_5173.indexeddb.leveldb')
    mkdirSync(idb('Default'), { recursive: true })
    mkdirSync(idb('Profile 4'), { recursive: true })
    writeFileSync(
      path.join(brave, 'Local State'),
      JSON.stringify({
        profile: {
          info_cache: { Default: { name: 'Browsing' }, 'Profile 4': { name: 'Content' } },
        },
      }),
    )
    writeFileSync(path.join(idb('Default'), '000001.log'), 'plannedItems')
    writeFileSync(
      path.join(idb('Profile 4'), '000001.log'),
      'plannedItems plannedItems limitAmount limitAmount',
    )
    try {
      const out = check({
        FINANCE_TRACKER_SUPPORT_ROOT: dir,
        FINANCE_TRACKER_DETECT: '1',
      })
      expect(out).toContain(
        'Browser: Brave Browser (profile Profile 4) — already has your Finance Tracker data (Content)',
      )
      expect(out).toContain('--profile-directory=Profile 4')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it.runIf(hasBrave)('ignores a profile database with no trip records', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'ft-profiles-'))
    const idb = path.join(
      dir,
      'BraveSoftware',
      'Brave-Browser',
      'Default',
      'IndexedDB',
      'http_localhost_5173.indexeddb.leveldb',
    )
    mkdirSync(idb, { recursive: true })
    writeFileSync(path.join(idb, '000001.log'), 'hello')
    try {
      const out = check({
        FINANCE_TRACKER_SUPPORT_ROOT: dir,
        FINANCE_TRACKER_DETECT: '1',
      })
      expect(out).toContain('Browser: Brave Browser (profile Default) — no saved data found')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it.runIf(hasBrave)('an explicit profile wins over detected data', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'ft-profiles-'))
    const idb = path.join(
      dir,
      'BraveSoftware',
      'Brave-Browser',
      'Profile 4',
      'IndexedDB',
      'http_localhost_5173.indexeddb.leveldb',
    )
    mkdirSync(idb, { recursive: true })
    writeFileSync(path.join(idb, '000001.log'), 'plannedItems limitAmount')
    try {
      const out = check({
        FINANCE_TRACKER_SUPPORT_ROOT: dir,
        FINANCE_TRACKER_PROFILE: 'Default',
      })
      expect(out).toContain('profile Default) — chosen in config or environment')
      expect(out).not.toContain('Profile 4')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it.runIf(hasBrave && !existsSync(configFile))('reads KEY=value overrides from .finance-tracker.local', () => {
    wroteConfig = true
    writeFileSync(
      configFile,
      '# local browser pin\nFINANCE_TRACKER_BROWSER=Brave Browser\nFINANCE_TRACKER_PROFILE=Profile 4\n',
    )
    expect(check()).toContain('--profile-directory=Profile 4')
    expect(check({ FINANCE_TRACKER_PROFILE: 'Default' })).toContain('--profile-directory=Default')
  })
})
