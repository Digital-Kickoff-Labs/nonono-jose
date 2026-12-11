import { useEffect, useState } from 'react'
import type { Api, Thread, User } from '@digital-kickoff-labs/nonono-jose-js'

export type ThreadScope = 'page' | 'project' | 'all'

type ThreadsOptions = { project: string; path: string; scope: ThreadScope; token: string | null; isAdmin: boolean }

/** Threads of the current page, or of the whole project or every project for an admin. Empty while signed out. */
export function useThreads(api: Api, { project, path, scope, token, isAdmin }: ThreadsOptions) {
  const [threads, setThreads] = useState<Thread[]>([])

  useEffect(() => {
    const listed = token ? listThreads(api, { project, path, scope, isAdmin }) : null
    if (!listed) {
      setThreads((current) => (current.length ? [] : current))
      return
    }
    let cancelled = false
    listed.then(
      (next) => !cancelled && setThreads(next),
      () => !cancelled && setThreads([])
    )
    return () => {
      cancelled = true
    }
  }, [api, isAdmin, path, project, scope, token])

  return [threads, setThreads] as const
}

/** `null` when the scope is admin-only and the user is not an admin. */
export function listThreads(
  api: Pick<Api, 'threads' | 'allThreads'>,
  { project, path, scope, isAdmin }: Omit<ThreadsOptions, 'token'>
): Promise<Thread[]> | null {
  if (scope !== 'page' && !isAdmin) return null
  return scope === 'all' ? api.allThreads() : scope === 'project' ? api.threads(project) : api.threads(project, path)
}

export function upsertThread(threads: Thread[], thread: Thread) {
  return threads.some((item) => item.id === thread.id) ? threads.map((item) => (item.id === thread.id ? thread : item)) : [...threads, thread]
}

export function removeThread(threads: Thread[], id: string) {
  return threads.filter((thread) => thread.id !== id)
}

/** Refreshes a user's avatar wherever they authored a thread or a message. */
export function withUserAvatar(threads: Thread[], user: User) {
  const refresh = (author: User) => (author.id === user.id ? { ...author, avatar: user.avatar } : author)
  return threads.map((thread) => ({
    ...thread,
    author: refresh(thread.author),
    messages: thread.messages.map((message) => ({ ...message, author: refresh(message.author) })),
  }))
}
