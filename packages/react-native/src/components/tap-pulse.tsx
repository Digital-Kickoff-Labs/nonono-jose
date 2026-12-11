import { useEffect, useRef } from 'react'
import { Animated, Easing, StyleSheet, View } from 'react-native'

/** Long enough to be seen, short enough not to feel like waiting. */
const DURATION = 420
const DOT = 22
const RING = 44

/** Native only. Marks where the finger landed, then calls `onDone`: the comment screen opens after it. */
export function TapPulse({ x, y, color, onDone }: { x: number; y: number; color: string; onDone: () => void }) {
  const progress = useRef(new Animated.Value(0)).current
  const done = useRef(onDone)
  done.current = onDone

  useEffect(() => {
    Animated.timing(progress, { toValue: 1, duration: DURATION, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => done.current())
  }, [progress])

  const ring = {
    opacity: progress.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.9, 0] }),
    transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.3, 2.6] }) }],
  }
  const dot = {
    opacity: progress.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 1, 1] }),
    transform: [{ scale: progress.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0.2, 1.15, 1] }) }],
  }

  return (
    <View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.anchor, { left: x, top: y }]}
    >
      <Animated.View style={[styles.ring, { borderColor: color }, ring]} />
      <Animated.View style={[styles.dot, { backgroundColor: color }, dot]} />
    </View>
  )
}

const styles = StyleSheet.create({
  // A zero-size point: both circles are centred on it.
  anchor: { position: 'absolute', zIndex: 36, width: 0, height: 0, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: RING, height: RING, borderRadius: RING / 2, borderWidth: 3 },
  dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 3, borderColor: 'white' },
})
