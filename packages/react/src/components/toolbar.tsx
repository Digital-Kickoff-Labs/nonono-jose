import { useLayoutEffect, useRef } from 'react'
import type { Panel, Tool } from '@digital-kickoff-labs/nonono-jose-client'
import type { User } from '@digital-kickoff-labs/nonono-jose-js'
import { Inbox, LogIn, MessagesSquare, Send, X } from 'lucide-react'
import { iconButton } from '../theme'
import { AvatarStack } from './avatar'
import { ToolbarButton } from './buttons'
import { ModeToggle } from './mode-toggle'

type ToolbarProps = {
  user: User | null
  /** Others on the same page. */
  peers: User[]
  mode: Tool
  panel: Panel | null
  openThreadCount: number
  /** Every thread of the page, resolved included. */
  threadCount: number
  aiNoteCount: number
  sendingAiNotes: boolean
  onTool: (tool: Tool) => void
  onPanel: (panel: Panel) => void
  onPhoto: (file: File) => void
  onOpenConversations?: () => void
  onSendAiNotes: () => void
  onClose: () => void
}

/** The dark pill: sign in, or who is here, the admin's tools and inbox, and close. */
export function Toolbar({ user, peers, mode, panel, openThreadCount, threadCount, aiNoteCount, sendingAiNotes, onTool, onPanel, onPhoto, onOpenConversations, onSendAiNotes, onClose }: ToolbarProps) {
  const isAdmin = user?.role === 'admin'
  return (
    <div className="nj:rounded-full nj:bg-gradient-to-r nj:from-blue-400/70 nj:via-fuchsia-400/70 nj:to-violet-400/70 nj:p-px nj:shadow-2xl nj:shadow-zinc-950/40">
      <div data-toolbar className="nj:flex nj:items-center nj:gap-0.5 nj:rounded-full nj:bg-zinc-950/80 nj:p-1.5 nj:text-white nj:backdrop-blur-xl">
        {!user ? (
          <ToolbarButton onClick={() => onPanel('login')}>
            <LogIn size={16} strokeWidth={2.25} />
            Se connecter pour commenter
          </ToolbarButton>
        ) : (
          <>
            <AvatarStack users={[user, ...peers]} editableId={user.id} onPhoto={onPhoto} />
            {!isAdmin && (
              <button
                type="button"
                className={iconButton}
                aria-pressed={panel === 'threads'}
                onClick={() => onPanel('threads')}
                title={`Fils de la page (${threadCount})`}
              >
                <MessagesSquare size={18} strokeWidth={2.25} />
              </button>
            )}
            {/* Only admins choose a tool and see every thread: everyone else can only comment. */}
            {isAdmin && (
              <>
                <ModeToggle
                  mode={mode}
                  commentCount={openThreadCount}
                  aiCount={aiNoteCount}
                  aiPanelOpen={panel === 'ai'}
                  threadsPanelOpen={panel === 'threads'}
                  onSelect={onTool}
                  onAiBadge={() => onPanel('ai')}
                  onCommentBadge={() => onPanel('threads')}
                />
                {aiNoteCount > 0 && <SendAiButton count={aiNoteCount} sending={sendingAiNotes} onSend={onSendAiNotes} />}
                {onOpenConversations && (
                  <button type="button" className={iconButton} onClick={onOpenConversations} title="Tous les fils">
                    <Inbox size={18} strokeWidth={2.25} />
                  </button>
                )}
              </>
            )}
            <button type="button" className={iconButton} onClick={onClose} title="Fermer">
              <X size={18} strokeWidth={2.25} />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

/** `aria-disabled`, not `disabled`, keeps focus while sending. Once sent it unmounts, handing focus to the active tool rather than `body`. */
function SendAiButton({ count, sending, onSend }: { count: number; sending: boolean; onSend: () => void }) {
  const button = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const node = button.current
    return () => {
      if (node && document.activeElement === node) node.closest('[data-toolbar]')?.querySelector<HTMLElement>('[role="group"] [aria-pressed="true"]')?.focus()
    }
  }, [])
  return (
    <button
      ref={button}
      type="button"
      className={`${iconButton} nj:aria-disabled:opacity-40`}
      aria-disabled={sending}
      onClick={sending ? undefined : onSend}
      title={count > 1 ? `Envoyer les ${count} annotations IA, toutes pages confondues` : 'Envoyer l’annotation IA'}
    >
      <Send size={18} strokeWidth={2.25} />
    </button>
  )
}
