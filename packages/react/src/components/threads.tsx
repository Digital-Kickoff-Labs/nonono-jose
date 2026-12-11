import { captureViewport, RESOLVED_COLOR, type Review } from '@digital-kickoff-labs/nonono-jose-client'
import { formatTime, userColor, type Thread, type UploadFile } from '@digital-kickoff-labs/nonono-jose-js'
import { Check, RotateCcw, Trash2 } from 'lucide-react'
import { anchorElement, resolveAnchor } from '../dom'
import { title } from '../theme'
import { Avatar, Portrait } from './avatar'
import { IconButton } from './buttons'
import { Composer } from './composer'
import { MessageMedia } from './message-media'
import { Popover } from './popover'

type ThreadPinProps = { thread: Thread; open: boolean; onToggle: () => void; review: Review }

/**
 * The author's face where the thread was pinned, and the thread itself when open. When its element is not on the page
 * (a closed dialog, changed content), no pin: opened from the threads panel or a link, the thread shows at the top.
 */
export function ThreadPin({ thread, open, onToggle, review }: ThreadPinProps) {
  const position = resolveAnchor(thread.anchor)
  const color = thread.resolved ? RESOLVED_COLOR : userColor(thread.author.id)
  if (!position) {
    if (!open) return null
    return (
      <Popover left={window.scrollX + Math.max(0, window.innerWidth / 2 - 184)} top={window.scrollY + 96} accent={color}>
        <p className="nj:mt-0 nj:mb-3 nj:text-xs nj:text-zinc-500">L’élément commenté n’est pas affiché sur la page.</p>
        <ThreadCard thread={thread} review={review} onDeleted={onToggle} />
      </Popover>
    )
  }
  return (
    <>
      <div className="nj:pointer-events-none nj:absolute nj:z-20 nj:animate-nj-pop" style={{ left: position.left, top: position.top }}>
        <button
          type="button"
          onClick={onToggle}
          title={`${thread.author.name} : ${thread.messages[0]?.body ?? ''}`}
          className={`nj:pointer-events-auto nj:block nj:h-10 nj:w-10 nj:-translate-x-0.5 nj:-translate-y-full nj:overflow-hidden nj:rounded-[20px_20px_20px_6px] nj:border-2 nj:border-white nj:shadow-lg nj:shadow-black/30 nj:transition nj:duration-200 nj:hover:scale-110 ${
            thread.resolved ? 'nj:opacity-70 nj:grayscale' : ''
          }`}
          style={{ background: color }}
        >
          <Portrait src={thread.author.avatar} name={thread.author.name} color={color} />
        </button>
      </div>
      {open && (
        <Popover left={position.left} top={position.top} accent={color}>
          <ThreadCard thread={thread} review={review} onDeleted={onToggle} />
        </Popover>
      )}
    </>
  )
}

function ThreadCard({ thread, review, onDeleted }: { thread: Thread; review: Review; onDeleted: () => void }) {
  const canDelete = review.user && (review.user.id === thread.author.id || review.user.role === 'admin')

  function remove() {
    if (window.confirm('Supprimer ce fil et ses réponses ?')) void review.deleteThread(thread.id).then(onDeleted)
  }

  async function reply(body: string, files: UploadFile[]) {
    // Without a selector the pin sits on the page itself: nothing to outline.
    const screenshot = await captureViewport(thread.anchor.selector ? anchorElement(thread.anchor) : null)
    await review.reply(thread.id, body, { screenshot, files })
  }

  return (
    <div className="nj:grid nj:gap-3">
      <div className="nj:flex nj:items-center nj:justify-between nj:gap-2">
        <strong className={title}>{thread.resolved ? 'Résolu' : 'Fil ouvert'}</strong>
        <span className="nj:flex nj:gap-1">
          <IconButton label={thread.resolved ? 'Rouvrir' : 'Résoudre'} onClick={() => void review.setResolved(thread.id, !thread.resolved)}>
            {thread.resolved ? <RotateCcw size={14} /> : <Check size={14} />}
          </IconButton>
          {canDelete && (
            <IconButton label="Supprimer" onClick={remove}>
              <Trash2 size={14} />
            </IconButton>
          )}
        </span>
      </div>
      <div className="nj:grid nj:max-h-72 nj:gap-3 nj:overflow-y-auto">
        {thread.messages.map((message) => (
          <div key={message.id} className="nj:flex nj:gap-2.5">
            <Avatar user={message.author} size={28} />
            <div className="nj:min-w-0">
              <div className="nj:font-semibold">
                {message.author.name} <span className="nj:text-[11px] nj:font-normal nj:text-zinc-500">{formatTime(message.createdAt)}</span>
              </div>
              {message.body && <div className="nj:break-words nj:whitespace-pre-wrap">{message.body}</div>}
              <MessageMedia message={message} serverUrl={review.serverUrl} tone="light" />
            </div>
          </div>
        ))}
      </div>
      <Composer placeholder="Répondre…" submitLabel="Répondre" onSubmit={reply} />
    </div>
  )
}
