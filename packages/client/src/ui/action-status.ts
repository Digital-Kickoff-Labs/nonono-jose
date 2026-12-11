import { useState } from 'react'
import { errorMessage } from '../errors'

/** Runs an action, one at a time, and keeps one line about how it went. */
export function useActionStatus() {
  const [outcome, setOutcome] = useState<{ text: string; failed: boolean } | null>(null)
  const [busy, setBusy] = useState(false)

  const run = async (success: string, action: () => unknown) => {
    if (busy) return
    setBusy(true)
    try {
      await action()
      setOutcome({ text: success, failed: false })
    } catch (failure) {
      setOutcome({ text: errorMessage(failure), failed: true })
    } finally {
      setBusy(false)
    }
  }

  return { status: outcome?.text ?? null, failed: outcome?.failed ?? false, busy, run, clear: () => setOutcome(null) }
}
