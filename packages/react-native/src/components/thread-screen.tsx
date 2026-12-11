import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Keyboard, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { RESOLVED_COLOR, type Review } from '@digital-kickoff-labs/nonono-jose-client'
import { formatTime, replyLabel, userColor, type Message, type Thread, type UploadFile } from '@digital-kickoff-labs/nonono-jose-js'
import { Check, ChevronLeft, RotateCcw, Trash2 } from 'lucide-react-native'
import { useDevice } from '../device'
import { colors } from '../theme'
import { confirmDelete, elementAtAnchor } from '../web'
import { Avatar } from './avatar'
import { Composer } from './composer'
import { MessageMedia, ScreenshotViewer } from './message-media'
import { useSafeInsets } from './safe-area'

/** The keyboard covers the home indicator: its inset must not be added on top of the keyboard avoidance. */
function useKeyboardShown() {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setShown(true))
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setShown(false))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])
  return shown
}

type ThreadScreenProps = { thread: Thread; review: Review; onClose: () => void }

/** iOS and Android: the thread as a conversation screen, its own header on top and the reply field at the bottom. */
export function ThreadScreen({ thread, review, onClose }: ThreadScreenProps) {
  const insets = useSafeInsets()
  const keyboardShown = useKeyboardShown()
  const device = useDevice()
  const messages = useRef<ScrollView>(null)
  const [screenshot, setScreenshot] = useState<string | null>(null)
  const closeScreenshot = useCallback(() => setScreenshot(null), [])
  const canDelete = review.user && (review.user.id === thread.author.id || review.user.role === 'admin')
  const statusColor = thread.resolved ? RESOLVED_COLOR : userColor(thread.author.id)
  const [first, ...replies] = thread.messages
  const sides = { paddingLeft: insets.left + 20, paddingRight: insets.right + 20 }

  async function remove() {
    if (await confirmDelete()) await review.deleteThread(thread.id).then(onClose)
  }

  async function reply(body: string, files: UploadFile[]) {
    const capture = await device.capture(elementAtAnchor(thread.anchor))
    await review.reply(thread.id, body, { screenshot: capture, files })
  }

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 4, paddingLeft: insets.left + 4, paddingRight: insets.right + 4 }]}>
        <IconButton label="Retour" onPress={onClose}>
          <ChevronLeft color={colors.ink} size={28} strokeWidth={2.25} />
        </IconButton>
        <View style={styles.heading}>
          <Text accessibilityRole="header" style={styles.title} numberOfLines={1}>
            {thread.author.name || 'Conversation'}
          </Text>
          <View style={styles.status}>
            <View style={[styles.dot, { backgroundColor: statusColor }]} />
            <Text style={styles.subtitle} numberOfLines={1}>
              <Text style={styles.statusText}>{thread.resolved ? 'Résolu' : 'Ouvert'}</Text>
              {` · ${thread.path}`}
            </Text>
          </View>
          {thread.anchor.label ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {thread.anchor.label}
            </Text>
          ) : null}
        </View>
        <IconButton label={thread.resolved ? 'Rouvrir le fil' : 'Résoudre le fil'} onPress={() => void review.setResolved(thread.id, !thread.resolved)}>
          {thread.resolved ? <RotateCcw color={colors.ink} size={21} /> : <Check color={colors.ink} size={23} strokeWidth={2.25} />}
        </IconButton>
        {canDelete && (
          <IconButton label="Supprimer le fil" onPress={() => void remove()}>
            <Trash2 color={colors.danger} size={21} />
          </IconButton>
        )}
      </View>
      <View style={[styles.accent, { backgroundColor: statusColor }]} />
      <ScrollView
        ref={messages}
        style={styles.fill}
        contentContainerStyle={[styles.messages, sides]}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => messages.current?.scrollToEnd()}
      >
        {first && (
          <View style={styles.opening}>
            <MessageRow message={first} serverUrl={review.serverUrl} onViewScreenshot={setScreenshot} />
          </View>
        )}
        <Text style={styles.replies}>{replyLabel(replies.length)}</Text>
        {replies.map((message) => (
          <MessageRow key={message.id} message={message} serverUrl={review.serverUrl} onViewScreenshot={setScreenshot} />
        ))}
      </ScrollView>
      <View style={[styles.composer, sides, { paddingBottom: keyboardShown ? 12 : Math.max(12, insets.bottom) }]}>
        {/* The keyboard would cover the thread: it opens on a tap. */}
        <Composer placeholder="Répondre…" submitLabel="Envoyer" onSubmit={reply} autoFocus={false} />
      </View>
      {screenshot && <ScreenshotViewer url={screenshot} onClose={closeScreenshot} />}
    </View>
  )
}

function MessageRow({ message, serverUrl, onViewScreenshot }: { message: Message; serverUrl: string; onViewScreenshot: (url: string) => void }) {
  return (
    <View style={styles.message}>
      <Avatar user={message.author} size={32} />
      <View style={styles.messageBody}>
        <Text style={styles.byline}>
          <Text style={styles.author}>{message.author.name}</Text>
          {'  '}
          <Text style={styles.time}>{formatTime(message.createdAt)}</Text>
        </Text>
        {!!message.body && <Text style={styles.body}>{message.body}</Text>}
        <MessageMedia message={message} serverUrl={serverUrl} onViewScreenshot={onViewScreenshot} />
      </View>
    </View>
  )
}

function IconButton({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: 'white' },
  fill: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingBottom: 8, backgroundColor: 'white' },
  heading: { flex: 1, gap: 2, minWidth: 0 },
  title: { fontSize: 18, fontWeight: '600', color: colors.night, letterSpacing: -0.2 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { color: colors.label, fontWeight: '600' },
  subtitle: { flexShrink: 1, fontSize: 13, color: colors.muted },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.chip },
  accent: { height: 3 },
  messages: { paddingTop: 20, paddingBottom: 24, gap: 22 },
  opening: { padding: 16, borderRadius: 18, backgroundColor: '#fafafa', borderWidth: 1, borderColor: colors.line },
  replies: { fontSize: 12, fontWeight: '600', letterSpacing: 0.6, textTransform: 'uppercase', color: colors.muted },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  messageBody: { flex: 1, gap: 8, minWidth: 0 },
  byline: { fontSize: 14 },
  author: { fontSize: 15, fontWeight: '600', color: colors.ink },
  time: { fontSize: 13, color: colors.muted },
  body: { fontSize: 16, lineHeight: 24, color: colors.ink },
  composer: { paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, backgroundColor: 'white' },
})
