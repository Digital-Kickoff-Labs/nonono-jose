import type { Thread } from './types'

/** Stable colour of a user, from their id. */
export function userColor(id: string) {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0
  return `hsl(${Math.abs(hash) % 360} 70% 45%)`
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('')
}

const TIME_FORMAT: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }

export function formatTime(timestamp: number) {
  return new Date(timestamp).toLocaleString('fr-FR', TIME_FORMAT)
}

export function pluralize(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`
}

export function replyLabel(count: number) {
  return count > 0 ? pluralize(count, 'réponse', 'réponses') : 'Aucune réponse'
}

/** One line of at most `max` characters, ellipsis included. */
export function excerpt(text: string, max = 140) {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`
}

/** What a list shows for a thread: its first message, else its first file, else its capture. */
export function threadPreview(thread: Thread) {
  const first = thread.messages[0]
  return first?.body || first?.attachments[0]?.name || (first?.screenshot ? 'Capture d’écran' : '')
}

export function countOpen(threads: Thread[]) {
  return threads.filter((thread) => !thread.resolved).length
}

export const byOpenThenNewest = (a: Thread, b: Thread) => Number(a.resolved) - Number(b.resolved) || b.createdAt - a.createdAt

/** Pages in alphabetical order; in each, open threads first, newest first. */
export function groupThreadsByPath(threads: Thread[]) {
  const byPath = new Map<string, Thread[]>()
  for (const thread of threads) {
    const group = byPath.get(thread.path)
    if (group) group.push(thread)
    else byPath.set(thread.path, [thread])
  }
  return [...byPath]
    .map(([path, group]) => ({
      path,
      threads: group.sort(byOpenThenNewest),
    }))
    .sort((a, b) => a.path.localeCompare(b.path, 'fr'))
}
