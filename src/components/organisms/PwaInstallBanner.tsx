import { useEffect, useState } from 'react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'bento.install.dismissed'

function isIosSafari(): boolean {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  const standalone = 'standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  return iOS && !standalone
}

/** Dismissible install hint for Chromium prompt and iOS Add to Home Screen. */
export function PwaInstallBanner() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null)
  const [iosHint, setIosHint] = useState(false)
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(DISMISS_KEY) === '1'
    } catch {
      return false
    }
  })

  useEffect(() => {
    if (hidden) return
    setIosHint(isIosSafari())
    const onPrompt = (event: Event) => {
      event.preventDefault()
      setDeferred(event as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [hidden])

  function dismiss() {
    setHidden(true)
    setDeferred(null)
    setIosHint(false)
    try {
      localStorage.setItem(DISMISS_KEY, '1')
    } catch {
      /* private mode can block storage */
    }
  }

  async function install() {
    if (!deferred) return
    await deferred.prompt()
    await deferred.userChoice
    dismiss()
  }

  if (hidden || (!deferred && !iosHint)) return null

  return (
    <aside
      className="mb-4 rounded-2xl border-2 border-wood/40 bg-panel px-4 py-3"
      aria-label="Install Bento"
    >
      <p className="font-body text-lg text-ink">
        {deferred
          ? 'Install Bento on this device for offline use from the home screen.'
          : 'On iPhone or iPad, tap Share, then Add to Home Screen.'}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {deferred ? (
          <button type="button" className="bento-btn bento-btn-primary" onClick={() => void install()}>
            Install
          </button>
        ) : null}
        <button type="button" className="bento-btn border-2 border-wood text-ink" onClick={dismiss}>
          Not now
        </button>
      </div>
    </aside>
  )
}
