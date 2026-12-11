import { Children, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { colors, ui } from '../theme'

type SmallButtonProps = { primary?: boolean; large?: boolean; disabled?: boolean; onPress: () => void; children: ReactNode }

/** A pill button. Bare strings among `children` become labels, icons stay as they are. `large`: a 44 pt touch target. */
export function SmallButton({ primary, large, disabled, onPress, children }: SmallButtonProps) {
  const color = primary ? 'white' : colors.label
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.small, large && styles.large, primary && styles.primary, disabled && styles.disabled]}
    >
      <View style={ui.row}>
        {Children.map(children, (child) =>
          typeof child === 'string' ? <Text style={[styles.label, large && styles.largeLabel, { color }]}>{child}</Text> : Array.isArray(children) ? <View>{child}</View> : child
        )}
      </View>
    </Pressable>
  )
}

type ToolbarButtonProps = { onPress: () => void; children: ReactNode }

export function ToolbarButton({ onPress, children }: ToolbarButtonProps) {
  return (
    <Pressable onPress={onPress} style={styles.tool}>
      {children}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  small: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    backgroundColor: 'white',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  large: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 18 },
  largeLabel: { fontSize: 15 },
  primary: { backgroundColor: colors.night, borderColor: colors.night },
  disabled: { opacity: 0.4 },
  label: { fontSize: 12, fontWeight: '600' },
  tool: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
})
