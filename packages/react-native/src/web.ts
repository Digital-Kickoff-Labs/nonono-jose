import { useEffect } from 'react'
import { Alert, Linking, Platform, Share } from 'react-native'
import { pageElementAt, WIDGET_ATTRIBUTE } from '@digital-kickoff-labs/nonono-jose-client'
import type { Anchor } from '@digital-kickoff-labs/nonono-jose-js'

/** Keyframes and cursor rules of the web SDK's stylesheet, for react-native-web. */
const WIDGET_CSS = `
@keyframes nj-rise { from { opacity: 0; transform: translateY(16px) scale(0.98); } to { opacity: 1; transform: none; } }
@keyframes nj-pop { from { opacity: 0; transform: scale(0.45); } to { opacity: 1; transform: none; } }
@keyframes nj-fade { from { opacity: 1; } to { opacity: 0; } }
@keyframes nj-exit { from { opacity: 1; transform: none; } to { opacity: 0; transform: translateY(16px) scale(0.96); } }
@keyframes nj-ios-knob { 0% { scale: 1 1; } 40% { scale: 1.22 0.92; } 100% { scale: 1 1; } }
html[data-nj-cursor], html[data-nj-cursor] * { cursor: none !important; }
html[data-nj-cursor] [data-nonono-jose], html[data-nj-cursor] [data-nonono-jose] * { cursor: auto !important; }
html[data-nj-cursor] [data-nonono-jose] button, html[data-nj-cursor] [data-nonono-jose] a { cursor: pointer !important; }
html[data-nj-cursor] [data-nonono-jose] textarea, html[data-nj-cursor] [data-nonono-jose] input { cursor: text !important; }
html[data-nj-cursor] [data-nonono-jose] [data-nj-dock-handle],
html[data-nj-cursor] [data-nonono-jose] [data-nj-dock-handle] * { cursor: grab !important; }
html[data-nj-cursor] [data-nonono-jose] [data-nj-dock-handle][data-dragging],
html[data-nj-cursor] [data-nonono-jose] [data-nj-dock-handle][data-dragging] * { cursor: grabbing !important; }
`

export function useWidgetCss() {
  useEffect(() => {
    if (Platform.OS !== 'web') return
    const style = document.createElement('style')
    style.textContent = WIDGET_CSS
    document.head.appendChild(style)
    return () => style.remove()
  }, [])
}

/** The DOM element behind a view ref on react-native-web, `null` on native. */
export function domElement(node: unknown): HTMLElement | null {
  const element = node as HTMLElement | null
  return element && typeof element.setAttribute === 'function' ? element : null
}

/** Ref callback that tags the widget's root, so the page pickers and the capture skip it. */
export function markWidget(node: unknown) {
  domElement(node)?.setAttribute(WIDGET_ATTRIBUTE, '')
}

/** The page element under an anchor, a share of the viewport. */
export function elementAtAnchor(anchor: Anchor): Element | null {
  if (typeof document === 'undefined') return null
  return pageElementAt(anchor.x * window.innerWidth, anchor.y * window.innerHeight)
}

export function openAsset(url: string) {
  if (Platform.OS === 'web') window.open(url, '_blank', 'noopener')
  else void Linking.openURL(url)
}

export function confirmDelete(): Promise<boolean> {
  const message = 'Supprimer ce fil et ses réponses ?'
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(message))
  return new Promise((resolve) => {
    Alert.alert(message, undefined, [
      { text: 'Annuler', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Supprimer', style: 'destructive', onPress: () => resolve(true) },
    ])
  })
}

/** The host's clipboard when given, the browser's on the web, the native share sheet otherwise. */
export async function copyText(text: string, copyToClipboard?: (text: string) => void | Promise<void>) {
  if (copyToClipboard) return copyToClipboard(text)
  if (Platform.OS === 'web' && navigator.clipboard) return navigator.clipboard.writeText(text)
  await Share.share({ message: text })
}
