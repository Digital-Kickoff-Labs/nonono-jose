import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import { RESOLVED_COLOR, type Review } from '@digital-kickoff-labs/nonono-jose-client'
import { formatTime, userColor, type Thread, type UploadFile } from '@digital-kickoff-labs/nonono-jose-js'
import { Check, RotateCcw, Trash2 } from 'lucide-react-native'
import { useDevice } from '../device'
import { colors, displayFont, motion, ui, webStyle } from '../theme'
import { confirmDelete, elementAtAnchor } from '../web'
import { Avatar, Portrait } from './avatar'
import { AnimatedPressable, usePop } from './entrance'
import { SmallButton } from './buttons'
import { Composer } from './composer'
import { MessageMedia } from './message-media'
import { Layer } from './layer'
import { ThreadScreen } from './thread-screen'

type ThreadPinProps = {
  thread: Thread
  /** Place in the entrance sequence. */
  order: number
  /** `false` while the widget closes: the pin pops out. */
  shown: boolean
  open: boolean
  width: number
  height: number
  onToggle: () => void
  review: Review
}

/** The author's face where the thread was pinned, and the thread itself when open. */
export function ThreadPin({ thread, order, shown, open, width, height, onToggle, review }: ThreadPinProps) {
  const pop = usePop({ order, shown })
  const color = thread.resolved ? RESOLVED_COLOR : userColor(thread.author.id)
  const x = thread.anchor.x * width
  const y = thread.anchor.y * height
  return (
    <>
      <AnimatedPressable
        onPress={onToggle}
        accessibilityLabel={`${thread.author.name} : ${thread.messages[0]?.body ?? ''}`}
        style={[
          styles.pin,
          { left: x - 2, top: y - 40, backgroundColor: color },
          thread.resolved && [styles.resolved, webStyle({ filter: 'grayscale(1)' })],
          motion('nj-pop'),
          pop,
        ]}
      >
        <Portrait src={thread.author.avatar} name={thread.author.name} size={36} color={color} />
      </AnimatedPressable>
      {open &&
        (Platform.OS === 'web' ? (
          <Layer x={x} y={y} accent={color} title="Commentaire" subtitle={thread.path} onClose={onToggle}>
            <ThreadCard thread={thread} review={review} onDeleted={onToggle} />
          </Layer>
        ) : (
          <Layer bare accent={color} title="Commentaire" subtitle={thread.path} onClose={onToggle}>
            <ThreadScreen thread={thread} review={review} onClose={onToggle} />
          </Layer>
        ))}
    </>
  )
}

/** react-native-web: the thread as a card beside its pin, like the web SDK. */
function ThreadCard({ thread, review, onDeleted }: { thread: Thread; review: Review; onDeleted: () => void }) {
  const canDelete = review.user && (review.user.id === thread.author.id || review.user.role === 'admin')
  const device = useDevice()

  async function remove() {
    if (await confirmDelete()) await review.deleteThread(thread.id).then(onDeleted)
  }

  async function reply(body: string, files: UploadFile[]) {
    const screenshot = await device.capture(elementAtAnchor(thread.anchor))
    await review.reply(thread.id, body, { screenshot, files })
  }

  return (
    <View style={ui.gap}>
      <View style={ui.spread}>
        <Text style={displayFont(18)}>{thread.resolved ? 'Résolu' : 'Fil ouvert'}</Text>
        <View style={ui.row}>
          <SmallButton onPress={() => void review.setResolved(thread.id, !thread.resolved)}>
            {thread.resolved ? <RotateCcw color={colors.label} size={13} /> : <Check color={colors.label} size={13} />}
            {thread.resolved ? 'Rouvrir' : 'Résoudre'}
          </SmallButton>
          {canDelete && (
            <SmallButton onPress={() => void remove()}>
              <Trash2 color={colors.label} size={13} />
              Supprimer
            </SmallButton>
          )}
        </View>
      </View>
      <ScrollView style={styles.messages} contentContainerStyle={ui.gap}>
        {thread.messages.map((message) => (
          <View key={message.id} style={styles.message}>
            <Avatar user={message.author} size={28} />
            <View style={styles.messageBody}>
              <Text style={styles.author}>
                {message.author.name} <Text style={ui.time}>{formatTime(message.createdAt)}</Text>
              </Text>
              {!!message.body && <Text style={ui.body}>{message.body}</Text>}
              <MessageMedia message={message} serverUrl={review.serverUrl} />
            </View>
          </View>
        ))}
      </ScrollView>
      <Composer placeholder="Répondre…" submitLabel="Répondre" onSubmit={reply} />
    </View>
  )
}

const styles = StyleSheet.create({
  pin: {
    position: 'absolute',
    zIndex: 20,
    width: 40,
    height: 40,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderBottomRightRadius: 20,
    borderBottomLeftRadius: 6,
    borderWidth: 2,
    borderColor: 'white',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  resolved: { opacity: 0.7 },
  messages: { maxHeight: 288 },
  message: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  messageBody: { flex: 1, gap: 4, minWidth: 0 },
  author: { fontWeight: '600', color: colors.ink, fontSize: 13 },
})
