import { MAX_SCREENSHOT_BYTES } from '@digital-kickoff-labs/nonono-jose-js'
import { ACCENT } from '../constants'
import { isInsideWidget } from './dom'

/** JPEG of the visible page without the widget, `highlight` outlined. `null` when unavailable, failed or too heavy: the comment still sends. */
export async function captureViewport(highlight?: Element | null): Promise<Blob | null> {
  if (typeof document === 'undefined') return null
  const element = highlight instanceof HTMLElement || highlight instanceof SVGElement ? highlight : null
  const restore = element ? outline(element) : undefined
  try {
    // Loaded on demand: at import time it reads `navigator.userAgent`, which React Native lacks.
    const { domToBlob } = await import('modern-screenshot')
    const blob = await domToBlob(document.documentElement, {
      width: window.innerWidth,
      height: window.innerHeight,
      scale: 1,
      quality: 0.72,
      type: 'image/jpeg',
      backgroundColor: '#ffffff',
      timeout: 4000,
      style: {
        transform: `translate(${-window.scrollX}px, ${-window.scrollY}px)`,
        transformOrigin: 'top left',
      },
      filter: (node) => !isInsideWidget(node),
    })
    return blob.size > 0 && blob.size <= MAX_SCREENSHOT_BYTES ? blob : null
  } catch (error) {
    console.error('[nonono-jose] capture de l’écran impossible', error)
    return null
  } finally {
    restore?.()
  }
}

function outline(element: HTMLElement | SVGElement) {
  const { outline, outlineOffset } = element.style
  element.style.outline = `3px solid ${ACCENT.comment}`
  element.style.outlineOffset = '4px'
  return () => {
    element.style.outline = outline
    element.style.outlineOffset = outlineOffset
  }
}
