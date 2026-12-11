import { useEffect, useRef } from 'react'
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native'
import { useKnobStretch, type Tool } from '@digital-kickoff-labs/nonono-jose-client'
import { pluralize } from '@digital-kickoff-labs/nonono-jose-js'
import { MessageSquare, Sparkles } from 'lucide-react-native'
import { colors, webStyle } from '../theme'

const SEGMENT = 44
const TRACK: Record<Tool, string> = { ai: colors.purple, comment: colors.blue }

type ModeToggleProps = {
  mode: Tool
  commentCount: number
  aiCount: number
  aiOpen: boolean
  threadsOpen: boolean
  onSelect: (tool: Tool) => void
  onAiBadge: () => void
  onCommentBadge: () => void
}

/** Admin switch between commenting and annotating for the AI, iOS style. Each side shows its count. */
export function ModeToggle({ mode, commentCount, aiCount, aiOpen, threadsOpen, onSelect, onAiBadge, onCommentBadge }: ModeToggleProps) {
  const slide = useRef(new Animated.Value(mode === 'ai' ? 1 : 0)).current
  const stretching = useKnobStretch(mode)

  useEffect(() => {
    Animated.timing(slide, { toValue: mode === 'ai' ? 1 : 0, duration: 300, useNativeDriver: false }).start()
  }, [mode, slide])

  const knobLeft = slide.interpolate({ inputRange: [0, 1], outputRange: [2, 2 + SEGMENT] })
  return (
    <View accessibilityRole="none" style={[styles.track, { backgroundColor: TRACK[mode] }]}>
      <Animated.View
        pointerEvents="none"
        style={[styles.knob, { left: knobLeft }, stretching ? webStyle({ animation: 'nj-ios-knob 0.36s ease-out both' }) : null]}
      />
      <ModeSegment
        active={mode === 'comment'}
        icon={MessageSquare}
        label="Commenter"
        count={commentCount}
        badgeLabel={`${pluralize(commentCount, 'fil ouvert', 'fils ouverts')}, ${threadsOpen ? 'fermer' : 'afficher'} les fils de l’écran`}
        badgePressed={threadsOpen}
        onPress={() => onSelect('comment')}
        onBadgePress={onCommentBadge}
      />
      <ModeSegment
        active={mode === 'ai'}
        icon={Sparkles}
        label="Annoter pour l’IA"
        count={aiCount}
        badgeLabel={`${aiCount} annotations IA`}
        tone="violet"
        badgePressed={aiOpen}
        onPress={() => onSelect('ai')}
        onBadgePress={onAiBadge}
      />
    </View>
  )
}

type ModeSegmentProps = {
  active: boolean
  icon: typeof MessageSquare
  label: string
  count: number
  badgeLabel: string
  tone?: 'blue' | 'violet'
  badgePressed?: boolean
  onPress: () => void
  onBadgePress?: () => void
}

function ModeSegment({ active, icon: Icon, label, count, badgeLabel, tone = 'blue', badgePressed, onPress, onBadgePress }: ModeSegmentProps) {
  const iconColor = active ? colors.night : 'white'
  const pressed = active || badgePressed
  const badge = [styles.badge, { backgroundColor: pressed ? 'white' : tone === 'violet' ? colors.fuchsia : colors.sky }]
  const text = <Text style={[styles.badgeText, { color: pressed ? colors.night : 'white' }]}>{count}</Text>
  return (
    <View style={styles.segment}>
      <Pressable accessibilityLabel={label} accessibilityState={{ selected: active }} onPress={onPress} style={styles.segmentButton}>
        <Icon color={iconColor} size={18} strokeWidth={2.25} />
      </Pressable>
      {onBadgePress ? (
        <Pressable accessibilityLabel={badgeLabel} onPress={onBadgePress} hitSlop={6} style={badge}>
          {text}
        </Pressable>
      ) : (
        <View pointerEvents="none" style={badge}>
          {text}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  track: { position: 'relative', flexDirection: 'row', borderRadius: 999, padding: 2 },
  knob: {
    position: 'absolute',
    top: 2,
    width: SEGMENT,
    bottom: 2,
    borderRadius: 999,
    backgroundColor: 'white',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  segment: { position: 'relative', zIndex: 1 },
  segmentButton: { width: SEGMENT, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    zIndex: 2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: colors.night,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 10, fontWeight: '700' },
})
