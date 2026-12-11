import { useEffect, useLayoutEffect, useRef } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { ACCENT, CURSOR_PATH, isInsideWidget, pageElementAt, type Tool } from '@digital-kickoff-labs/nonono-jose-client'
import { userColor, type User } from '@digital-kickoff-labs/nonono-jose-js'
import { Sparkles } from 'lucide-react-native'
import { colors, webStyle } from '../theme'
import { domElement } from '../web'
import { Avatar } from './avatar'

export function Arrow({ size, color, stroke }: { size: number; color: string; stroke: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 18 18">
      <Path d={CURSOR_PATH} fill={color} stroke="white" strokeWidth={stroke} strokeLinejoin="round" />
    </Svg>
  )
}

type Box = { left: number; top: number; width: number; height: number }

/**
 * Web only. Outlines the element under the pointer while placing, skipping boxes that cover the
 * whole page. Moved through the DOM, not state: a render per mouse move would be wasted.
 */
export function HoverRing({ tool }: { tool: Tool }) {
  const node = useRef<unknown>(null)
  const box = useRef<Box | null>(null)

  const apply = () => {
    const element = domElement(node.current)
    if (!element) return
    const next = box.current
    element.style.opacity = next ? '1' : '0'
    if (!next) return
    element.style.left = `${next.left}px`
    element.style.top = `${next.top}px`
    element.style.width = `${next.width}px`
    element.style.height = `${next.height}px`
  }

  useEffect(() => {
    const move = (event: MouseEvent) => {
      const rect = isInsideWidget(event.target) ? undefined : pageElementAt(event.clientX, event.clientY)?.getBoundingClientRect()
      const coversPage = !!rect && rect.width > window.innerWidth * 0.92 && rect.height > window.innerHeight * 0.85
      box.current = rect && rect.width > 0 && !coversPage ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null
      apply()
    }
    window.addEventListener('mousemove', move)
    return () => window.removeEventListener('mousemove', move)
  }, [])
  useLayoutEffect(apply)

  return (
    <View
      ref={(element) => {
        node.current = element
      }}
      pointerEvents="none"
      style={[styles.hover, tool === 'ai' ? styles.hoverAi : styles.hoverComment]}
    />
  )
}

/** Web only. The drawn arrow that replaces the system pointer while placing. */
export function PlaceCursor({ tool }: { tool: Tool }) {
  const node = useRef<unknown>(null)
  const point = useRef({ x: 0, y: 0, visible: false })

  const apply = () => {
    const element = domElement(node.current)
    if (!element) return
    element.style.opacity = point.current.visible ? '1' : '0'
    element.style.transform = `translate(${point.current.x}px, ${point.current.y}px)`
  }

  useEffect(() => {
    const move = (event: MouseEvent) => {
      point.current = { x: event.clientX, y: event.clientY, visible: !isInsideWidget(event.target) }
      apply()
    }
    window.addEventListener('mousemove', move)
    return () => window.removeEventListener('mousemove', move)
  }, [])
  useLayoutEffect(apply)

  return (
    <View
      ref={(element) => {
        node.current = element
      }}
      pointerEvents="none"
      style={[styles.cursor, webStyle({ position: 'fixed' })]}
    >
      {tool === 'ai' && (
        <View style={styles.sparkles}>
          <Sparkles color="white" size={28} strokeWidth={5} style={styles.sparklesBack} />
          <Sparkles color={colors.fuchsia} size={28} strokeWidth={2.25} />
        </View>
      )}
      <View style={styles.tip}>
        <Arrow size={52} color={ACCENT[tool]} stroke={1.6} />
      </View>
    </View>
  )
}

/** Someone else's finger or pointer, with their name. */
export function PeerCursor({ user, x, y }: { user: User; x: number; y: number }) {
  const color = userColor(user.id)
  return (
    <View pointerEvents="none" style={[styles.peer, { left: x, top: y }, webStyle({ transition: 'left 80ms linear, top 80ms linear' })]}>
      <Arrow size={18} color={color} stroke={1.2} />
      <View style={[styles.peerLabel, { backgroundColor: color }]}>
        <Avatar user={user} size={16} />
        <Text style={styles.peerName}>{user.name}</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  hover: { position: 'absolute', zIndex: 1, borderWidth: 2, borderRadius: 12, opacity: 0 },
  hoverComment: { borderColor: colors.blue, backgroundColor: 'rgba(37,99,235,0.15)' },
  hoverAi: { borderColor: colors.purple, backgroundColor: 'rgba(124,58,237,0.15)' },
  cursor: { position: 'absolute', top: 0, left: 0, zIndex: 50, opacity: 0 },
  tip: { transform: [{ translateX: -3 }, { translateY: -3 }] },
  sparkles: { position: 'absolute', top: -24, left: 28, width: 28, height: 28 },
  sparklesBack: { position: 'absolute', top: 0, left: 0 },
  peer: { position: 'absolute', zIndex: 15 },
  peerLabel: {
    position: 'absolute',
    top: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingLeft: 2,
    paddingRight: 8,
    paddingVertical: 2,
  },
  peerName: { color: 'white', fontSize: 11, fontWeight: '500', marginLeft: 4 },
})
