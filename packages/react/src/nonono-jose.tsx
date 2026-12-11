'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ACCENT,
  captureViewport,
  isHostField,
  useAvatarChange,
  useOverlay,
  useReview,
  WIDGET_ATTRIBUTE,
  type Overlay,
  type Review,
  type Tool,
} from '@digital-kickoff-labs/nonono-jose-client'
import { countOpen, type Anchor, type Thread, type TokenStorage, type UploadFile } from '@digital-kickoff-labs/nonono-jose-js'
import { MessageSquare } from 'lucide-react'
import { AiMarker, AiPanel } from './components/ai-notes'
import { Composer } from './components/composer'
import { HoverOutline, PeerCursor, PlaceCursor } from './components/cursors'
import { Dock } from './components/dock'
import { LoginPanel } from './components/login-panel'
import { Popover } from './components/popover'
import { ThreadPin } from './components/threads'
import { ThreadsPanel } from './components/threads-panel'
import { Toolbar } from './components/toolbar'
import { anchorFor, describeTarget, localStorageAdapter, pickTarget, scrollToAnchor, THREAD_PARAM } from './dom'
import { useLayoutTick, useLocationPath, useMounted, useTransientStatus } from './hooks'

export type NononoJoseProps = {
  serverUrl: string
  project: string
  /** Defaults to `location.pathname`, polled so client-side routers need no wiring. */
  path?: string
  storage?: TokenStorage
  /** Admin-only control. Hidden unless the signed-in user is an admin. */
  onOpenConversations?: () => void
}

/**
 * Where the next comment or note goes: the clicked element, and the page point for the popover. A comment's
 * capture starts at the click, so it shows the page as it was then, not after typing.
 */
type Draft = { tool: Tool; anchor: Anchor; target: Element; left: number; top: number; screenshot: Promise<Blob | null> | null }

/** The review widget, portalled into `document.body` once mounted in the browser. */
export function NononoJose(props: NononoJoseProps) {
  const mounted = useMounted()
  return mounted ? createPortal(<ReviewOverlay {...props} />, document.body) : null
}

function ReviewOverlay({ serverUrl, project, path: explicitPath, storage, onOpenConversations }: NononoJoseProps) {
  const path = useLocationPath(explicitPath)
  const store = storage ?? localStorageAdapter
  const review = useReview({ serverUrl, project, path, storage: store })
  const { user } = review
  const isAdmin = user?.role === 'admin'
  const overlay = useOverlay<Draft>({ signedIn: !!user, storage: store, isAdmin })
  const avatar = useAvatarChange(review.updateAvatar)
  const hover = usePlacement(overlay)
  useLayoutTick()
  useCursorBroadcast(review)
  const aiSend = useTransientStatus()
  useEscape(overlay)
  useLinkedThread(review.threads, path, overlay)

  const pageThreads = review.threads.filter((thread) => thread.path === path)
  const pagePeers = review.peers.filter((peer) => peer.path === path)
  const pageNotes = review.aiNotes.filter((note) => note.path === path)
  const { draft } = overlay
  const closing = overlay.shell === 'leaving'

  async function submitDraft(body: string, files: UploadFile[]) {
    if (!draft) return
    if (draft.tool === 'comment') {
      const screenshot = await draft.screenshot
      const thread = await review.createThread(draft.anchor, body, { screenshot, files })
      overlay.showThread(thread.id)
    } else {
      review.addAiNote({ comment: body, target: describeTarget(draft.target), anchor: draft.anchor })
      overlay.showPanel('ai')
    }
    overlay.closeDraft()
  }

  if (overlay.shell === 'closed') {
    return (
      <div {...{ [WIDGET_ATTRIBUTE]: '' }} className="nj:font-sans nj:text-[13px] nj:leading-snug nj:text-zinc-900 nj:antialiased">
        <Dock storage={store}>
          <button
            type="button"
            className="nj:grid nj:h-12 nj:w-12 nj:animate-nj-pop nj:place-items-center nj:rounded-full nj:border nj:border-white/10 nj:bg-zinc-950/80 nj:text-white nj:shadow-2xl nj:backdrop-blur-xl"
            onClick={overlay.reopen}
            title="Ouvrir nonono-jose"
          >
            <MessageSquare size={18} strokeWidth={2.25} />
          </button>
        </Dock>
      </div>
    )
  }

  return (
    <div {...{ [WIDGET_ATTRIBUTE]: '' }} className="nj:font-sans nj:text-[13px] nj:leading-snug nj:text-zinc-900 nj:antialiased">
      <div className={closing ? 'nj:pointer-events-none nj:animate-nj-fade' : undefined}>
        <div className="nj:absolute nj:top-0 nj:left-0 nj:z-[2147483000] nj:h-0 nj:w-0">
          {hover && <HoverOutline box={hover} tool={overlay.mode} />}
          {pageThreads.map((thread) => (
            <ThreadPin
              key={thread.id}
              thread={thread}
              open={overlay.openThread === thread.id}
              onToggle={() => overlay.toggleThread(thread.id)}
              review={review}
            />
          ))}
          {isAdmin &&
            pageNotes.map((note, index) => (
              <AiMarker
                key={note.id}
                note={note}
                index={index + 1}
                open={overlay.openNote === note.id}
                onToggle={() => overlay.toggleNote(note.id)}
                onRemove={() => {
                  review.removeAiNote(note.id)
                  overlay.closeNote()
                }}
              />
            ))}
          {pagePeers.map(
            (peer) =>
              peer.cursor && (
                <PeerCursor key={peer.id} user={peer.user} left={peer.cursor.x * document.documentElement.scrollWidth} top={peer.cursor.y} />
              )
          )}
          {draft && (
            <Popover left={draft.left} top={draft.top} accent={ACCENT[draft.tool]}>
              <Composer
                placeholder={draft.tool === 'ai' ? 'Consigne pour l’IA…' : 'Votre commentaire…'}
                submitLabel={draft.tool === 'ai' ? 'Ajouter' : 'Commenter'}
                attachments={draft.tool === 'comment'}
                onSubmit={submitDraft}
                onCancel={overlay.closeDraft}
              />
            </Popover>
          )}
        </div>

        {overlay.placing && <PlaceCursor tool={overlay.mode} />}

        {review.ready && (
          <Dock
            storage={store}
            overlay={
              <>
                {overlay.panel === 'login' && !user && <LoginPanel review={review} onDone={overlay.closePanel} />}
                {overlay.panel === 'ai' && isAdmin && <AiPanel review={review} onClose={overlay.closePanel} />}
                {overlay.panel === 'threads' && user && (
                  <ThreadsPanel
                    threads={pageThreads}
                    onOpen={(thread) => {
                      scrollToAnchor(thread.anchor)
                      overlay.closePanel()
                      overlay.showThread(thread.id)
                    }}
                    onClose={overlay.closePanel}
                  />
                )}
              </>
            }
          >
            <div className={closing ? 'nj:animate-nj-exit' : 'nj:animate-nj-rise'}>
              <div role="status">
                {aiSend.status && (
                  <p
                    className={`nj:mb-2 nj:max-w-64 nj:rounded-full nj:bg-white/95 nj:px-3 nj:py-1 nj:text-right nj:text-xs nj:font-medium nj:shadow-md ${aiSend.failed ? 'nj:text-rose-600' : 'nj:text-zinc-700'}`}
                  >
                    {aiSend.status}
                  </p>
                )}
              </div>
              {avatar.error && (
                <p className="nj:mb-2 nj:max-w-64 nj:rounded-full nj:bg-white/95 nj:px-3 nj:py-1 nj:text-right nj:text-xs nj:font-medium nj:text-rose-600 nj:shadow-md">
                  {avatar.error}
                </p>
              )}
              <Toolbar
                user={user}
                peers={pagePeers.map((peer) => peer.user)}
                mode={overlay.mode}
                panel={overlay.panel}
                openThreadCount={countOpen(pageThreads)}
                threadCount={pageThreads.length}
                aiNoteCount={review.aiNotes.length}
                sendingAiNotes={aiSend.busy}
                onTool={overlay.selectTool}
                onPanel={overlay.togglePanel}
                onPhoto={(file) => void avatar.change(file)}
                onOpenConversations={onOpenConversations}
                onSendAiNotes={() => void aiSend.run('Annotations IA envoyées ✓', review.sendAiNotes)}
                onClose={overlay.dismiss}
              />
            </div>
          </Dock>
        )}
      </div>
    </div>
  )
}

/** While placing: outline the element under the pointer, and turn the next page click into a draft with the tool. */
function usePlacement(overlay: Overlay<Draft>) {
  const [hover, setHover] = useState<DOMRect | null>(null)
  const { placing, mode, place } = overlay

  useEffect(() => {
    if (!placing) {
      setHover(null)
      return
    }
    const move = (event: MouseEvent) => setHover(pickTarget(event)?.getBoundingClientRect() ?? null)
    const click = (event: MouseEvent) => {
      const target = pickTarget(event)
      if (!target) return
      event.preventDefault()
      event.stopPropagation()
      const screenshot = mode === 'comment' ? captureViewport(target) : null
      place({ tool: mode, anchor: anchorFor(target, event), target, left: event.pageX, top: event.pageY, screenshot })
    }
    document.addEventListener('mousemove', move, true)
    document.addEventListener('click', click, true)
    return () => {
      document.removeEventListener('mousemove', move, true)
      document.removeEventListener('click', click, true)
    }
  }, [mode, place, placing])

  return hover
}

/** Streams the mouse to the others: x as a share of the document width, y in page pixels. */
function useCursorBroadcast({ user, sendCursor }: Review) {
  useEffect(() => {
    if (!user) return
    const move = (event: MouseEvent) => sendCursor(event.pageX / document.documentElement.scrollWidth, event.pageY)
    window.addEventListener('mousemove', move, { passive: true })
    return () => window.removeEventListener('mousemove', move)
  }, [user, sendCursor])
}

/** Time given to the host page to render the commented element before giving up scrolling to it. */
const LINK_SCROLL_TIMEOUT = 5000

/**
 * A link from the threads page (`?nj-thread=<id>`) opens that thread once it is loaded, then scrolls to it as soon as
 * the page has rendered its element. The parameter is then removed from the URL.
 */
function useLinkedThread(threads: Thread[], path: string, overlay: Overlay<Draft>) {
  const [linked, setLinked] = useState(() => new URLSearchParams(window.location.search).get(THREAD_PARAM))
  const { reopen, closePanel, showThread } = overlay

  useEffect(() => {
    const thread = linked ? threads.find((candidate) => candidate.id === linked && candidate.path === path) : undefined
    if (!thread) return
    setLinked(null)
    const url = new URL(window.location.href)
    url.searchParams.delete(THREAD_PARAM)
    window.history.replaceState(window.history.state, '', url)
    reopen()
    closePanel()
    showThread(thread.id)
    const started = Date.now()
    const timer = setInterval(() => {
      if (scrollToAnchor(thread.anchor) || Date.now() - started > LINK_SCROLL_TIMEOUT) clearInterval(timer)
    }, 250)
  }, [closePanel, linked, path, reopen, showThread, threads])
}

/** Escape closes the innermost layer, unless it was typed in one of the host page's fields. */
function useEscape({ shell, back }: Overlay<Draft>) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || shell !== 'open' || isHostField(event.target)) return
      event.preventDefault()
      back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [back, shell])
}
