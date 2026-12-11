import { useEffect } from 'react'
import { BackHandler, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import { assetUrl, type Message } from '@digital-kickoff-labs/nonono-jose-js'
import { Image as ImageIcon, Paperclip, X } from 'lucide-react-native'
import { colors, ui } from '../theme'
import { openAsset } from '../web'
import { useInlineLayers } from './layer-fill'
import { useSafeInsets } from './safe-area'

type MessageMediaProps = {
  message: Message
  serverUrl: string
  /** Given: the capture folds into a button, the conversation stays readable. */
  onViewScreenshot?: (url: string) => void
}

/** The capture and the files of a message. */
export function MessageMedia({ message, serverUrl, onViewScreenshot }: MessageMediaProps) {
  if (!message.screenshot && !message.attachments.length) return null
  const url = (path: string) => assetUrl(serverUrl, path)
  return (
    <View style={ui.gapTight}>
      {message.screenshot &&
        (onViewScreenshot ? (
          <Pressable accessibilityRole="button" onPress={() => onViewScreenshot(url(message.screenshot!))} hitSlop={4} style={styles.viewShot}>
            <ImageIcon color={colors.chipText} size={16} />
            <Text style={styles.viewShotText}>Voir la capture</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => openAsset(url(message.screenshot!))} style={styles.shot}>
            <Image source={{ uri: url(message.screenshot) }} style={styles.shotImage} resizeMode="cover" />
            <Text style={styles.caption}>Écran au moment du commentaire</Text>
          </Pressable>
        ))}
      {message.attachments.length > 0 && (
        <View style={ui.wrap}>
          {message.attachments.map((file) =>
            file.type.startsWith('image/') ? (
              <Pressable key={file.id} onPress={() => openAsset(url(file.url))}>
                <Image source={{ uri: url(file.url) }} accessibilityLabel={file.name} style={styles.thumb} />
              </Pressable>
            ) : (
              <Pressable key={file.id} onPress={() => openAsset(url(file.url))} style={ui.chip}>
                <Paperclip color={colors.chipText} size={12} />
                <Text style={ui.chipText} numberOfLines={1}>
                  {file.name}
                </Text>
              </Pressable>
            )
          )}
        </View>
      )}
    </View>
  )
}

/** The capture over the whole screen. Android's back closes it before the thread behind. */
export function ScreenshotViewer({ url, onClose }: { url: string; onClose: () => void }) {
  const inline = useInlineLayers()
  const insets = useSafeInsets()

  // Without a modal, the back press reaches the widget's handler: this one, added last, runs first.
  useEffect(() => {
    if (!inline) return
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose()
      return true
    })
    return () => subscription.remove()
  }, [inline, onClose])

  const viewer = (
    <View
      accessibilityViewIsModal
      style={[styles.viewer, inline && styles.inline, { paddingTop: insets.top + 64, paddingBottom: insets.bottom + 24 }]}
    >
      <Image source={{ uri: url }} accessibilityLabel="Écran au moment du commentaire" resizeMode="contain" style={styles.full} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Fermer"
        onPress={onClose}
        style={[styles.close, { top: insets.top + 10, right: insets.right + 12 }]}
      >
        <X color="white" size={22} />
      </Pressable>
    </View>
  )
  if (inline) return viewer
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      {viewer}
    </Modal>
  )
}

const styles = StyleSheet.create({
  shot: { overflow: 'hidden', borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.chip },
  shotImage: { width: '100%', height: 140 },
  caption: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    color: colors.muted,
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  thumb: { width: 64, height: 64, borderRadius: 8 },
  viewShot: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: colors.chip,
  },
  viewShotText: { fontSize: 15, fontWeight: '600', color: colors.chipText },
  viewer: { flex: 1, paddingHorizontal: 16, backgroundColor: colors.night },
  inline: { ...StyleSheet.absoluteFillObject, zIndex: 50 },
  full: { flex: 1, width: '100%' },
  close: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
})
