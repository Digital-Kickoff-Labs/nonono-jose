import { Platform, StyleSheet, type TextStyle, type ViewStyle } from 'react-native'
import { ACCENT } from '@digital-kickoff-labs/nonono-jose-client'

export const colors = {
  blue: ACCENT.comment,
  purple: ACCENT.ai,
  fuchsia: '#d946ef',
  sky: '#3b82f6',
  ink: '#18181b',
  night: '#09090b',
  label: '#27272a',
  chipText: '#3f3f46',
  muted: '#71717a',
  faint: '#a1a1aa',
  line: '#e4e4e7',
  chip: '#f4f4f5',
  danger: '#e11d48',
  focus: '#a78bfa',
  dropRing: '#60a5fa',
  glass: 'rgba(9,9,11,0.82)',
}

/** Applied on react-native-web only: CSS that native views don't understand. */
export function webStyle(style: Record<string, unknown>): ViewStyle {
  return Platform.OS === 'web' ? (style as ViewStyle) : {}
}

export const blur = webStyle({ backdropFilter: 'blur(24px)' })

type Motion = 'nj-rise' | 'nj-pop' | 'nj-fade' | 'nj-exit'

const MOTION: Record<Motion, string> = {
  'nj-rise': '0.55s cubic-bezier(0.16, 1, 0.3, 1)',
  'nj-pop': '0.42s cubic-bezier(0.16, 1, 0.3, 1)',
  'nj-fade': '0.4s ease',
  'nj-exit': '0.4s cubic-bezier(0.4, 0, 1, 1)',
}

/** The web widget's entrance and exit animations, keyframes from `WIDGET_CSS`. */
export function motion(name: Motion): ViewStyle {
  return webStyle({ animation: `${name} ${MOTION[name]} both` })
}

export function displayFont(size: number): TextStyle {
  return {
    fontSize: size,
    fontWeight: '500',
    letterSpacing: -0.4,
    color: colors.night,
    ...(Platform.OS === 'web' ? { fontFamily: 'Fraunces Variable' } : null),
  }
}

export const floatShadow = {
  shadowColor: colors.night,
  shadowOpacity: 0.28,
  shadowRadius: 24,
  shadowOffset: { width: 0, height: 12 },
  elevation: 16,
}

/** Frosted white card of the web layers and of the panels. */
export const card: ViewStyle = {
  overflow: 'hidden',
  borderRadius: 24,
  borderWidth: 1,
  borderColor: 'rgba(255,255,255,0.8)',
  backgroundColor: 'rgba(255,255,255,0.92)',
  ...floatShadow,
}

export const ui = StyleSheet.create({
  gap: { gap: 12 },
  gapTight: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  spread: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  panel: { ...card, maxWidth: '100%' },
  cardBody: { padding: 16, gap: 12 },
  body: { color: colors.ink, fontSize: 13, lineHeight: 18 },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  time: { fontWeight: '400', color: colors.muted, fontSize: 11 },
  error: { color: colors.danger, fontSize: 12, fontWeight: '500' },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.ink,
  },
  iconGhost: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: 180,
    backgroundColor: colors.chip,
    borderRadius: 999,
    paddingLeft: 8,
    paddingRight: 6,
    paddingVertical: 4,
  },
  chipText: { flexShrink: 1, fontSize: 11, fontWeight: '600', color: colors.chipText },
})

