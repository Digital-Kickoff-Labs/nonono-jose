import { useEffect, useRef } from 'react'
import { Animated, Easing, Platform, Pressable } from 'react-native'

/** Lets the toolbar start unfolding before the pins arrive. */
const POP_DELAY = 140
/** Between two pins: they arrive one after another, not as a block. */
const POP_STAGGER = 45
const POP_MAX_STAGGERED = 8
/** Leaving is quicker than arriving. */
const POP_OUT = 200
/** Just within the widget's 400 ms exit, so the bubble takes over as the pill reaches it. */
const FOLD = 380

export const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

type PopOptions = {
  /** Place in the entrance sequence: each step arrives `POP_STAGGER` later. */
  order?: number
  /** `false` pops it back out, all at once. */
  shown?: boolean
  delay?: number
  /** `false` keeps it opaque and only grows it: for what takes over from something already on screen. */
  fade?: boolean
}

/**
 * Native only (the web plays its CSS `nj-pop`): scales and fades in on mount, out when `shown` turns false.
 * Returns the style to add, or `null` on the web.
 */
export function usePop({ order = 0, shown = true, delay = POP_DELAY, fade = true }: PopOptions = {}) {
  const web = Platform.OS === 'web'
  const progress = useRef(new Animated.Value(web ? 1 : 0)).current
  const arrival = delay + Math.min(order, POP_MAX_STAGGERED) * POP_STAGGER

  useEffect(() => {
    if (web) return
    const animation = shown
      ? Animated.timing(progress, { toValue: 1, duration: 380, delay: arrival, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true })
      : Animated.timing(progress, { toValue: 0, duration: POP_OUT, easing: Easing.in(Easing.cubic), useNativeDriver: true })
    animation.start()
    // Only `shown` replays it: a pin that moves or changes order does not pop again.
  }, [shown])

  if (web) return null
  if (!fade) return { transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }] }
  return {
    opacity: progress.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
    transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) }],
  }
}

/** Width the pill starts from and folds back to, as a share of its own: about the bubble. */
const UNFOLD_FROM = 0.3

/**
 * Native only. The toolbar unfolds from the bubble on mount and folds back into it when `open` turns false: the
 * pill stretches from its right edge while its content, counter-scaled so it never squashes, fades. All on the
 * native driver: opening mounts a lot at once and a JS-driven width skipped its frames. Spread `frame` on the
 * clipping pill and `content` on what it holds. On the web both are empty: the toolbar plays its CSS animations.
 */
export function useUnfold(open = true) {
  const web = Platform.OS === 'web'
  const progress = useRef(new Animated.Value(web ? 1 : 0)).current

  useEffect(() => {
    if (web) return
    const easing = open ? Easing.out(Easing.cubic) : Easing.inOut(Easing.cubic)
    Animated.timing(progress, { toValue: open ? 1 : 0, duration: open ? 380 : FOLD, easing, useNativeDriver: true }).start()
  }, [open, progress, web])

  if (web) return { frame: null, content: null }

  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [UNFOLD_FROM, 1] })
  const frame = { transformOrigin: 'right', transform: [{ scaleX: scale }] } as const
  const content = {
    transformOrigin: 'right',
    transform: [{ scaleX: Animated.divide(1, scale) }],
    // Visible almost down to the bubble's size, so folding reads as the pill becoming the bubble.
    opacity: progress.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0, 1] }),
  } as const
  return { frame, content }
}
