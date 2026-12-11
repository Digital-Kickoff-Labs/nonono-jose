const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 }

/** The browser has no notch: the native screens rendered on the web need no inset. iOS and Android use `safe-area.native.ts`. */
export function useSafeInsets() {
  return NO_INSETS
}
