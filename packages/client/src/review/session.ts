import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError, createApi, type TokenStorage, type User } from '@digital-kickoff-labs/nonono-jose-js'
import { STORAGE_KEYS } from '../constants'

/** Dispatched on `window` when a session starts or ends, so every mounted widget follows. */
const SESSION_EVENT = 'nonono-jose:session'

// React Native has a `window`, but without DOM events: sessions are not shared there.
const hasWindowEvents = typeof window !== 'undefined' && typeof window.addEventListener === 'function'

function announceSession() {
  if (hasWindowEvents) window.dispatchEvent(new Event(SESSION_EVENT))
}

type Session = { token: string; user: User }

export function useSession(serverUrl: string, storage?: TokenStorage | null) {
  const tokenRef = useRef<string | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const api = useMemo(() => createApi(serverUrl, () => tokenRef.current), [serverUrl])

  const apply = useCallback((next: Session | null) => {
    tokenRef.current = next?.token ?? null
    setSession(next)
  }, [])

  useEffect(() => {
    let cancelled = false

    async function restore() {
      const saved = await storage?.getItem(STORAGE_KEYS.token)
      if (cancelled) return
      if (!saved) return apply(null)
      tokenRef.current = saved
      const user = await api.me().catch((error: unknown) => (error instanceof ApiError && error.status === 401 ? null : undefined))
      if (cancelled) return
      if (user === null) {
        apply(null)
        await storage?.removeItem(STORAGE_KEYS.token)
      } else if (user) {
        apply({ token: saved, user })
      }
      // `undefined`: the server is unreachable. The saved token stays for the next attempt.
    }

    const onSession = () => void restore()
    restore()
      .catch((error: unknown) => console.error('[nonono-jose] session illisible', error))
      .finally(() => {
        if (!cancelled) setReady(true)
      })
    if (hasWindowEvents) window.addEventListener(SESSION_EVENT, onSession)
    return () => {
      cancelled = true
      if (hasWindowEvents) window.removeEventListener(SESSION_EVENT, onSession)
    }
  }, [api, apply, storage])

  const verifyCode = useCallback(
    async (email: string, code: string) => {
      const next = await api.verifyCode(email, code)
      await storage?.setItem(STORAGE_KEYS.token, next.token)
      apply(next)
      announceSession()
    },
    [api, apply, storage]
  )

  const logout = useCallback(async () => {
    await api.logout().catch(() => undefined)
    await storage?.removeItem(STORAGE_KEYS.token)
    apply(null)
    announceSession()
  }, [api, apply, storage])

  const setUser = useCallback((user: User) => setSession((current) => (current ? { ...current, user } : current)), [])

  return { api, ready, token: session?.token ?? null, user: session?.user ?? null, setUser, verifyCode, logout }
}
