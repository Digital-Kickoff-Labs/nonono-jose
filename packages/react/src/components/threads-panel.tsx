import { RESOLVED_COLOR } from '@digital-kickoff-labs/nonono-jose-client'
import { byOpenThenNewest, countOpen, excerpt, formatTime, pluralize, replyLabel, threadPreview, userColor, type Thread } from '@digital-kickoff-labs/nonono-jose-js'
import { MessageSquare, X } from 'lucide-react'
import { anchorElement } from '../dom'
import { surface } from '../theme'
import { Avatar } from './avatar'
import { SmallButton } from './buttons'

type ThreadsPanelProps = { threads: Thread[]; onOpen: (thread: Thread) => void; onClose: () => void }

/** The page's threads, open first: the way back to a comment once its pin is closed or out of sight. */
export function ThreadsPanel({ threads, onOpen, onClose }: ThreadsPanelProps) {
  const sorted = [...threads].sort(byOpenThenNewest)
  const open = countOpen(threads)
  return (
    <div className={`${surface} nj:relative nj:w-[360px] nj:animate-nj-rise nj:overflow-hidden`}>
      <div className="nj:h-1 nj:bg-gradient-to-r nj:from-blue-500 nj:to-violet-500" />
      <div className="nj:grid nj:gap-3 nj:p-4">
        <div className="nj:flex nj:items-center nj:justify-between nj:gap-2">
          <strong className="nj:inline-flex nj:items-center nj:gap-2 nj:font-display nj:text-lg nj:font-medium nj:tracking-tight">
            <MessageSquare size={16} className="nj:text-blue-500" />
            {pluralize(open, 'fil ouvert', 'fils ouverts')} · {pluralize(threads.length - open, 'résolu', 'résolus')}
          </strong>
          <SmallButton onClick={onClose}>
            <X size={13} />
            Fermer
          </SmallButton>
        </div>
        {sorted.length === 0 ? (
          <p className="nj:m-0 nj:text-zinc-500">Aucun commentaire sur cette page. Cliquez un élément pour en laisser un.</p>
        ) : (
          <ul className="nj:m-0 nj:grid nj:max-h-80 nj:list-none nj:gap-1 nj:overflow-y-auto nj:p-0">
            {sorted.map((thread) => {
              const onPage = anchorElement(thread.anchor) !== null
              return (
                <li key={thread.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(thread)}
                    title={onPage ? 'Afficher ce fil sur la page' : 'Afficher ce fil'}
                    className={`nj:flex nj:w-full nj:gap-2.5 nj:rounded-xl nj:p-2 nj:text-left nj:transition nj:duration-200 nj:hover:bg-zinc-100 ${onPage ? '' : 'nj:opacity-60'}`}
                  >
                    <span className="nj:shrink-0" style={{ filter: thread.resolved ? 'grayscale(1)' : undefined }}>
                      <Avatar user={thread.author} size={28} />
                    </span>
                    <span className="nj:grid nj:min-w-0 nj:gap-0.5">
                      <span className="nj:break-words">{excerpt(threadPreview(thread), 90)}</span>
                      <span className="nj:text-[11px] nj:text-zinc-500">
                        <span style={{ color: thread.resolved ? RESOLVED_COLOR : userColor(thread.author.id) }}>{thread.resolved ? 'Résolu' : 'Ouvert'}</span>
                        {' · '}
                        {replyLabel(thread.messages.length - 1)} · {formatTime(thread.createdAt)}
                        {!onPage && ' · élément absent de la page'}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
