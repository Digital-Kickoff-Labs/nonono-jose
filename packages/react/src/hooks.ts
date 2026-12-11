import { useEffect, useState } from 'react'
import { useActionStatus } from '@digital-kickoff-labs/nonono-jose-client'

/** Pins are re-placed this often, and the path re-read when no `path` prop is given. */
const LAYOUT_REFRESH = 500

/** `explicit` when given, otherwise `location.pathname`, polled so client-side routers need no wiring. */
export function useLocationPath(explicit?: string) {
  const [path, setPath] = useState(() => explicit ?? window.location.pathname)
  useEffect(() => {
    if (explicit !== undefined) {
      setPath(explicit)
      return
    }
    const timer = setInterval(() => setPath(window.location.pathname), LAYOUT_REFRESH)
    return () => clearInterval(timer)
  }, [explicit])
  return path
}

/** Re-renders on resize and every `LAYOUT_REFRESH`, so pins follow the elements they are anchored to. */
export function useLayoutTick() {
  const [, setTick] = useState(0)
  useEffect(() => {
    const bump = () => setTick((tick) => tick + 1)
    const timer = setInterval(bump, LAYOUT_REFRESH)
    window.addEventListener('resize', bump)
    return () => {
      clearInterval(timer)
      window.removeEventListener('resize', bump)
    }
  }, [])
}

export function useMounted() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return mounted
}

const STATUS_DURATION = 4000

/** An action's outcome, shown for a few seconds. */
export function useTransientStatus() {
  const action = useActionStatus()
  const { status, clear } = action
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(clear, STATUS_DURATION)
    return () => clearTimeout(timer)
    // `clear` changes every render, and pins re-render every 500 ms: keying on it would never let the timer fire.
  }, [status])
  return action
}
