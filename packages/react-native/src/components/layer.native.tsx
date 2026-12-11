import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { ChevronLeft } from 'lucide-react-native'
import { colors, displayFont, ui } from '../theme'
import type { LayerProps } from './layer'
import { LayerFillProvider, useInlineLayers } from './layer-fill'
import { useSafeInsets } from './safe-area'

/** iOS and Android: a dedicated screen, pushed from the right, with a back button. */
export function Layer({ accent, title, subtitle, bare, onClose, children }: LayerProps) {
  const insets = useSafeInsets()
  const inline = useInlineLayers()
  const content = <LayerFillProvider value>{children}</LayerFillProvider>
  const screen = bare ? (
    <View accessibilityViewIsModal={inline} style={[styles.screen, inline && styles.inline]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
        {content}
      </KeyboardAvoidingView>
    </View>
  ) : (
    <View
      accessibilityViewIsModal={inline}
      style={[styles.screen, inline && styles.inline, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}
    >
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel="Retour" onPress={onClose} hitSlop={8} style={styles.back}>
          <ChevronLeft color={colors.ink} size={26} strokeWidth={2.25} />
        </Pressable>
        <View style={styles.heading}>
          <Text style={displayFont(20)} numberOfLines={1}>
            {title}
          </Text>
          <Text style={ui.time} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
      </View>
      <View style={[styles.accent, { backgroundColor: accent }]} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.fill}>
        <View style={[ui.cardBody, styles.fill, { paddingBottom: Math.max(16, insets.bottom) }]}>{content}</View>
      </KeyboardAvoidingView>
    </View>
  )
  if (inline) return screen
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" statusBarTranslucent onRequestClose={onClose}>
      {screen}
    </Modal>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'white' },
  inline: { ...StyleSheet.absoluteFillObject, zIndex: 45 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 8 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  heading: { flex: 1, gap: 2 },
  accent: { height: 4 },
  fill: { flex: 1 },
})
