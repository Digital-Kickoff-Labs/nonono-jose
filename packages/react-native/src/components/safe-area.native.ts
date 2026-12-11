import { useContext } from 'react'
import { initialWindowMetrics, SafeAreaInsetsContext } from 'react-native-safe-area-context'

const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 }

/** Without a SafeAreaProvider in the host, the insets measured at launch still apply. */
export function useSafeInsets() {
  return useContext(SafeAreaInsetsContext) ?? initialWindowMetrics?.insets ?? NO_INSETS
}
