import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('..', import.meta.url))
const contents = path.join(root, 'Finance Tracker.app', 'Contents')
const appleScriptPath = path.join(contents, 'Resources', 'open-terminal.applescript')
const launcher = readFileSync(path.join(contents, 'MacOS', 'launcher'), 'utf8')
const appleScript = readFileSync(appleScriptPath, 'utf8')

/** Strip AppleScript `--` comments so assertions only see executable lines. */
function code(source: string): string {
  return source
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
}

describe('Mac app opens a single Terminal window', () => {
  it('the launcher delegates to the bundled AppleScript instead of an inline activate + do script', () => {
    expect(launcher).toContain('Resources/open-terminal.applescript')
    expect(launcher).toMatch(/osascript "\$OPEN_TERMINAL" "\$SCRIPT"/)
    expect(launcher).not.toMatch(/do script/)
  })

  it('checks whether Terminal is already running before telling it anything', () => {
    const body = code(appleScript)
    const guard = body.indexOf('if application "Terminal" is running then')
    expect(guard).toBeGreaterThan(-1)
    expect(guard).toBeLessThan(body.indexOf('tell application "Terminal"'))
  })

  it('on a cold launch, runs the command in the window Terminal opened itself', () => {
    const coldBranch = code(appleScript).split(/^\s*else\s*$/m)[1] ?? ''
    expect(coldBranch).toContain('do script cmd in window 1')
    expect(coldBranch).toMatch(/repeat \d+ times/)
  })

  it('exec-replaces the shell so closing the server leaves no idle prompt behind', () => {
    expect(code(appleScript)).toContain('set cmd to "exec " & quoted form of (item 1 of argv)')
  })

  it.runIf(process.platform === 'darwin')('compiles with osacompile', () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'ft-osa-'))
    try {
      execFileSync('osacompile', ['-o', path.join(dir, 'open-terminal.scpt'), appleScriptPath])
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
