import { useCallback, useRef, useState, type FormEvent } from 'react'

/**
 * Shared field bag for feature create-forms. Keeps set/reset logic out of pages.
 * Initial values are captured once (ref) so object literals from callers are safe.
 */
export function useFormFields<T extends Record<string, string>>(initial: T) {
  const initialRef = useRef(initial)
  const [values, setValues] = useState<T>(initial)

  const setField = useCallback(<K extends keyof T>(key: K, value: T[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }))
  }, [])

  const reset = useCallback((keys?: (keyof T)[]) => {
    const base = initialRef.current
    if (!keys || keys.length === 0) {
      setValues({ ...base })
      return
    }
    setValues((prev) => {
      const next = { ...prev }
      for (const key of keys) {
        next[key] = base[key]
      }
      return next
    })
  }, [])

  return { values, setField, setValues, reset }
}

export interface CrudSubmitOptions {
  validate?: () => string | null
  onSubmit: () => Promise<void>
  onSuccess?: () => void
  failureMessage?: string
}

/**
 * Shared async submit + error/busy state used by subscription/budget/transaction forms.
 */
export function useCrudSubmit() {
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = useCallback(async (options: CrudSubmitOptions) => {
    setError(null)
    const validationError = options.validate?.() ?? null
    if (validationError) {
      setError(validationError)
      return false
    }
    setBusy(true)
    try {
      await options.onSubmit()
      options.onSuccess?.()
      return true
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : (options.failureMessage ?? 'Save failed'),
      )
      return false
    } finally {
      setBusy(false)
    }
  }, [])

  const handleSubmit = useCallback(
    (options: CrudSubmitOptions) => (e: FormEvent) => {
      e.preventDefault()
      void submit(options)
    },
    [submit],
  )

  return { error, setError, busy, submit, handleSubmit }
}
