import { useState, type ReactNode } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { blur, card, motion, ui } from '../theme'

export type LayerProps = {
  /** Web: the point the card sits beside, in screen coordinates. The native screen has no point. */
  x?: number
  y?: number
  accent: string
  /** Header of the dedicated screen on iOS and Android. */
  title: string
  /** The reviewed screen, under the title. */
  subtitle: string
  /** iOS and Android: the content brings its own header and safe-area padding. */
  bare?: boolean
  /** Back button, or Android's back gesture. */
  onClose: () => void
  children: ReactNode
}

const MAX_WIDTH = 320
const OFFSET = 24
const EDGE = 12

/** Web: a card next to the point, kept inside the viewport. iOS and Android use `layer.native.tsx`. */
export function Layer({ x = 0, y = 0, accent, children }: LayerProps) {
  const { width, height } = useWindowDimensions()
  const [cardHeight, setCardHeight] = useState(280)
  const cardWidth = Math.min(MAX_WIDTH, width - 2 * EDGE)
  const beside = x + OFFSET + cardWidth < width ? x + OFFSET : x - cardWidth - OFFSET
  const left = Math.max(EDGE, Math.min(beside, width - cardWidth - EDGE))
  const top = Math.max(EDGE, Math.min(y - 8, height - cardHeight - EDGE))
  return (
    <View onLayout={(event) => setCardHeight(event.nativeEvent.layout.height)} style={[styles.surface, motion('nj-rise'), blur, { left, top, width: cardWidth }]}>
      <View style={[styles.accent, { backgroundColor: accent }]} />
      <View style={ui.cardBody}>{children}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  surface: { ...card, position: 'absolute', zIndex: 30 },
  accent: { height: 4 },
})
