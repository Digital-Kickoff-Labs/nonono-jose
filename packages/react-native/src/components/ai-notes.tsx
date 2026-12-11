import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { ACCENT, useActionStatus, type Review } from '@digital-kickoff-labs/nonono-jose-client'
import type { AiNote } from '@digital-kickoff-labs/nonono-jose-js'
import { Copy, Send, Sparkles, Trash2, X } from 'lucide-react-native'
import { colors, displayFont, motion, ui, webStyle } from '../theme'
import { SmallButton } from './buttons'
import { AnimatedPressable, usePop } from './entrance'
import { Layer } from './layer'

const EMPTY_HINT =
  Platform.OS === 'web'
    ? 'Activez l’outil IA, puis cliquez un élément pour accumuler des consignes, sur toutes les pages.'
    : 'Activez l’outil IA, puis touchez un élément pour accumuler des consignes, sur tous les écrans.'

type AiPanelProps = { review: Review; copy: (text: string) => void | Promise<void>; onClose: () => void }

/** Every note, on every screen, with what to do with them. */
export function AiPanel({ review, copy, onClose }: AiPanelProps) {
  const { status, busy, run, clear } = useActionStatus()
  const empty = review.aiNotes.length === 0
  return (
    <View style={[ui.panel, styles.panel]}>
      <View style={styles.bar} />
      <View style={ui.cardBody}>
        <View style={ui.spread}>
          <View style={[ui.row, styles.grow]}>
            <Sparkles color={colors.fuchsia} size={16} />
            <Text style={displayFont(18)}>Annotations IA · {review.aiNotes.length}</Text>
          </View>
          <SmallButton onPress={onClose}>
            <X color={colors.label} size={13} />
            Fermer
          </SmallButton>
        </View>
        {empty ? (
          <Text style={ui.muted}>{EMPTY_HINT}</Text>
        ) : (
          <ScrollView style={styles.list} contentContainerStyle={ui.gap}>
            {review.aiNotes.map((note, index) => (
              <View key={note.id} style={ui.gapTight}>
                <View style={ui.spread}>
                  <Text style={[ui.body, styles.grow]}>
                    {index + 1}. {note.comment}
                  </Text>
                  <Pressable accessibilityLabel="Retirer" onPress={() => review.removeAiNote(note.id)} style={ui.iconGhost}>
                    <X color={colors.faint} size={13} />
                  </Pressable>
                </View>
                <Text style={ui.time}>
                  {note.path}
                  {note.target?.selector ? ` · ${note.target.selector}` : ''}
                </Text>
              </View>
            ))}
          </ScrollView>
        )}
        <View style={ui.wrap}>
          <SmallButton disabled={empty} onPress={() => void run('Copié ✓', () => copy(review.aiMarkdown))}>
            <Copy color={colors.label} size={13} />
            Copier
          </SmallButton>
          <SmallButton disabled={empty || busy} onPress={() => void run('Envoyé au webhook, lot vidé ✓', review.sendAiNotes)}>
            <Send color={colors.label} size={13} />
            Envoyer au webhook
          </SmallButton>
          <SmallButton
            disabled={empty}
            onPress={() => {
              review.clearAiNotes()
              clear()
            }}
          >
            <Trash2 color={colors.label} size={13} />
            Vider
          </SmallButton>
        </View>
        {status && <Text style={ui.muted}>{status}</Text>}
      </View>
    </View>
  )
}

type AiMarkerProps = {
  note: AiNote
  index: number
  /** Place in the entrance sequence. */
  order: number
  /** `false` while the widget closes: the dot pops out. */
  shown: boolean
  open: boolean
  width: number
  height: number
  onToggle: () => void
  onRemove: () => void
}

/** A numbered dot where the note was placed, and the note when open. */
export function AiMarker({ note, index, order, shown, open, width, height, onToggle, onRemove }: AiMarkerProps) {
  const pop = usePop({ order, shown })
  if (!note.anchor) return null
  const x = note.anchor.x * width
  const y = note.anchor.y * height
  return (
    <>
      <AnimatedPressable
        onPress={onToggle}
        accessibilityLabel={`Annotation ${index} : ${note.comment}`}
        style={[styles.marker, { left: x - 14, top: y - 14 }, webStyle({ backgroundImage: 'linear-gradient(135deg, #8b5cf6, #d946ef)' }), motion('nj-pop'), pop]}
      >
        <Text style={styles.markerIndex}>{index}</Text>
      </AnimatedPressable>
      {open && (
        <Layer x={x} y={y} accent={ACCENT.ai} title="Annotation IA" subtitle={note.path} onClose={onToggle}>
          <View style={ui.gap}>
            <View style={ui.spread}>
              <View style={ui.row}>
                <Sparkles color={colors.fuchsia} size={16} />
                <Text style={displayFont(18)}>Annotation {index}</Text>
              </View>
              <SmallButton onPress={onRemove}>
                <Trash2 color={colors.label} size={13} />
                Retirer
              </SmallButton>
            </View>
            <Text style={ui.body}>{note.comment}</Text>
          </View>
        </Layer>
      )}
    </>
  )
}

const styles = StyleSheet.create({
  panel: { width: 360 },
  bar: { height: 4, backgroundColor: colors.purple },
  grow: { flex: 1 },
  list: { maxHeight: 256 },
  marker: {
    position: 'absolute',
    zIndex: 10,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.purple,
    borderWidth: 2,
    borderColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.fuchsia,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  markerIndex: { color: 'white', fontSize: 11, fontWeight: '700' },
})
