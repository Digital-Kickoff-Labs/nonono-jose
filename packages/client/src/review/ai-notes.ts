import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { aiNotesToMarkdown, type AiNote, type TokenStorage } from '@digital-kickoff-labs/nonono-jose-js'
import { STORAGE_KEYS } from '../constants'

export type NewAiNote = Omit<AiNote, 'id' | 'createdAt' | 'path'>

/** Admin notes for an AI, accumulated across pages and kept in storage until sent or cleared. */
export function useAiNotes(storage: TokenStorage | null | undefined, project: string, path: string) {
  const [notes, setNotes] = useState<AiNote[]>([])
  const notesRef = useRef(notes)

  useEffect(() => {
    let cancelled = false
    Promise.resolve(storage?.getItem(STORAGE_KEYS.aiNotes)).then((raw) => {
      const saved = raw ? parseNotes(raw) : null
      if (!cancelled && saved) {
        notesRef.current = saved
        setNotes(saved)
      }
    })
    return () => {
      cancelled = true
    }
  }, [storage])

  const commit = useCallback(
    (next: AiNote[]) => {
      notesRef.current = next
      setNotes(next)
      void (next.length ? storage?.setItem(STORAGE_KEYS.aiNotes, JSON.stringify(next)) : storage?.removeItem(STORAGE_KEYS.aiNotes))
    },
    [storage]
  )

  const add = useCallback(
    (note: NewAiNote) => {
      const current = notesRef.current
      commit([...current, { ...note, id: `${Date.now()}-${current.length}`, createdAt: Date.now(), path }])
    },
    [commit, path]
  )
  const remove = useCallback((id: string) => commit(withoutNotes(notesRef.current, [id])), [commit])
  const discard = useCallback((ids: string[]) => commit(withoutNotes(notesRef.current, ids)), [commit])
  const clear = useCallback(() => commit([]), [commit])
  const markdown = useMemo(() => aiNotesToMarkdown(project, notes), [project, notes])

  return { notes, markdown, add, remove, discard, clear }
}

export function withoutNotes(notes: AiNote[], ids: string[]) {
  const dropped = new Set(ids)
  return notes.filter((note) => !dropped.has(note.id))
}

function parseNotes(raw: string) {
  try {
    const value: unknown = JSON.parse(raw)
    return Array.isArray(value) ? (value as AiNote[]) : null
  } catch {
    return null
  }
}
