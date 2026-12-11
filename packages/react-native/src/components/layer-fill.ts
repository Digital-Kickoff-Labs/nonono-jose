import { createContext, useContext } from 'react'

/** True inside the full-screen layer of iOS and Android: content stretches instead of capping its height. */
const LayerFill = createContext(false)

export const LayerFillProvider = LayerFill.Provider

export function useLayerFill() {
  return useContext(LayerFill)
}

/** True when the widget sits in the host's `overlayContainer`: a native modal would open under it, or not at all. */
const InlineLayers = createContext(false)

export const InlineLayersProvider = InlineLayers.Provider

export function useInlineLayers() {
  return useContext(InlineLayers)
}
