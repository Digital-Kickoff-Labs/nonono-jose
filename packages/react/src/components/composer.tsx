import { useRef } from 'react'
import { useComposer } from '@digital-kickoff-labs/nonono-jose-client'
import type { UploadFile } from '@digital-kickoff-labs/nonono-jose-js'
import { Paperclip, Send, X } from 'lucide-react'
import { errorText, field } from '../theme'
import { SmallButton } from './buttons'

type ComposerProps = {
  placeholder: string
  submitLabel: string
  onSubmit: (body: string, files: UploadFile[]) => Promise<void>
  onCancel?: () => void
  /** Files can be dropped, pasted or picked. */
  attachments?: boolean
}

export function Composer({ placeholder, submitLabel, onSubmit, onCancel, attachments = true }: ComposerProps) {
  const composer = useComposer(onSubmit)
  const fileInput = useRef<HTMLInputElement>(null)

  return (
    <div
      className={`nj:grid nj:gap-2 nj:rounded-2xl ${composer.dropping ? 'nj:ring-2 nj:ring-blue-400' : ''}`}
      onDragOver={(event) => {
        if (!attachments || !event.dataTransfer.types.includes('Files')) return
        event.preventDefault()
        composer.setDropping(true)
      }}
      onDragLeave={() => composer.setDropping(false)}
      onDrop={(event) => {
        if (!attachments) return
        event.preventDefault()
        composer.setDropping(false)
        if (event.dataTransfer.files.length) composer.addFiles(event.dataTransfer.files)
      }}
    >
      <textarea
        autoFocus
        rows={3}
        placeholder={placeholder}
        value={composer.body}
        onChange={(event) => composer.setBody(event.target.value)}
        onPaste={(event) => {
          if (!attachments || !event.clipboardData.files.length) return
          event.preventDefault()
          composer.addFiles(event.clipboardData.files)
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) void composer.submit()
        }}
        className={`${field} nj:resize-y nj:leading-relaxed`}
      />
      {composer.dropping && <p className="nj:m-0 nj:text-xs nj:font-medium nj:text-blue-600">Déposez pour joindre au commentaire</p>}
      {composer.files.length > 0 && (
        <ul className="nj:m-0 nj:flex nj:list-none nj:flex-wrap nj:gap-1.5 nj:p-0">
          {composer.files.map((file, index) => (
            <li
              key={`${file.name}-${file.size}-${index}`}
              className="nj:inline-flex nj:max-w-full nj:items-center nj:gap-1 nj:rounded-full nj:bg-zinc-100 nj:py-1 nj:pr-1 nj:pl-2 nj:text-[11px] nj:font-semibold nj:text-zinc-700"
            >
              <Paperclip size={11} />
              <span className="nj:max-w-36 nj:truncate">{file.name}</span>
              <button
                type="button"
                className="nj:grid nj:h-5 nj:w-5 nj:place-items-center nj:rounded-full nj:text-zinc-400 nj:hover:bg-white nj:hover:text-zinc-800"
                aria-label={`Retirer ${file.name}`}
                onClick={() => composer.removeFile(index)}
              >
                <X size={11} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {composer.error && <span className={errorText}>{composer.error}</span>}
      <div className="nj:flex nj:items-center nj:justify-between nj:gap-2">
        <span className="nj:flex nj:items-center nj:gap-2">
          {attachments && (
            <>
              <button
                type="button"
                className="nj:grid nj:h-7 nj:w-7 nj:place-items-center nj:rounded-full nj:text-zinc-500 nj:transition nj:hover:bg-zinc-100 nj:hover:text-zinc-900"
                title="Joindre un fichier"
                onClick={() => fileInput.current?.click()}
              >
                <Paperclip size={14} />
              </button>
              <input
                ref={fileInput}
                type="file"
                multiple
                className="nj:sr-only"
                onChange={(event) => {
                  if (event.target.files?.length) composer.addFiles(event.target.files)
                  event.target.value = ''
                }}
              />
            </>
          )}
          <span className="nj:text-[10px] nj:font-medium nj:tracking-wide nj:text-zinc-400">Ctrl+Entrée</span>
        </span>
        <span className="nj:flex nj:gap-1.5">
          {onCancel && <SmallButton onClick={onCancel}>Annuler</SmallButton>}
          <SmallButton primary disabled={!composer.ready || composer.busy} onClick={() => void composer.submit()}>
            <Send size={13} />
            {composer.busy ? 'Envoi…' : submitLabel}
          </SmallButton>
        </span>
      </div>
    </div>
  )
}
