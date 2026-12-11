import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PanResponder, Platform, StyleSheet, useWindowDimensions, View } from 'react-native'
import { clampDock, DEFAULT_DOCK, panelPlacement, parseDockInset, STORAGE_KEYS, swallowNextClick, type DockInset, type Size } from '@digital-kickoff-labs/nonono-jose-client'
import type { TokenStorage } from '@digital-kickoff-labs/nonono-jose-js'
import { webStyle } from '../theme'
import { domElement } from '../web'

/** Finger travel under which a touch stays a tap. */
const DRAG_THRESHOLD = 8

type DockProps = { storage?: TokenStorage; overlay?: ReactNode; children: ReactNode }

/** Floating corner that holds the toolbar. Dragged anywhere on screen; the position is saved. */
export function Dock({ storage, overlay, children }: DockProps) {
  const { width, height } = useWindowDimensions()
  const [inset, setInset] = useState<DockInset>(DEFAULT_DOCK)
  const [bar, setBar] = useState<Size>({ width: 48, height: 48 })
  const [dragging, setDragging] = useState(false)
  const handle = useRef<unknown>(null)
  // Read by the pan responder, created once.
  const live = useRef({ inset, storage, screen: { width, height }, measured: { width: 160, height: 48 }, origin: inset, dragging: false })
  live.current.inset = inset
  live.current.storage = storage
  live.current.screen = { width, height }

  useEffect(() => {
    const element = domElement(handle.current)
    element?.setAttribute('data-nj-dock-handle', '')
    if (dragging) element?.setAttribute('data-dragging', '')
    else element?.removeAttribute('data-dragging')
  }, [dragging])

  useEffect(() => {
    if (!storage) return
    let cancelled = false
    Promise.resolve(storage.getItem(STORAGE_KEYS.dock)).then((raw) => {
      const saved = parseDockInset(raw)
      if (!cancelled && saved) setInset(clampDock(saved, live.current.screen, live.current.measured))
    })
    return () => {
      cancelled = true
    }
  }, [storage])

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, gesture) => Math.hypot(gesture.dx, gesture.dy) > DRAG_THRESHOLD,
      onPanResponderGrant: () => {
        live.current.origin = live.current.inset
        live.current.dragging = false
      },
      onPanResponderMove: (_, gesture) => {
        const state = live.current
        if (!state.dragging) {
          state.dragging = true
          setDragging(true)
        }
        setInset(clampDock({ right: state.origin.right - gesture.dx, bottom: state.origin.bottom - gesture.dy }, state.screen, state.measured))
      },
      onPanResponderRelease: () => {
        setDragging(false)
        live.current.dragging = false
        void live.current.storage?.setItem(STORAGE_KEYS.dock, JSON.stringify(live.current.inset))
        if (Platform.OS === 'web') swallowNextClick()
      },
      onPanResponderTerminate: () => {
        setDragging(false)
        live.current.dragging = false
      },
    })
  ).current

  const placement = panelPlacement(inset, { width, height })
  const gap = bar.height + 8
  return (
    <View style={[styles.dock, { right: inset.right, bottom: inset.bottom }]}>
      {overlay ? <View style={[styles.overlay, placement.below ? { top: gap } : { bottom: gap }, { [placement.align]: 0 }]}>{overlay}</View> : null}
      <View
        ref={(node) => {
          handle.current = node
        }}
        {...pan.panHandlers}
        onLayout={(event) => {
          const next = { width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height }
          live.current.measured = next
          setBar((current) => (current.width === next.width && current.height === next.height ? current : next))
        }}
        style={webStyle({ userSelect: 'none' })}
      >
        {children}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  dock: { position: 'absolute', zIndex: 40, backgroundColor: 'transparent' },
  overlay: { position: 'absolute', zIndex: 10 },
})
