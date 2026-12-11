import { useCallback } from 'react'
import type { Anchor, CommentExtras, Thread, TokenStorage } from '@digital-kickoff-labs/nonono-jose-js'
import { useAiNotes } from './ai-notes'
import { usePresence } from './presence'
import { useSession } from './session'
import { removeThread, upsertThread, useThreads, withUserAvatar, type ThreadScope } from './threads'

export type ReviewOptions = {
  serverUrl: string
  project: string
  path: string
  storage?: TokenStorage | null
  /** `page` lists the current path for everyone. `project` lists every thread of the project, `all` of every project: admin-only. */
  scope?: ThreadScope
}

export function useReview({ serverUrl, project, path, storage, scope = 'page' }: ReviewOptions) {
  const session = useSession(serverUrl, storage)
  const { api, token, user } = session
  const [threads, setThreads] = useThreads(api, { project, path, scope, token, isAdmin: user?.role === 'admin' })
  const presence = usePresence({
    serverUrl,
    project,
    path,
    token,
    onThread: (thread: Thread) => setThreads((current) => upsertThread(current, thread)),
    onThreadDeleted: (id: string) => setThreads((current) => removeThread(current, id)),
  })
  const aiNotes = useAiNotes(storage, project, path)
  const { setUser } = session
  const { refreshUser } = presence

  const updateAvatar = useCallback(
    async (avatar: string) => {
      const next = await api.updateAvatar(avatar)
      setUser(next)
      setThreads((current) => withUserAvatar(current, next))
      refreshUser(next)
      return next
    },
    [api, refreshUser, setThreads, setUser]
  )

  return {
    serverUrl,
    ready: session.ready,
    user,
    threads,
    peers: presence.peers,
    sendCursor: presence.sendCursor,
    requestCode: api.requestCode,
    verifyCode: session.verifyCode,
    updateAvatar,
    logout: session.logout,
    createThread: (anchor: Anchor, body: string, extras?: CommentExtras) => api.createThread(project, path, anchor, body, extras),
    /** Shown at once, without waiting for the live update: the every-project scope gets none. */
    reply: async (threadId: string, body: string, extras?: CommentExtras) => {
      const thread = await api.reply(threadId, body, extras)
      setThreads((current) => upsertThread(current, thread))
      return thread
    },
    setResolved: api.setResolved,
    deleteThread: api.deleteThread,
    aiNotes: aiNotes.notes,
    aiMarkdown: aiNotes.markdown,
    addAiNote: aiNotes.add,
    removeAiNote: aiNotes.remove,
    clearAiNotes: aiNotes.clear,
    /** Sends every note of every page at once, then drops them: notes added meanwhile wait for the next batch. */
    sendAiNotes: async () => {
      const sent = aiNotes.notes.map((note) => note.id)
      await api.sendAiNotes(project, aiNotes.markdown)
      aiNotes.discard(sent)
    },
  }
}

export type Review = ReturnType<typeof useReview>
