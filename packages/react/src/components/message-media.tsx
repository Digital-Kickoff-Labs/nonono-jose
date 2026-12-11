import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { WIDGET_ATTRIBUTE } from '@digital-kickoff-labs/nonono-jose-client'
import { assetUrl, type Message } from '@digital-kickoff-labs/nonono-jose-js'
import { Image, Paperclip, X } from 'lucide-react'

/** The capture and the files of a message. `tone` follows the surface it sits on. */
export function MessageMedia({ message, serverUrl, tone }: { message: Message; serverUrl: string; tone: 'light' | 'dark' }) {
  if (!message.screenshot && !message.attachments.length) return null
  const href = (path: string) => assetUrl(serverUrl, path)
  const light = tone === 'light'
  return (
    <div className="nj:grid nj:gap-2">
      {message.screenshot && (
        <ScreenshotButton src={href(message.screenshot)} light={light} />
      )}
      {message.attachments.length > 0 && (
        <ul className="nj:m-0 nj:flex nj:list-none nj:flex-wrap nj:gap-1.5 nj:p-0">
          {message.attachments.map((file) => (
            <li key={file.id}>
              {file.type.startsWith('image/') ? (
                <a href={href(file.url)} target="_blank" rel="noreferrer" title={file.name}>
                  <img src={href(file.url)} alt={file.name} className="nj:h-16 nj:w-16 nj:rounded-lg nj:object-cover" />
                </a>
              ) : (
                <a
                  href={href(file.url)}
                  download={file.name}
                  className={`nj:inline-flex nj:max-w-full nj:items-center nj:gap-1.5 nj:rounded-full nj:px-2.5 nj:py-1 nj:text-[11px] nj:font-semibold ${
                    light ? 'nj:bg-zinc-100 nj:text-zinc-700' : 'nj:bg-white/10 nj:text-white'
                  }`}
                >
                  <Paperclip size={12} />
                  <span className="nj:truncate">{file.name}</span>
                </a>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** The capture stays out of the conversation until asked for, then fills the screen. */
function ScreenshotButton({ src, light }: { src: string; light: boolean }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    // Capture phase: Escape closes the capture only, not the thread behind it. Tab stays on Fermer, the only control.
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Tab') event.preventDefault()
      if (event.key !== 'Escape') return
      event.stopImmediatePropagation()
      setOpen(false)
    }
    addEventListener('keydown', onKey, true)
    return () => {
      removeEventListener('keydown', onKey, true)
      trigger.current?.focus()
    }
  }, [open])

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => setOpen(true)}
        className={`nj:inline-flex nj:w-fit nj:items-center nj:gap-1.5 nj:rounded-full nj:px-2.5 nj:py-1 nj:text-[11px] nj:font-semibold nj:transition nj:duration-200 ${
          light ? 'nj:bg-zinc-100 nj:text-zinc-700 nj:hover:bg-zinc-200' : 'nj:bg-white/10 nj:text-white nj:hover:bg-white/20'
        }`}
      >
        <Image size={12} />
        Voir la capture
      </button>
      {open &&
        createPortal(
          <div
            {...{ [WIDGET_ATTRIBUTE]: '' }}
            role="dialog"
            aria-modal="true"
            aria-label="Écran au moment du commentaire"
            onClick={() => setOpen(false)}
            className="nj:fixed nj:inset-0 nj:z-[2147483647] nj:grid nj:animate-nj-rise nj:place-items-center nj:bg-zinc-950/85 nj:p-6 nj:backdrop-blur-sm"
          >
            <img src={src} alt="Écran au moment du commentaire" className="nj:max-h-full nj:max-w-full nj:rounded-xl nj:shadow-2xl nj:shadow-black/50" />
            <button
              type="button"
              aria-label="Fermer"
              title="Fermer"
              autoFocus
              onClick={() => setOpen(false)}
              className="nj:absolute nj:top-4 nj:right-4 nj:grid nj:h-9 nj:w-9 nj:place-items-center nj:rounded-full nj:bg-zinc-950/70 nj:text-white nj:hover:bg-zinc-950"
            >
              <X size={18} />
            </button>
          </div>,
          document.body
        )}
    </>
  )
}
