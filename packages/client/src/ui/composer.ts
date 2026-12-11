import { useState } from 'react'
import { MAX_ATTACHMENTS, type UploadFile } from '@digital-kickoff-labs/nonono-jose-js'
import { errorMessage } from '../errors'
import { FilePickCancelled } from '../web/files'

/** A message with up to `MAX_ATTACHMENTS` files. Cleared once `onSubmit` resolves. */
export function useComposer(onSubmit: (body: string, files: UploadFile[]) => Promise<void>) {
  const [body, setBody] = useState('')
  const [files, setFiles] = useState<UploadFile[]>([])
  const [dropping, setDropping] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const ready = body.trim().length > 0 || files.length > 0

  const addFiles = (list: ArrayLike<UploadFile>) => {
    // Copied now: an input's FileList empties when its value is reset.
    const added = Array.from(list)
    setFiles((current) => [...current, ...added].slice(0, MAX_ATTACHMENTS))
  }
  const removeFile = (index: number) => setFiles((current) => current.filter((_, position) => position !== index))

  async function attach(picked: Promise<ArrayLike<UploadFile>>) {
    setError(null)
    try {
      addFiles(await picked)
    } catch (failure) {
      if (!(failure instanceof FilePickCancelled)) setError(errorMessage(failure))
    }
  }

  async function submit() {
    if (!ready || busy) return
    setBusy(true)
    setError(null)
    try {
      await onSubmit(body, files)
      setBody('')
      setFiles([])
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return { body, setBody, files, addFiles, removeFile, attach, dropping, setDropping, busy, error, ready, submit }
}
