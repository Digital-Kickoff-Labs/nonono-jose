import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { RESOLVED_COLOR } from '@digital-kickoff-labs/nonono-jose-client'
import { byOpenThenNewest, countOpen, excerpt, formatTime, pluralize, replyLabel, threadPreview, userColor, type Thread } from '@digital-kickoff-labs/nonono-jose-js'
import { MessageSquare, X } from 'lucide-react-native'
import { colors, displayFont, ui, webStyle } from '../theme'
import { Avatar } from './avatar'
import { SmallButton } from './buttons'
import { useLayerFill } from './layer-fill'

const EMPTY_HINT =
  Platform.OS === 'web' ? 'Aucun commentaire sur cet écran. Cliquez un élément pour en laisser un.' : 'Aucun commentaire sur cet écran. Touchez un élément pour en laisser un.'

type ThreadsPanelProps = { threads: Thread[]; onOpen: (thread: Thread) => void; onClose: () => void }

/** The screen's threads, open first: the way back to a comment once its pin is closed or hidden. */
export function ThreadsPanel({ threads, onOpen, onClose }: ThreadsPanelProps) {
  // A card over the dock on the web; on a phone, the content of a dedicated screen.
  const fill = useLayerFill()
  const sorted = [...threads].sort(byOpenThenNewest)
  const open = countOpen(threads)
  const summary = `${pluralize(open, 'fil ouvert', 'fils ouverts')} · ${pluralize(threads.length - open, 'résolu', 'résolus')}`
  return (
    <View style={fill ? styles.screen : [ui.panel, styles.panel]}>
      {!fill && <View style={[styles.bar, webStyle({ backgroundImage: 'linear-gradient(90deg, #3b82f6, #8b5cf6)' })]} />}
      <View style={fill ? [ui.gap, styles.screen] : ui.cardBody}>
        <View style={ui.spread}>
          <View style={[ui.row, styles.grow]}>
            <MessageSquare color={colors.sky} size={16} />
            <Text style={displayFont(18)}>{summary}</Text>
          </View>
          {!fill && (
            <SmallButton onPress={onClose}>
              <X color={colors.label} size={13} />
              Fermer
            </SmallButton>
          )}
        </View>
        {sorted.length === 0 ? (
          <Text style={ui.muted}>{EMPTY_HINT}</Text>
        ) : (
          <ScrollView style={fill ? styles.screen : styles.list} contentContainerStyle={styles.rows}>
            {sorted.map((thread) => (
              <Pressable
                key={thread.id}
                accessibilityRole="button"
                accessibilityLabel={`Afficher le fil de ${thread.author.name}`}
                onPress={() => onOpen(thread)}
                style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              >
                <View style={thread.resolved ? [styles.resolved, webStyle({ filter: 'grayscale(1)' })] : null}>
                  <Avatar user={thread.author} size={28} />
                </View>
                <View style={styles.grow}>
                  <Text style={ui.body}>{excerpt(threadPreview(thread), 90)}</Text>
                  <Text style={ui.time}>
                    <Text style={{ color: thread.resolved ? RESOLVED_COLOR : userColor(thread.author.id) }}>{thread.resolved ? 'Résolu' : 'Ouvert'}</Text>
                    {` · ${replyLabel(thread.messages.length - 1)} · ${formatTime(thread.createdAt)}`}
                  </Text>
                  {thread.anchor.label ? (
                    <Text style={ui.time} numberOfLines={1}>
                      {thread.anchor.label}
                    </Text>
                  ) : null}
                </View>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  panel: { width: 360 },
  screen: { flex: 1 },
  bar: { height: 4, backgroundColor: colors.sky },
  grow: { flex: 1, gap: 2 },
  list: { maxHeight: 320 },
  rows: { gap: 4 },
  row: { flexDirection: 'row', gap: 10, borderRadius: 12, padding: 8 },
  pressed: { backgroundColor: colors.chip },
  resolved: { opacity: 0.6 },
})
