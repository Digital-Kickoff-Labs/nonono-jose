import { Animated, Pressable, StyleSheet, Text, View } from 'react-native'
import type { Panel, Tool } from '@digital-kickoff-labs/nonono-jose-client'
import type { User } from '@digital-kickoff-labs/nonono-jose-js'
import { Inbox, LogIn, MessagesSquare, X } from 'lucide-react-native'
import { blur, colors, floatShadow, webStyle } from '../theme'
import { AvatarStack } from './avatar'
import { ToolbarButton } from './buttons'
import { useUnfold } from './entrance'
import { ModeToggle } from './mode-toggle'

type ToolbarProps = {
  user: User | null
  /** Others on the same screen. */
  peers: User[]
  mode: Tool
  panel: Panel | null
  openThreadCount: number
  /** Every thread of the screen, resolved included. */
  threadCount: number
  aiNoteCount: number
  onTool: (tool: Tool) => void
  onPanel: (panel: Panel) => void
  onPhoto: () => void
  onOpenConversations?: () => void
  onClose: () => void
  /** The widget is closing: the pill folds back into the bubble. */
  folded?: boolean
}

/** The dark pill: sign in, or who is here, the admin's tools and inbox, and close. */
export function Toolbar({
  user,
  peers,
  mode,
  panel,
  openThreadCount,
  threadCount,
  aiNoteCount,
  onTool,
  onPanel,
  onPhoto,
  onOpenConversations,
  onClose,
  folded = false,
}: ToolbarProps) {
  const isAdmin = user?.role === 'admin'
  const unfold = useUnfold(!folded)
  return (
    <View style={styles.shadow}>
      <Animated.View
        style={[styles.ring, webStyle({ backgroundImage: 'linear-gradient(90deg, rgba(96,165,250,0.7), rgba(232,121,249,0.7), rgba(167,139,250,0.7))' }), unfold.frame]}
      >
        <Animated.View style={[styles.bar, blur, unfold.content]}>
          {!user ? (
            <ToolbarButton onPress={() => onPanel('login')}>
              <LogIn color="white" size={16} strokeWidth={2.25} />
              <Text style={styles.label}>Se connecter pour commenter</Text>
            </ToolbarButton>
          ) : (
            <>
              <AvatarStack users={[user, ...peers]} onEdit={onPhoto} />
              {!isAdmin && threadCount > 0 && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Fils de l’écran (${threadCount})`}
                  accessibilityState={{ selected: panel === 'threads' }}
                  onPress={() => onPanel('threads')}
                  style={styles.iconButton}
                >
                  <MessagesSquare color="white" size={18} strokeWidth={2.25} />
                </Pressable>
              )}
              {/* Only admins choose a tool and see every thread: everyone else can only comment. */}
              {isAdmin && (
                <>
                  <ModeToggle
                    mode={mode}
                    commentCount={openThreadCount}
                    aiCount={aiNoteCount}
                    aiOpen={panel === 'ai'}
                    threadsOpen={panel === 'threads'}
                    onSelect={onTool}
                    onAiBadge={() => onPanel('ai')}
                    onCommentBadge={() => onPanel('threads')}
                  />
                  {onOpenConversations && (
                    <Pressable accessibilityRole="button" accessibilityLabel="Tous les fils" onPress={onOpenConversations} style={styles.iconButton}>
                      <Inbox color="white" size={18} strokeWidth={2.25} />
                    </Pressable>
                  )}
                </>
              )}
              <Pressable accessibilityRole="button" accessibilityLabel="Fermer" onPress={onClose} style={styles.iconButton}>
                <X color="white" size={18} strokeWidth={2.25} />
              </Pressable>
            </>
          )}
        </Animated.View>
      </Animated.View>
    </View>
  )
}

const styles = StyleSheet.create({
  shadow: { borderRadius: 999, ...floatShadow },
  ring: { padding: 1, borderRadius: 999, overflow: 'hidden', backgroundColor: 'transparent' },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 2, borderRadius: 999, overflow: 'hidden', backgroundColor: colors.glass, padding: 6 },
  label: { color: 'white', fontWeight: '600', fontSize: 13 },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
})
