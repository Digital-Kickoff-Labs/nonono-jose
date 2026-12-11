import { Fragment, useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { BackHandler, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type GestureResponderEvent } from 'react-native'
import {
  ACCENT,
  isHostField,
  isInsideWidget,
  pageElementAt,
  pickImageFile,
  useAvatarChange,
  useOverlay,
  useReview,
  type Overlay,
  type Tool,
} from '@digital-kickoff-labs/nonono-jose-client'
import { countOpen, type Anchor, type NativeFile, type TokenStorage, type UploadFile } from '@digital-kickoff-labs/nonono-jose-js'
import { MessageSquare } from 'lucide-react-native'
import { AiMarker, AiPanel } from './components/ai-notes'
import { Composer } from './components/composer'
import { HoverRing, PeerCursor, PlaceCursor } from './components/cursors'
import { Dock } from './components/dock'
import { AnimatedPressable, usePop } from './components/entrance'
import { LoginForm } from './components/login-form'
import { Layer } from './components/layer'
import { InlineLayersProvider } from './components/layer-fill'
import { ScreenGlow } from './components/screen-glow'
import { TapPulse } from './components/tap-pulse'
import { ThreadPin } from './components/threads'
import { ThreadsPanel } from './components/threads-panel'
import { Toolbar } from './components/toolbar'
import { DeviceProvider, useDeviceTools, type CaptureRef, type CaptureScreen, type GetDocumentAsync, type LaunchImageLibraryAsync } from './device'
import { hostTargetNode, targetAt, targetLabel, type Target } from './target'
import { blur, colors, floatShadow, motion } from './theme'
import { copyText, markWidget, useWidgetCss } from './web'

export type NononoJoseProps = {
  serverUrl: string
  project: string
  /** The current screen, e.g. expo-router's `usePathname()`. Comments and touches are scoped to it. */
  screen: string
  /** AsyncStorage or any compatible store; without it the session ends with the app. */
  storage?: TokenStorage
  /** Plug expo-clipboard here; defaults to the native share sheet. */
  copyToClipboard?: (text: string) => void | Promise<void>
  /** `captureRef` from react-native-view-shot: each comment then carries a capture of the screen. */
  captureRef?: CaptureRef
  /** `captureScreen` from react-native-view-shot, preferred over `captureRef`: it also sees native modals. */
  captureScreen?: CaptureScreen
  /** Renders the widget's layer inside it, e.g. `FullWindowOverlay` from react-native-screens on iOS, over native modals. */
  overlayContainer?: ComponentType<{ children: ReactNode }>
  /** `getDocumentAsync` from expo-document-picker: files can then be attached on iOS and Android. */
  getDocumentAsync?: GetDocumentAsync
  /** `launchImageLibraryAsync` from expo-image-picker: screenshots and photos can then be attached from the library. */
  launchImageLibraryAsync?: LaunchImageLibraryAsync
  /** Admin-only control. Hidden unless the signed-in user is an admin. */
  onOpenConversations?: () => void
  children: ReactNode
}

/**
 * Where the next comment or note goes: a share of the screen, and the point the layer belongs to. A comment's
 * capture starts at the touch, so it shows the screen as it was then, not after typing.
 */
type Draft = { tool: Tool; anchor: Anchor; x: number; y: number; screenshot: Promise<Blob | NativeFile | null> | null; target?: Target }

/** Wraps the app: the review widget floats over `children`. */
export function NononoJose({
  serverUrl,
  project,
  screen,
  storage,
  copyToClipboard,
  captureRef,
  captureScreen,
  overlayContainer,
  getDocumentAsync,
  launchImageLibraryAsync,
  onOpenConversations,
  children,
}: NononoJoseProps) {
  const review = useReview({ serverUrl, project, path: screen, storage })
  const { user } = review
  const isAdmin = user?.role === 'admin'
  const overlay = useOverlay<Draft>({ signedIn: !!user, storage, isAdmin })
  const avatar = useAvatarChange(review.updateAvatar)
  const { width, height } = useWindowDimensions()
  const [hidden, setHidden] = useState(false)
  const { appRef, tools } = useDeviceTools({ captureRef, captureScreen, getDocumentAsync, launchImageLibraryAsync, inlineLayers: !!overlayContainer, setHidden })
  const OverlayContainer = overlayContainer ?? Fragment
  useWidgetCss()
  useWebPlacement(overlay, tools.capture)
  useBack(overlay)

  const screenThreads = review.threads.filter((thread) => thread.path === screen)
  const screenPeers = review.peers.filter((peer) => peer.path === screen)
  const screenNotes = review.aiNotes.filter((note) => note.path === screen)
  const { draft } = overlay
  const { placing, mode: tool } = overlay
  const closing = overlay.shell === 'leaving'

  function streamTouch(event: GestureResponderEvent) {
    const touch = event.nativeEvent.touches[0]
    if (user && touch) review.sendCursor(touch.pageX / width, touch.pageY / height)
  }

  // A touch shows where it landed first; the draft opens when the pulse ends, and touches in between are ignored.
  const [touched, setTouched] = useState<Draft | null>(null)

  function placeAtTouch(event: GestureResponderEvent) {
    if (touched) return
    const { pageX, pageY, locationX, locationY } = event.nativeEvent
    const screenshot = tool === 'comment' ? tools.capture(pageElementAt(pageX, pageY), true) : null
    const target = targetAt(hostTargetNode(appRef.current), pageX, pageY)
    setTouched({ tool, anchor: { x: pageX / width, y: pageY / height }, x: locationX, y: locationY, screenshot, target })
  }

  function openTouched() {
    // The widget may have been closed during the pulse.
    if (touched && overlay.placing) {
      overlay.place(touched)
      overlay.closePanel()
    }
    setTouched(null)
  }

  function openFromPanel(thread: { id: string }) {
    overlay.closePanel()
    overlay.showThread(thread.id)
  }

  async function submitDraft(body: string, files: UploadFile[]) {
    if (!draft) return
    if (draft.tool === 'ai') {
      review.addAiNote({ comment: body, anchor: draft.anchor, target: draft.target })
      overlay.closeDraft()
      overlay.showPanel('ai')
    } else {
      const screenshot = await draft.screenshot
      const anchor = draft.target ? { ...draft.anchor, label: targetLabel(draft.target) } : draft.anchor
      const thread = await review.createThread(anchor, body, { screenshot, files })
      overlay.closeDraft()
      overlay.showThread(thread.id)
    }
  }

  return (
    <DeviceProvider value={tools}>
      <View style={styles.fill} onTouchStart={streamTouch} onTouchMove={streamTouch}>
        <View ref={appRef} collapsable={false} style={styles.fill}>
          {children}
        </View>
        <OverlayContainer>
          <InlineLayersProvider value={!!overlayContainer}>
            <View
              ref={markWidget}
              pointerEvents={closing ? 'none' : 'box-none'}
              style={[StyleSheet.absoluteFill, motion(closing ? 'nj-fade' : 'nj-rise'), hidden && styles.hidden]}
            >
              {/* Mounted for the whole session, so opening the widget or switching tool only fades it. */}
              {user && Platform.OS !== 'web' && <ScreenGlow tool={tool} visible={placing} />}
              {overlay.shell === 'closed' ? (
                <Dock storage={storage}>
                  <ReopenBubble onPress={overlay.reopen} />
                </Dock>
              ) : (
                <>
                  {/*
                   * Mounted for the whole open session and switched off with pointerEvents: remounted after a draft closes,
                   * iOS inserted it above the dock, whose taps (✕ included) then opened a new draft.
                   * Off under an open panel too: it floats outside the dock's bounds, so its taps would land here.
                   */}
                  {Platform.OS !== 'web' && (
                    <Pressable
                      pointerEvents={placing && !overlay.panel ? 'auto' : 'none'}
                      style={StyleSheet.absoluteFill}
                      onPress={placeAtTouch}
                    />
                  )}
                  {touched && !hidden && <TapPulse x={touched.x} y={touched.y} color={ACCENT[touched.tool]} onDone={openTouched} />}
                  {placing && Platform.OS === 'web' && <HoverRing tool={tool} />}
                  {screenThreads.map((thread, index) => (
                    <ThreadPin
                      key={thread.id}
                      thread={thread}
                      order={index}
                      shown={!closing}
                      open={overlay.openThread === thread.id}
                      width={width}
                      height={height}
                      onToggle={() => {
                        overlay.closeDraft()
                        overlay.toggleThread(thread.id)
                      }}
                      review={review}
                    />
                  ))}
                  {isAdmin &&
                    screenNotes.map((note, index) => (
                      <AiMarker
                        key={note.id}
                        note={note}
                        index={index + 1}
                        order={screenThreads.length + index}
                        shown={!closing}
                        open={overlay.openNote === note.id}
                        width={width}
                        height={height}
                        onToggle={() => overlay.toggleNote(note.id)}
                        onRemove={() => {
                          review.removeAiNote(note.id)
                          overlay.closeNote()
                        }}
                      />
                    ))}
                  {screenPeers.map((peer) => peer.cursor && <PeerCursor key={peer.id} user={peer.user} x={peer.cursor.x * width} y={peer.cursor.y * height} />)}
                  {draft && (
                    <Layer
                      x={draft.x}
                      y={draft.y}
                      accent={ACCENT[draft.tool]}
                      title={draft.tool === 'ai' ? 'Consigne pour l’IA' : 'Nouveau commentaire'}
                      subtitle={screen}
                      onClose={overlay.closeDraft}
                    >
                      <Composer
                        placeholder={draft.tool === 'ai' ? 'Consigne pour l’IA…' : 'Votre commentaire…'}
                        submitLabel={draft.tool === 'ai' ? 'Ajouter' : 'Commenter'}
                        attachments={draft.tool === 'comment'}
                        onCancel={overlay.closeDraft}
                        onSubmit={submitDraft}
                      />
                    </Layer>
                  )}
                  {placing && Platform.OS === 'web' && <PlaceCursor tool={tool} />}
                  {overlay.panel === 'threads' && user && Platform.OS !== 'web' && (
                    <Layer accent={colors.blue} title="Fils de l’écran" subtitle={screen} onClose={overlay.closePanel}>
                      <ThreadsPanel threads={screenThreads} onOpen={openFromPanel} onClose={overlay.closePanel} />
                    </Layer>
                  )}
                  {overlay.panel === 'login' && !user && Platform.OS !== 'web' && (
                    <Layer accent={colors.blue} title="Se connecter" subtitle="Pour commenter cet écran" onClose={overlay.closePanel}>
                      <LoginForm review={review} onDone={overlay.closePanel} />
                    </Layer>
                  )}
                  {review.ready && (
                    <Dock
                      storage={storage}
                      overlay={
                        <>
                          {overlay.panel === 'login' && !user && Platform.OS === 'web' && <LoginForm review={review} onDone={overlay.closePanel} />}
                          {overlay.panel === 'ai' && isAdmin && <AiPanel review={review} copy={(text) => copyText(text, copyToClipboard)} onClose={overlay.closePanel} />}
                          {overlay.panel === 'threads' && user && Platform.OS === 'web' && (
                            <ThreadsPanel threads={screenThreads} onOpen={openFromPanel} onClose={overlay.closePanel} />
                          )}
                        </>
                      }
                    >
                      <View style={motion(closing ? 'nj-exit' : 'nj-rise')}>
                        {avatar.error ? <Text style={styles.photoError}>{avatar.error}</Text> : null}
                        <Toolbar
                          user={user}
                          peers={screenPeers.map((peer) => peer.user)}
                          mode={overlay.mode}
                          panel={overlay.panel}
                          openThreadCount={countOpen(screenThreads)}
                          threadCount={screenThreads.length}
                          aiNoteCount={review.aiNotes.length}
                          onTool={overlay.selectTool}
                          onPanel={overlay.togglePanel}
                          onPhoto={() => void avatar.change(pickImageFile())}
                          onOpenConversations={onOpenConversations}
                          onClose={overlay.dismiss}
                          folded={closing}
                        />
                      </View>
                    </Dock>
                  )}
                </>
              )}
            </View>
          </InlineLayersProvider>
        </OverlayContainer>
      </View>
    </DeviceProvider>
  )
}

/** The folded widget. It takes over from the folding toolbar: opaque at once, then grown to size. */
function ReopenBubble({ onPress }: { onPress: () => void }) {
  const pop = usePop({ delay: 0, fade: false })
  return (
    <AnimatedPressable accessibilityLabel="Ouvrir nonono-jose" onPress={onPress} style={[styles.reopen, blur, pop]}>
      <MessageSquare color="white" size={18} strokeWidth={2.25} />
    </AnimatedPressable>
  )
}

/** On react-native-web, a click on the page while placing becomes a draft, at a share of the viewport. */
function useWebPlacement({ placing, mode, place, closePanel }: Overlay<Draft>, capture: (highlight: Element | null) => Promise<Blob | NativeFile | null>) {
  useEffect(() => {
    if (Platform.OS !== 'web' || !placing) return
    document.documentElement.dataset.njCursor = mode
    const click = (event: MouseEvent) => {
      if (isInsideWidget(event.target)) return
      const node = pageElementAt(event.clientX, event.clientY)
      if (!node) return
      event.preventDefault()
      event.stopPropagation()
      const screenshot = mode === 'comment' ? capture(node) : null
      place({ tool: mode, anchor: { x: event.clientX / window.innerWidth, y: event.clientY / window.innerHeight }, x: event.clientX, y: event.clientY, screenshot })
      closePanel()
    }
    document.addEventListener('click', click, true)
    return () => {
      document.removeEventListener('click', click, true)
      delete document.documentElement.dataset.njCursor
    }
  }, [capture, closePanel, mode, place, placing])
}

/** Escape on the web, the back button on Android: close the innermost layer, then the widget. */
function useBack({ shell, back }: Overlay<Draft>) {
  useEffect(() => {
    if (shell !== 'open') return
    if (Platform.OS === 'web') {
      const onKey = (event: KeyboardEvent) => {
        if (event.key !== 'Escape' || isHostField(event.target)) return
        event.preventDefault()
        back()
      }
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      back()
      return true
    })
    return () => subscription.remove()
  }, [back, shell])
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  hidden: { opacity: 0 },
  reopen: {
    width: 48,
    height: 48,
    borderRadius: 24,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.glass,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    ...floatShadow,
  },
  photoError: {
    alignSelf: 'flex-end',
    marginBottom: 8,
    overflow: 'hidden',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.95)',
    color: colors.danger,
    fontSize: 12,
    fontWeight: '500',
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
})
