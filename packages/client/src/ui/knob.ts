import { useEffect, useRef, useState } from 'react'
import type { Tool } from './overlay'

const STRETCH_DURATION = 360

/** True for a moment when the toggle slides from one tool to the other: the knob squashes like iOS. */
export function useKnobStretch(mode: Tool) {
  const [stretching, setStretching] = useState(false)
  const previous = useRef(mode)

  useEffect(() => {
    const from = previous.current
    previous.current = mode
    if (from === mode) return
    setStretching(true)
    const timer = setTimeout(() => setStretching(false), STRETCH_DURATION)
    return () => clearTimeout(timer)
  }, [mode])

  return stretching
}
