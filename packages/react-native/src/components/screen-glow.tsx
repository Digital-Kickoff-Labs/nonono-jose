import { memo, useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, InteractionManager, StyleSheet, useWindowDimensions } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import type { Tool } from '@digital-kickoff-labs/nonono-jose-client'

/** Apple Intelligence's hues for the AI tool; the same idea in the comment blue. */
const PALETTE: Record<Tool, string[]> = {
  ai: ['#BC82F3', '#F5B9EA', '#8D9FFF', '#FF6778', '#FFBA71', '#C686FF'],
  comment: ['#2563EB', '#38BDF8', '#818CF8', '#60A5FA', '#22D3EE', '#3B82F6'],
}
const TOOLS = Object.keys(PALETTE) as Tool[]

const LAYER_COUNT = 12

/**
 * From the crisp edge inward: a solid line, then ever wider and fainter strokes that stack into a smooth falloff.
 * Each turns its own way, alternately, so the colours drift apart.
 */
const LAYERS = Array.from({ length: LAYER_COUNT }, (_, index) => ({
  stroke: 2 + index * 5,
  opacity: index === 0 ? 1 : 0.16 * (1 - index / LAYER_COUNT),
  turn: (index % 2 ? -1 : 1) * (1 - index * 0.06),
}))

/** Frames of a full turn, cross-faded in a loop. */
const PHASES = 3
/** One full turn, in milliseconds. */
const TURN = 8000
/** Close to the corners of recent iPhones: the screen clips whatever overflows. */
const CORNER = 52
/**
 * Frames are drawn at a third of the screen, then scaled up: a soft glow loses nothing, and drawing and memory
 * shrink ninefold. At full size, drawing them stalled the UI thread for a fraction of a second.
 */
const RESOLUTION = 1 / 3
const FADE = 350

/**
 * Native only. The animated edge glow that shows a tool can place: touch anywhere. Both palettes are drawn once,
 * after mount, and stay mounted while signed in: showing, hiding or switching only fades opacities on the native
 * driver, so opening the widget or changing tool never redraws.
 */
export function ScreenGlow({ tool, visible }: { tool: Tool; visible: boolean }) {
  const { width, height } = useWindowDimensions()
  const cycle = useRef(new Animated.Value(0)).current
  const shown = useRef({ ai: new Animated.Value(0), comment: new Animated.Value(0) } satisfies Record<Tool, Animated.Value>).current
  const [drawn, setDrawn] = useState(false)
  const [still, setStill] = useState(false)

  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined
    let cancelled = false
    const task = InteractionManager.runAfterInteractions(async () => {
      const reduce = await AccessibilityInfo.isReduceMotionEnabled()
      if (cancelled) return
      setStill(reduce)
      setDrawn(true)
      if (reduce) return
      loop = Animated.loop(Animated.timing(cycle, { toValue: PHASES, duration: TURN, easing: Easing.linear, useNativeDriver: true }))
      loop.start()
    })
    return () => {
      cancelled = true
      task.cancel()
      loop?.stop()
    }
  }, [cycle])

  useEffect(() => {
    const fades = TOOLS.map((name) =>
      Animated.timing(shown[name], { toValue: visible && name === tool ? 1 : 0, duration: FADE, useNativeDriver: true, isInteraction: false })
    )
    Animated.parallel(fades).start()
  }, [shown, tool, visible])

  if (!drawn) return null

  return (
    <Animated.View
      pointerEvents="none"
      // Decoration only: hidden from VoiceOver and TalkBack, which would otherwise stop at a full-screen layer.
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, styles.layer]}
    >
      {TOOLS.map((name) => (
        <Animated.View key={name} style={[StyleSheet.absoluteFill, { opacity: shown[name] }]}>
          {Array.from({ length: still ? 1 : PHASES }, (_, phase) => (
            <Animated.View key={phase} style={[StyleSheet.absoluteFill, { opacity: still ? 1 : phaseOpacity(cycle, phase) }]}>
              <GlowFrame tool={name} width={width} height={height} phase={phase} />
            </Animated.View>
          ))}
        </Animated.View>
      ))}
    </Animated.View>
  )
}

/** Peaks when the cycle reaches `phase`, fades into its neighbours: two phases are always cross-fading. */
function phaseOpacity(cycle: Animated.Value, phase: number) {
  // The first phase is also the last, so the loop restarts without a jump.
  if (phase === 0) return cycle.interpolate({ inputRange: [0, 1, PHASES - 1, PHASES], outputRange: [1, 0, 0, 1] })
  return cycle.interpolate({ inputRange: [phase - 1, phase, phase + 1], outputRange: [0, 1, 0], extrapolate: 'clamp' })
}

type GlowFrameProps = { tool: Tool; width: number; height: number; phase: number }

/** One still of the glow, its gradients turned by `phase`. Memoised: drawn once, at `RESOLUTION`, scaled up. */
const GlowFrame = memo(function GlowFrame({ tool, width, height, phase }: GlowFrameProps) {
  const colors = PALETTE[tool]
  const radius = Math.hypot(width, height) / 2
  const id = `nj-glow-${tool}-${phase}`
  return (
    <Svg
      width={width * RESOLUTION}
      height={height * RESOLUTION}
      viewBox={`0 0 ${width} ${height}`}
      style={[styles.frame, { transform: [{ scale: 1 / RESOLUTION }] }]}
    >
      <Defs>
        {LAYERS.map((layer, index) => {
          const angle = (phase / PHASES) * 2 * Math.PI * layer.turn + index
          const dx = Math.cos(angle) * radius
          const dy = Math.sin(angle) * radius
          return (
            <LinearGradient
              key={index}
              id={`${id}-${index}`}
              gradientUnits="userSpaceOnUse"
              x1={width / 2 - dx}
              y1={height / 2 - dy}
              x2={width / 2 + dx}
              y2={height / 2 + dy}
            >
              {[...colors, colors[0]!].map((color, stop, all) => (
                <Stop key={stop} offset={stop / (all.length - 1)} stopColor={color} />
              ))}
            </LinearGradient>
          )
        })}
      </Defs>
      {LAYERS.map((layer, index) => (
        <Rect
          key={index}
          x={0}
          y={0}
          width={width}
          height={height}
          rx={CORNER}
          fill="none"
          stroke={`url(#${id}-${index})`}
          strokeWidth={layer.stroke}
          strokeOpacity={layer.opacity}
        />
      ))}
    </Svg>
  )
})

const styles = StyleSheet.create({
  layer: { zIndex: 35 },
  // Scaled from its top-left corner so the enlarged frame covers the screen exactly.
  frame: { transformOrigin: 'top left' },
})
