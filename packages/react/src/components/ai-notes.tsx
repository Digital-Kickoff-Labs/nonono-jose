import { ACCENT, useActionStatus, type Review } from '@digital-kickoff-labs/nonono-jose-client'
import type { AiNote } from '@digital-kickoff-labs/nonono-jose-js'
import { Copy, Sparkles, Trash2, X } from 'lucide-react'
import { resolveAnchor } from '../dom'
import { surface } from '../theme'
import { SmallButton } from './buttons'
import { Popover } from './popover'

const heading = 'nj:inline-flex nj:items-center nj:gap-2 nj:font-display nj:text-lg nj:font-medium nj:tracking-tight'

/** Every note, on every page, with what to do with them. */
export function AiPanel({ review, onClose }: { review: Review; onClose: () => void }) {
  const { status, run, clear } = useActionStatus()
  const empty = review.aiNotes.length === 0
  return (
    <div className={`${surface} nj:relative nj:w-[360px] nj:animate-nj-rise nj:overflow-hidden`}>
      <div className="nj:h-1 nj:bg-gradient-to-r nj:from-violet-500 nj:to-fuchsia-500" />
      <div className="nj:grid nj:gap-3 nj:p-4">
        <div className="nj:flex nj:items-center nj:justify-between nj:gap-2">
          <strong className={heading}>
            <Sparkles size={16} className="nj:text-fuchsia-500" />
            Annotations IA · {review.aiNotes.length}
          </strong>
          <SmallButton onClick={onClose}>
            <X size={13} />
            Fermer
          </SmallButton>
        </div>
        {empty ? (
          <p className="nj:m-0 nj:text-zinc-500">Activez l’outil IA, puis cliquez un élément pour accumuler des consignes, sur toutes les pages.</p>
        ) : (
          <ol className="nj:m-0 nj:grid nj:max-h-64 nj:list-decimal nj:gap-2 nj:overflow-y-auto nj:pl-5">
            {review.aiNotes.map((note) => (
              <li key={note.id}>
                <div className="nj:flex nj:items-start nj:justify-between nj:gap-2">
                  <span className="nj:break-words">{note.comment}</span>
                  <button
                    type="button"
                    className="nj:grid nj:h-6 nj:w-6 nj:shrink-0 nj:place-items-center nj:rounded-full nj:text-zinc-400 nj:transition nj:hover:bg-zinc-100 nj:hover:text-zinc-800"
                    onClick={() => review.removeAiNote(note.id)}
                    title="Retirer"
                  >
                    <X size={13} />
                  </button>
                </div>
                <code className="nj:text-[11px] nj:break-all nj:text-zinc-500">
                  {note.path} · {note.target?.selector}
                </code>
              </li>
            ))}
          </ol>
        )}
        <div className="nj:flex nj:flex-wrap nj:gap-1.5">
          <SmallButton disabled={empty} onClick={() => run('Copié ✓', () => navigator.clipboard.writeText(review.aiMarkdown))}>
            <Copy size={13} />
            Copier
          </SmallButton>
          <SmallButton
            disabled={empty}
            onClick={() => {
              review.clearAiNotes()
              clear()
            }}
          >
            <Trash2 size={13} />
            Vider
          </SmallButton>
        </div>
        {status && <p className="nj:m-0 nj:text-zinc-600">{status}</p>}
      </div>
    </div>
  )
}

type AiMarkerProps = { note: AiNote; index: number; open: boolean; onToggle: () => void; onRemove: () => void }

/** A numbered dot where the note was placed, and the note when open. */
export function AiMarker({ note, index, open, onToggle, onRemove }: AiMarkerProps) {
  const position = note.anchor ? resolveAnchor(note.anchor) : null
  if (!position) return null
  return (
    <>
      <div className="nj:pointer-events-none nj:absolute nj:z-10 nj:animate-nj-pop" style={{ left: position.left, top: position.top }}>
        <button
          type="button"
          onClick={onToggle}
          title={note.comment}
          aria-expanded={open}
          aria-label={`Annotation ${index} : ${note.comment}`}
          className="nj:pointer-events-auto nj:grid nj:h-7 nj:w-7 nj:-translate-x-1/2 nj:-translate-y-1/2 nj:place-items-center nj:rounded-full nj:border-2 nj:border-white nj:bg-gradient-to-br nj:from-violet-500 nj:to-fuchsia-500 nj:text-[11px] nj:font-bold nj:text-white nj:shadow-lg nj:shadow-fuchsia-500/40 nj:transition nj:duration-200 nj:hover:scale-110"
        >
          {index}
        </button>
      </div>
      {open && (
        <Popover left={position.left} top={position.top} accent={ACCENT.ai}>
          <div className="nj:grid nj:gap-3">
            <div className="nj:flex nj:items-center nj:justify-between nj:gap-2">
              <strong className={heading}>
                <Sparkles size={16} className="nj:text-fuchsia-500" />
                Annotation {index}
              </strong>
              <SmallButton onClick={onRemove}>
                <Trash2 size={13} />
                Retirer
              </SmallButton>
            </div>
            <p className="nj:m-0 nj:break-words nj:whitespace-pre-wrap">{note.comment}</p>
          </div>
        </Popover>
      )}
    </>
  )
}
