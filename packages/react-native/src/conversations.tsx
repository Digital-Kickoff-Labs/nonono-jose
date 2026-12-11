import { useState } from 'react'
import { Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useReview } from '@digital-kickoff-labs/nonono-jose-client'
import {
  assetUrl,
  countOpen,
  excerpt,
  formatTime,
  groupThreadsByPath,
  initials,
  pluralize,
  replyLabel,
  threadPreview,
  userColor,
  type Thread,
  type TokenStorage,
  type User,
} from '@digital-kickoff-labs/nonono-jose-js'
import { Inbox, Paperclip } from 'lucide-react-native'
import { colors, webStyle } from './theme'

export type ConversationsProps = {
  serverUrl: string
  project: string
  /** Passed to the review session. The list itself covers every screen. */
  screen?: string
  storage?: TokenStorage
  onBack?: () => void
}

/** Admin screen listing every thread of the project, screen by screen. */
export function Conversations({ serverUrl, project, screen = '/', storage, onBack }: ConversationsProps) {
  const review = useReview({ serverUrl, project, path: screen, storage, scope: 'project' })
  const isAdmin = review.user?.role === 'admin'

  return (
    <View style={styles.page}>
      <View style={[styles.glow, styles.glowBlue]} />
      <View style={[styles.glow, styles.glowFuchsia]} />
      <ScrollView contentContainerStyle={styles.content}>
        {onBack && (
          <Pressable onPress={onBack} accessibilityRole="button">
            <Text style={styles.back}>← Retour</Text>
          </Pressable>
        )}
        <Text style={styles.kicker}>REVUE</Text>
        <View style={styles.titleRow}>
          <Inbox color="#f5d0fe" size={32} strokeWidth={1.75} />
          <Text style={styles.title}>Tous les fils</Text>
        </View>
        {isAdmin && <Text style={styles.lead}>Tous les fils du projet, écran par écran.</Text>}
        {!review.ready ? (
          <Text style={styles.loading}>Chargement…</Text>
        ) : isAdmin ? (
          <ThreadList threads={review.threads} serverUrl={serverUrl} />
        ) : (
          <Text style={styles.denied}>Réservé aux admins.</Text>
        )}
      </ScrollView>
    </View>
  )
}

function ThreadList({ threads, serverUrl }: { threads: Thread[]; serverUrl: string }) {
  const [openId, setOpenId] = useState<string | null>(null)
  if (!threads.length) return <Text style={styles.empty}>Aucun fil pour l’instant.</Text>

  const open = countOpen(threads)
  return (
    <View style={styles.groups}>
      <View style={styles.pills}>
        <Pill color={colors.blue}>{pluralize(open, 'ouvert', 'ouverts')}</Pill>
        <Pill color={colors.fuchsia}>{pluralize(threads.length - open, 'résolu', 'résolus')}</Pill>
      </View>
      {groupThreadsByPath(threads).map((group) => {
        const groupOpen = countOpen(group.threads)
        return (
          <View key={group.path} style={styles.group}>
            <Text style={styles.path}>{group.path}</Text>
            <Text style={styles.counts}>
              <Text style={styles.openCount}>{pluralize(groupOpen, 'ouvert', 'ouverts')}</Text>
              {' · '}
              <Text style={styles.resolvedCount}>{pluralize(group.threads.length - groupOpen, 'résolu', 'résolus')}</Text>
            </Text>
            {group.threads.map((thread) => (
              <ThreadRow
                key={thread.id}
                thread={thread}
                serverUrl={serverUrl}
                open={openId === thread.id}
                onToggle={() => setOpenId(openId === thread.id ? null : thread.id)}
              />
            ))}
          </View>
        )
      })}
    </View>
  )
}

type ThreadRowProps = { thread: Thread; serverUrl: string; open: boolean; onToggle: () => void }

function ThreadRow({ thread, serverUrl, open, onToggle }: ThreadRowProps) {
  const url = (path: string) => assetUrl(serverUrl, path)
  const border = Platform.OS === 'web'
    ? webStyle({
        backgroundImage: thread.resolved
          ? 'linear-gradient(90deg, rgba(255,255,255,0.15), rgba(255,255,255,0.1))'
          : 'linear-gradient(90deg, rgba(96,165,250,0.7), rgba(232,121,249,0.7), rgba(167,139,250,0.7))',
      })
    : { backgroundColor: thread.resolved ? 'rgba(255,255,255,0.15)' : colors.fuchsia }
  return (
    <View style={[styles.rowBorder, border]}>
      <View style={styles.row}>
        <View style={styles.rowHeader}>
          <Author user={thread.author} />
          <Text style={[styles.status, { backgroundColor: thread.resolved ? 'rgba(255,255,255,0.12)' : colors.blue }]}>{thread.resolved ? 'Résolu' : 'Ouvert'}</Text>
        </View>
        <Text style={styles.preview}>{excerpt(threadPreview(thread))}</Text>
        <View style={styles.rowFooter}>
          <Text style={styles.replies}>{replyLabel(thread.messages.length - 1)}</Text>
          <Pressable onPress={onToggle} accessibilityRole="button" style={styles.toggle}>
            <Text style={styles.toggleLabel}>{open ? 'Fermer' : 'Lire le fil'}</Text>
          </Pressable>
        </View>
        {open &&
          thread.messages.map((message) => (
            <View key={message.id} style={styles.message}>
              <Text style={styles.meta}>
                {message.author.name} · {formatTime(message.createdAt)}
              </Text>
              {!!message.body && <Text style={styles.body}>{message.body}</Text>}
              {message.screenshot && (
                <Pressable onPress={() => Linking.openURL(url(message.screenshot!))}>
                  <Image source={{ uri: url(message.screenshot) }} style={styles.shot} resizeMode="cover" />
                  <Text style={styles.caption}>ÉCRAN AU MOMENT DU COMMENTAIRE</Text>
                </Pressable>
              )}
              {message.attachments.map((file) =>
                file.type.startsWith('image/') ? (
                  <Image key={file.id} source={{ uri: url(file.url) }} accessibilityLabel={file.name} style={styles.thumb} />
                ) : (
                  <Pressable key={file.id} onPress={() => Linking.openURL(url(file.url))} style={styles.file}>
                    <Paperclip color="white" size={12} />
                    <Text style={styles.fileName}>{file.name}</Text>
                  </Pressable>
                )
              )}
            </View>
          ))}
      </View>
    </View>
  )
}

function Author({ user }: { user: User }) {
  return (
    <View style={styles.author}>
      <View style={[styles.authorFace, { backgroundColor: userColor(user.id) }]}>
        {user.avatar ? (
          <Image source={{ uri: user.avatar }} accessibilityLabel={user.name} style={styles.authorPhoto} />
        ) : (
          <Text style={styles.authorInitials}>{initials(user.name)}</Text>
        )}
      </View>
      <Text style={styles.authorName} numberOfLines={1}>
        {user.name}
      </Text>
    </View>
  )
}

function Pill({ color, children }: { color: string; children: string }) {
  return (
    <View style={[styles.pill, { backgroundColor: color }]}>
      <Text style={styles.pillLabel}>{children}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.night },
  glow: { position: 'absolute' },
  glowBlue: { top: -40, left: 40, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(37,99,235,0.28)' },
  glowFuchsia: { top: 0, right: -20, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(217,70,239,0.22)' },
  content: { padding: 20, paddingTop: 48, gap: 20 },
  back: { color: 'rgba(255,255,255,0.7)', fontWeight: '600' },
  kicker: { color: '#93c5fd', fontSize: 12, fontWeight: '700', letterSpacing: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { color: 'white', fontSize: 40, fontWeight: '500', letterSpacing: -0.8, ...(Platform.OS === 'web' ? { fontFamily: 'Fraunces Variable' } : null) },
  lead: { color: 'rgba(255,255,255,0.7)', fontSize: 16 },
  loading: { color: 'rgba(255,255,255,0.6)' },
  denied: { color: 'rgba(255,255,255,0.85)', fontSize: 16 },
  empty: { color: 'rgba(255,255,255,0.7)' },
  groups: { gap: 28 },
  pills: { flexDirection: 'row', gap: 8 },
  group: { gap: 10 },
  path: { color: 'white', fontSize: 22, fontWeight: '600' },
  counts: { color: 'rgba(255,255,255,0.7)', fontSize: 12, fontWeight: '600' },
  openCount: { color: '#93c5fd' },
  resolvedCount: { color: '#f0abfc' },
  rowBorder: { borderRadius: 24, padding: 1 },
  row: { borderRadius: 23, padding: 16, gap: 8, backgroundColor: colors.glass },
  rowHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  status: { color: 'white', overflow: 'hidden', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3, fontSize: 11, fontWeight: '700' },
  preview: { color: 'rgba(255,255,255,0.9)', fontSize: 14, lineHeight: 20 },
  rowFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  replies: { color: '#f5d0fe', fontSize: 12, fontWeight: '600' },
  toggle: { backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  toggleLabel: { color: 'white', fontSize: 12, fontWeight: '700' },
  message: { gap: 2, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)', paddingTop: 8 },
  meta: { color: 'rgba(255,255,255,0.5)', fontSize: 11 },
  body: { color: 'white', fontSize: 14, lineHeight: 20 },
  shot: { width: '100%', height: 120, borderRadius: 12 },
  caption: { color: 'rgba(255,255,255,0.6)', fontSize: 10, fontWeight: '600', letterSpacing: 0.6, marginTop: 4 },
  thumb: { width: 64, height: 64, borderRadius: 8 },
  file: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  fileName: { color: 'white', fontSize: 12, fontWeight: '600' },
  author: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  authorFace: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  authorPhoto: { width: 28, height: 28 },
  authorInitials: { color: 'white', fontSize: 11, fontWeight: '700' },
  authorName: { color: 'white', fontWeight: '600' },
  pill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  pillLabel: { color: 'white', fontSize: 12, fontWeight: '700' },
})
