interface ToastProps {
  message: string | null
  testId?: string
}

/**
 * Fixed status popup that stays inside the viewport on phone and desktop
 * without changing the page or tab padding. Bottom offset clears the iPhone home indicator.
 */
export function Toast({ message, testId = 'toast' }: ToastProps) {
  if (!message) return null
  return (
    <div
      data-testid={testId}
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex justify-center px-4 sm:bottom-6"
    >
      <p className="w-full max-w-lg break-words rounded-2xl border-2 border-shu bg-void px-4 py-3 font-body text-lg text-ink shadow-bento">
        {message}
      </p>
    </div>
  )
}
